import { useEffect, useState } from 'react'
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { PlateLoader } from '@/components/exercises/PlateLoader'
import { RulerInput, type RulerScale } from '@/components/exercises/RulerInput'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { UNIT_LABELS } from '@/constants/units'
import { useMarkInputStore } from '@/stores/markInputStore'
import { useUIStore } from '@/stores/uiStore'
import { useTheme } from '@/theme/ThemeProvider'
import { formatNumber, parseDecimal } from '@/utils/format'
import { BARS, fromKg, guessUnit, toKg, usuallyUsesBar, weightPlates, type WeightUnit } from '@/utils/plates'

export type UpsertMarkData =
  | { kind: 'REPS_AND_WEIGHT'; reps: number; weight: number }
  | { kind: 'KG'; value: number }
  | { kind: 'SIMPLE'; value: number }

type Props = {
  visible: boolean
  onClose: () => void
  /**
   * Devuelve true si se guardó. El formulario sigue abierto hasta que quien lo
   * usa ponga `visible` en false.
   */
  onSave: (data: UpsertMarkData) => Promise<boolean>
  unit: string
  exerciseName: string
  /** Marca actual, para partir de ella */
  current?: { value?: number | null; reps?: number | null; weight?: number | null } | null
  isSaving?: boolean
}

const WEIGHT_NAMES: Record<WeightUnit, string> = { kg: 'kilogramos', lb: 'libras' }
const WEIGHT_UNITS: readonly WeightUnit[] = ['kg', 'lb']

