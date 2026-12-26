import { useRef, useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { useTheme } from '../../src/theme/ThemeProvider'
import { useAuth } from '../../src/hooks/useAuth'
import { Input } from '../../src/components/ui/Input'
import { authErrorMessage } from '../../src/lib/authErrors'

export default function LoginScreen() {
  const { colors } = useTheme()
  const { login, isLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const passwordRef = useRef<TextInput>(null)

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña')
      return
    }
    try {
      setError('')
      await login(email.trim(), password)
      router.replace('/(app)/routine')
    } catch (e: any) {
      setError(authErrorMessage(e))
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 24 }}>
      <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 8 }}>
        Fit App
      </Text>
      <Text style={{ fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 32 }}>
        Tu progreso rankeado
      </Text>

      <Input
        label="Correo"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        blurOnSubmit={false}
        style={{ marginBottom: 16 }}
      />
      <Input
        ref={passwordRef}
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={handleLogin}
        style={{ marginBottom: 20 }}
      />

      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.errorText, fontSize: 15, marginBottom: 16 }}>{error}</Text>
      ) : null}

      <TouchableOpacity
        onPress={handleLogin}
        disabled={isLoading}
        accessibilityRole="button"
        style={{
          backgroundColor: colors.primary,
          borderRadius: 24,
          padding: 16,
          alignItems: 'center',
          opacity: isLoading ? 0.6 : 1,
        }}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.onColor} />
        ) : (
          <Text style={{ color: colors.onColor, fontSize: 16, fontWeight: '600' }}>
            Iniciar sesión
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/(auth)/register')} accessibilityRole="button" style={{ marginTop: 8, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '600' }}>
          Crear una cuenta
        </Text>
      </TouchableOpacity>

    </View>
  )
}
