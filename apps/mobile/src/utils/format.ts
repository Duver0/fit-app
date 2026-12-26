/** Lee un número escrito con coma o con punto ("52,5" y "52.5"). NaN si no es válido. */
export function parseDecimal(text: string): number {
  const normalized = text.trim().replace(',', '.')
  return /^\d*\.?\d+$|^\d+\.$/.test(normalized) ? parseFloat(normalized) : NaN
}

/** Número para mostrar: coma decimal y máximo un decimal ("52.163" → "52,2"). */
export function formatNumber(value: number, maxDecimals = 1): string {
  return String(Number(value.toFixed(maxDecimals))).replace('.', ',')
}

/** Número para editar: conserva todos los decimales, con coma. */
export function toInputValue(value?: number | null): string {
  return value ? String(value).replace('.', ',') : ''
}

/** Iniciales para avatares sin foto: "Ana Pérez" → "AP". */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2)
}
