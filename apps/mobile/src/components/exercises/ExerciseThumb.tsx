import { Text, TouchableOpacity, View } from 'react-native'
import { useImageViewer } from '@/components/ui/ImageViewer'
import ImageWithFallback from '@/components/ui/ImageWithFallback'
import { getImageUrl } from '@/lib/api'
import { useTheme } from '@/theme/ThemeProvider'

interface ExerciseThumbProps {
  exercise: { name: string; imageUrl?: string | null }
  size?: number
  /** Al tocarla se ve en grande. */
  zoomable?: boolean
}

/** Miniatura cuadrada de un ejercicio; sin imagen muestra su inicial. */
export function ExerciseThumb({ exercise, size = 48, zoomable = false }: ExerciseThumbProps) {
  const { colors } = useTheme()
  const open = useImageViewer((s) => s.open)
  const uri = getImageUrl(exercise.imageUrl)

  const Box: any = zoomable && uri ? TouchableOpacity : View

  return (
    <Box
      onPress={zoomable && uri ? () => open({ uri, title: exercise.name }) : undefined}
      accessibilityRole={zoomable && uri ? 'imagebutton' : undefined}
      accessibilityLabel={zoomable && uri ? `Ver imagen de ${exercise.name}` : undefined}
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
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: 12 }}
        resizeMode="cover"
        fallback={
          <Text style={{ fontSize: 20, color: colors.primaryText, fontWeight: '700' }}>
            {exercise.name.charAt(0).toUpperCase()}
          </Text>
        }
      />
    </Box>
  )
}
