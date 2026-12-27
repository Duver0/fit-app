import { Text, TextInput, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'

interface BigNumberInputProps {
  value: string
  onChange: (value: string) => void
  unit: string
  decimal?: boolean
  accessibilityLabel: string
}

/** Número protagonista de la ventana. Se puede tocar para escribirlo. */
export function BigNumberInput({ value, onChange, unit, decimal = false, accessibilityLabel }: BigNumberInputProps) {
  const { colors } = useTheme()

  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="0"
        placeholderTextColor={colors.textSecondary}
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        maxLength={7}
        selectTextOnFocus
        accessibilityLabel={accessibilityLabel}
        style={{
          color: colors.text,
          fontSize: 64,
          lineHeight: 76,
          fontWeight: '800',
          fontVariant: ['tabular-nums'],
          textAlign: 'right',
          padding: 0,
          width: Math.max(value.length, 1) * 40 + 4,
          maxWidth: 260,
          // @ts-ignore — outlineStyle soportado por RN Web
          outlineStyle: 'none',
        }}
      />
      <Text style={{ color: colors.textSecondary, fontSize: 20, marginLeft: 8 }}>{unit}</Text>
    </View>
  )
}
