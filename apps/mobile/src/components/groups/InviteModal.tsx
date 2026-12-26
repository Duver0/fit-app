import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Modal, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLazyQuery, useMutation } from '@apollo/client'
import ImageWithFallback from '@/components/ui/ImageWithFallback'
import { getImageUrl } from '@/lib/api'
import { GROUP_QUERY, INVITE_TO_GROUP_MUTATION, SEARCH_USERS_QUERY } from '@/graphql'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface InviteModalProps {
  visible: boolean
  onClose: () => void
  groupId: string
}

/** Busca una persona por nombre, correo o teléfono y la invita al grupo. */
export function InviteModal({ visible, onClose, groupId }: InviteModalProps) {
  const { colors } = useTheme()
  const [inviteMutation, { loading: inviting }] = useMutation(INVITE_TO_GROUP_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState<any | null>(null)
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null)

  const [searchUsers] = useLazyQuery(SEARCH_USERS_QUERY)

  const handleClose = () => {
    onClose()
    setQuery('')
    setSearchResults([])
    setSelectedUser(null)
  }

  const handleInvite = async () => {
    const identifier = selectedUser?.email || query.trim()
    if (!identifier) return
    try {
      const result = await inviteMutation({ variables: { groupId, inviteeIdentifier: identifier } })
      if (result.errors?.[0]) {
        showErrorToast(result.errors[0].message)
        return
      }
      showSuccessToast(selectedUser
        ? `Invitación enviada a ${selectedUser.name}`
        : `Invitación enviada a ${identifier}`,
      )
      handleClose()
    } catch (e: any) {
      const msg = e?.graphQLErrors?.[0]?.message || e?.message || 'Error al invitar'
      showErrorToast(msg)
    }
  }

  const handleSearch = (text: string) => {
    setQuery(text)
    setSelectedUser(null)
    if (searchTimeout) clearTimeout(searchTimeout)
    if (text.trim().length < 2) {
      setSearchResults([])
      return
    }
    const timeout = setTimeout(async () => {
      try {
        const { data } = await searchUsers({ variables: { query: text.trim() } })
        setSearchResults(data?.searchUsers || [])
      } catch {
        setSearchResults([])
      }
    }, 300)
    setSearchTimeout(timeout)
  }

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>Invitar miembro</Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Instruction */}
          <View style={{
            backgroundColor: colors.background, borderRadius: 12, padding: 14, marginBottom: 16,
            borderWidth: 1, borderColor: colors.border, borderLeftWidth: 3, borderLeftColor: colors.primary,
          }}>
            <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18 }}>
              Busca por <Text style={{ fontWeight: '600', color: colors.text }}>nombre, correo o teléfono</Text>.
              Si está registrada en la app, recibirá una invitación.
            </Text>
          </View>

          {selectedUser ? (
            <View style={{
              backgroundColor: colors.background, borderRadius: 12, padding: 14, marginBottom: 16,
              borderWidth: 1, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 12,
            }}>
              <ImageWithFallback
                source={{ uri: getImageUrl(selectedUser.avatarUrl) }}
                style={{ width: 36, height: 36, borderRadius: 18 }}
                fallback={
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ fontWeight: 'bold', color: colors.onColor }}>{selectedUser.name.charAt(0)}</Text>
                  </View>
                }
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{selectedUser.name}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{selectedUser.email}</Text>
              </View>
              <TouchableOpacity onPress={() => { setSelectedUser(null); setQuery(''); setSearchResults([]) }}>
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : (
            <TextInput
              placeholder="Nombre, correo o teléfono…"
              placeholderTextColor={colors.textSecondary}
              value={query} onChangeText={handleSearch}
              autoCapitalize="none" autoCorrect={false}
              style={{
                backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 8,
                borderWidth: 1, borderColor: colors.border, fontSize: 16,
              }}
            />
          )}

          {/* Search results dropdown */}
          {searchResults.length > 0 && !selectedUser && (
            <View style={{
              backgroundColor: colors.background, borderRadius: 12, marginBottom: 16, maxHeight: 200,
              borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
            }}>
                {searchResults.map((u: any) => (
                  <TouchableOpacity
                    key={u.id}
                    onPress={() => setSelectedUser(u)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}
                  >
                    <ImageWithFallback
                      source={{ uri: getImageUrl(u.avatarUrl) }}
                      style={{ width: 36, height: 36, borderRadius: 18 }}
                      fallback={
                        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center' }}>
                          <Text style={{ fontWeight: 'bold', color: colors.onColor }}>{u.name.charAt(0)}</Text>
                        </View>
                      }
                    />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '500' }}>{u.name}</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{u.email}</Text>
                  </View>
                  <Ionicons name="add-circle" size={22} color={colors.primaryText} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            onPress={handleInvite}
            disabled={(!query.trim() && !selectedUser) || inviting}
            style={{
              backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8,
              opacity: ((!query.trim() && !selectedUser) || inviting) ? 0.6 : 1,
            }}
          >
            {inviting ? (
              <ActivityIndicator color={colors.onColor} />
            ) : (
              <Text style={{ color: colors.onColor, fontWeight: '600' }}>
                {selectedUser ? `Invitar a ${selectedUser.name}` : 'Enviar invitación'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleClose} style={{ padding: 12, alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
