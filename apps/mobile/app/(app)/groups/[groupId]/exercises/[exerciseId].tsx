import { useState, useCallback, useEffect, useRef } from 'react'
import { View, Text, FlatList, TextInput, TouchableOpacity, ActivityIndicator, RefreshControl, Modal, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams } from 'expo-router'
import { useTheme } from '../../../../../src/theme/ThemeProvider'
import { useRanking } from '../../../../../src/hooks/useRanking'
import { useDisputes, type DisputeVoteOption } from '../../../../../src/hooks/useDisputes'
import { useAuth } from '../../../../../src/hooks/useAuth'
import { useSmartBack } from '../../../../../src/hooks/useSmartBack'
import { useQuery, useMutation } from '@apollo/client'
import { client } from '../../../../../src/lib/apollo'
import { seedRankingFromCache, seedPerformanceFromCache, cacheRanking, cachePerformance } from '../../../../../src/lib/exerciseCache'
import { GROUP_QUERY, EXERCISES_QUERY, DELETE_EXERCISE_MUTATION, UPDATE_EXERCISE_MUTATION, ENRICH_EXERCISE_MUTATION, CHANGE_EXERCISE_CATEGORY_MUTATION, CREATE_EXERCISE_CATEGORY_MUTATION } from '../../../../../src/lib/graphql'
import { getImageUrl } from '../../../../../src/lib/api'
import { ExerciseDbSearchModal } from '../../../../../src/components/ui/ExerciseDbSearchModal'
import ConfirmModal from '../../../../../src/components/ui/ConfirmModal'
import { showSuccessToast, showErrorToast } from '../../../../../src/lib/toast'
import BottomSheetModal from '../../../../../src/components/ui/BottomSheetModal'
import UpsertMarkModal from '../../../../../src/components/ui/UpsertMarkModal'
import ImageWithFallback from '../../../../../src/components/ui/ImageWithFallback'
import ScreenHeader from '../../../../../src/components/ui/ScreenHeader'
import { Skeleton } from '../../../../../src/components/ui/Skeleton'
import { Podium } from '../../../../../src/components/ui/Podium'
import { formatNumber } from '../../../../../src/utils/format'
import { RankingRow } from '../../../../../src/components/ranking/RankingRow'

const UNIT_LABELS: Record<string, string> = {
  KG: 'kg',
  REPS: 'reps',
  REPS_AND_WEIGHT: 'reps + peso',
  MIN: 'min',
  SEC: 'seg',
  M: 'm',
}

const PODIUM_UNIT_LABELS: Record<string, string> = {
  KG: 'kg',
  REPS: 'reps',
  REPS_AND_WEIGHT: 'pts',
  MIN: 'min',
  SEC: 'seg',
  M: 'm',
}

function ExerciseDetailSkeleton() {
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Imagen del ejercicio */}
      <View style={{ padding: 16, alignItems: 'center' }}>
        <Skeleton width={120} height={120} borderRadius={24} style={{ marginBottom: 16 }} />
      </View>

      {/* Tu marca */}
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <Skeleton width="100%" height={56} borderRadius={12} />
      </View>

      {/* Top 3 destacado */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Skeleton width={22} height={22} borderRadius={6} />
          <Skeleton width={150} height={18} borderRadius={4} />
        </View>
        <Skeleton width="100%" height={140} borderRadius={16} />
      </View>

      {/* Ranking completo header */}
      <View style={{ paddingHorizontal: 16, marginBottom: 8, marginTop: 4 }}>
        <Skeleton width={160} height={18} borderRadius={4} />
      </View>

      {/* Filas de ranking */}
      <View style={{ paddingHorizontal: 16, gap: 12, marginTop: 8 }}>
        <Skeleton width="100%" height={64} borderRadius={12} />
        <Skeleton width="100%" height={64} borderRadius={12} />
        <Skeleton width="100%" height={64} borderRadius={12} />
      </View>
    </ScrollView>
  )
}

