import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { drawPose, HEAD_RADIUS, poseAt, VIEW, type Bone, type Illustration } from './figure'

const FRAME_MS = 40

interface ExerciseIllustrationProps {
  illustration: Illustration
  width: number
  /** Sin animación muestra la postura más representativa (miniaturas). */
  animated?: boolean
}

/** Dibujo animado de un ejercicio, hecho con vistas simples. */
export function ExerciseIllustration({ illustration, width, animated = true }: ExerciseIllustrationProps) {
  const { colors, isDark } = useTheme()
  const [elapsed, setElapsed] = useState(0)
  const moves = animated && illustration.frames.length > 1

  useEffect(() => {
    setElapsed(0)
    if (!moves) return
    const start = Date.now()
    const interval = setInterval(() => setElapsed(Date.now() - start), FRAME_MS)
    return () => clearInterval(interval)
  }, [illustration, moves])

  const pose = moves ? poseAt(illustration, elapsed) : illustration.frames[1] ?? illustration.frames[0]
  const { bones, head } = drawPose(pose, illustration.width)
  const scale = width / VIEW.width
  const px = (value: number) => value * scale
  const palette = { torso: colors.accentText, near: colors.primaryText, far: isDark ? '#4C7F68' : colors.primary }

  const renderBone = (bone: Bone, key: number) => {
    const [x1, y1] = bone.from
    const [x2, y2] = bone.to
    const length = Math.hypot(x2 - x1, y2 - y1) + bone.thickness
    return (
      <View
        key={key}
        style={{
          position: 'absolute',
          left: px((x1 + x2) / 2 - length / 2 - VIEW.x),
          top: px((y1 + y2) / 2 - bone.thickness / 2 - VIEW.y),
          width: px(length),
          height: px(bone.thickness),
          borderRadius: px(bone.thickness / 2),
          backgroundColor: palette[bone.part],
          transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
        }}
      />
    )
  }

  const mat = illustration.view === 'arriba' ? { y: 38, height: 124, radius: 10 } : { y: 168, height: 8, radius: 4 }
  const torso = bones.findIndex((bone) => bone.part === 'torso')

  return (
    <View style={{ width, height: px(VIEW.height), overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          left: px(10),
          top: px(mat.y - VIEW.y),
          width: px(VIEW.width - 20),
          height: px(mat.height),
          borderRadius: px(mat.radius),
          backgroundColor: colors.border,
        }}
      />
      {bones.slice(0, torso).map(renderBone)}
      <View
        style={{
          position: 'absolute',
          left: px(head[0] - HEAD_RADIUS - VIEW.x),
          top: px(head[1] - HEAD_RADIUS - VIEW.y),
          width: px(HEAD_RADIUS * 2),
          height: px(HEAD_RADIUS * 2),
          borderRadius: px(HEAD_RADIUS),
          backgroundColor: palette.near,
        }}
      />
      {bones.slice(torso).map((bone, i) => renderBone(bone, torso + i))}
    </View>
  )
}
