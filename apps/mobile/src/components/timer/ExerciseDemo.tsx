import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Image } from 'expo-image'
import { corePhotos, type CoreExercise } from '@/constants/coreExercises'
import { useTheme } from '@/theme/ThemeProvider'

const FRAME_MS = 1200

/** Alterna las dos fotos del ejercicio para mostrar el movimiento. Sin foto no ocupa sitio. */
export function ExerciseDemo({ exercise, height }: { exercise: CoreExercise; height: number }) {
  const { colors } = useTheme()
  const [frame, setFrame] = useState(0)
  const [failed, setFailed] = useState(false)
  const photos = corePhotos(exercise)

  useEffect(() => {
    setFrame(0)
    setFailed(false)
    if (!exercise.photo) return
    const interval = setInterval(() => setFrame((f) => 1 - f), FRAME_MS)
    return () => clearInterval(interval)
  }, [exercise.id, exercise.photo])

  if (!photos || failed) return null

  return (
    <View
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
      {photos.map((uri, i) => (
        <Image
          key={`${i}-${uri}`}
          source={{ uri }}
          cachePolicy="disk"
          contentFit="cover"
          onError={() => setFailed(true)}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: frame === i ? 1 : 0 }}
        />
      ))}
    </View>
  )
}
