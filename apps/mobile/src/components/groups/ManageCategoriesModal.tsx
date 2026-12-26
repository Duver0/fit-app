import { useState } from 'react'
import { View, Text, TouchableOpacity, Modal, KeyboardAvoidingView, Platform } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { useTheme } from '@/theme/ThemeProvider'

interface ManageCategoriesModalProps {
  visible: boolean
  onClose: () => void
  categories: any[]
  exercises: any[]
  canDelete: boolean
  onDelete: (categoryId: string) => void
  onCreate: () => void
}

export function ManageCategoriesModal({
  visible,
  onClose,
  categories,
  exercises,
  canDelete,
  onDelete,
  onCreate,
}: ManageCategoriesModalProps) {
  const { colors } = useTheme()
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null)

  return (
    <Modal visible={visible} transparent animationType="slide">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>Categorías</Text>
              <TouchableOpacity onPress={onCreate}>
                <Ionicons name="add-circle" size={28} color={colors.primaryText} />
              </TouchableOpacity>
            </View>

            {categories.length === 0 ? (
              <View style={{ padding: 24, alignItems: 'center' }}>
                <Text style={{ color: colors.textSecondary, textAlign: 'center', marginBottom: 8 }}>No hay categorías aún</Text>
                <Text style={{ color: colors.textSecondary, textAlign: 'center', fontSize: 13 }}>Crea categorías como "Pecho", "Espalda", "Piernas" para organizar los ejercicios</Text>
              </View>
            ) : (
              categories.map((cat: any) => {
                const catExCount = exercises.filter((e: any) => e.categoryId === cat.id).length
                return (
                  <View key={cat.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                    <Ionicons name="folder" size={20} color={colors.primaryText} style={{ marginRight: 12 }} />
                    <Text style={{ flex: 1, color: colors.text, fontSize: 15 }}>{cat.name}</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12, marginRight: 12 }}>{catExCount} ej.</Text>
                    {canDelete && (
                      <TouchableOpacity onPress={() => setToDelete(cat)} accessibilityRole="button" accessibilityLabel={`Eliminar categoría ${cat.name}`} style={{ padding: 4 }}>
                        <Ionicons name="trash-outline" size={20} color={colors.errorText} />
                      </TouchableOpacity>
                    )}
                  </View>
                )
              })
            )}

            <TouchableOpacity onPress={onClose} style={{ padding: 12, alignItems: 'center', marginTop: 8 }}>
              <Text style={{ color: colors.textSecondary }}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={!!toDelete}
        title="Eliminar categoría"
        message={`Se eliminará "${toDelete?.name ?? ''}". Sus ejercicios se conservan y quedan sin categoría.`}
        confirmLabel="Eliminar"
        confirmDestructive
        onConfirm={() => {
          if (toDelete) onDelete(toDelete.id)
          setToDelete(null)
        }}
        onCancel={() => setToDelete(null)}
      />
    </Modal>
  )
}
