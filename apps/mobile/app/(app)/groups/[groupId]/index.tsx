import { useState, useMemo } from 'react'
import { View, Text, FlatList, TouchableOpacity, RefreshControl, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation } from '@apollo/client'
import { useTheme } from '@/theme/ThemeProvider'
import { useAuthStore } from '@/stores/authStore'
import { EXERCISES_QUERY, GROUP_QUERY, MY_GROUPS_QUERY, UPDATE_GROUP_MUTATION, DELETE_GROUP_MUTATION, LEAVE_GROUP_MUTATION, DELETE_EXERCISE_CATEGORY_MUTATION } from '@/graphql'
import { getImageUrl } from '@/lib/api'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import { CreateExerciseModal } from '@/components/exercises/CreateExerciseModal'
import { ExerciseRow } from '@/components/exercises/ExerciseRow'
import { CategoryCard } from '@/components/groups/CategoryCard'
import { CreateCategoryModal } from '@/components/groups/CreateCategoryModal'
import { GroupMenu } from '@/components/groups/GroupMenu'
import { InviteModal } from '@/components/groups/InviteModal'
import { ManageCategoriesModal } from '@/components/groups/ManageCategoriesModal'
import { RenameModal } from '@/components/ui/RenameModal'
import ScreenHeader from '@/components/ui/ScreenHeader'
import ConfirmModal from '@/components/ui/ConfirmModal'
import AvatarPickerModal from '@/components/ui/AvatarPickerModal'
import ImageWithFallback from '@/components/ui/ImageWithFallback'

const CATEGORY_CARD_GAP = 12

