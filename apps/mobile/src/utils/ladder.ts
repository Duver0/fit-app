export const FIRST_STEP = 3
export const REST_SECONDS = 15

/** Reps totales de una escalera: 3 + 4 + … + último escalón. */
export const ladderReps = (topStep: number) =>
  topStep < FIRST_STEP ? 0 : (topStep * (topStep + 1) - FIRST_STEP * (FIRST_STEP - 1)) / 2
