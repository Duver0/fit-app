import { useRef } from 'react'
import { ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { FIRST_STEP, ladderReps } from '@/utils/ladder'

const STEP_WIDTH = 46
const GAP = 6
const CHART_HEIGHT = 170

interface LadderStepsProps {
  /** Último escalón completado; 0 si aún no se ha marcado. */
  topStep: number
  onChange: (topStep: number) => void
  /** Escalón de la marca actual, señalado con borde punteado. */
  bestStep?: number
}

/** Al terminar la serie se toca el escalón donde se llegó y se ve cuánto suma. */
export function LadderSteps({ topStep, onChange, bestStep }: LadderStepsProps) {
  const { colors } = useTheme()
  const scroll = useRef<ScrollView>(null)
  const scrolled = useRef(false)

  // Siempre quedan escalones por delante para seguir subiendo.
  const last = Math.min(100, Math.max(14, topStep + 6, (bestStep ?? 0) + 6))
  const steps = Array.from({ length: last - FIRST_STEP + 1 }, (_, i) => FIRST_STEP + i)
  const total = ladderReps(topStep)

  return (
    <View>
      <Text style={{ color: colors.text, fontSize: 56, lineHeight: 66, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {total}
        <Text style={{ color: colors.textSecondary, fontSize: 20, fontWeight: '400' }}> reps en total</Text>
      </Text>
      <Text style={{ color: colors.primaryText, fontSize: 15, fontWeight: '700', textAlign: 'center', minHeight: 22 }}>
        {!topStep
          ? ''
          : topStep === FIRST_STEP
          ? `Solo el escalón de ${FIRST_STEP}`
          : `${FIRST_STEP} + ${FIRST_STEP + 1}${topStep > FIRST_STEP + 2 ? ' + …' : ''}${topStep > FIRST_STEP + 1 ? ` + ${topStep}` : ''} = ${total}`}
      </Text>

      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        // Al abrir, deja a la vista la zona de la marca actual.
        onContentSizeChange={() => {
          if (scrolled.current || !bestStep) return
          scrolled.current = true
          scroll.current?.scrollTo({ x: Math.max(0, (bestStep - FIRST_STEP - 4) * (STEP_WIDTH + GAP)), animated: false })
        }}
        contentContainerStyle={{ alignItems: 'flex-end', gap: GAP, height: CHART_HEIGHT }}
        style={{ marginVertical: 12 }}
      >
        {steps.map((step, index) => {
          const completed = step <= topStep
          const selected = step === topStep
          const isBest = step === bestStep
          return (
            <TouchableOpacity
              key={step}
              onPress={() => onChange(selected ? 0 : step)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Terminé en el escalón de ${step}`}
              style={{
                width: STEP_WIDTH,
                height: Math.min(CHART_HEIGHT, 56 + index * 12),
                backgroundColor: completed ? colors.primary : colors.background,
                borderColor: selected ? colors.text : completed || isBest ? colors.primaryText : colors.border,
                borderWidth: selected ? 3 : 2,
                borderStyle: isBest && !completed ? 'dashed' : 'solid',
                borderTopLeftRadius: 10,
                borderTopRightRadius: 10,
                alignItems: 'center',
                paddingTop: 8,
              }}
            >
              <Text style={{ color: completed ? colors.onColor : colors.text, fontSize: 17, fontWeight: '800' }}>{step}</Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      <Text style={{ color: colors.textSecondary, fontSize: 15, textAlign: 'center' }}>
        {topStep ? `Terminaste en el escalón de ${topStep}` : 'Toca el escalón en el que terminaste'}
      </Text>
    </View>
  )
}
