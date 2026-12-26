import { View, Text, TextInput, TouchableOpacity, Modal, ActivityIndicator } from 'react-native'
import { DAY_LIST } from '@/utils/dayHelpers'
import { useTheme } from '@/theme/ThemeProvider'

interface DayNameModalProps {
  visible: boolean
  onClose: () => void
  dayOfWeek: number
  value: string
  onChange: (name: string) => void
  saving: boolean
  onSave: () => void
}

export function DayNameModal({ visible, onClose, dayOfWeek, value, onChange, saving, onSave }: DayNameModalProps) {
  const { colors } = useTheme()

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 32 }}>
        <View style={{
          backgroundColor: colors.surface,
          borderRadius: 20,
          padding: 24,
        }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 4 }}>
            Personalizar nombre
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 16 }}>
            Dale un nombre a este día (ej: "Pecho - Tríceps")
          </Text>

          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={DAY_LIST[dayOfWeek] || 'Día'}
            placeholderTextColor={colors.textSecondary}
            autoFocus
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

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={onClose}
              style={{
                flex: 1,
                borderRadius: 24,
                padding: 14,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '500' }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onSave}
              disabled={saving}
              style={{
                flex: 1,
                backgroundColor: colors.primary,
                borderRadius: 24,
                padding: 14,
                alignItems: 'center',
                opacity: saving ? 0.6 : 1,
              }}
            >
              {saving ? (
                <ActivityIndicator color="#1A1A1A" size="small" />
              ) : (
                <Text style={{ color: '#1A1A1A', fontWeight: '600' }}>Guardar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}
