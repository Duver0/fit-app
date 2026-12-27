import { View, Text, TouchableOpacity, Modal, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeProvider'

interface GroupMenuProps {
  visible: boolean
  onClose: () => void
  isOwner: boolean
  onEdit: () => void
  onChangeImage: () => void
  onCategories: () => void
  onDelete: () => void
  onLeave: () => void
}

export function GroupMenu({ visible, onClose, isOwner, onEdit, onChangeImage, onCategories, onDelete, onLeave }: GroupMenuProps) {
  const { colors } = useTheme()

  return (
    <Modal visible={visible} transparent animationType="none">
      <Pressable style={{ flex: 1 }} onPress={onClose}>
        <View style={{ flex: 1 }}>
          <View style={{
            position: 'absolute', top: 56, right: 16, backgroundColor: colors.surface,
            borderRadius: 12, borderWidth: 1, borderColor: colors.border, minWidth: 200,
            shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8,
          }}>
            {isOwner && (
              <TouchableOpacity onPress={onEdit} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Ionicons name="pencil-outline" size={18} color={colors.text} />
                <Text style={{ color: colors.text, fontSize: 14 }}>Editar nombre</Text>
              </TouchableOpacity>
            )}
            {isOwner && (
              <TouchableOpacity onPress={onChangeImage} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Ionicons name="image-outline" size={18} color={colors.text} />
                <Text style={{ color: colors.text, fontSize: 14 }}>Cambiar imagen</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onCategories} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <Ionicons name="folder-outline" size={18} color={colors.text} />
              <Text style={{ color: colors.text, fontSize: 14 }}>Categorías</Text>
            </TouchableOpacity>
            {isOwner && (
              <TouchableOpacity onPress={onDelete} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
                <Ionicons name="trash-outline" size={18} color={colors.errorText} />
                <Text style={{ color: colors.errorText, fontSize: 14 }}>Eliminar grupo</Text>
              </TouchableOpacity>
            )}
            {/* Quien lo creó no puede salir: solo eliminarlo */}
            {!isOwner && (
              <TouchableOpacity onPress={onLeave} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
                <Ionicons name="exit-outline" size={18} color={colors.errorText} />
                <Text style={{ color: colors.errorText, fontSize: 14 }}>Salir del grupo</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Pressable>
    </Modal>
  )
}
