import { View, Text, TouchableOpacity, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { DAY_LIST } from '@/utils/dayHelpers'
import { useTheme } from '@/theme/ThemeProvider'

interface MoveDayModalProps {
  visible: boolean
  onClose: () => void
  dayOfWeek: number
  dayName: string
  onSelect: (dayOfWeek: number) => void
}

export function MoveDayModal({ visible, onClose, dayOfWeek, dayName, onSelect }: MoveDayModalProps) {
  const { colors } = useTheme()

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View style={{
          backgroundColor: colors.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          padding: 24,
        }}>
          {/* Header */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>
              Mover rutina a otro día
            </Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>
            Mover todos los ejercicios de {dayName} a:
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {DAY_LIST.map((name, index) => {
              const isCurrent = index === dayOfWeek
              return (
                <TouchableOpacity
                  key={index}
                  onPress={() => onSelect(index)}
                  disabled={isCurrent}
                  style={{
                    width: '47%',
                    paddingVertical: 12,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                    opacity: isCurrent ? 0.4 : 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: colors.text, fontWeight: '500', fontSize: 14 }}>
                    {name}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      </View>
    </Modal>
  )
}
