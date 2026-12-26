import { useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { useSmartBack } from '../../../src/hooks/useSmartBack'
import { useTheme } from '../../../src/theme/ThemeProvider'
import { useGroups } from '../../../src/hooks/useGroups'
import { Input } from '../../../src/components/ui/Input'
import ScreenHeader from '../../../src/components/ui/ScreenHeader'

export default function CreateGroupScreen() {
  const { colors } = useTheme()
  const { createGroup, isCreating } = useGroups()
  const handleBack = useSmartBack('/(app)/groups')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('El nombre del grupo es obligatorio')
      return
    }
    try {
      setError('')
      await createGroup(name.trim(), description.trim() || undefined)
      handleBack()
    } catch (e: any) {
      setError(e.message || 'Error al crear grupo')
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Crear grupo" />

      <View style={{ padding: 24 }}>
        {error ? <Text style={{ color: colors.errorText, marginBottom: 12 }}>{error}</Text> : null}

        <Input label="Nombre del grupo" value={name} onChangeText={setName} placeholder="Ej: Gym Centro" style={{ marginBottom: 16 }} />
        <Input label="Descripción (opcional)" value={description} onChangeText={setDescription} style={{ marginBottom: 24 }} />

        <TouchableOpacity onPress={handleCreate} disabled={isCreating}
          style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', opacity: isCreating ? 0.6 : 1 }}>
          <Text style={{ color: colors.onColor, fontSize: 16, fontWeight: '600' }}>Crear grupo</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
