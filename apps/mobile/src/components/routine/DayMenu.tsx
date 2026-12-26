import { View, Text, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { useTheme } from '@/theme/ThemeProvider'

interface DayMenuProps {
  visible: boolean
  onClose: () => void
  /** Mover y eliminar solo tienen sentido si el día tiene ejercicios. */
  hasExercises: boolean
  onAdd: () => void
  onMove: () => void
  onDelete: () => void
}

export function DayMenu({ visible, onClose, hasExercises, onAdd, onMove, onDelete }: DayMenuProps) {
  const { colors } = useTheme()

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      maxHeightPercent={50}
      avoidKeyboard={false}
      scrollable={false}
    >
      <View style={{ gap: 4 }}>
        {/* Agregar ejercicio */}
        <TouchableOpacity
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Agregar ejercicio"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            padding: 16,
          }}
        >
          <Ionicons name="add-circle-outline" size={22} color={colors.primaryText} />
          <Text style={{ color: colors.text, fontSize: 16 }}>Agregar ejercicio</Text>
        </TouchableOpacity>
        <View style={{ borderBottomWidth: 1, borderColor: colors.border }} />

        {/* Mover día - solo si hay ejercicios */}
        {hasExercises && (
          <>
            <TouchableOpacity
              onPress={onMove}
              accessibilityRole="button"
              accessibilityLabel="Mover día a otro día"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 16,
              }}
            >
              <Ionicons name="swap-horizontal" size={22} color={colors.text} />
              <Text style={{ color: colors.text, fontSize: 16 }}>Mover día</Text>
            </TouchableOpacity>
            <View style={{ borderBottomWidth: 1, borderColor: colors.border }} />
          </>
        )}

        {/* Eliminar día - solo si hay ejercicios */}
        {hasExercises && (
          <TouchableOpacity
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel="Eliminar día"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 16,
            }}
          >
            <Ionicons name="trash-outline" size={22} color={colors.errorText} />
            <Text style={{ color: colors.errorText, fontSize: 16 }}>Eliminar día</Text>
          </TouchableOpacity>
        )}
      </View>
    </BottomSheetModal>
  )
}
