import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { Image } from 'expo-image'
import { ExerciseIllustration } from '@/components/timer/illustration/ExerciseIllustration'
import { ILLUSTRATIONS } from '@/components/timer/illustration/poses'
import { corePhotos, type CoreExercise } from '@/constants/coreExercises'
import { useTheme } from '@/theme/ThemeProvider'
import type { Side } from '@/utils/corePlan'

const FRAME_MS = 1200

interface ExerciseDemoProps {
  exercise: CoreExercise
  side?: Side
  height: number
}

/**
 * Muestra cómo se hace el ejercicio: alterna sus dos fotos o anima su dibujo.
 * En los de un lado, la imagen se refleja para enseñar siempre el que toca.
 */
export function ExerciseDemo({ exercise, side, height }: ExerciseDemoProps) {
  const { colors } = useTheme()
  const [frame, setFrame] = useState(0)
  const [failed, setFailed] = useState(false)
  const photos = corePhotos(exercise)
  const illustration = ILLUSTRATIONS[exercise.id]
  const shownSide = exercise.photoSide ?? illustration?.side
  const mirrored = !!side && !!shownSide && side !== shownSide

  useEffect(() => {
    setFrame(0)
    setFailed(false)
    if (!exercise.photo) return
    const interval = setInterval(() => setFrame((f) => 1 - f), FRAME_MS)
    return () => clearInterval(interval)
  }, [exercise.id, exercise.photo])

  // Sin conexión no hay foto: queda el nombre y la indicación.
  if (failed) return null

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Cómo se hace: ${exercise.name}`}
      style={{
        height,
        aspectRatio: 3 / 2,
        alignSelf: 'center',
        marginTop: 12,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: colors.surface,
      }}
    >
      <View style={{ flex: 1, transform: [{ scaleX: mirrored ? -1 : 1 }] }}>
        {photos
          ? photos.map((uri, i) => (
              <Image
                key={`${i}-${uri}`}
                source={{ uri }}
                cachePolicy="disk"
                contentFit="cover"
                onError={() => setFailed(true)}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: frame === i ? 1 : 0 }}
              />
            ))
          : illustration && <ExerciseIllustration illustration={illustration} width={height * 1.5} />}
      </View>
      {illustration?.view === 'arriba' && (
        <Text style={{ position: 'absolute', top: 5, left: 0, right: 0, textAlign: 'center', color: colors.textSecondary, fontSize: 12 }}>
          Visto desde arriba
        </Text>
      )}
    </View>
  )
}
