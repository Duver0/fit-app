import { useEffect, useMemo, useRef, useState } from 'react'
import { PanResponder, Platform, Text, TextInput, TouchableOpacity, Vibration, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeProvider'
import { formatNumber, parseDecimal } from '@/utils/format'

export interface RulerScale {
  min: number
  max: number
  /** Valor de cada raya. */
  step: number
  /** Cada cuántas rayas va una larga con número. */
  major: number
}

interface RulerInputProps {
  /** Texto del número: se puede escribir a mano, así que puede estar vacío o a medias. */
  value: string
  onChange: (value: string) => void
  scale: RulerScale
  unit: string
  accessibilityLabel: string
  /** Marca actual, señalada en la regla. */
  best?: number | null
}

const GAP = 12
const RULER_HEIGHT = 58
/** Fracción de velocidad que se conserva por milisegundo al soltar. */
const FRICTION = 0.9955

const clamp = (value: number, { min, max }: RulerScale) => Math.min(max, Math.max(min, value))
const snap = (value: number, scale: RulerScale) =>
  clamp(Math.round((Math.round(value / scale.step) * scale.step) * 1000) / 1000, scale)

/** Número grande con regla deslizante: se arrastra, se ajusta con −/+ o se escribe. */
export function RulerInput({ value, onChange, scale, unit, accessibilityLabel, best }: RulerInputProps) {
  const { colors } = useTheme()
  const parsed = parseDecimal(value)
  const current = Number.isNaN(parsed) ? null : parsed

  const [width, setWidth] = useState(0)
  /** Posición exacta de la regla mientras se mueve; puede quedar entre dos rayas. */
  const [position, setPosition] = useState(current ?? scale.min)
  const positionRef = useRef(position)
  const emitted = useRef(current)
  const frame = useRef<number | null>(null)
  const latest = useRef({ scale, onChange })
  latest.current = { scale, onChange }

  const moveTo = (next: number) => {
    const { scale: s, onChange: emit } = latest.current
    positionRef.current = clamp(next, s)
    setPosition(positionRef.current)
    const snapped = snap(positionRef.current, s)
    if (snapped === emitted.current) return
    emitted.current = snapped
    // En iPhone la vibración mínima es larga y molesta.
    if (Platform.OS !== 'ios') Vibration.vibrate(5)
    emit(formatNumber(snapped, 3))
  }
  const stop = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
  }
  const settle = () => moveTo(snap(positionRef.current, latest.current.scale))

  /** Sigue girando al soltar y se detiene en una raya. `speed` en píxeles/ms. */
  const glide = (speed: number) => {
    let velocity = speed
    let last = Date.now()
    const tick = () => {
      const now = Date.now()
      const elapsed = Math.min(now - last, 40)
      last = now
      const before = positionRef.current
      moveTo(before - (velocity * elapsed * latest.current.scale.step) / GAP)
      velocity *= Math.pow(FRICTION, elapsed)
      if (Math.abs(velocity) < 0.04 || positionRef.current === before) {
        frame.current = null
        return settle()
      }
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  useEffect(() => stop, [])

  // Si el número cambió por fuera (escrito a mano o al reabrir), la regla lo sigue.
  useEffect(() => {
    if (current === emitted.current) return
    stop()
    emitted.current = current
    positionRef.current = clamp(current ?? scale.min, scale)
    setPosition(positionRef.current)
  }, [current, scale])

  const pan = useMemo(() => {
    let origin = 0
    let lastMove = 0
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        stop()
        origin = positionRef.current
      },
      onPanResponderMove: (_, g) => {
        lastMove = Date.now()
        moveTo(origin - (g.dx * latest.current.scale.step) / GAP)
      },
      // Solo hay inercia si se suelta en movimiento: al parar el dedo, se queda ahí.
      onPanResponderRelease: (_, g) =>
        Math.abs(g.vx) > 0.15 && Date.now() - lastMove < 80 ? glide(g.vx) : settle(),
      onPanResponderTerminate: settle,
    })
    // Solo usa refs: se crea una vez.
  }, [])

  const nudge = (direction: 1 | -1) => {
    stop()
    const from = current === null ? scale.min - scale.step : current
    moveTo(snap(from + direction * scale.step, scale))
  }

  const center = position / scale.step
  const reach = Math.ceil(width / 2 / GAP) + 1
  const ticks = []
  for (let i = Math.ceil(center - reach); i <= center + reach; i++) {
    const tickValue = Math.round(i * scale.step * 1000) / 1000
    if (tickValue < scale.min - 0.0005 || tickValue > scale.max) continue
    ticks.push({ i, value: tickValue, x: width / 2 + (i - center) * GAP, long: i % scale.major === 0 })
  }
  const bestX = best ? width / 2 + (best / scale.step - center) * GAP : null

  const button = (direction: 1 | -1) => (
    <TouchableOpacity
      onPress={() => nudge(direction)}
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel} ${direction > 0 ? 'aumentar' : 'disminuir'}`}
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={direction > 0 ? 'add' : 'remove'} size={24} color={colors.primaryText} />
    </TouchableOpacity>
  )

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {button(-1)}
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder="0"
            placeholderTextColor={colors.textSecondary}
            keyboardType={scale.step < 1 ? 'decimal-pad' : 'number-pad'}
            maxLength={6}
            selectTextOnFocus
            accessibilityLabel={accessibilityLabel}
            style={{
              color: colors.text,
              fontSize: 40,
              fontWeight: '800',
              textAlign: 'right',
              padding: 0,
              width: Math.max(value.length, 1) * 25 + 4,
              // @ts-ignore — outlineStyle soportado por RN Web
              outlineStyle: 'none',
            }}
          />
          <Text style={{ color: colors.textSecondary, fontSize: 17, fontWeight: '700', marginLeft: 6 }}>{unit}</Text>
        </View>
        {button(1)}
      </View>

      <View
        {...pan.panHandlers}
        testID={`regla-${unit}`}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        // El número y los botones ya son accesibles; la regla es un atajo táctil.
        importantForAccessibility="no-hide-descendants"
        style={{
          height: RULER_HEIGHT,
          marginTop: 6,
          borderRadius: 14,
          backgroundColor: colors.background,
          overflow: 'hidden',
          // @ts-ignore — en web: arrastrar de lado mueve la regla; en vertical, la ventana.
          touchAction: 'pan-y',
          userSelect: 'none',
          cursor: 'grab',
        }}
      >
        {bestX !== null && (
          <View
            style={{ position: 'absolute', left: bestX - 5, top: 0, width: 10, height: 34, borderRadius: 5, backgroundColor: colors.primary }}
          />
        )}
        {ticks.map((tick) => (
          <View key={tick.i} style={{ position: 'absolute', left: tick.x - 20, top: 6, width: 40, alignItems: 'center' }}>
            <View
              style={{
                width: tick.long ? 3 : 2,
                height: tick.long ? 24 : 14,
                borderRadius: 1.5,
                backgroundColor: tick.long ? colors.text : colors.textSecondary,
              }}
            />
            {tick.long && (
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>{formatNumber(tick.value)}</Text>
            )}
          </View>
        ))}
        <View
          style={{ position: 'absolute', left: width / 2 - 2, top: 0, width: 4, height: 32, borderRadius: 2, backgroundColor: colors.primaryText }}
        />
      </View>
    </View>
  )
}
