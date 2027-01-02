import { View, Text, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb'
import { MarkText } from '@/components/routine/MarkText'
import { useLadderMark } from '@/hooks/useLadderMark'
import { EQUIPMENT_LABELS } from '@/constants/equipment'
import { formatNumber } from '@/utils/format'
import { useTheme } from '@/theme/ThemeProvider'

interface DayExerciseCardProps {
  item: any
  /** Muestra ordenar y quitar en lugar del botón de marca. */
  editing: boolean
  isFirst: boolean
  isLast: boolean
  reordering: boolean
  showGroup: boolean
  onMove: (direction: 'up' | 'down') => void
  onRemove: () => void
  onEditMark: () => void
}

export function DayExerciseCard({
  item,
  editing,
  isFirst,
  isLast,
  reordering,
  showGroup,
  onMove,
  onRemove,
  onEditMark,
}: DayExerciseCardProps) {
  const { colors } = useTheme()
  const { mark } = useLadderMark(item.exercise)
  const hasMark = !!mark || !!item.myPerformance?.value
  const groupName: string | null = item.group?.name ?? item.exercise?.group?.name ?? null

  const detail = [EQUIPMENT_LABELS[item.exercise.equipment], showGroup ? groupName : null]
    .filter(Boolean)
    .join(' · ')

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 10,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {/* Al ordenar, los botones necesitan ese espacio */}
        {!editing && <ExerciseThumb exercise={item.exercise} zoomable />}
        <View style={{ flex: 1, minWidth: 0, marginRight: 12 }}>
          <Text numberOfLines={2} style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
            {item.exercise.name}
          </Text>
          <View style={{ marginTop: 4 }}>
            {mark ? (
              <Text numberOfLines={1} style={{ color: colors.textSecondary, fontSize: 16 }}>
                <Text style={{ color: colors.primaryText, fontWeight: '800' }}>
                  {mark.weight ? `↗ ${mark.topStep}` : `↗ escalón ${mark.topStep}`}
                </Text>
                {mark.weight ? ` × ${formatNumber(mark.weight)} kg` : ''}
              </Text>
            ) : (
              <MarkText
                perf={item.myPerformance}
                unit={item.exercise.unit}
                baseColor={colors.textSecondary}
                strongColor={colors.text}
              />
            )}
          </View>
          {detail ? (
            <Text numberOfLines={1} style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
              {detail}
            </Text>
          ) : null}
        </View>
        {editing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <TouchableOpacity
              onPress={onRemove}
              accessibilityRole="button"
              accessibilityLabel={`Quitar ${item.exercise.name} de la rutina`}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Ionicons name="trash-outline" size={20} color={colors.errorText} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onMove('up')}
              disabled={isFirst || reordering}
              accessibilityRole="button"
              accessibilityLabel={`Mover ${item.exercise.name} arriba`}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: colors.background,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: isFirst ? 0.3 : 1,
              }}
            >
              <Ionicons name="chevron-up" size={20} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onMove('down')}
              disabled={isLast || reordering}
              accessibilityRole="button"
              accessibilityLabel={`Mover ${item.exercise.name} abajo`}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: colors.background,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: isLast ? 0.3 : 1,
              }}
            >
              <Ionicons name="chevron-down" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={onEditMark}
            accessibilityRole="button"
            accessibilityLabel={`${hasMark ? 'Actualizar' : 'Registrar'} marca de ${item.exercise.name}`}
            style={{
              minHeight: 48,
              paddingHorizontal: 16,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primary,
            }}
          >
            <Text style={{ color: colors.onColor, fontSize: 15, fontWeight: '600' }}>
              {hasMark ? 'Actualizar' : 'Registrar'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}
