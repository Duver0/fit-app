import { useState, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Pressable,
} from 'react-native'
import { useTheme } from '../../theme/ThemeProvider'
import BottomSheetModal from './BottomSheetModal'
import { NumberSpinner } from './NumberSpinner'
import { formatNumber, parseDecimal, toInputValue } from '../../utils/format'

// ── Conversion helpers ────────────────────────────────────────────────
const KG_TO_LB = 2.20462

function kgToLbText(kg: number): string {
  return formatNumber(kg * KG_TO_LB, 1)
}

/** Escribir en un campo actualiza el otro; vaciarlo vacía ambos. */
function convert(text: string, factor: number, decimals: number): string {
  const value = parseDecimal(text)
  return value > 0 ? formatNumber(value * factor, decimals) : ''
}

const UNIT_LABELS: Record<string, string> = {
  KG: 'kg',
  REPS: 'reps',
  REPS_AND_WEIGHT: 'reps + peso',
  MIN: 'min',
  SEC: 'seg',
  M: 'm',
}

// ── Types ─────────────────────────────────────────────────────────────
export type UpsertMarkData =
  | { kind: 'REPS_AND_WEIGHT'; reps: number; weight: number }
  | { kind: 'KG'; value: number }
  | { kind: 'SIMPLE'; value: number }

type Props = {
  visible: boolean
  onClose: () => void
  /** El formulario sigue abierto hasta que quien lo usa ponga `visible` en false. */
  onSave: (data: UpsertMarkData) => void
  unit: string
  exerciseName: string
  /** Marca actual, para partir de ella */
  current?: { value?: number | null; reps?: number | null; weight?: number | null } | null
  isSaving?: boolean
}