/** Regla de cada unidad. A mano se puede escribir cualquier valor intermedio. */
const SCALES: Record<string, RulerScale> = {
  REPS: { min: 1, max: 300, step: 1, major: 5 },
  SEC: { min: 1, max: 3600, step: 1, major: 10 },
  MIN: { min: 0.5, max: 300, step: 0.5, major: 10 },
  M: { min: 5, max: 50000, step: 5, major: 10 },
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={{
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: 22,
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : colors.background,
      }}
    >
      <Text style={{ color: selected ? colors.onColor : colors.textSecondary, fontSize: 14, fontWeight: '600' }}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

export default function UpsertMarkModal({
  visible,
  onClose,
  onSave,
  unit,
  exerciseName,
  current = null,
  isSaving = false,
}: Props) {
  const { colors } = useTheme()
  const store = useMarkInputStore()
  const celebrate = useUIStore((s) => s.celebrateRecord)

  const withReps = unit === 'REPS_AND_WEIGHT'
  const isWeight = withReps || unit === 'KG'
  const currentAmount = withReps ? current?.weight : current?.value
  const currentReps = current?.reps

  const [reps, setReps] = useState('')
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg')
  const [barIndex, setBarIndex] = useState(0)
  /** Lo que se guarda: kilos si es peso, o el valor en la unidad del ejercicio. */
  const [amount, setAmount] = useState(0)
  /** Lo que se ve y se escribe, en la unidad elegida. */
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const show = (value: number, inUnit: WeightUnit) => {
    const shown = isWeight ? fromKg(value, inUnit) : value
    return shown > 0 ? formatNumber(shown, 3) : ''
  }

  // Cada vez que se abre parte de la marca actual, aunque antes se haya cancelado.
  useEffect(() => {
    if (!visible) return
    const startUnit = store.units[exerciseName] ?? guessUnit(currentAmount, store.unit)
    const noBar = BARS[startUnit].length - 1
    const preferred = store.bars[exerciseName] ?? (usuallyUsesBar(exerciseName) ? 0 : noBar)
    const start = currentAmount ?? 0
    // Una marca menor que la barra vacía no pudo hacerse con ella.
    const tooLight = start > 0 && fromKg(start, startUnit) < BARS[startUnit][preferred]
    const bar = tooLight ? noBar : preferred
    const amountAtStart = start > 0 ? start : isWeight ? toKg(BARS[startUnit][bar], startUnit) : 0

    setReps(currentReps ? String(currentReps) : '')
    setWeightUnit(startUnit)
    setBarIndex(bar)
    setAmount(amountAtStart)
    setText(show(amountAtStart, startUnit))
    setError('')
  }, [visible, currentReps, currentAmount])

  const plateSet = weightPlates(weightUnit, BARS[weightUnit][barIndex])
  const shownValue = parseDecimal(text) || 0

  const update = (value: number, shownText: string) => {
    setAmount(isWeight ? toKg(value, weightUnit) : value)
    setText(shownText)
    setError('')
  }
  const handleType = (typed: string) => {
    const value = parseDecimal(typed) || 0
    update(value, typed)
    // Por debajo de la barra vacía: solo puede ser peso sin barra.
    if (isWeight && value > 0 && value < plateSet.bar && typed.length >= String(plateSet.bar).length) {
      setBarIndex(BARS[weightUnit].length - 1)
    }
  }
  const handleUnit = (next: WeightUnit) => {
    setWeightUnit(next)
    setText(show(amount, next))
    store.setUnit(exerciseName, next)
  }
  const handleBar = (index: number) => {
    const bar = BARS[weightUnit][index]
    setBarIndex(index)
    store.setBar(exerciseName, index)
    if (shownValue < bar) update(bar, formatNumber(bar))
  }

  // Con reps + peso se compite por puntos, igual que en el ranking.
  const repsValue = parseInt(reps, 10) || 0
  const score = withReps ? repsValue * amount : amount
  const best = withReps ? (currentReps ?? 0) * (currentAmount ?? 0) : currentAmount ?? 0
  const difference = score - best
  const isRecord = best > 0 && difference > 0.05
  const describe = (value: number) =>
    withReps
      ? `${formatNumber(value, 0)} pts`
      : isWeight
      ? `${formatNumber(fromKg(value, weightUnit))} ${weightUnit}`
      : `${formatNumber(value, 1)} ${UNIT_LABELS[unit] ?? unit}`
  const comparison =
    best <= 0 || score <= 0
      ? ''
      : isRecord
      ? `¡Récord! +${describe(difference)}`
      : difference < -0.05
      ? `A ${describe(-difference)} de tu marca`
      : 'Igual que tu marca'
  const equivalent = isWeight && amount > 0
    ? `= ${formatNumber(fromKg(amount, weightUnit === 'kg' ? 'lb' : 'kg'))} ${weightUnit === 'kg' ? 'lb' : 'kg'}`
    : unit === 'SEC' && shownValue >= 60
    ? `= ${Math.floor(shownValue / 60)}:${String(Math.round(shownValue % 60)).padStart(2, '0')} min`
    : ''

  const handleSave = async () => {
    if (withReps && repsValue < 1) return setError('Escribe cuántas repeticiones hiciste')
    if (!(amount > 0)) return setError(isWeight ? 'Pon algún disco o escribe el peso' : 'Mueve la regla o escribe tu marca')
    const saved = await onSave(
      withReps
        ? { kind: 'REPS_AND_WEIGHT', reps: repsValue, weight: amount }
        : { kind: unit === 'KG' ? 'KG' : 'SIMPLE', value: amount },
    )
    if (saved && isRecord) celebrate(`${exerciseName}: +${describe(difference)}`)
  }

  const status = (
    <Text style={{ textAlign: 'center', fontSize: 14, marginTop: 4, minHeight: 20, color: colors.textSecondary }}>
      {equivalent}
      {equivalent && comparison ? '  ·  ' : ''}
      <Text style={isRecord ? { color: colors.primaryText, fontWeight: '800' } : undefined}>{comparison}</Text>
    </Text>
  )

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>
        {current?.value ? 'Actualizar marca' : 'Registrar marca'}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: 14, marginTop: 2, marginBottom: 14 }}>{exerciseName}</Text>

      {withReps && (
        <View style={{ marginBottom: 14 }}>
          <RulerInput
            value={reps}
            onChange={(t) => {
              setReps(t.replace(/\D/g, ''))
              setError('')
            }}
            scale={SCALES.REPS}
            unit="reps"
            accessibilityLabel="Repeticiones"
            best={currentReps}
          />
        </View>
      )}

      {isWeight ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TextInput
              value={text}
              onChangeText={handleType}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              maxLength={7}
              selectTextOnFocus
              accessibilityLabel={`Peso en ${WEIGHT_NAMES[weightUnit]}`}
              style={{
                flex: 1,
                minWidth: 0,
                color: colors.text,
                fontSize: 44,
                fontWeight: '800',
                textAlign: 'center',
                padding: 0,
                // @ts-ignore — outlineStyle soportado por RN Web
                outlineStyle: 'none',
              }}
            />
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Unidad de peso"
              style={{ flexDirection: 'row', backgroundColor: colors.background, borderRadius: 26, borderWidth: 1, borderColor: colors.border, padding: 3 }}
            >
              {WEIGHT_UNITS.map((option) => {
                const selected = option === weightUnit
                return (
                  <TouchableOpacity
                    key={option}
                    onPress={() => handleUnit(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Usar ${WEIGHT_NAMES[option]}`}
                    style={{
                      width: 58,
                      height: 46,
                      borderRadius: 23,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: selected ? colors.primary : 'transparent',
                    }}
                  >
                    <Text style={{ fontSize: 18, fontWeight: '800', color: selected ? colors.onColor : colors.textSecondary }}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
          {status}
          <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 8 }}>
            {BARS[weightUnit].map((bar, i) => (
              <Choice
                key={i}
                label={bar ? `Barra ${bar}` : 'Sin barra'}
                selected={barIndex === i}
                onPress={() => handleBar(i)}
              />
            ))}
          </View>
          <PlateLoader
            total={shownValue}
            onChange={(total) => update(total, total > 0 ? formatNumber(total, 3) : '')}
            set={plateSet}
            unitLabel={weightUnit}
          />
        </>
      ) : (
        <>
          <RulerInput
            value={text}
            onChange={handleType}
            scale={SCALES[unit] ?? SCALES.REPS}
            unit={UNIT_LABELS[unit] || unit}
            accessibilityLabel={`Valor en ${UNIT_LABELS[unit] || unit}`}
            best={currentAmount}
          />
          {status}
        </>
      )}

      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.errorText, fontSize: 14, marginTop: 10, textAlign: 'center' }}>
          {error}
        </Text>
      ) : null}

      <TouchableOpacity
        onPress={handleSave}
        accessibilityRole="button"
        disabled={isSaving}
        style={{
          backgroundColor: colors.primary,
          borderRadius: 24,
          padding: 16,
          alignItems: 'center',
          marginTop: 14,
          opacity: isSaving ? 0.6 : 1,
        }}
      >
        {isSaving ? (
          <ActivityIndicator color={colors.onColor} />
        ) : (
          <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 16 }}>Guardar marca</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={onClose} style={{ padding: 12, alignItems: 'center' }}>
        <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
      </TouchableOpacity>
    </BottomSheetModal>
  )
}
