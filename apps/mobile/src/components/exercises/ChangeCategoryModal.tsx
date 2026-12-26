import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Modal, KeyboardAvoidingView, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useMutation } from '@apollo/client'
import {
  CHANGE_EXERCISE_CATEGORY_MUTATION,
  CREATE_EXERCISE_CATEGORY_MUTATION,
  EXERCISES_QUERY,
  GROUP_QUERY,
} from '@/graphql'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface ChangeCategoryModalProps {
  visible: boolean
  onClose: () => void
  groupId: string
  exercise: any
  categories: any[]
}

export function ChangeCategoryModal({ visible, onClose, groupId, exercise, categories }: ChangeCategoryModalProps) {
  const { colors } = useTheme()
  const [catCreateMode, setCatCreateMode] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [createCategory] = useMutation(CREATE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })
  const [changingCategory, setChangingCategory] = useState(false)

  const [changeCategoryMutation] = useMutation(CHANGE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [
      { query: GROUP_QUERY, variables: { id: groupId } },
      { query: EXERCISES_QUERY, variables: { groupId } },
    ],
  })

  return (
    <Modal visible={visible} transparent animationType="slide">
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
                    if (!exercise?.categoryId) { onClose(); return }
                    setChangingCategory(true)
                    try {
                      await changeCategoryMutation({ variables: { id: exercise.id, categoryId: null } })
                      showSuccessToast('Categoría removida')
                      onClose()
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
                {categories.map((cat: any) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={async () => {
                      if (exercise?.categoryId === cat.id) { onClose(); return }
                      setChangingCategory(true)
                      try {
                        await changeCategoryMutation({ variables: { id: exercise.id, categoryId: cat.id } })
                        showSuccessToast(`Categoría cambiada a "${cat.name}"`)
                        onClose()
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

            <TouchableOpacity onPress={onClose} style={{ padding: 12, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
