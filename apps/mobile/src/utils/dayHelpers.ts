/**
 * Day of week type (0 = Monday, 6 = Sunday)
 */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6

/**
 * Full day names in Spanish
 */
export const DAY_NAMES: Record<DayOfWeek, string> = {
  0: 'Lunes',
  1: 'Martes',
  2: 'Miércoles',
  3: 'Jueves',
  4: 'Viernes',
  5: 'Sábado',
  6: 'Domingo',
}

/** Nombres de lunes a domingo; el índice es el DayOfWeek. */
export const DAY_LIST: string[] = Object.values(DAY_NAMES)

/**
 * Returns the CURRENT day of the week as a DayOfWeek (0 = Monday ... 6 = Sunday).
 *
 * The app stores days with 0 = Monday, but JS `Date.getDay()` returns
 * 0 = Sunday, so we shift by +6 mod 7 to align with the app's convention.
 */
export function getTodayDayOfWeek(): DayOfWeek {
  const jsDay = new Date().getDay() // 0 = Sunday ... 6 = Saturday
  return ((jsDay + 6) % 7) as DayOfWeek
}
