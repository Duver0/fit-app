import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@apollo/client'
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { BigNumberInput } from '@/components/exercises/BigNumberInput'
import { LadderSteps } from '@/components/exercises/LadderSteps'
import { LadderToggle } from '@/components/exercises/LadderToggle'
import { PlateLoader } from '@/components/exercises/PlateLoader'
import { Ruler, type RulerScale } from '@/components/exercises/Ruler'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { EQUIPMENT_LABELS } from '@/constants/equipment'
import { UNIT_LABELS } from '@/constants/units'
import { SET_EXERCISE_EQUIPMENT_MUTATION } from '@/graphql/exercises'
import { LADDER_RANKING_QUERY, UPSERT_LADDER_MUTATION } from '@/graphql/ladder'
import { useAuth } from '@/hooks/useAuth'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useMarkInputStore } from '@/stores/markInputStore'
import { useUIStore } from '@/stores/uiStore'
import { useTheme } from '@/theme/ThemeProvider'
import { formatNumber, parseDecimal } from '@/utils/format'
import { FIRST_STEP, ladderReps } from '@/utils/ladder'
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
  exerciseId: string
  /** Polea o mancuernas, si el ejercicio lo tiene puesto. */
  equipment?: string | null
  /** Marca actual, para partir de ella */
  current?: { value?: number | null; reps?: number | null; weight?: number | null } | null
  isSaving?: boolean
}

const WEIGHT_NAMES: Record<WeightUnit, string> = { kg: 'kilogramos', lb: 'libras' }

/** Regla de cada unidad. A mano se puede escribir cualquier valor intermedio. */
const SCALES: Record<string, RulerScale> = {
  REPS: { min: 1, max: 300, step: 1, major: 5 },
  SEC: { min: 1, max: 3600, step: 1, major: 10 },
  MIN: { min: 0.5, max: 300, step: 0.5, major: 10 },
  M: { min: 5, max: 50000, step: 5, major: 10 },
}

