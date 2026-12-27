import { Text, TouchableOpacity, useWindowDimensions, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ExerciseDemo } from '@/components/timer/ExerciseDemo'
import { useTheme } from '@/theme/ThemeProvider'
import type { PlanItem } from '@/utils/corePlan'

interface ProposedExerciseProps {
  item: PlanItem
  /** Todavía no empieza: se anuncia mientras corre el intervalo o el descanso. */
  upcoming?: boolean
  /** Sin esta función no se ofrece cambiarlo (p. ej. a mitad de los dos lados). */
  onSwap?: () => void
}

/** Ejercicio que toca (o que viene): nombre, lado, movimiento e indicación. */
export function ProposedExercise({ item, upcoming = false, onSwap }: ProposedExerciseProps) {
  const { colors } = useTheme()
  const { height } = useWindowDimensions()
  const { exercise, side } = item

  return (
    <View style={{ alignItems: 'center' }}>
      {upcoming && (
        <Text style={{ color: colors.textSecondary, fontSize: 15, fontWeight: '600' }}>Sigue</Text>
      )}
      <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', textAlign: 'center' }}>
        {exercise.name}
      </Text>
      {side && (
        <View style={{ backgroundColor: colors.accent, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 5, marginTop: 8 }}>
          <Text style={{ color: colors.onColor, fontSize: 17, fontWeight: '800' }}>LADO {side.toUpperCase()}</Text>
        </View>
      )}
      <ExerciseDemo exercise={exercise} height={height < 740 ? 130 : 190} />
      <Text style={{ color: colors.text, fontSize: exercise.photo ? 15 : 20, lineHeight: exercise.photo ? 21 : 28, textAlign: 'center', marginTop: exercise.photo ? 10 : 16 }}>
        {exercise.cue}
      </Text>
      {onSwap && (
        <TouchableOpacity
          onPress={onSwap}
          accessibilityRole="button"
          accessibilityLabel={`Cambiar ${exercise.name} por otro`}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 }}
        >
          <Ionicons name="refresh" size={18} color={colors.primaryText} />
          <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '600' }}>Cambiar ejercicio</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}