export default function GroupDashboardScreen() {
  const { colors } = useTheme()
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const currentUser = useAuthStore(state => state.user)
  const { width: screenWidth } = useWindowDimensions()

  // --- Queries ---
  const { data: exercisesData, loading, refetch } = useQuery(EXERCISES_QUERY, {
    variables: { groupId },
  })
  const { data: groupData } = useQuery(GROUP_QUERY, { variables: { id: groupId } })

  // --- Mutations ---
  const [updateGroup, { loading: updating }] = useMutation(UPDATE_GROUP_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })
  const [deleteGroupMutation] = useMutation(DELETE_GROUP_MUTATION, {
    refetchQueries: [{ query: MY_GROUPS_QUERY }],
  })
  const [leaveGroupMutation] = useMutation(LEAVE_GROUP_MUTATION, {
    refetchQueries: [{ query: MY_GROUPS_QUERY }, 'MyExercisesForRoutine', 'MyRoutineDays', 'RoutineDay'],
    onError: (e) => showErrorToast(e.message),
  })
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)
  const handleLeaveGroup = async () => {
    setShowLeaveConfirm(false)
    const { data } = await leaveGroupMutation({ variables: { groupId } })
    if (!data?.leaveGroup) return
    showSuccessToast('Saliste del grupo')
    router.replace('/(app)/groups')
  }
  const [deleteCategory] = useMutation(DELETE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }, { query: EXERCISES_QUERY, variables: { groupId } }],
  })

  // --- State ---
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [avatarPickerVisible, setAvatarPickerVisible] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showCatModal, setShowCatModal] = useState(false)
  const [showCatCreateModal, setShowCatCreateModal] = useState(false)

  const exercises: any[] = exercisesData?.exercises || []
  const group = groupData?.group
  const isOwner = currentUser?.id && group?.owner?.id === currentUser.id
  const categories: any[] = group?.categories || []

  const uncategorizedExercises = useMemo(
    () => exercises.filter((e: any) => !e.categoryId),
    [exercises],
  )

  // Columnas según el ancho real de la lista (en computador, la barra de
  // desplazamiento resta ancho y antes la segunda tarjeta caía a otra fila).
  const [listWidth, setListWidth] = useState(screenWidth)
  const columns = listWidth >= 1000 ? 4 : listWidth >= 650 ? 3 : 2
  const cardSize = Math.floor((listWidth - 16 * 2 - CATEGORY_CARD_GAP * (columns - 1)) / columns)

  // --- Menu handlers ---
  const handleEditGroup = () => {
    setShowMenu(false)
    setShowEditModal(true)
  }

  const handleSaveEdit = async (name: string) => {
    try {
      await updateGroup({ variables: { id: groupId, input: { name } } })
      setShowEditModal(false)
      showSuccessToast('Nombre del grupo actualizado')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  const handleChangeImage = () => {
    setShowMenu(false)
    setAvatarPickerVisible(true)
  }

  const handleAvatarSelected = async (url: string) => {
    setAvatarPickerVisible(false)
    try {
      await updateGroup({ variables: { id: groupId, input: { avatarUrl: url } } })
      showSuccessToast('Imagen del grupo actualizada')
    } catch (e: any) {
      showErrorToast(e?.message || 'Error al actualizar la imagen')
    }
  }

  const handleDeleteGroup = async () => {
    setShowDeleteConfirm(false)
    try {
      await deleteGroupMutation({ variables: { id: groupId } })
      showSuccessToast('Grupo eliminado')
      router.replace('/(app)/groups')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  // --- Category management ---
  const handleDeleteCategory = async (catId: string) => {
    try {
      await deleteCategory({ variables: { id: catId } })
      showSuccessToast('Categoría eliminada')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title={group?.name || 'Ejercicios'}
        fallbackHref={'/(app)/groups'}
        rightAction={
          <TouchableOpacity onPress={() => setShowMenu(!showMenu)} accessibilityRole="button" accessibilityLabel="Opciones del grupo" style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="ellipsis-vertical" size={24} color={colors.text} />
          </TouchableOpacity>
        }
      />

      {/* Dropdown menu */}
      <GroupMenu
        visible={showMenu}
        onClose={() => setShowMenu(false)}
        onLeave={() => { setShowMenu(false); setShowLeaveConfirm(true) }}
        isOwner={!!isOwner}
        onEdit={handleEditGroup}
        onChangeImage={handleChangeImage}
        onCategories={() => { setShowMenu(false); setShowCatModal(true) }}
        onDelete={() => { setShowMenu(false); setShowDeleteConfirm(true) }}
      />

      <FlatList
        data={uncategorizedExercises}
        keyExtractor={(item: any) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            {/* Group header */}
            <View style={{ alignItems: 'center', paddingTop: 4, paddingBottom: 8 }}>
              <ImageWithFallback
                source={{ uri: getImageUrl(group?.avatarUrl) }}
                style={{ width: 72, height: 72, borderRadius: 36, marginBottom: 8 }}
                resizeMode="cover"
                fallback={
                  <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.onColor }}>
                      {group?.name?.charAt(0)?.toUpperCase() || '?'}
                    </Text>
                  </View>
                }
              />
              {group?.description ? (
                <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginBottom: 8, paddingHorizontal: 24 }}>
                  {group.description}
                </Text>
              ) : null}
            </View>

            {/* Acciones del grupo */}
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}>
              <TouchableOpacity
                onPress={() => router.push(`/(app)/groups/${groupId}/members`)}
                accessibilityRole="button"
                style={{
                  flex: 1, minHeight: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                  backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
                }}
              >
                <Ionicons name="people-outline" size={20} color={colors.text} />
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>
                  Integrantes{group?.memberCount ? ` (${group.memberCount})` : ''}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowInviteModal(true)}
                accessibilityRole="button"
                style={{
                  flex: 1, minHeight: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                  backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
                }}
              >
                <Ionicons name="person-add-outline" size={18} color={colors.text} />
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>Invitar</Text>
              </TouchableOpacity>
            </View>

            {/* Ejercicios */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 10 }}>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }}>
                Ejercicios ({exercises.length})
              </Text>
              <TouchableOpacity
                onPress={() => setShowCreateModal(true)}
                accessibilityRole="button"
                accessibilityLabel="Crear ejercicio"
                style={{ minHeight: 44, borderRadius: 24, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary }}
              >
                <Ionicons name="add" size={20} color={colors.onColor} />
                <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 15 }}>Crear</Text>
              </TouchableOpacity>
            </View>

            {/* Categories grid */}
            {categories.length > 0 && (
              <View
                onLayout={(e) => setListWidth(e.nativeEvent.layout.width)}
                style={{ paddingHorizontal: 16, paddingBottom: 8 }}
              >
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: CATEGORY_CARD_GAP }}>
                  {categories.map((cat: any) => (
                    <CategoryCard
                      key={cat.id}
                      groupId={groupId!}
                      category={cat}
                      exercises={exercises.filter((e: any) => e.categoryId === cat.id)}
                      size={cardSize}
                    />
                  ))}
                </View>
              </View>
            )}

            {/* Solo si hay ejercicios sueltos además de las categorías */}
            {uncategorizedExercises.length > 0 && categories.length > 0 && (
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
                Sin categoría ({uncategorizedExercises.length})
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          !loading && exercises.length === 0 ? (
            <Text style={{ color: colors.textSecondary, textAlign: 'center', fontSize: 15, paddingHorizontal: 32, paddingTop: 16 }}>
              Aún no hay ejercicios. Crea el primero para empezar a competir.
            </Text>
          ) : null
        }
        renderItem={({ item }: { item: any }) => <ExerciseRow groupId={groupId!} exercise={item} />}
      />

      <InviteModal visible={showInviteModal} onClose={() => setShowInviteModal(false)} groupId={groupId!} />

      {/* Create exercise modal */}
      <CreateExerciseModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        groupId={groupId!}
        categories={categories}
      />

      <RenameModal
        visible={showEditModal}
        title="Editar grupo"
        placeholder="Nombre del grupo"
        currentName={group?.name || ''}
        saving={updating}
        onSave={handleSaveEdit}
        onClose={() => setShowEditModal(false)}
      />

      <ManageCategoriesModal
        visible={showCatModal}
        onClose={() => setShowCatModal(false)}
        categories={categories}
        exercises={exercises}
        canDelete={!!isOwner}
        onDelete={handleDeleteCategory}
        // Se espera a que cierre esta ventana antes de abrir la otra.
        onCreate={() => { setShowCatModal(false); setTimeout(() => setShowCatCreateModal(true), 300) }}
      />

      <CreateCategoryModal
        visible={showCatCreateModal}
        onClose={() => setShowCatCreateModal(false)}
        groupId={groupId!}
      />

      <ConfirmModal
        visible={showLeaveConfirm}
        title="Salir del grupo"
        message={`Dejarás de ver "${group?.name ?? ''}". Sus ejercicios que tengas en la rutina quedan como tuyos, con tu marca. Para volver necesitas una invitación.`}
        confirmLabel="Salir"
        confirmDestructive
        onCancel={() => setShowLeaveConfirm(false)}
        onConfirm={handleLeaveGroup}
      />
      <ConfirmModal
        visible={showDeleteConfirm}
        title="Eliminar grupo"
        message={`Se eliminará "${group?.name ?? ''}" con todos sus ejercicios y marcas, para todos los integrantes. No se puede deshacer.`}
        confirmLabel="Eliminar"
        confirmDestructive
        onConfirm={handleDeleteGroup}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      <AvatarPickerModal
        visible={avatarPickerVisible}
        context="group"
        onSelect={handleAvatarSelected}
        onCancel={() => setAvatarPickerVisible(false)}
      />
    </View>
  )
}
