import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Modal, FlatList, ScrollView, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useMutation, useQuery } from '@apollo/client'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { exerciseKey, mergeSameExercises } from '@/utils/sameExercise'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'
import { EQUIPMENT_LABELS } from '@/constants/equipment'
import { UNITS, UNIT_LABELS } from '@/constants/units'
import {
  ADD_EXERCISE_TO_DAY_MUTATION,
  CREATE_EXERCISE_MUTATION,
  DELETE_EXERCISE_MUTATION,
  EXERCISE_CATEGORIES_QUERY,
  MY_EXERCISES_FOR_ROUTINE_QUERY,
  MY_GROUPS_QUERY,
  ROUTINE_DAY_QUERY,
} from '@/graphql'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface AddExerciseModalProps {
  visible: boolean
  onClose: () => void
  dayOfWeek: number
  /** Ejercicios que ya están en el día, para no ofrecerlos otra vez. */
  dayExercises: any[]
  /** Se llama tras crear un ejercicio nuevo y agregarlo al día. */
  onCreated: (exercise: { exerciseId: string; exerciseName: string; unit: string }) => void
}

/** Agrega un ejercicio al día: uno existente de los grupos o uno nuevo. */
export function AddExerciseModal({ visible, onClose, dayOfWeek, dayExercises, onCreated }: AddExerciseModalProps) {
  const { colors } = useTheme()

  const [addExerciseToDay, { loading: addingExercise }] = useMutation(
    ADD_EXERCISE_TO_DAY_MUTATION,
    {
      refetchQueries: [
        { query: ROUTINE_DAY_QUERY, variables: { dayOfWeek } },
        'MyRoutineDays',
      ],
      onCompleted: () => showSuccessToast('Ejercicio agregado a la rutina'),
      onError: (e) => showErrorToast(e.message),
    },
  )

  const [searchQuery, setSearchQuery] = useState('')
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null)
  const [deleteExercise] = useMutation(DELETE_EXERCISE_MUTATION, {
    refetchQueries: [{ query: MY_EXERCISES_FOR_ROUTINE_QUERY }, 'MyRoutineDays', 'RoutineDay'],
    onCompleted: () => showSuccessToast('Ejercicio eliminado'),
    onError: (e) => showErrorToast(e.message),
  })

  // Add exercise modal tabs: 'groups' | 'create'
  const [addTab, setAddTab] = useState<'groups' | 'create'>('groups')

  // Create exercise form state
  const [newExName, setNewExName] = useState('')
  const [newExUnit, setNewExUnit] = useState('KG')
  const [newExGroupId, setNewExGroupId] = useState('')
  const [newExCategoryId, setNewExCategoryId] = useState('')
  const [creatingExercise, setCreatingExercise] = useState(false)

  // Available exercises (from user's groups where they have marks)
  const {
    data: availableData,
    loading: loadingAvailable,
  } = useQuery(MY_EXERCISES_FOR_ROUTINE_QUERY)

  // User's groups for creating exercises
  const { data: groupsData } = useQuery(MY_GROUPS_QUERY)
  const myGroups = groupsData?.myGroups || []

  // Vacío = sin grupo: el ejercicio es solo tuyo y no entra en ningún ranking de grupo.
  const effectiveGroupId = newExGroupId

  // Categories for selected group
  const { data: categoriesData } = useQuery(EXERCISE_CATEGORIES_QUERY, {
    variables: { groupId: effectiveGroupId },
    skip: !effectiveGroupId,
  })
  const categories = categoriesData?.exerciseCategories || []

  const allAvailableExercises = availableData?.myExercisesForRoutine || []

  // Filter out exercises already in this day + apply search filter
  const inDay = new Set(dayExercises.map((e: any) => exerciseKey(e.exercise)))
  const query = searchQuery.toLowerCase().trim()
  const availableExercises = mergeSameExercises(allAvailableExercises).filter(
    (ex: any) =>
      !inDay.has(exerciseKey(ex)) &&
      (!query || ex.name.toLowerCase().includes(query)),
  )

  const handleAddExercise = async (exerciseId: string) => {
    try {
      // Con `onError` la mutación no lanza: sin datos, la ventana sigue abierta.
      const { data: added } = await addExerciseToDay({ variables: { dayOfWeek, exerciseId } })
      if (!added) return
      onClose()
      setSearchQuery('')
    } catch {
      // error handled by onError callback
    }
  }

  const [createExerciseMutation] = useMutation(CREATE_EXERCISE_MUTATION, {
    refetchQueries: [
      { query: MY_EXERCISES_FOR_ROUTINE_QUERY },
      { query: ROUTINE_DAY_QUERY, variables: { dayOfWeek } },
    ],
    onError: (e) => showErrorToast(e.message),
  })

  const handleCreateExercise = async () => {
    const name = newExName.trim()
    if (!name || name.length < 2) {
      showErrorToast('El nombre debe tener al menos 2 caracteres')
      return
    }
    setCreatingExercise(true)
    try {
      const { data: created } = await createExerciseMutation({
        variables: {
          input: {
            groupId: effectiveGroupId || undefined,
            name,
            unit: newExUnit,
            categoryId: newExCategoryId || undefined,
          },
        },
      })
      const newExerciseId = created?.createExercise?.id
      if (!newExerciseId) return

      // Add to day
      const { data: added } = await addExerciseToDay({ variables: { dayOfWeek, exerciseId: newExerciseId } })

      // Reset form
      setNewExName('')
      setNewExUnit('KG')
      setNewExGroupId('')
      setNewExCategoryId('')

      // Ya quedó creado pero no entró al día: queda a un toque en la otra pestaña.
      if (!added) {
        setAddTab('groups')
        return
      }

      // Close modal and open edit mark
      onClose()
      setSearchQuery('')

      showSuccessToast('Ejercicio creado y agregado a la rutina')

      // Open edit mark after a brief delay to let refetch complete
      setTimeout(() => {
        onCreated({ exerciseId: newExerciseId, exerciseName: name, unit: newExUnit })
      }, 500)
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    } finally {
      setCreatingExercise(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View style={{
          backgroundColor: colors.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          padding: 24,
          maxHeight: '85%',
        }}>
          {/* Header */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>
              Agregar ejercicio
            </Text>
            <TouchableOpacity
              onPress={() => { onClose(); setSearchQuery(''); setAddTab('groups') }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={{ flexDirection: 'row', backgroundColor: colors.background, borderRadius: 12, padding: 3, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setAddTab('groups')}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor: addTab === 'groups' ? colors.surface : 'transparent',
              }}
            >
              <Text style={{
                color: addTab === 'groups' ? colors.text : colors.textSecondary,
                fontWeight: addTab === 'groups' ? '600' : '400',
                fontSize: 13,
              }}>
                Existentes
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setAddTab('create')}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor: addTab === 'create' ? colors.surface : 'transparent',
              }}
            >
              <Text style={{
                color: addTab === 'create' ? colors.text : colors.textSecondary,
                fontWeight: addTab === 'create' ? '600' : '400',
                fontSize: 13,
              }}>
                Crear nuevo
              </Text>
            </TouchableOpacity>
          </View>

          {addTab === 'groups' ? (
            <>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 12 }}>
                Tus ejercicios y los de tus grupos. Los que no tienen marca se agregan con valor 0.
              </Text>

              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Buscar ejercicio..."
                placeholderTextColor={colors.textSecondary}
                style={{
                  backgroundColor: colors.background,
                  color: colors.text,
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginBottom: 12,
                }}
              />

              {loadingAvailable ? (
                <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                  <ActivityIndicator color={colors.primaryText} size="large" />
                </View>
              ) : availableExercises.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                  <Ionicons name="barbell-outline" size={40} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, fontSize: 14, marginTop: 8, textAlign: 'center' }}>
                    {allAvailableExercises.length === 0
                      ? 'Aún no tienes ejercicios. Crea uno nuevo.'
                      : 'Ya agregaste todos los ejercicios disponibles a este día.'}
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={availableExercises}
                  keyExtractor={(item: any) => item.id}
                  style={{ maxHeight: 350 }}
                  renderItem={({ item }: { item: any }) => (
                    <TouchableOpacity
                      onPress={() => handleAddExercise(item.id)}
                      disabled={addingExercise}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 14,
                        backgroundColor: colors.background,
                        borderRadius: 12,
                        marginBottom: 8,
                        opacity: addingExercise ? 0.6 : 1,
                      }}
                    >
                      <ExerciseThumb exercise={item} size={44} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '500', fontSize: 15 }}>
                          {item.name}
                        </Text>
                        {EQUIPMENT_LABELS[item.equipment] && (
                          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                            {EQUIPMENT_LABELS[item.equipment]}
                          </Text>
                        )}
                        {item.groupNames.length > 0 && (
                          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                            {item.groupNames.join(' · ')}
                          </Text>
                        )}
                        {!item.myPerformance && (
                          <Text style={{ color: colors.warning, fontSize: 11, marginTop: 2 }}>
                            Sin marca registrada
                          </Text>
                        )}
                      </View>
                      {/* Sin grupo no hay otra pantalla desde donde borrarlos */}
                      {item.group?.isPersonal && (
                        <TouchableOpacity
                          onPress={() => setToDelete(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`Eliminar ${item.name}`}
                          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Ionicons name="trash-outline" size={20} color={colors.errorText} />
                        </TouchableOpacity>
                      )}
                      <Ionicons name="add-circle" size={24} color={colors.primaryText} />
                    </TouchableOpacity>
                  )}
                />
              )}
            </>
          ) : (
            <ScrollView style={{ maxHeight: 500 }} keyboardShouldPersistTaps="handled">
              {/* Exercise name */}
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>Nombre del ejercicio *</Text>
              <TextInput
                value={newExName}
                onChangeText={setNewExName}
                placeholder="Ej: Press banca"
                placeholderTextColor={colors.textSecondary}
                style={{
                  backgroundColor: colors.background,
                  color: colors.text,
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginBottom: 16,
                }}
              />

              {/* Unit picker */}
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>Unidad de medida *</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                {UNITS.map((u) => (
                  <TouchableOpacity
                    key={u}
                    onPress={() => setNewExUnit(u)}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: newExUnit === u ? colors.primary : colors.background,
                    }}
                  >
                    <Text style={{
                      color: newExUnit === u ? '#1A1A1A' : colors.text,
                      fontWeight: newExUnit === u ? '600' : '400',
                      fontSize: 13,
                    }}>
                      {UNIT_LABELS[u] || u}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Group picker */}
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>Grupo</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                {[{ id: '', name: 'Sin grupo (solo mío)' }, ...myGroups].map((g: any) => (
                  <TouchableOpacity
                    key={g.id}
                    onPress={() => { setNewExGroupId(g.id); setNewExCategoryId('') }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: effectiveGroupId === g.id }}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: effectiveGroupId === g.id ? colors.primary : colors.background,
                    }}
                  >
                    <Text style={{
                      color: effectiveGroupId === g.id ? '#1A1A1A' : colors.text,
                      fontWeight: effectiveGroupId === g.id ? '600' : '400',
                      fontSize: 13,
                    }}>
                      {g.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category picker (optional) */}
              {categories.length > 0 && (
                <>
                  <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>
                    Categoría (opcional)
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                    <TouchableOpacity
                      onPress={() => setNewExCategoryId('')}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 20,
                        backgroundColor: !newExCategoryId ? colors.primary : colors.background,
                      }}
                    >
                      <Text style={{
                        color: !newExCategoryId ? '#1A1A1A' : colors.text,
                        fontWeight: !newExCategoryId ? '600' : '400',
                        fontSize: 13,
                      }}>
                        Sin categoría
                      </Text>
                    </TouchableOpacity>
                    {categories.map((c: any) => (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => setNewExCategoryId(c.id)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 20,
                          backgroundColor: newExCategoryId === c.id ? colors.primary : colors.background,
                        }}
                      >
                        <Text style={{
                          color: newExCategoryId === c.id ? '#1A1A1A' : colors.text,
                          fontWeight: newExCategoryId === c.id ? '600' : '400',
                          fontSize: 13,
                        }}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

              {/* Create button */}
              <TouchableOpacity
                onPress={handleCreateExercise}
                disabled={creatingExercise || !newExName.trim()}
                style={{
                  backgroundColor: colors.primary,
                  borderRadius: 24,
                  padding: 16,
                  alignItems: 'center',
                  marginTop: 4,
                  opacity: creatingExercise || !newExName.trim() ? 0.5 : 1,
                }}
              >
                {creatingExercise ? (
                  <ActivityIndicator color="#1A1A1A" size="small" />
                ) : (
                  <Text style={{ color: '#1A1A1A', fontWeight: '600', fontSize: 16 }}>
                    Crear y agregar a la rutina
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>
      <ConfirmModal
        visible={!!toDelete}
        title="Eliminar ejercicio"
        message={`Se borra "${toDelete?.name}" con su marca y sale de tu rutina.`}
        confirmDestructive
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteExercise({ variables: { id: toDelete.id } })
          setToDelete(null)
        }}
      />
    </Modal>
  )
}
