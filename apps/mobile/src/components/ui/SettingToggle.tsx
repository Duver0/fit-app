import { Text, TouchableOpacity, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'

interface SettingToggleProps {
  label: string
  hint?: string
  value: boolean
  onToggle: () => void
}

/** Fila de ajustes con interruptor. */
export function SettingToggle({ label, hint, value, onToggle }: SettingToggleProps) {
  const { colors } = useTheme()

  return (
    <TouchableOpacity
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={{ color: colors.text, fontSize: 16 }}>{label}</Text>
        {hint && <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>{hint}</Text>}
      </View>
      <View
        style={{
          width: 44,
          height: 24,
          borderRadius: 12,
          backgroundColor: value ? colors.primary : colors.border,
          justifyContent: 'center',
          paddingHorizontal: 2,
        }}
      >
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: colors.surface,
            alignSelf: value ? 'flex-end' : 'flex-start',
          }}
        />
      </View>
    </TouchableOpacity>
  )
}
