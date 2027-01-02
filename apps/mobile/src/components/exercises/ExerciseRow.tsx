import { View, Text, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'
import { EQUIPMENT_LABELS } from '@/constants/equipment'
import { UNIT_LABELS } from '@/constants/units'
import { useMarkInputStore } from '@/stores/markInputStore'
import { useTheme } from '@/theme/ThemeProvider'

/** Fila de un ejercicio en la lista de un grupo o categoría. */
export function ExerciseRow({ groupId, exercise }: { groupId: string; exercise: any }) {
  const { colors } = useTheme()
  const ladder = useMarkInputStore((s) => !!s.ladderModes[exercise.name])
  const withWeight = exercise.unit === 'REPS_AND_WEIGHT'
  const showLadder = ladder && (withWeight || exercise.unit === 'REPS')

  return (
    <TouchableOpacity
      onPress={() => router.push(`/(app)/groups/${groupId}/exercises/${exercise.id}`)}
      activeOpacity={0.7}
      style={{
        marginHorizontal: 16,
        marginBottom: 10,
        backgroundColor: colors.surface,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <ExerciseThumb exercise={exercise} zoomable />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
          {exercise.name}
        </Text>
        <Text style={{ color: showLadder ? colors.primaryText : colors.textSecondary, fontSize: 12, fontWeight: showLadder ? '800' : '400', marginTop: 2 }}>
          {showLadder ? `↗ escalera${withWeight ? ' + peso' : ''}` : UNIT_LABELS[exercise.unit] || exercise.unit}
          {EQUIPMENT_LABELS[exercise.equipment] ? ` · ${EQUIPMENT_LABELS[exercise.equipment]}` : ''}
        </Text>
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: 18 }}>›</Text>
    </TouchableOpacity>
  )
}
