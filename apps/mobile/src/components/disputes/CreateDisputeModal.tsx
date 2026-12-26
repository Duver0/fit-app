import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Modal } from 'react-native'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface CreateDisputeModalProps {
  /** Marca que se disputa; null = cerrado. */
  performanceId: string | null
  onClose: () => void
  onCreate: (performanceId: string, reason: string) => Promise<unknown>
}

export function CreateDisputeModal({ performanceId, onClose, onCreate }: CreateDisputeModalProps) {
  const { colors } = useTheme()
  const [reason, setReason] = useState('')

  const handleCreate = async () => {
    if (!performanceId || reason.trim().length < 10) return
    try {
      await onCreate(performanceId, reason.trim())
      onClose()
      showSuccessToast('Disputa enviada al grupo')
      setReason('')
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  return (
    <Modal visible={!!performanceId} transparent animationType="slide">
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
            Disputar marca
          </Text>
          <TextInput
            placeholder="¿Por qué no es válida? (mínimo 10 letras)"
            placeholderTextColor={colors.textSecondary}
            value={reason} onChangeText={setReason}
            multiline numberOfLines={3}
            style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border, minHeight: 80, textAlignVertical: 'top', fontSize: 16 }}
          />
          <TouchableOpacity onPress={handleCreate} disabled={reason.trim().length < 10}
            style={{ backgroundColor: colors.error, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8, opacity: reason.trim().length >= 10 ? 1 : 0.6 }}>
            <Text style={{ color: colors.onColor, fontWeight: '600' }}>Enviar disputa</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { onClose(); setReason('') }} style={{ padding: 12, alignItems: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
