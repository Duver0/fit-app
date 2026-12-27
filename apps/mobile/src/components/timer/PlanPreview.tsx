import { Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'
import { ExerciseIllustration } from '@/components/timer/illustration/ExerciseIllustration'
import { ILLUSTRATIONS } from '@/components/timer/illustration/poses'
import { corePhotos, FOCUS_LABELS } from '@/constants/coreExercises'
import { useTheme } from '@/theme/ThemeProvider'
import type { PlanItem } from '@/utils/corePlan'

interface PlanPreviewProps {
  plan: PlanItem[]
  /** Proponer una lista completamente nueva. */
  onShuffle: () => void
  /** Cambiar solo el ejercicio de esa posición. */
  onSwap: (index: number) => void
}

/** Lista de ejercicios propuestos antes de empezar. */
export function PlanPreview({ plan, onShuffle, onSwap }: PlanPreviewProps) {
  const { colors } = useTheme()

  return (
    <View style={{ marginTop: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>Ejercicios propuestos</Text>
        <TouchableOpacity
          onPress={onShuffle}
          accessibilityRole="button"
          accessibilityLabel="Proponer otros ejercicios"
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Ionicons name="shuffle" size={20} color={colors.primaryText} />
          <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '600' }}>Otros</Text>
        </TouchableOpacity>
      </View>

      {plan.map(({ exercise, side }, i) => {
        // Los dos lados se muestran en una sola fila.
        if (side === 'derecho') return null
        return (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 12,
              paddingRight: 4,
              marginBottom: 8,
            }}
          >
            {exercise.photo ? (
              <ExerciseThumb exercise={{ name: exercise.name, imageUrl: corePhotos(exercise)?.[1] }} />
            ) : (
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                  justifyContent: 'center',
                  marginRight: 12,
                  overflow: 'hidden',
                }}
              >
                <ExerciseIllustration illustration={ILLUSTRATIONS[exercise.id]} width={48} animated={false} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{exercise.name}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                {side ? 'Primero izquierdo, luego derecho' : FOCUS_LABELS[exercise.focus]}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => onSwap(i)}
              accessibilityRole="button"
              accessibilityLabel={`Cambiar ${exercise.name}`}
              style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="refresh" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        )
      })}
    </View>
  )
}
