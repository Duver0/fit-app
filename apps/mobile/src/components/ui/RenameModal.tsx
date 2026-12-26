import { useState, useEffect } from 'react'
import { View, Text, TextInput, TouchableOpacity, Modal } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'

interface RenameModalProps {
  visible: boolean
  title: string
  placeholder: string
  currentName: string
  saving: boolean
  onSave: (name: string) => void
  onClose: () => void
}

export function RenameModal({ visible, title, placeholder, currentName, saving, onSave, onClose }: RenameModalProps) {
  const { colors } = useTheme()
  const [name, setName] = useState(currentName)

  // Parte del nombre actual cada vez que se abre.
  useEffect(() => {
    if (visible) setName(currentName)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
            {title}
          </Text>
          <TextInput
            placeholder={placeholder}
            placeholderTextColor={colors.textSecondary}
            value={name}
            onChangeText={setName}
            style={{
              backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 16,
              borderWidth: 1, borderColor: colors.border, fontSize: 16,
            }}
          />
          <TouchableOpacity
            onPress={() => onSave(name.trim())}
            disabled={saving || !name.trim()}
            style={{
              backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8,
              opacity: (saving || !name.trim()) ? 0.6 : 1,
            }}
          >
            <Text style={{ color: colors.onColor, fontWeight: '600' }}>
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={{ padding: 12, alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
