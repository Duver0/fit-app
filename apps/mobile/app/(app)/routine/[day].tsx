import { useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery, useMutation, useApolloClient } from '@apollo/client'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AddExerciseModal } from '@/components/routine/AddExerciseModal'
import { DayExerciseCard } from '@/components/routine/DayExerciseCard'
import { DayMenu } from '@/components/routine/DayMenu'
import { DayNameModal } from '@/components/routine/DayNameModal'
import { MoveDayModal } from '@/components/routine/MoveDayModal'
import { useTheme } from '@/theme/ThemeProvider'
import { useSmartBack } from '@/hooks/useSmartBack'
import {
  ROUTINE_DAY_QUERY,
  REMOVE_EXERCISE_FROM_DAY_MUTATION,
  REORDER_EXERCISES_MUTATION,
  UPSERT_PERFORMANCE_MUTATION,
  UPDATE_ROUTINE_DAY_NAME_MUTATION,
  SWAP_ROUTINE_DAYS_MUTATION,
  DELETE_ROUTINE_DAY_MUTATION,
} from '@/graphql'
import ScreenHeader from '@/components/ui/ScreenHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { EmptyState } from '@/components/ui/EmptyState'
import ConfirmModal from '@/components/ui/ConfirmModal'
import UpsertMarkModal from '@/components/exercises/UpsertMarkModal'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import { DAY_LIST } from '@/utils/dayHelpers'

// LayoutAnimation no requiere plugin de babel (a diferencia de reanimated).
// En Android debe habilitarse explícitamente.
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

