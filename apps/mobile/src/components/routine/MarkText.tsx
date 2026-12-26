import { Text } from 'react-native'
import { UNIT_LABELS } from '@/constants/units'
import { formatNumber } from '@/utils/format'

type MarkPart = { text: string; bold: boolean }

function getMarkParts(perf: any, unit: string): MarkPart[] {
  if (!perf || !perf.value) return [{ text: 'Sin marca todavía', bold: false }]
  if (unit === 'REPS_AND_WEIGHT') {
    const reps = perf.reps
    const weight = perf.weight
    if (reps != null && weight != null)
      return [
        { text: `${reps}`, bold: true },
        { text: ' reps \u00D7 ', bold: false },
        { text: formatNumber(weight), bold: true },
        { text: ' kg', bold: false },
      ]
    if (weight != null) return [{ text: formatNumber(weight), bold: true }, { text: ' kg', bold: false }]
    if (reps != null) return [{ text: `${reps}`, bold: true }, { text: ' reps', bold: false }]
    return [{ text: 'Sin marca', bold: false }]
  }
  if (unit === 'KG') {
    const v = perf.weight ?? perf.value
    if (v != null) return [{ text: formatNumber(v), bold: true }, { text: ' kg', bold: false }]
    return [{ text: 'Sin marca', bold: false }]
  }
  if (unit === 'REPS') {
    const v = perf.reps ?? perf.value
    if (v != null) return [{ text: formatNumber(v), bold: true }, { text: ' reps', bold: false }]
    return [{ text: 'Sin marca', bold: false }]
  }
  if (unit === 'MIN') {
    if (perf.value != null) return [{ text: formatNumber(perf.value), bold: true }, { text: ' min', bold: false }]
    return [{ text: 'Sin marca', bold: false }]
  }
  if (unit === 'SEC') {
    if (perf.value != null) return [{ text: formatNumber(perf.value), bold: true }, { text: ' seg', bold: false }]
    return [{ text: 'Sin marca', bold: false }]
  }
  if (unit === 'M') {
    if (perf.value != null) return [{ text: formatNumber(perf.value), bold: true }, { text: ' m', bold: false }]
    return [{ text: 'Sin marca', bold: false }]
  }
  // Fallback: usa UNIT_LABELS sin repetir la unidad si ya viene incluida
  const label = UNIT_LABELS[unit] || unit
  if (perf.value == null) return [{ text: 'Sin marca', bold: false }]
  return [{ text: formatNumber(perf.value), bold: true }, { text: ` ${label}`, bold: false }]
}

function formatMarkPlain(perf: any, unit: string): string {
  return getMarkParts(perf, unit)
    .map((p) => p.text)
    .join('')
}

// Marca con numeros en bold y unidades en regular. Dark-mode via colores inyectados.
export function MarkText({
  perf,
  unit,
  baseColor,
  strongColor,
}: {
  perf: any
  unit: string
  baseColor: string
  strongColor: string
}) {
  const parts = getMarkParts(perf, unit)
  const plain = formatMarkPlain(perf, unit)
  return (
    <Text
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Marca: ${plain}`}
      numberOfLines={2}
      style={{ color: baseColor, fontSize: 16, flexShrink: 1, flexWrap: 'wrap' }}
    >
      {parts.map((p, i) =>
        p.bold ? (
          <Text key={i} style={{ fontWeight: '700', color: strongColor }}>
            {p.text}
          </Text>
        ) : (
          <Text key={i}>{p.text}</Text>
        ),
      )}
    </Text>
  )
}
