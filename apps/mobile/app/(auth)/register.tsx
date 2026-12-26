import { useState } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../src/theme/ThemeProvider'
import { useAuth } from '../../src/hooks/useAuth'
import { Input } from '../../src/components/ui/Input'
import { authErrorMessage } from '../../src/lib/authErrors'
import { useSmartBack } from '../../src/hooks/useSmartBack'

export default function RegisterScreen() {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const { register, isLoading } = useAuth()
  const handleBack = useSmartBack('/(auth)/login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError('Escribe tu nombre, correo y contraseña')
      return
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres')
      return
    }
    try {
      setError('')
      await register(email.trim(), password, name.trim(), phone.trim() || undefined)
      router.replace('/(app)/routine')
    } catch (e: any) {
      setError(authErrorMessage(e))
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
      <View style={{ padding: 24, paddingTop: insets.top + 32 }}>
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.text, textAlign: 'center', marginBottom: 24 }}>
          Crear cuenta
        </Text>

        <Input label="Nombre" value={name} onChangeText={setName} autoComplete="name" style={{ marginBottom: 16 }} />
        <Input label="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email"
          keyboardType="email-address" style={{ marginBottom: 16 }} />
        <Input label="Celular (opcional)" value={phone} onChangeText={setPhone} autoComplete="tel"
          keyboardType="phone-pad" style={{ marginBottom: 16 }} />
        <Input label="Contraseña (mínimo 8 caracteres)" value={password} onChangeText={setPassword} secureTextEntry
          autoCapitalize="none" autoComplete="new-password" onSubmitEditing={handleRegister} style={{ marginBottom: 20 }} />

        {error ? (
          <Text accessibilityRole="alert" style={{ color: colors.errorText, fontSize: 15, marginBottom: 16 }}>{error}</Text>
        ) : null}

        <TouchableOpacity onPress={handleRegister} disabled={isLoading}
          style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', opacity: isLoading ? 0.6 : 1 }}>
          {isLoading ? <ActivityIndicator color={colors.onColor} /> :
            <Text style={{ color: colors.onColor, fontSize: 16, fontWeight: '600' }}>Crear cuenta</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleBack} accessibilityRole="button" style={{ marginTop: 8, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '600' }}>¿Ya tienes cuenta? Inicia sesión</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}
