import { useState } from 'react'
import { Text, TextInput, TouchableOpacity } from 'react-native'
import { useMutation } from '@apollo/client'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { CREATE_EXERCISE_CATEGORY_MUTATION, GROUP_QUERY } from '@/graphql'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface CreateCategoryModalProps {
  visible: boolean
  onClose: () => void
  groupId: string
}

export function CreateCategoryModal({ visible, onClose, groupId }: CreateCategoryModalProps) {
  const { colors } = useTheme()
  const [createCategory] = useMutation(CREATE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })
  const [name, setName] = useState('')

  const handleClose = () => {
    onClose()
    setName('')
  }

  const handleCreateCategory = async () => {
    if (!name.trim()) return
    try {
      await createCategory({ variables: { input: { groupId, name: name.trim() } } })
      handleClose()
      showSuccessToast('Categoría creada')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  return (
    <BottomSheetModal visible={visible} onClose={handleClose}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>Crear categoría</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Ej: Pecho, Espalda, Piernas"
        placeholderTextColor={colors.textSecondary}
        style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border, fontSize: 16 }}
      />
      <TouchableOpacity onPress={handleCreateCategory} disabled={!name.trim()} style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8, opacity: !name.trim() ? 0.6 : 1 }}>
        <Text style={{ color: colors.onColor, fontWeight: '600' }}>Crear categoría</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={handleClose} style={{ padding: 12, alignItems: 'center' }}>
        <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
      </TouchableOpacity>
    </BottomSheetModal>
  )
}
