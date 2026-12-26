import { Text, View } from 'react-native'
import ImageWithFallback from '@/components/ui/ImageWithFallback'
import { getImageUrl } from '@/lib/api'
import { useTheme } from '@/theme/ThemeProvider'

interface ExerciseThumbProps {
  exercise: { name: string; imageUrl?: string | null }
  size?: number
}

/** Miniatura cuadrada de un ejercicio; sin imagen muestra su inicial. */
export function ExerciseThumb({ exercise, size = 48 }: ExerciseThumbProps) {
  const { colors } = useTheme()

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        overflow: 'hidden',
      }}
    >
      <ImageWithFallback
        source={{ uri: getImageUrl(exercise.imageUrl) }}
        style={{ width: size, height: size, borderRadius: 12 }}
        resizeMode="cover"
        fallback={
          <Text style={{ fontSize: 20, color: colors.primaryText, fontWeight: '700' }}>
            {exercise.name.charAt(0).toUpperCase()}
          </Text>
        }
      />
    </View>
  )
}