export default function RoutineDayScreen() {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const { day } = useLocalSearchParams<{ day: string }>()
  const handleBack = useSmartBack('/(app)/routine')
  const dayOfWeek = parseInt(day ?? '0', 10)
  // --- Queries ---
  const {
    data,
    loading,
    error,
    refetch,
  } = useQuery(ROUTINE_DAY_QUERY, {
    variables: { dayOfWeek },
  })

  const routineDay = data?.routineDay
  const dayName = routineDay?.name || DAY_LIST[dayOfWeek] || 'Día'

  // --- Mutations ---
  // Con `onError`, una mutación fallida NO lanza excepción: devuelve `data` vacío.
  // Por eso los handlers comprueban `data` antes de cerrar ventanas.
  const [removeExerciseFromDay, { loading: removingExercise }] = useMutation(
    REMOVE_EXERCISE_FROM_DAY_MUTATION,
    {
      refetchQueries: [
        { query: ROUTINE_DAY_QUERY, variables: { dayOfWeek } },
        'MyRoutineDays',
      ],
      onCompleted: () => showSuccessToast('Ejercicio eliminado de la rutina'),
      onError: (e) => showErrorToast(e.message),
    },
  )

  const client = useApolloClient()

  const [reorderExercises, { loading: reordering }] = useMutation(
    REORDER_EXERCISES_MUTATION,
    {
      // Reconciliación contra el servidor; el reorder local ya se aplicó
      // de forma optimista en handleMove.
      refetchQueries: [
        { query: ROUTINE_DAY_QUERY, variables: { dayOfWeek } },
      ],
      update(cache, { data }) {
        // Normaliza la respuesta del servidor en la cache de ROUTINE_DAY_QUERY.
        const reordered = (data as any)?.reorderExercises
        if (!reordered) return
        try {
          cache.writeQuery({
            query: ROUTINE_DAY_QUERY,
            variables: { dayOfWeek },
            data: { routineDay: reordered },
          })
        } catch {
          // Si la forma del cache no coincide, refetchQueries reconcilia.
        }
      },
      onError: (e) => showErrorToast(e.message),
    },
  )

  const [updateDayName] = useMutation(UPDATE_ROUTINE_DAY_NAME_MUTATION, {
    refetchQueries: [
      { query: ROUTINE_DAY_QUERY, variables: { dayOfWeek } },
      'MyRoutineDays',
    ],
    onCompleted: () => showSuccessToast('Nombre actualizado'),
    onError: (e) => showErrorToast(e.message),
  })

  const [swapRoutineDays] = useMutation(SWAP_ROUTINE_DAYS_MUTATION, {
    refetchQueries: ['MyRoutineDays'],
    onCompleted: () => showSuccessToast('Rutina movida'),
    onError: (e) => showErrorToast(e.message),
  })

  const [deleteRoutineDay] = useMutation(DELETE_ROUTINE_DAY_MUTATION, {
    refetchQueries: ['MyRoutineDays'],
    onCompleted: () => {
      showSuccessToast('Día eliminado')
      router.replace('/(app)/routine')
    },
    onError: (e) => showErrorToast(e.message),
  })

  const [upsertPerformance] = useMutation(UPSERT_PERFORMANCE_MUTATION, {
    refetchQueries: [
      { query: ROUTINE_DAY_QUERY, variables: { dayOfWeek } },
    ],
    onCompleted: () => showSuccessToast('Marca actualizada'),
    onError: (e) => showErrorToast(e.message),
  })

  // --- Local state ---
  const [refreshing, setRefreshing] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingName, setEditingName] = useState(false)
  // Ordenar y quitar solo se muestran en este modo, para no tocarlos por error.
  const [editingList, setEditingList] = useState(false)
  const [dayNameInput, setDayNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState<string | null>(null)
  const [showEditMark, setShowEditMark] = useState<{ exerciseId: string; exerciseName: string; unit: string; currentPerf: any; equipment?: string | null } | null>(null)
  const [showKebabMenu, setShowKebabMenu] = useState(false)
  const [showMoveDayPicker, setShowMoveDayPicker] = useState(false)
  const [showDeleteDayConfirm, setShowDeleteDayConfirm] = useState(false)
  const [deletingDay, setDeletingDay] = useState(false)

  // Edit mark form state
  const [savingMark, setSavingMark] = useState(false)

  const exercises = data?.routineDay?.exercises || []
  const severalGroups = new Set(exercises.map((e: any) => e.exercise.groupId)).size > 1
  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }, [refetch])

  // --- Handlers ---
  const handleRemoveExercise = async () => {
    if (!showRemoveConfirm) return
    try {
      const { data: removed } = await removeExerciseFromDay({
        variables: { dayOfWeek, exerciseId: showRemoveConfirm },
      })
      if (removed) setShowRemoveConfirm(null)
    } catch {
      // error handled by onError callback
    }
  }

  const handleMove = useCallback(
    async (index: number, dir: 'up' | 'down') => {
      const target = dir === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= exercises.length || reordering) return
      const newExercises = [...exercises]
      ;[newExercises[index], newExercises[target]] = [newExercises[target], newExercises[index]]
      const newOrder = newExercises.map((e: any) => e.exercise.id)

      // Snapshot para rollback en caso de error.
      let previous: any = null
      try {
        previous =
          client.readQuery({
            query: ROUTINE_DAY_QUERY,
            variables: { dayOfWeek },
          }) ?? null
      } catch {
        previous = null
      }

      // Anima el cambio de layout antes del reorder.
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)

      // Update optimista: reordena localmente en cache.
      try {
        if (previous?.routineDay) {
          client.writeQuery({
            query: ROUTINE_DAY_QUERY,
            variables: { dayOfWeek },
            data: {
              routineDay: {
                ...previous.routineDay,
                exercises: newExercises.map((e: any, i: number) => ({
                  ...e,
                  sortOrder: i + 1,
                })),
              },
            },
          })
        }
      } catch {
        // Si falla la escritura optimista, se sigue con la mutación.
      }

      try {
        const { data: saved } = await reorderExercises({ variables: { dayOfWeek, exerciseIds: newOrder } })
        if (!saved) throw new Error('No se guardó el orden')
      } catch {
        // Rollback al estado anterior; el onError del hook ya muestra el toast.
        try {
          if (previous) {
            client.writeQuery({
              query: ROUTINE_DAY_QUERY,
              variables: { dayOfWeek },
              data: previous,
            })
          }
        } catch {
          // refetchQueries reconcilia en el siguiente ciclo.
        }
      }
    },
    [client, dayOfWeek, exercises, reorderExercises, reordering],
  )

  const handleStartEditName = () => {
    setDayNameInput(routineDay?.name || '')
    setEditingName(true)
  }

  // --- Kebab menu handlers ---
  const handleOpenAddExercise = () => {
    setShowKebabMenu(false)
    setShowAddModal(true)
  }

  const handleMoveDay = async (toDayOfWeek: number) => {
    setShowMoveDayPicker(false)
    try {
      await swapRoutineDays({
        variables: { fromDayOfWeek: dayOfWeek, toDayOfWeek },
      })
    } catch {
      // error handled by onError callback
    }
  }

  const handleDeleteDay = async () => {
    setShowDeleteDayConfirm(false)
    setDeletingDay(true)
    try {
      await deleteRoutineDay({ variables: { dayOfWeek } })
    } catch {
      // error handled by onError callback
    } finally {
      setDeletingDay(false)
    }
  }

  const handleSaveName = async () => {
    setSavingName(true)
    try {
      const { data: saved } = await updateDayName({
        variables: { dayOfWeek, name: dayNameInput.trim() || null },
      })
      if (saved) setEditingName(false)
    } catch {
      // handled by onError
    } finally {
      setSavingName(false)
    }
  }

  const handleOpenEditMark = (item: any) => {
    const perf = item.myPerformance
    setShowEditMark({
      exerciseId: item.exercise.id,
      equipment: item.exercise.equipment,
      exerciseName: item.exercise.name,
      unit: item.exercise.unit,
      currentPerf: perf,
    })
  }

  // --- Loading state ---
  if (loading && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title={dayName} showBack />
        <View style={{ padding: 20, gap: 16 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} height={80} borderRadius={16} />
          ))}
        </View>
      </View>
    )
  }

  // --- Error state ---
  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title={dayName} showBack />
        <ErrorState
          message={error.message || 'Error al cargar los ejercicios del día'}
          onRetry={() => refetch()}
        />
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header with back arrow + name edit button + add button + kebab menu */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: 6,
        backgroundColor: colors.background,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <TouchableOpacity onPress={handleBack} accessibilityRole="button" accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, marginRight: 2, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleStartEditName}
            accessibilityRole="button"
            accessibilityLabel="Editar nombre del día"
            style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 6, minHeight: 44 }}
          >
            <Text
              numberOfLines={1}
              style={{ fontSize: 20, fontWeight: '700', color: colors.text, maxWidth: '85%' }}
            >
              {dayName}
            </Text>
            <Ionicons name="pencil-outline" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => setShowKebabMenu(true)}
          accessibilityRole="button"
          accessibilityLabel={`Opciones de ${DAY_LIST[dayOfWeek]}`}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Ionicons name="ellipsis-vertical" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={exercises}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListHeaderComponent={
          exercises.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                {routineDay?.name ? `${DAY_LIST[dayOfWeek]} · ` : ''}
                {exercises.length} {exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
              </Text>
              <TouchableOpacity
                onPress={() => setEditingList((v) => !v)}
                accessibilityRole="button"
                style={{ minHeight: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '600' }}>
                  {editingList ? 'Listo' : 'Ordenar o quitar'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            title="Día de descanso"
            subtitle="Si quieres entrenar este día, agrega ejercicios"
            actionLabel="Agregar ejercicio"
            onAction={() => setShowAddModal(true)}
          />
        }
        renderItem={({ item, index }: { item: any; index: number }) => (
          <DayExerciseCard
            item={item}
            editing={editingList}
            isFirst={index === 0}
            isLast={index === exercises.length - 1}
            reordering={reordering}
            showGroup={severalGroups}
            onMove={(direction) => handleMove(index, direction)}
            onRemove={() => setShowRemoveConfirm(item.exercise.id)}
            onEditMark={() => handleOpenEditMark(item)}
          />
        )}
        ListFooterComponent={
          exercises.length > 0 ? (
            <TouchableOpacity
              onPress={handleOpenAddExercise}
              accessibilityRole="button"
              accessibilityLabel="Agregar ejercicio"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: 12,
                marginTop: 4,
                borderRadius: 12,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.border,
              }}
            >
              <Ionicons name="add" size={18} color={colors.primaryText} />
              <Text style={{ color: colors.primaryText, fontSize: 14, fontWeight: '600' }}>
                Agregar ejercicio
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      {/* --- Edit Day Name Modal --- */}
      <DayNameModal
        visible={editingName}
        onClose={() => setEditingName(false)}
        dayOfWeek={dayOfWeek}
        value={dayNameInput}
        onChange={setDayNameInput}
        saving={savingName}
        onSave={handleSaveName}
      />

      {/* --- Menú del día --- */}
      <DayMenu
        visible={showKebabMenu}
        onClose={() => setShowKebabMenu(false)}
        hasExercises={exercises.length > 0}
        onAdd={handleOpenAddExercise}
        onMove={() => {
          setShowKebabMenu(false)
          setShowMoveDayPicker(true)
        }}
        onDelete={() => {
          setShowKebabMenu(false)
          setShowDeleteDayConfirm(true)
        }}
      />

      {/* --- Move Day Picker Modal --- */}
      <MoveDayModal
        visible={showMoveDayPicker}
        onClose={() => setShowMoveDayPicker(false)}
        dayOfWeek={dayOfWeek}
        dayName={dayName}
        onSelect={handleMoveDay}
      />

      {/* --- Add Exercise Modal --- */}
      <AddExerciseModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        dayOfWeek={dayOfWeek}
        dayExercises={exercises}
        onCreated={(exercise) => setShowEditMark({ ...exercise, currentPerf: null })}
      />

      {/* --- Remove Confirm Modal --- */}
      <ConfirmModal
        visible={!!showRemoveConfirm}
        title="Quitar ejercicio"
        message="¿Estás seguro de que quieres quitar este ejercicio de tu rutina? No se eliminará tu marca registrada."
        confirmLabel={removingExercise ? 'Quitando...' : 'Quitar'}
        cancelLabel="Cancelar"
        confirmDestructive
        onConfirm={handleRemoveExercise}
        onCancel={() => setShowRemoveConfirm(null)}
      />

      {/* --- Edit Mark Modal --- */}
      {showEditMark && (
        <UpsertMarkModal
          visible
          equipment={showEditMark.equipment}
          onClose={() => setShowEditMark(null)}
          onSave={async (data) => {
            setSavingMark(true)
            try {
              const { exerciseId } = showEditMark
              // Con `onError` la mutación no lanza: sin datos, el toast ya explicó
              // el fallo y el formulario sigue abierto con lo escrito.
              const result = await upsertPerformance({
                variables: {
                  input:
                    data.kind === 'REPS_AND_WEIGHT'
                      ? { exerciseId, value: 0, reps: data.reps, weight: data.weight }
                      : { exerciseId, value: data.value },
                },
              })
              if (!result.data?.upsertPerformance) return false
              setShowEditMark(null)
              return true
            } catch (e: any) {
              showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
              return false
            } finally {
              setSavingMark(false)
            }
          }}
          unit={showEditMark.unit}
          exerciseName={showEditMark.exerciseName}
          exerciseId={showEditMark.exerciseId}
          current={showEditMark.currentPerf}
          isSaving={savingMark}
        />
      )}

      {/* --- Delete Day Confirm Modal --- */}
      <ConfirmModal
        visible={showDeleteDayConfirm}
        title="Eliminar día"
        message={`¿Estás seguro de que quieres eliminar ${dayName}? Se quitarán ${exercises.length} ejercicio(s) de tu rutina. Tus marcas se conservan.`}
        confirmLabel={deletingDay ? 'Eliminando...' : 'Eliminar día'}
        cancelLabel="Cancelar"
        confirmDestructive
        onConfirm={handleDeleteDay}
        onCancel={() => setShowDeleteDayConfirm(false)}
      />
    </View>
  )
}