export default function UpsertMarkModal({
  visible,
  onClose,
  onSave,
  unit,
  exerciseName,
  exerciseId,
  equipment = null,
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

  /** Con reps + peso se pregunta primero lo uno y luego lo otro. */
  const [step, setStep] = useState<'reps' | 'amount'>('amount')
  const [reps, setReps] = useState('')
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg')
  const [barIndex, setBarIndex] = useState(0)
  /** Lo que se guarda: kilos si es peso, o el valor en la unidad del ejercicio. */
  const [amount, setAmount] = useState(0)
  /** Lo que se ve y se escribe, en la unidad elegida. */
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [pickedEquipment, setPickedEquipment] = useState<string | null>(equipment)
  const [choosing, setChoosing] = useState(false)
  const [setExerciseEquipment] = useMutation(SET_EXERCISE_EQUIPMENT_MUTATION, {
    refetchQueries: ['MyExercisesForRoutine'],
  })

  // La escalera se guarda aparte: su propia marca y su propio ranking.
  const canLadder = withReps || unit === 'REPS'
  const ladder = canLadder && !!store.ladderModes[exerciseName]
  /** Escalón tocado; null mientras no se toque: entonces vale el de tu marca. */
  const [pickedStep, setPickedStep] = useState<number | null>(null)
  const { user } = useAuth()
  const { data: ladderData } = useQuery(LADDER_RANKING_QUERY, {
    variables: { exerciseId },
    skip: !visible || !ladder,
  })
  const myLadder = ladderData?.ladderRanking.find((mark: any) => mark.user.id === user?.id)
  const [upsertLadder, { loading: savingLadder }] = useMutation(UPSERT_LADDER_MUTATION, {
    refetchQueries: [{ query: LADDER_RANKING_QUERY, variables: { exerciseId } }],
  })
  const busy = isSaving || savingLadder
  const topStep = pickedStep ?? myLadder?.topStep ?? 0

  const show = (value: number, inUnit: WeightUnit) => {
    const shown = isWeight ? fromKg(value, inUnit) : value
    return shown > 0 ? formatNumber(shown, 3) : ''
  }

  // Cada vez que se abre parte de la marca actual, aunque antes se haya cancelado.
  useEffect(() => {
    if (!visible) return
    const startUnit = store.units[exerciseName] ?? guessUnit(currentAmount, store.unit)
    const noBar = BARS[startUnit].length - 1
    const preferred = equipment ? noBar : store.bars[exerciseName] ?? (usuallyUsesBar(exerciseName) ? 0 : noBar)
    const start = currentAmount ?? 0
    // Una marca menor que la barra vacía no pudo hacerse con ella.
    const tooLight = start > 0 && fromKg(start, startUnit) < BARS[startUnit][preferred]
    const bar = tooLight ? noBar : preferred
    const amountAtStart = start > 0 ? start : isWeight ? toKg(BARS[startUnit][bar], startUnit) : 0

    setStep(withReps ? 'reps' : 'amount')
    setPickedStep(null)
    setReps(currentReps ? String(currentReps) : '')
    setWeightUnit(startUnit)
    setBarIndex(bar)
    setAmount(amountAtStart)
    setText(show(amountAtStart, startUnit))
    setError('')
    setPickedEquipment(equipment)
    setChoosing(false)
  }, [visible, currentReps, currentAmount])

  // La escalera tiene su propio peso: se parte de él, y al volver a normales, del otro.
  useEffect(() => {
    if (!visible || !withReps) return
    const start = (ladder ? myLadder?.weight : null) ?? currentAmount ?? 0
    if (!(start > 0)) return
    const startUnit = store.units[exerciseName] ?? guessUnit(start, store.unit)
    if (fromKg(start, startUnit) < BARS[startUnit][barIndex]) setBarIndex(BARS[startUnit].length - 1)
    setAmount(start)
    setText(show(start, startUnit))
  }, [visible, ladder, myLadder?.weight])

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
  /** Polea y mancuernas van sin barra y no suman nada al peso. */
  const handleGear = async (index: number, next: string | null) => {
    setChoosing(false)
    handleBar(index)
    if (next === pickedEquipment) return
    const previous = pickedEquipment
    setPickedEquipment(next)
    try {
      const result = await setExerciseEquipment({ variables: { id: exerciseId, equipment: next } })
      if (!result.data?.setExerciseEquipment) throw new Error('No se pudo guardar el equipo')
    } catch (e: any) {
      setPickedEquipment(previous)
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }

  // Con reps + peso se compite por puntos, igual que en el ranking.
  const repsValue = parseInt(reps, 10) || 0
  const score = ladder ? ladderReps(topStep) * (withReps ? amount : 1) : withReps ? repsValue * amount : amount
  const best = ladder
    ? myLadder?.value ?? 0
    : withReps ? (currentReps ?? 0) * (currentAmount ?? 0) : currentAmount ?? 0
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
  // 95 seg → "1 min 35 seg"; 7,5 min → "7 min 30 seg".
  const seconds = Math.round(unit === 'SEC' ? shownValue : unit === 'MIN' ? shownValue * 60 : 0)
  const time = seconds >= 60 && (unit === 'SEC' || seconds % 60 > 0)
    ? `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} seg` : ''}`
    : ''

  const handleNext = () => {
    if (ladder && !topStep) return setError('Toca el escalón en el que terminaste')
    if (!ladder && repsValue < 1) return setError('Mueve la regla o escribe cuántas hiciste')
    setError('')
    setStep('amount')
  }
  const saveLadder = async () => {
    if (!topStep) return setError('Toca el escalón en el que terminaste')
    if (withReps && !(amount > 0)) return setError('Pon algún disco o escribe el peso')
    try {
      const result = await upsertLadder({
        variables: { input: { exerciseId, topStep, weight: withReps ? amount : undefined } },
      })
      if (!result.data?.upsertLadder) return
      onClose()
      showSuccessToast(`Escalera guardada: hasta ${topStep}`)
      if (isRecord) celebrate(`${exerciseName}: +${describe(difference)}`)
    } catch (e: any) {
      showErrorToast(e?.graphQLErrors?.[0]?.message || e.message)
    }
  }
  const handleSave = async () => {
    if (ladder) return saveLadder()
    if (!(amount > 0)) return setError(isWeight ? 'Pon algún disco o escribe el peso' : 'Mueve la regla o escribe tu marca')
    const saved = await onSave(
      withReps
        ? { kind: 'REPS_AND_WEIGHT', reps: repsValue, weight: amount }
        : { kind: unit === 'KG' ? 'KG' : 'SIMPLE', value: amount },
    )
    if (saved && isRecord) celebrate(`${exerciseName}: +${describe(difference)}`)
  }

  const onRepsStep = withReps && step === 'reps'
  const unitLabel = UNIT_LABELS[unit] || unit
  const otherUnit: WeightUnit = weightUnit === 'kg' ? 'lb' : 'kg'
  const bar = BARS[weightUnit][barIndex]
  const barName = (value: number) => (value ? `Barra ${value}` : 'Sin barra')
  const gearName = (pickedEquipment && EQUIPMENT_LABELS[pickedEquipment]) || barName(bar)
  const noBar = BARS[weightUnit].length - 1
  const gearOptions = [
    ...BARS[weightUnit].map((value, index) => ({ label: barName(value), index, equipment: null as string | null })),
    ...Object.entries(EQUIPMENT_LABELS).map(([key, label]) => ({ label, index: noBar, equipment: key as string | null })),
  ]

  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <Text style={{ color: colors.textSecondary, fontSize: 15, textAlign: 'center' }}>
        {exerciseName}
        {withReps ? ` · ${onRepsStep ? 1 : 2} de 2` : ''}
      </Text>

      {canLadder && (onRepsStep || !withReps) && (
        <View style={{ marginTop: 10 }}>
          <LadderToggle ladder={ladder} onChange={(next) => { setError(''); store.setLadderMode(exerciseName, next) }} />
        </View>
      )}

      {/* Misma altura en los dos pasos, para que la ventana no salte. */}
      <View style={{ minHeight: withReps ? 350 : undefined, justifyContent: 'center', paddingVertical: 10 }}>
        {ladder && (onRepsStep || !withReps) ? (
          <LadderSteps topStep={topStep} onChange={(next) => { setPickedStep(next); setError('') }} bestStep={myLadder?.topStep} />
        ) : onRepsStep ? (
          <>
            <BigNumberInput
              value={reps}
              onChange={(t) => {
                setReps(t.replace(/\D/g, ''))
                setError('')
              }}
              unit="reps"
              accessibilityLabel="Repeticiones"
            />
            <View style={{ height: 36 }} />
            <Ruler value={reps} onChange={(t) => { setReps(t); setError('') }} scale={SCALES.REPS} best={currentReps} />
          </>
        ) : (
          <>
            <BigNumberInput
              value={text}
              onChange={handleType}
              unit={isWeight ? weightUnit : unitLabel}
              decimal
              accessibilityLabel={isWeight ? `Peso en ${WEIGHT_NAMES[weightUnit]}` : `Valor en ${unitLabel}`}
            />
            <Text style={{ textAlign: 'center', fontSize: 15, minHeight: 22, marginBottom: 14, color: colors.textSecondary }}>
              {time}
              {time && comparison ? '  ·  ' : ''}
              <Text style={isRecord ? { color: colors.primaryText, fontWeight: '800' } : undefined}>{comparison}</Text>
            </Text>
            {isWeight ? (
              <>
                <PlateLoader
                  total={shownValue}
                  onChange={(total) => update(total, total > 0 ? formatNumber(total, 3) : '')}
                  set={plateSet}
                  unitLabel={weightUnit}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24, marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={() => setChoosing((open) => !open)}
                    accessibilityRole="button"
                    accessibilityLabel={`${gearName}. Tocar para cambiar`}
                    accessibilityState={{ expanded: choosing }}
                    style={{ minHeight: 48, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Text style={{ color: colors.textSecondary, fontSize: 16 }}>{gearName}</Text>
                    <Ionicons name="chevron-expand" size={16} color={colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleUnit(otherUnit)}
                    accessibilityRole="button"
                    accessibilityLabel={`Cambiar a ${WEIGHT_NAMES[otherUnit]}`}
                    style={{ minHeight: 48, paddingHorizontal: 10, justifyContent: 'center' }}
                  >
                    <Text style={{ color: colors.textSecondary, fontSize: 16 }}>
                      <Text style={{ color: colors.primaryText, fontWeight: '800' }}>{weightUnit}</Text>
                      {` / ${otherUnit}`}
                    </Text>
                  </TouchableOpacity>
                </View>
                {choosing && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8 }}>
                    {gearOptions.map((option) => {
                      const selected = option.label === gearName
                      return (
                        <TouchableOpacity
                          key={option.label}
                          onPress={() => handleGear(option.index, option.equipment)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={{
                            minHeight: 44,
                            paddingHorizontal: 14,
                            borderRadius: 22,
                            justifyContent: 'center',
                            backgroundColor: selected ? colors.primary : colors.background,
                          }}
                        >
                          <Text style={{ color: selected ? colors.onColor : colors.text, fontSize: 14, fontWeight: '600' }}>
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                )}
              </>
            ) : (
              <Ruler value={text} onChange={handleType} scale={SCALES[unit] ?? SCALES.REPS} best={currentAmount} />
            )}
          </>
        )}
      </View>

      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.errorText, fontSize: 14, marginBottom: 10, textAlign: 'center' }}>
          {error}
        </Text>
      ) : null}

      <TouchableOpacity
        onPress={onRepsStep ? handleNext : handleSave}
        accessibilityRole="button"
        disabled={busy}
        style={{
          backgroundColor: colors.primary,
          borderRadius: 26,
          minHeight: 52,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: busy ? 0.6 : 1,
        }}
      >
        {busy ? (
          <ActivityIndicator color={colors.onColor} />
        ) : (
          <Text style={{ color: colors.onColor, fontWeight: '700', fontSize: 17 }}>
            {onRepsStep ? 'Siguiente: peso' : withReps ? 'Guardar progreso' : ladder ? 'Guardar escalera' : 'Guardar'}
          </Text>
        )}
      </TouchableOpacity>

      {withReps && (
        // En el primer paso ocupa su sitio sin verse: el botón principal no se mueve.
        <TouchableOpacity
          onPress={() => { setError(''); setStep('reps') }}
          disabled={onRepsStep || busy}
          accessibilityElementsHidden={onRepsStep}
          accessibilityRole="button"
          style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', opacity: onRepsStep ? 0 : 1 }}
        >
          <Text style={{ color: colors.textSecondary, fontSize: 15 }}>
            {onRepsStep ? ' ' : ladder ? 'Volver a la escalera' : `Volver a ${repsValue} reps`}
          </Text>
        </TouchableOpacity>
      )}
    </BottomSheetModal>
  )
}
