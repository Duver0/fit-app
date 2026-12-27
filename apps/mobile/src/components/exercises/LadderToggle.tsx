import { Text, TouchableOpacity, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'

/** Elige entre reps normales y en escalera. */
export function LadderToggle({ ladder, onChange }: { ladder: boolean; onChange: (ladder: boolean) => void }) {
  const { colors } = useTheme()

  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.background, borderRadius: 26, padding: 4 }}>
      {[false, true].map((option) => {
        const selected = option === ladder
        return (
          <TouchableOpacity
            key={String(option)}
            onPress={() => onChange(option)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={{ flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.primary : 'transparent' }}
          >
            <Text style={{ color: selected ? colors.onColor : colors.text, fontSize: 15, fontWeight: '700' }}>
              {option ? 'Escalera ↗' : 'Normales'}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}
