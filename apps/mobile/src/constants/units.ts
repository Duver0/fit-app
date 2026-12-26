/** Unidades en que se mide un ejercicio, en el orden en que se ofrecen al crearlo. */
export const UNITS = ['KG', 'REPS', 'REPS_AND_WEIGHT', 'MIN', 'SEC', 'M'] as const

export const UNIT_LABELS: Record<string, string> = {
  KG: 'kg',
  REPS: 'reps',
  REPS_AND_WEIGHT: 'reps + peso',
  MIN: 'min',
  SEC: 'seg',
  M: 'm',
}

/** En el ranking, reps + peso se compara por puntos (repeticiones × peso). */
export const RANKING_UNIT_LABELS: Record<string, string> = {
  ...UNIT_LABELS,
  REPS_AND_WEIGHT: 'pts',
}

export const KG_TO_LB = 2.20462