export default function ExerciseDetailScreen() {
  const { colors } = useTheme()
  const { groupId, exerciseId } = useLocalSearchParams<{ groupId: string; exerciseId: string }>()
  const exId = exerciseId!
  const handleBack = useSmartBack(`/(app)/groups/${groupId}`)

  // Al volver a un ejercicio recién visto, sembramos la caché de Apollo con
  // los datos previos para pintar al instante y evitar el skeleton.
  const seededFor = useRef<string | null>(null)
  if (seededFor.current !== exId) {
    seedRankingFromCache(exId)
    seedPerformanceFromCache(exId)
    seededFor.current = exId
  }

  const { ranking, myPerformance, isLoading, isMyPerformanceLoading, isUpserting, refetch, upsertPerformance, createDispute, rawRanking, rawMyPerformance } = useRanking(exId)
  const { data: groupData, loading: groupLoading } = useQuery(GROUP_QUERY, { variables: { id: groupId } })

  const showSkeleton = isLoading || groupLoading || isMyPerformanceLoading

  // Persistir en la caché efímera los datos ya cargados de este ejercicio.
  useEffect(() => {
    if (rawRanking) cacheRanking(exId, rawRanking)
  }, [rawRanking, exId])

  useEffect(() => {
    cachePerformance(exId, rawMyPerformance)
  }, [rawMyPerformance, exId])
  const { user: currentUser } = useAuth()

  const [showUpsert, setShowUpsert] = useState(false)
  const [showDispute, setShowDispute] = useState<string | null>(null)
  const [disputeReason, setDisputeReason] = useState('')
  const [disputeVotingPerformanceId, setDisputeVotingPerformanceId] = useState<string | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editName, setEditName] = useState('')
  const [showDbSearch, setShowDbSearch] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingExercise, setDeletingExercise] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [catCreateMode, setCatCreateMode] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [createCategory] = useMutation(CREATE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })
  const [changingCategory, setChangingCategory] = useState(false)

  const { disputes, isLoading: disputesLoading, isVoting, vote } = useDisputes(disputeVotingPerformanceId || '')

  const exercise = groupData?.group?.exercises?.find((e: any) => e.id === exerciseId)

  const [updateExercise, { loading: updating }] = useMutation(UPDATE_EXERCISE_MUTATION, {
    refetchQueries: [
      { query: GROUP_QUERY, variables: { id: groupId } },
      { query: EXERCISES_QUERY, variables: { groupId } },
    ],
  })

  const [enrichExercise] = useMutation(ENRICH_EXERCISE_MUTATION, {
    refetchQueries: [
      { query: GROUP_QUERY, variables: { id: groupId } },
      { query: EXERCISES_QUERY, variables: { groupId } },
    ],
  })

  const [changeCategoryMutation] = useMutation(CHANGE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [
      { query: GROUP_QUERY, variables: { id: groupId } },
      { query: EXERCISES_QUERY, variables: { groupId } },
    ],
  })

  const isOwner = currentUser?.id && (
    groupData?.group?.owner?.id === currentUser.id ||
    exercise?.createdBy?.id === currentUser.id
  )

  // --- Find current user's rank ---
  const myRankItem = ranking.find((r: any) => r.user?.id === currentUser?.id)
  const myRank = myRankItem?.rank ?? null

  // Se puede disputar la marca de otra persona si no hay ya una disputa abierta.
  const disputedRow = ranking.find((r: any) => r.id === disputeVotingPerformanceId)
  const canDispute =
    !!disputedRow &&
    disputedRow.user?.id !== currentUser?.id &&
    !disputesLoading &&
    !disputes.some((d: any) => d.status === 'OPEN')

  // --- Top 3 data for Podium ---
  const top3 = ranking.filter((r: any) => r.rank <= 3)
  const podiumItems = top3.map((r: any) => ({
    rank: r.rank,
    name: r.user?.name || 'Usuario',
    value: r.value,
    avatarUrl: r.user?.avatarUrl,
    unitLabel: exercise ? PODIUM_UNIT_LABELS[exercise.unit] || exercise.unit : undefined,
  }))

  // --- Helpers to format the compact "Tu marca" value ---
  function formatCompactValue(perf: any): string {
    if (!exercise) return `${perf.value}`
    if (exercise.unit === 'REPS_AND_WEIGHT' && perf.reps != null && perf.weight != null) {
      return `${perf.reps} × ${formatNumber(perf.weight)} kg`
    }
    return `${formatNumber(perf.value)} ${UNIT_LABELS[exercise.unit] || exercise.unit}`
  }

  // --- Handlers ---
  const handleDeleteExercise = () => {
    setShowMenu(false)
    setShowDeleteConfirm(true)
  }

  const handleConfirmDelete = async () => {
    setShowDeleteConfirm(false)
    setDeletingExercise(true)
    console.log('[DeleteExercise] iniciando eliminación | exerciseId:', exerciseId)
    try {
      const result = await client.mutate({
        mutation: DELETE_EXERCISE_MUTATION,
        variables: { id: exerciseId },
      })

      if (result.errors && result.errors.length > 0) {
        const msg = result.errors[0]?.message || 'Error al eliminar el ejercicio'
        console.error('[DeleteExercise] error en respuesta:', msg, result.errors)
        showErrorToast(msg)
        return
      }

      if (result.data?.deleteExercise !== true) {
        console.error('[DeleteExercise] respuesta inesperada:', result)
        showErrorToast('Error inesperado al eliminar el ejercicio')
        return
      }

      console.log('[DeleteExercise] eliminado correctamente')
      client.refetchQueries({ include: ['Group', 'Exercises'] }).catch(() => {})
      showSuccessToast('Ejercicio eliminado')
      handleBack()
    } catch (e: any) {
      const graphQLError = e?.graphQLErrors?.[0]
      const networkError = e?.networkError
      const errorMsg = graphQLError?.message || networkError?.message || e?.message || 'Error desconocido'
      console.error('[DeleteExercise] exception:', {
        message: errorMsg,
        graphQLErrors: e?.graphQLErrors,
        networkError: e?.networkError,
        stack: e?.stack,
        error: e,
      })
      showErrorToast(errorMsg)
      setShowDeleteConfirm(true)
    } finally {
      setDeletingExercise(false)
    }
  }

  const handleEditExercise = () => {
    setShowMenu(false)
    setEditName(exercise?.name || '')
    setShowEditModal(true)
  }

  const handleSaveEdit = async () => {
    if (!editName.trim()) return
    try {
      await updateExercise({ variables: { input: { id: exerciseId, name: editName.trim() } } })
      setShowEditModal(false)
      showSuccessToast('Nombre del ejercicio actualizado')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  const handleChangeImage = () => {
    setShowMenu(false)
    setShowDbSearch(true)
  }

  const handleChangeCategory = () => {
    setShowMenu(false)
    setShowCategoryModal(true)
  }

  const handleSelectFromDb = async (item: any) => {
    try {
      const imageUrl = item.image || item.thumbnail
      if (!imageUrl) {
        showErrorToast('Este ejercicio no tiene imagen disponible')
        return
      }
      await enrichExercise({
        variables: {
          id: exerciseId,
          wgerData: {
            wgerId: item.id,
            imageUrl,
            wgerCategory: item.category || undefined,
            wgerMuscles: item.muscles || undefined,
            wgerEquipment: item.equipment || undefined,
            wgerInstructions: item.description || undefined,
          },
        },
      })
      showSuccessToast('Ejercicio enriquecido desde wger')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  const handleSelectStockImage = async (imageUrl: string) => {
    try {
      await updateExercise({ variables: { input: { id: exerciseId, imageUrl } } })
      showSuccessToast('Imagen actualizada')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  const handleDispute = async () => {
    if (!showDispute || disputeReason.trim().length < 10) return
    try {
      await createDispute(showDispute, disputeReason.trim())
      setShowDispute(null)
      showSuccessToast('Disputa enviada al grupo')
      setDisputeReason('')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  const handleVote = useCallback(async (disputeId: string, voteValue: DisputeVoteOption) => {
    try {
      await vote(disputeId, voteValue)
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }, [vote])

  const getUserVote = useCallback((dispute: any) => {
    if (!currentUser) return null
    return dispute.votes?.find((v: any) => v.user.id === currentUser.id) || null
  }, [currentUser])

  const renderDisputeStatus = (status: string) => {
    switch (status) {
      case 'OPEN':
        return { label: 'Abierta', color: colors.warningText }
      case 'APPROVED':
        return { label: 'Aprobada', color: colors.primaryText }
      case 'REJECTED':
        return { label: 'Rechazada', color: colors.errorText }
      default:
        return { label: status, color: colors.textSecondary }
    }
  }

  // --- Convertimos a upsert pre-fill ---
  const openUpsertWithCurrent = () => {
    setShowUpsert(true)
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title={exercise?.name || 'Ejercicio'}
        fallbackHref={`/(app)/groups/${groupId}`}
        rightAction={(
          <TouchableOpacity onPress={() => setShowMenu(!showMenu)} accessibilityRole="button" accessibilityLabel="Opciones del ejercicio" style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="ellipsis-vertical" size={24} color={colors.text} />
          </TouchableOpacity>
        )}
      />

      {/* Dropdown menu */}
      <Modal visible={showMenu} transparent animationType="none">
        <Pressable style={{ flex: 1 }} onPress={() => setShowMenu(false)}>
          <View style={{ flex: 1 }}>
            <View style={{
              position: 'absolute',
              top: 56,
              right: 16,
              backgroundColor: colors.surface,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              minWidth: 200,
              marginBottom: 2,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 8,
              elevation: 8,
            }}>
              <TouchableOpacity
                onPress={handleChangeCategory}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}
              >
                <Ionicons name="folder-outline" size={18} color={colors.text} />
                <Text style={{ color: colors.text, fontSize: 14 }}>Cambiar categoría</Text>
              </TouchableOpacity>
              {isOwner && (
                <>
                  <TouchableOpacity
                    onPress={handleEditExercise}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}
                  >
                    <Ionicons name="pencil-outline" size={18} color={colors.text} />
                    <Text style={{ color: colors.text, fontSize: 14 }}>Editar nombre</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleChangeImage}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}
                  >
                    <Ionicons name="image-outline" size={18} color={colors.text} />
                    <Text style={{ color: colors.text, fontSize: 14 }}>Cambiar imagen</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleDeleteExercise}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.errorText} />
                    <Text style={{ color: colors.errorText, fontSize: 14 }}>Eliminar ejercicio</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Confirmación de eliminación */}
      <ConfirmModal
        visible={showDeleteConfirm}
        title="Eliminar ejercicio"
        message="¿Estás seguro de que quieres eliminar este ejercicio? Esta acción no se puede deshacer."
        confirmLabel={deletingExercise ? 'Eliminando...' : 'Eliminar'}
        cancelLabel="Cancelar"
        confirmDestructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {showSkeleton ? (
        <ExerciseDetailSkeleton />
      ) : (
      <FlatList
        data={ranking}
        keyExtractor={(item: any) => item.id}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          <View>
            {/* --- HEADER: imagen, nombre, unidad, instrucciones --- */}
            <View style={{ padding: 16, alignItems: 'center' }}>
              <ImageWithFallback
                source={{ uri: getImageUrl(exercise?.imageUrl) }}
                style={{ width: 96, height: 96, borderRadius: 20 }}
                resizeMode="cover"
                fallback={
                  <View style={{
                    width: 96,
                    height: 96,
                    borderRadius: 20,
                    backgroundColor: colors.surface,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}>
                    <Text style={{ fontSize: 40, color: colors.primaryText, fontWeight: '700' }}>
                      {exercise?.name?.charAt(0) || '?'}
                    </Text>
                  </View>
                }
              />

              {/* Instrucciones wger */}
              {exercise?.wgerInstructions && (
                <View style={{
                  marginTop: 12,
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  padding: 16,
                  width: '100%',
                  borderWidth: 1,
                  borderColor: colors.border,
                }}>
                </View>
              )}
            </View>

            {/* --- TU MARCA (compacto) --- */}
            <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
              {myPerformance?.value ? (
                <TouchableOpacity
                  onPress={openUpsertWithCurrent}
                  accessibilityRole="button"
                  accessibilityLabel={`Actualizar tu marca, ${formatCompactValue(myPerformance)}`}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                      Tu marca{myRank ? ` · puesto ${myRank} de ${ranking.length}` : ''}
                    </Text>
                    <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 2 }}>
                      {formatCompactValue(myPerformance)}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: colors.primary, borderRadius: 24, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' }}>
                    <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 15 }}>Actualizar</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => setShowUpsert(true)}
                  style={{
                    backgroundColor: colors.primary,
                    borderRadius: 24,
                    padding: 14,
                    alignItems: 'center',
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 16 }}>
                    + Registrar marca
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* --- TOP 3 DESTACADO (usando Podium) --- */}
            {top3.length > 0 && (
              <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Ionicons name="trophy" size={22} color={colors.primaryText} />
                  <Text style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>
                    Podio
                  </Text>
                </View>
                <View style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}>
                  <Podium items={podiumItems} />
                </View>
              </View>
            )}

            {/* --- RANKING COMPLETO header --- */}
            {ranking.length > 0 && (
              <View style={{ paddingHorizontal: 16, marginBottom: 8, marginTop: 4 }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: colors.text }}>
                  Ranking ({ranking.length})
                </Text>
                {exercise?.unit === 'REPS_AND_WEIGHT' && (
                  <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                    Puntos (pts) = repeticiones × peso
                  </Text>
                )}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingTop: 40, paddingHorizontal: 16 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 15 }}>
              No hay marcas registradas aún
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
              ¡Registra tu primera marca para empezar a competir!
            </Text>
          </View>
        }
        renderItem={({ item }: any) => (
          <View style={{ paddingHorizontal: 16 }}>
            <RankingRow
              rank={item.rank}
              name={item.user?.name || 'Usuario'}
              value={item.value}
              avatarUrl={item.user?.avatarUrl}
              isMine={currentUser?.id === item.user?.id}
              unit={exercise?.unit}
              reps={item.reps}
              weight={item.weight}
              onViewDisputes={() => setDisputeVotingPerformanceId(item.id)}
            />
          </View>
        )}
      />
      )}

      {/* --- Upsert Modal --- */}
      <UpsertMarkModal
        visible={showUpsert}
        onClose={() => setShowUpsert(false)}
        onSave={async (data) => {
          try {
            if (data.kind === 'REPS_AND_WEIGHT') {
              await upsertPerformance(0, data.reps, data.weight)
            } else {
              await upsertPerformance(data.value)
            }
            setShowUpsert(false)
            showSuccessToast('Marca actualizada')
          } catch (e: any) {
            showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
          }
        }}
        unit={exercise?.unit || ''}
        exerciseName={exercise?.name || ''}
        current={myPerformance}
        isSaving={isUpserting}
      />

      {/* --- Create Dispute Modal --- */}
      <Modal visible={!!showDispute} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
              Disputar marca
            </Text>
            <TextInput
              placeholder="¿Por qué no es válida? (mínimo 10 letras)"
              placeholderTextColor={colors.textSecondary}
              value={disputeReason} onChangeText={setDisputeReason}
              multiline numberOfLines={3}
              style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border, minHeight: 80, textAlignVertical: 'top', fontSize: 16 }}
            />
            <TouchableOpacity onPress={handleDispute} disabled={disputeReason.trim().length < 10}
              style={{ backgroundColor: colors.error, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8, opacity: disputeReason.trim().length >= 10 ? 1 : 0.6 }}>
              <Text style={{ color: colors.onColor, fontWeight: '600' }}>Enviar disputa</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setShowDispute(null); setDisputeReason('') }} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- Dispute Voting Modal --- */}
      <Modal visible={!!disputeVotingPerformanceId} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
              Disputas de la marca
            </Text>

            {disputesLoading ? (
              <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                <ActivityIndicator color={colors.primaryText} size="large" />
              </View>
            ) : disputes.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                <Text style={{ color: colors.textSecondary, fontSize: 15 }}>
                  Sin disputas para esta marca
                </Text>
              </View>
            ) : (
              <FlatList
                data={disputes}
                keyExtractor={(d: any) => d.id}
                style={{ maxHeight: 400 }}
                renderItem={({ item: dispute }: any) => {
                  const userVote = getUserVote(dispute)
                  const rebuttalVotes = dispute.votes?.filter((v: any) => v.vote === 'FAKE').length || 0
                  const keepVotes = dispute.votes?.filter((v: any) => v.vote === 'REAL').length || 0
                  const statusInfo = renderDisputeStatus(dispute.status)

                  return (
                    <View style={{
                      backgroundColor: colors.background,
                      borderRadius: 12,
                      padding: 16,
                      marginBottom: 12,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                          Iniciada por {dispute.initiatedBy?.name || 'Usuario'}
                        </Text>
                        <View style={{
                          backgroundColor: statusInfo.color + '20',
                          borderRadius: 12,
                          paddingHorizontal: 10,
                          paddingVertical: 3,
                        }}>
                          <Text style={{ color: statusInfo.color, fontSize: 12, fontWeight: '500' }}>
                            {statusInfo.label}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 12, fontStyle: 'italic' }}>
                        "{dispute.reason}"
                      </Text>

                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                          {rebuttalVotes} refutan  ·  {keepVotes} mantienen
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 13, marginLeft: 12 }}>
                          ({dispute.votes?.length || 0} voto{(dispute.votes?.length || 0) !== 1 ? 's' : ''})
                        </Text>
                      </View>

                      {dispute.status === 'APPROVED' && (
                        <View style={{ backgroundColor: colors.success + '15', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                          <Text style={{ color: colors.primaryText, fontWeight: '500', fontSize: 13 }}>
                            Disputa aprobada — la marca ha sido refutada
                          </Text>
                        </View>
                      )}
                      {dispute.status === 'REJECTED' && (
                        <View style={{ backgroundColor: colors.error + '15', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                          <Text style={{ color: colors.errorText, fontWeight: '500', fontSize: 13 }}>
                            Disputa rechazada — la marca se mantiene
                          </Text>
                        </View>
                      )}

                      {dispute.status === 'OPEN' && (
                        <>
                          {userVote ? (
                            <View style={{
                              backgroundColor: userVote.vote === 'FAKE'
                                ? colors.error + '15'
                                : colors.success + '15',
                              borderRadius: 8,
                              padding: 10,
                              flexDirection: 'row',
                              alignItems: 'center',
                            }}>
                              <Text style={{
                                fontWeight: '600',
                                fontSize: 13,
                                color: userVote.vote === 'FAKE' ? colors.errorText : colors.primaryText,
                              }}>
                                {userVote.vote === 'FAKE'
                                  ? 'Votaste por refutar esta marca'
                                  : 'Votaste por mantener esta marca'
                                }
                              </Text>
                            </View>
                          ) : (
                            <View style={{ flexDirection: 'row' }}>
                              <TouchableOpacity
                                onPress={() => handleVote(dispute.id, 'FAKE')}
                                disabled={isVoting}
                                style={{
                                  flex: 1,
                                  backgroundColor: colors.error,
                                  borderRadius: 24,
                                  paddingVertical: 12,
                                  alignItems: 'center',
                                  marginRight: 8,
                                  opacity: isVoting ? 0.6 : 1,
                                }}
                              >
                                <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 13 }}>
                                  Refutar
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => handleVote(dispute.id, 'REAL')}
                                disabled={isVoting}
                                style={{
                                  flex: 1,
                                  backgroundColor: colors.success,
                                  borderRadius: 24,
                                  paddingVertical: 12,
                                  alignItems: 'center',
                                  opacity: isVoting ? 0.6 : 1,
                                }}
                              >
                                <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 13 }}>
                                  Mantener
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </>
                      )}
                    </View>
                  )
                }}
              />
            )}

            {canDispute && (
              <TouchableOpacity
                onPress={() => {
                  setShowDispute(disputeVotingPerformanceId)
                  setDisputeVotingPerformanceId(null)
                }}
                accessibilityRole="button"
                style={{ borderRadius: 24, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.errorText, marginBottom: 4 }}
              >
                <Text style={{ color: colors.errorText, fontWeight: '600', fontSize: 15 }}>Disputar esta marca</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={() => setDisputeVotingPerformanceId(null)} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary }}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- Edit Exercise Modal --- */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
              Editar ejercicio
            </Text>
            <TextInput
              placeholder="Nombre del ejercicio"
              placeholderTextColor={colors.textSecondary}
              value={editName}
              onChangeText={setEditName}
              style={{
                backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 16,
                borderWidth: 1, borderColor: colors.border, fontSize: 16,
              }}
            />
            <TouchableOpacity
              onPress={handleSaveEdit}
              disabled={updating || !editName.trim()}
              style={{
                backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8,
                opacity: (updating || !editName.trim()) ? 0.6 : 1,
              }}
            >
              <Text style={{ color: colors.onColor, fontWeight: '600' }}>
                {updating ? 'Guardando…' : 'Guardar cambios'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowEditModal(false)} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- Change category modal --- */}
      <Modal visible={showCategoryModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
            <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>Cambiar categoría</Text>
                {!catCreateMode && (
                  <TouchableOpacity onPress={() => setCatCreateMode(true)}>
                    <Ionicons name="add-circle" size={28} color={colors.primaryText} />
                  </TouchableOpacity>
                )}
              </View>

              {catCreateMode ? (
                <View style={{ marginBottom: 16 }}>
                  <TextInput
                    value={newCatName}
                    onChangeText={setNewCatName}
                    placeholder="Nombre de la nueva categoría"
                    placeholderTextColor={colors.textSecondary}
                    style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border, fontSize: 16 }}
                    autoFocus
                  />
                  <TouchableOpacity
                    onPress={async () => {
                      if (!newCatName.trim()) return
                      try {
                        await createCategory({ variables: { input: { groupId, name: newCatName.trim() } } })
                        setCatCreateMode(false)
                        setNewCatName('')
                      } catch (e: any) { showErrorToast(e?.graphQLErrors?.[0]?.message || e.message) }
                    }}
                    disabled={!newCatName.trim()}
                    style={{ backgroundColor: colors.primary, borderRadius: 12, padding: 12, alignItems: 'center', opacity: !newCatName.trim() ? 0.6 : 1 }}
                  >
                    <Text style={{ color: colors.onColor, fontWeight: '600' }}>Crear categoría</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setCatCreateMode(false); setNewCatName('') }} style={{ padding: 8, alignItems: 'center', marginTop: 4 }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 12 }}>
                  Categoría actual: {exercise?.category?.name || 'Sin categoría'}
                </Text>
              )}

              {!catCreateMode && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
                  <TouchableOpacity
                    onPress={async () => {
                      if (!exercise?.categoryId) { setShowCategoryModal(false); return }
                      setChangingCategory(true)
                      try {
                        await changeCategoryMutation({ variables: { id: exerciseId, categoryId: null } })
                        showSuccessToast('Categoría removida')
                        setShowCategoryModal(false)
                      } catch (e: any) { showErrorToast(e?.graphQLErrors?.[0]?.message || e.message) }
                      finally { setChangingCategory(false) }
                    }}
                    style={{
                      backgroundColor: !exercise?.categoryId ? colors.primary : colors.background,
                      borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
                      borderWidth: 1, borderColor: !exercise?.categoryId ? colors.primary : colors.border,
                    }}
                  >
                    <Text style={{ color: !exercise?.categoryId ? colors.onColor : colors.textSecondary, fontWeight: !exercise?.categoryId ? '600' : '400', fontSize: 13 }}>Sin categoría</Text>
                  </TouchableOpacity>
                  {(groupData?.group?.categories || []).map((cat: any) => (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={async () => {
                        if (exercise?.categoryId === cat.id) { setShowCategoryModal(false); return }
                        setChangingCategory(true)
                        try {
                          await changeCategoryMutation({ variables: { id: exerciseId, categoryId: cat.id } })
                          showSuccessToast(`Categoría cambiada a "${cat.name}"`)
                          setShowCategoryModal(false)
                        } catch (e: any) { showErrorToast(e?.graphQLErrors?.[0]?.message || e.message) }
                        finally { setChangingCategory(false) }
                      }}
                      disabled={changingCategory}
                      style={{
                        backgroundColor: exercise?.categoryId === cat.id ? colors.primary : colors.background,
                        borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
                        borderWidth: 1, borderColor: exercise?.categoryId === cat.id ? colors.primary : colors.border,
                        opacity: changingCategory ? 0.6 : 1,
                      }}
                    >
                      <Text style={{ color: exercise?.categoryId === cat.id ? colors.onColor : colors.textSecondary, fontWeight: exercise?.categoryId === cat.id ? '600' : '400', fontSize: 13 }}>{cat.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <TouchableOpacity onPress={() => setShowCategoryModal(false)} style={{ padding: 12, alignItems: 'center' }}>
                <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ExerciseDbSearchModal
        visible={showDbSearch}
        onClose={() => setShowDbSearch(false)}
        onSelect={handleSelectFromDb}
        onSelectImage={handleSelectStockImage}
      />
    </View>
  )
}
