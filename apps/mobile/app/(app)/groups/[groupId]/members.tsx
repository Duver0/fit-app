import { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation } from '@apollo/client'
import { useTheme } from '@/theme/ThemeProvider'
import { useAuthStore } from '@/stores/authStore'
import { GROUP_QUERY, REMOVE_MEMBER_MUTATION } from '@/graphql'
import { getImageUrl } from '@/lib/api'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import { InviteModal } from '@/components/groups/InviteModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import ScreenHeader from '@/components/ui/ScreenHeader'
import ImageWithFallback from '@/components/ui/ImageWithFallback'

export default function MembersScreen() {
  const { colors } = useTheme()
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const currentUser = useAuthStore(state => state.user)
  const { data } = useQuery(GROUP_QUERY, { variables: { id: groupId } })
  const [removeMemberMutation, { loading: removing }] = useMutation(REMOVE_MEMBER_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })

  const [showInvite, setShowInvite] = useState(false)
  const [toRemove, setToRemove] = useState<{ id: string; name: string } | null>(null)
  const group = data?.group
  const isOwner = currentUser?.id && group?.owner?.id === currentUser.id

  const handleRemoveMember = async () => {
    if (!toRemove) return
    const { id, name } = toRemove
    setToRemove(null)
    try {
      await removeMemberMutation({ variables: { groupId, userId: id } })
      showSuccessToast(`${name} fue eliminado del grupo`)
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e?.message || 'Error al eliminar integrante')
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Integrantes"
        fallbackHref={`/(app)/groups/${groupId}`}
        rightAction={
          <TouchableOpacity onPress={() => setShowInvite(true)} style={{ backgroundColor: colors.primary, borderRadius: 24, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ color: colors.onColor, fontWeight: '600' }}>Invitar</Text>
          </TouchableOpacity>
        }
      />

      <FlatList
        data={group?.members || []}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }: any) => (
          <View style={{
            backgroundColor: colors.surface, borderRadius: 12, padding: 12, marginBottom: 8,
            flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border,
          }}>
            <ImageWithFallback
              source={{ uri: getImageUrl(item.user.avatarUrl) }}
              style={{ width: 40, height: 40, borderRadius: 20, marginRight: 12 }}
              fallback={
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.onColor }}>{item.user.name.charAt(0)}</Text>
                </View>
              }
            />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '500' }}>{item.user.name}</Text>
            </View>
            {item.role === 'OWNER' ? (
              <View style={{ backgroundColor: colors.warning + '40', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 }}>
                <Text style={{ color: colors.text, fontSize: 12 }}>Dueño</Text>
              </View>
            ) : isOwner ? (
              <TouchableOpacity
                onPress={() => setToRemove(item.user)}
                disabled={removing}
                accessibilityRole="button"
                accessibilityLabel={`Eliminar a ${item.user.name}`}
                style={{ paddingHorizontal: 8, minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={{ color: colors.errorText, fontSize: 14, fontWeight: '500' }}>Eliminar</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      />

      <ConfirmModal
        visible={!!toRemove}
        title="Eliminar integrante"
        message={`¿Quieres sacar a ${toRemove?.name ?? ''} del grupo? Podrás volver a invitarle.`}
        confirmLabel="Eliminar"
        confirmDestructive
        onConfirm={handleRemoveMember}
        onCancel={() => setToRemove(null)}
      />

      <InviteModal visible={showInvite} onClose={() => setShowInvite(false)} groupId={groupId!} />
    </View>
  )
}
