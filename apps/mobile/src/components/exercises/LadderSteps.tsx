import { useEffect, useState } from 'react'
import { Platform, Text, TouchableOpacity, Vibration, View } from 'react-native'
import { useMarkInputStore } from '@/stores/markInputStore'
import { useTheme } from '@/theme/ThemeProvider'
import { FIRST_STEP, REST_SECONDS, ladderReps } from '@/utils/ladder'

const VISIBLE_STEPS = 8
const CHART_HEIGHT = 130
/** Una escalera a medias de hace más de esto es de otro entrenamiento. */
const EXPIRES_MS = 60 * 60 * 1000

/** Escalones completados de la escalera que está a medias. */
export function useLadderDone(exerciseName: string) {
  const progress = useMarkInputStore((s) => s.ladders[exerciseName])
  return progress && Date.now() - progress.updatedAt < EXPIRES_MS ? progress.done : 0
}

/** Se marca escalón por escalón, con 15 s de descanso entre uno y otro. */
export function LadderSteps({ exerciseName, bestStep }: { exerciseName: string; bestStep?: number }) {
  const { colors } = useTheme()
  const setLadder = useMarkInputStore((s) => s.setLadder)
  const restUntil = useMarkInputStore((s) => s.ladders[exerciseName]?.restUntil ?? 0)
  const done = useLadderDone(exerciseName)

  const [now, setNow] = useState(Date.now())
  const rest = done ? Math.max(0, Math.min(REST_SECONDS, Math.ceil((restUntil - now) / 1000))) : 0
  const resting = rest > 0

  // Se calcula con la hora: el descanso sigue aunque el celular se bloquee.
  useEffect(() => {
    if (restUntil <= Date.now()) return
    setNow(Date.now())
    const timer = setInterval(() => {
      const time = Date.now()
      setNow(time)
      if (time >= restUntil) {
        clearInterval(timer)
        if (Platform.OS !== 'ios') Vibration.vibrate(300)
      }
    }, 250)
    return () => clearInterval(timer)
  }, [restUntil])

  const next = FIRST_STEP + done
  const save = (steps: number, until: number) => {
    setNow(Date.now())
    setLadder(exerciseName, steps > 0 ? { done: steps, restUntil: until, updatedAt: Date.now() } : null)
  }
  const main = () => (resting ? save(done, 0) : save(done + 1, Date.now() + REST_SECONDS * 1000))

  const shown = Math.max(6, done + 2)
  const first = Math.max(0, shown - VISIBLE_STEPS)
  const steps = Array.from({ length: shown - first }, (_, i) => first + i)

  return (
    <View>
      <Text style={{ color: colors.text, fontSize: 56, lineHeight: 66, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {resting ? `0:${String(rest).padStart(2, '0')}` : next}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: 15, textAlign: 'center' }}>
        {resting ? `Descansa. Sigue el de ${next}` : `Haz ${next} repeticiones`}
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: CHART_HEIGHT, marginVertical: 10 }}>
        {steps.map((index, position) => {
          const completed = index < done
          const active = index === done && !resting
          const isBest = FIRST_STEP + index === bestStep
          return (
            <View
              key={index}
              style={{
                flex: 1,
                height: 34 + (position / Math.max(1, steps.length - 1)) * (CHART_HEIGHT - 34),
                backgroundColor: completed ? colors.primary : active ? colors.secondary : colors.background,
                borderColor: active ? colors.text : completed || isBest ? colors.primaryText : colors.border,
                borderWidth: 2,
                borderStyle: isBest && !completed && !active ? 'dashed' : 'solid',
                borderTopLeftRadius: 10,
                borderTopRightRadius: 10,
                alignItems: 'center',
                paddingTop: 6,
              }}
            >
              <Text style={{ color: completed || active ? colors.onColor : colors.text, fontSize: 16, fontWeight: '800' }}>
                {FIRST_STEP + index}
              </Text>
            </View>
          )
        })}
      </View>

      <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: 8 }}>
        {done ? `Llegaste a ${next - 1} · ${ladderReps(next - 1)} reps en total` : `Empiezas en ${FIRST_STEP}`}
      </Text>

      <TouchableOpacity
        onPress={main}
        accessibilityRole="button"
        style={{ minHeight: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: resting ? colors.accent : colors.primary }}
      >
        <Text style={{ color: colors.onColor, fontSize: 20, fontWeight: '800' }}>
          {resting ? 'Saltar descanso' : `Hice las ${next}`}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => save(done - 1, 0)}
        disabled={!done}
        accessibilityRole="button"
        style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: done ? 1 : 0 }}
      >
        <Text style={{ color: colors.textSecondary, fontSize: 15 }}>Deshacer último escalón</Text>
      </TouchableOpacity>
    </View>
  )
}
