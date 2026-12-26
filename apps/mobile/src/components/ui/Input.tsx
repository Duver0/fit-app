import { forwardRef, useState } from 'react'
import { Ionicons } from '@expo/vector-icons'
import {
  View,
  TextInput as RNTextInput,
  Text,
  TouchableOpacity,
  TextInputProps,
  ViewStyle,
  StyleSheet,
} from 'react-native'
import { useTheme } from '../../theme/ThemeProvider'

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string
  error?: string
  style?: ViewStyle
}

export const Input = forwardRef<RNTextInput, InputProps>(function Input(
  { label, error, style, secureTextEntry, ...textInputProps },
  ref,
) {
  const { colors } = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  // En las contraseñas se ofrece un botón para verlas al escribir.
  const [revealed, setRevealed] = useState(false)

  const borderColor = error
    ? colors.errorText
    : isFocused
    ? colors.primaryText
    : colors.border

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text
          style={[styles.label, { color: colors.text }]}
          accessibilityRole="text"
        >
          {label}
        </Text>
      )}
      <View>
      <RNTextInput
        ref={ref}
        {...textInputProps}
        secureTextEntry={secureTextEntry && !revealed}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor,
            color: colors.text,
          },
          secureTextEntry && { paddingRight: 52 },
        ]}
        placeholderTextColor={colors.textSecondary}
        onFocus={(e) => {
          setIsFocused(true)
          textInputProps.onFocus?.(e)
        }}
        onBlur={(e) => {
          setIsFocused(false)
          textInputProps.onBlur?.(e)
        }}
        accessibilityLabel={label || textInputProps.placeholder}
      />
      {secureTextEntry && (
        <TouchableOpacity
          onPress={() => setRevealed((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          style={styles.reveal}
        >
          <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
      </View>
      {error && (
        <Text
          style={[styles.error, { color: colors.errorText }]}
          accessibilityRole="alert"
        >
          {error}
        </Text>
      )}
    </View>
  )
})

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  reveal: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 48,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  error: {
    fontSize: 13,
    marginTop: 4,
  },
})