// ── Component ─────────────────────────────────────────────────────────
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

  const [reps, setReps] = useState('')
  // Un solo par de campos: el peso, o el valor si la unidad es simple.
  const [amount, setAmount] = useState('')
  const [amountLb, setAmountLb] = useState('')
  const [error, setError] = useState('')

  const currentAmount = unit === 'REPS_AND_WEIGHT' ? current?.weight : current?.value
  const currentReps = current?.reps

  // Cada vez que se abre parte de la marca actual, aunque antes se haya cancelado.
  useEffect(() => {
    if (!visible) return
    setReps(currentReps ? String(currentReps) : '')
    setAmount(toInputValue(currentAmount))
    setAmountLb(currentAmount ? kgToLbText(currentAmount) : '')
    setError('')
  }, [visible, currentReps, currentAmount])

  // Focus state for kg/lb inputs
  const [kgFocused, setKgFocused] = useState(false)
  const [lbFocused, setLbFocused] = useState(false)
  const kgRef = useRef<TextInput>(null)
  const lbRef = useRef<TextInput>(null)

  const handleSave = () => {
    const value = parseDecimal(amount)
    if (unit === 'REPS_AND_WEIGHT') {
      const r = parseInt(reps, 10)
      if (!(r >= 1)) return setError('Escribe cuántas repeticiones hiciste')
      if (!(value > 0)) return setError('Escribe el peso, por ejemplo 52,5')
      return onSave({ kind: 'REPS_AND_WEIGHT', reps: r, weight: value })
    }
    if (!(value > 0)) return setError('Escribe un número mayor que 0')
    onSave({ kind: unit === 'KG' ? 'KG' : 'SIMPLE', value })
  }

  // ── Reusable kg/lb input row ─────────────────────────────────────
  const renderKgLbInputs = () => (
    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
      <Pressable
        onPress={() => kgRef.current?.focus()}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.background,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: kgFocused ? colors.primaryText : colors.border,
          overflow: 'hidden',
        }}
      >
        <TextInput
          ref={kgRef}
          value={amount}
          onChangeText={(t) => {
            setAmount(t)
            setAmountLb(convert(t, KG_TO_LB, 1))
            setError('')
          }}
          placeholder="50"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          maxLength={7}
          accessibilityLabel="Peso en kilogramos"
          onFocus={() => setKgFocused(true)}
          onBlur={() => setKgFocused(false)}
          underlineColorAndroid="transparent"
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 22,
            textAlign: 'center',
            paddingVertical: 14,
            minWidth: 0,
            // @ts-ignore — outlineStyle soportado por RN Web
            outlineStyle: 'none',
          }}
        />
        <Text style={{ color: colors.textSecondary, fontSize: 15, fontWeight: '900', paddingRight: 4, marginRight: 4 }}>
          kg
        </Text>
      </Pressable>
      <Pressable
        onPress={() => lbRef.current?.focus()}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.background,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: lbFocused ? colors.primaryText : colors.border,
          overflow: 'hidden',
        }}
      >
        <TextInput
          ref={lbRef}
          value={amountLb}
          onChangeText={(t) => {
            setAmountLb(t)
            setAmount(convert(t, 1 / KG_TO_LB, 3))
            setError('')
          }}
          placeholder="110"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          maxLength={7}
          accessibilityLabel="Peso en libras"
          onFocus={() => setLbFocused(true)}
          onBlur={() => setLbFocused(false)}
          underlineColorAndroid="transparent"
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 22,
            textAlign: 'center',
            paddingVertical: 14,
            minWidth: 0,
            // @ts-ignore — outlineStyle soportado por RN Web
            outlineStyle: 'none',
          }}
        />
        <Text style={{ color: colors.textSecondary, fontSize: 15, fontWeight: '900', paddingRight: 4, marginRight: 4 }}>
          lb
        </Text>
      </Pressable>
    </View>
  )

  // ── Render ────────────────────────────────────────────────────────
  return (
    <BottomSheetModal visible={visible} onClose={onClose}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 4 }}>
        {current?.value ? 'Actualizar marca' : 'Registrar marca'}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: 20 }}>
        {exerciseName}
      </Text>

      {unit === 'REPS_AND_WEIGHT' ? (
        <>
          <Text style={{ textAlign: 'center', color: colors.textSecondary, fontSize: 13, marginBottom: 6 }}>
            Repeticiones
          </Text>
          <NumberSpinner
            value={reps}
            onChange={(t) => {
              setReps(t)
              setError('')
            }}
            step={1}
            min={1}
            max={99}
            decimals={0}
            unit="reps"
            accessibilityLabel="Repeticiones"
          />
          <View style={{ height: 20 }} />
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>
            Peso
          </Text>
          {renderKgLbInputs()}
        </>
      ) : unit === 'KG' ? (
        <>
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>Peso</Text>
          {renderKgLbInputs()}
        </>
      ) : (
        <>
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>
            Valor ({UNIT_LABELS[unit] || unit})
          </Text>
          <TextInput
            value={amount}
            onChangeText={(t) => {
              setAmount(t)
              setError('')
            }}
            accessibilityLabel={`Valor en ${UNIT_LABELS[unit] || unit}`}
            placeholder="Tu marca"
            placeholderTextColor={colors.textSecondary}
            keyboardType="decimal-pad"
            style={{
              backgroundColor: colors.background,
              color: colors.text,
              borderRadius: 12,
              padding: 16,
              fontSize: 18,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          />
        </>
      )}

      {error ? (
        <Text accessibilityRole="alert" style={{ color: colors.errorText, fontSize: 14, marginBottom: 12 }}>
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
          marginBottom: 8,
          opacity: isSaving ? 0.6 : 1,
        }}
      >
        {isSaving ? (
          <ActivityIndicator color="#1A1A1A" />
        ) : (
          <Text style={{ color: '#1A1A1A', fontWeight: '600', fontSize: 16 }}>
            Guardar marca
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={onClose} style={{ padding: 12, alignItems: 'center' }}>
        <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
      </TouchableOpacity>
    </BottomSheetModal>
  )
}
