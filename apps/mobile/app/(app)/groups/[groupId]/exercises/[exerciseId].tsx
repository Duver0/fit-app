import { useState, useEffect, useRef } from 'react'
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Modal, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams } from 'expo-router'
import { useTheme } from '@/theme/ThemeProvider'
import { useRanking } from '@/hooks/useRanking'
import { useAuth } from '@/hooks/useAuth'
import { useSmartBack } from '@/hooks/useSmartBack'
import { useQuery, useMutation } from '@apollo/client'
import { client } from '@/lib/apollo'
import { seedRankingFromCache, seedPerformanceFromCache, cacheRanking, cachePerformance } from '@/lib/exerciseCache'
import { GROUP_QUERY, EXERCISES_QUERY, DELETE_EXERCISE_MUTATION, UPDATE_EXERCISE_MUTATION, ENRICH_EXERCISE_MUTATION } from '@/graphql'
import { getImageUrl } from '@/lib/api'
import { ExerciseDbSearchModal } from '@/components/exercises/ExerciseDbSearchModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import UpsertMarkModal from '@/components/exercises/UpsertMarkModal'
import ImageWithFallback from '@/components/ui/ImageWithFallback'
import { CreateDisputeModal } from '@/components/disputes/CreateDisputeModal'
import { DisputesModal } from '@/components/disputes/DisputesModal'
import { ChangeCategoryModal } from '@/components/exercises/ChangeCategoryModal'
import { ExerciseDetailSkeleton } from '@/components/exercises/ExerciseDetailSkeleton'
import { RenameModal } from '@/components/ui/RenameModal'
import ScreenHeader from '@/components/ui/ScreenHeader'
import { Podium } from '@/components/ranking/Podium'
import { formatNumber } from '@/utils/format'
import { RankingRow } from '@/components/ranking/RankingRow'
import { LadderRanking } from '@/components/ranking/LadderRanking'
import { useImageViewer } from '@/components/ui/ImageViewer'
import { LadderToggle } from '@/components/exercises/LadderToggle'
import { MyLadderCard } from '@/components/ranking/MyLadderCard'
import { useMarkInputStore } from '@/stores/markInputStore'
import { RANKING_UNIT_LABELS, UNIT_LABELS } from '@/constants/units'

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
  const [ladderView, setLadderView] = useState(false)
  const [showDispute, setShowDispute] = useState<string | null>(null)
  const [disputeVotingPerformanceId, setDisputeVotingPerformanceId] = useState<string | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDbSearch, setShowDbSearch] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingExercise, setDeletingExercise] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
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

  const isOwner = currentUser?.id && (
    groupData?.group?.owner?.id === currentUser.id ||
    exercise?.createdBy?.id === currentUser.id
  )

  // --- Find current user's rank ---
  const myRankItem = ranking.find((r: any) => r.user?.id === currentUser?.id)
  const myRank = myRankItem?.rank ?? null

  const isOwnDisputedMark =
    ranking.find((r: any) => r.id === disputeVotingPerformanceId)?.user?.id === currentUser?.id

  // --- Top 3 data for Podium ---
  const top3 = ranking.filter((r: any) => r.rank <= 3)
  const podiumItems = top3.map((r: any) => ({
    rank: r.rank,
    name: r.user?.name || 'Usuario',
    value: r.value,
    avatarUrl: r.user?.avatarUrl,
    unitLabel: exercise ? RANKING_UNIT_LABELS[exercise.unit] || exercise.unit : undefined,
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
    setShowEditModal(true)
  }

  const handleSaveEdit = async (name: string) => {
    try {
      await updateExercise({ variables: { input: { id: exerciseId, name } } })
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

  const hasLadder = exercise?.unit === 'REPS' || exercise?.unit === 'REPS_AND_WEIGHT'
  const showLadder = hasLadder && ladderView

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
        data={showLadder ? [] : ranking}
        keyExtractor={(item: any) => item.id}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          <View>
            {/* --- HEADER: imagen, nombre, unidad, instrucciones --- */}
            <View style={{ padding: 16, alignItems: 'center' }}>
              <TouchableOpacity
                disabled={!exercise?.imageUrl}
                onPress={() => useImageViewer.getState().open({ uri: getImageUrl(exercise.imageUrl)!, title: exercise.name })}
                accessibilityRole="imagebutton"
                accessibilityLabel="Ver imagen en grande"
              >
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
              </TouchableOpacity>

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
              {showLadder ? (
                <MyLadderCard exerciseId={exId} onPress={() => { useMarkInputStore.getState().setLadderMode(exercise?.name || '', true); setShowUpsert(true) }} />
              ) : myPerformance?.value ? (
                <TouchableOpacity
                  onPress={() => setShowUpsert(true)}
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

            {hasLadder && (
              <View style={{ paddingHorizontal: 16, marginBottom: 14 }}>
                <LadderToggle ladder={ladderView} onChange={setLadderView} />
              </View>
            )}
            {showLadder && <LadderRanking exerciseId={exId} />}

            {/* --- TOP 3 DESTACADO (usando Podium) --- */}
            {!showLadder && top3.length > 0 && (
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
            {!showLadder && ranking.length > 0 && (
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
        ListEmptyComponent={showLadder ? null : (
          <View style={{ alignItems: 'center', paddingTop: 40, paddingHorizontal: 16 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 15 }}>
              No hay marcas registradas aún
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>
              ¡Registra tu primera marca para empezar a competir!
            </Text>
          </View>
        )}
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
        equipment={exercise?.equipment}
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
            return true
          } catch (e: any) {
            showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
            return false
          }
        }}
        unit={exercise?.unit || ''}
        exerciseName={exercise?.name || ''}
        exerciseId={exId}
        current={myPerformance}
        isSaving={isUpserting}
      />

      {/* --- Create Dispute Modal --- */}
      <CreateDisputeModal
        performanceId={showDispute}
        onClose={() => setShowDispute(null)}
        onCreate={createDispute}
      />

      {/* --- Dispute Voting Modal --- */}
      <DisputesModal
        performanceId={disputeVotingPerformanceId}
        isOwnMark={isOwnDisputedMark}
        currentUserId={currentUser?.id}
        onClose={() => setDisputeVotingPerformanceId(null)}
        onDispute={() => {
          setShowDispute(disputeVotingPerformanceId)
          setDisputeVotingPerformanceId(null)
        }}
      />

      {/* --- Edit Exercise Modal --- */}
      <RenameModal
        visible={showEditModal}
        title="Editar ejercicio"
        placeholder="Nombre del ejercicio"
        currentName={exercise?.name || ''}
        saving={updating}
        onSave={handleSaveEdit}
        onClose={() => setShowEditModal(false)}
      />

      {/* --- Change category modal --- */}
      <ChangeCategoryModal
        visible={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        groupId={groupId!}
        exercise={exercise}
        categories={groupData?.group?.categories || []}
      />

      <ExerciseDbSearchModal
        visible={showDbSearch}
        onClose={() => setShowDbSearch(false)}
        onSelect={handleSelectFromDb}
        onSelectImage={handleSelectStockImage}
      />
    </View>
  )
}
