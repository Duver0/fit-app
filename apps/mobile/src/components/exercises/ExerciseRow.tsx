import { View, Text, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import ImageWithFallback from '@/components/ui/ImageWithFallback'
import { getImageUrl } from '@/lib/api'
import { UNIT_LABELS } from '@/constants/units'
import { useTheme } from '@/theme/ThemeProvider'

/** Fila de un ejercicio en la lista de un grupo o categoría. */
export function ExerciseRow({ groupId, exercise }: { groupId: string; exercise: any }) {
  const { colors } = useTheme()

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
      <View style={{
        width: 48, height: 48, borderRadius: 12, backgroundColor: colors.background,
        justifyContent: 'center', alignItems: 'center', marginRight: 12, overflow: 'hidden',
      }}>
        <ImageWithFallback
          source={{ uri: getImageUrl(exercise.imageUrl) }}
          style={{ width: 48, height: 48, borderRadius: 12 }}
          resizeMode="cover"
          fallback={
            <Text style={{ fontSize: 20, color: colors.primaryText, fontWeight: '700' }}>
              {exercise.name.charAt(0).toUpperCase()}
            </Text>
          }
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
          {exercise.name}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
          {UNIT_LABELS[exercise.unit] || exercise.unit}
        </Text>
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: 18 }}>›</Text>
    </TouchableOpacity>
  )
}
