import { CORE_EXERCISES, type CoreExercise, type CoreFocus } from '@/constants/coreExercises'
import type { Segment } from '@/hooks/useCoreTimer'

export type Side = 'izquierdo' | 'derecho'

export interface PlanItem {
  exercise: CoreExercise
  /** Solo en ejercicios de un lado; el derecho va siempre justo después del izquierdo. */
  side?: Side
}

/** Hueco de trabajo de la sesión. */
export interface WorkSlot {
  duration: number
  /** Le sigue un descanso largo (no un intervalo). */
  restAfter: boolean
}

type Random = () => number

export function workSlots(segments: Segment[]): WorkSlot[] {
  return segments.flatMap((segment, i) =>
    segment.type === 'work'
      ? [{ duration: segment.duration, restAfter: segments[i + 1]?.type === 'rest' }]
      : [],
  )
}

/**
 * ¿Caben aquí los dos lados? Hacen falta dos huecos seguidos, de la misma
 * duración y sin un descanso en medio, para trabajar ambos por igual.
 */
function fitsBothSides(slots: WorkSlot[], i: number): boolean {
  return i + 1 < slots.length && slots[i].duration === slots[i + 1].duration && !slots[i].restAfter
}

const bothSides = (exercise: CoreExercise): PlanItem[] => [
  { exercise, side: 'izquierdo' },
  { exercise, side: 'derecho' },
]

function pickRandom<T>(list: T[], random: Random): T {
  return list[Math.floor(random() * list.length)]
}

/** Elige sin repetir y repartiendo el trabajo entre las distintas zonas. */
function choose(
  options: { used: Set<string>; previous?: CoreExercise; allowSided: boolean; focusCount: Map<CoreFocus, number> },
  random: Random,
): CoreExercise {
  const { used, previous, allowSided, focusCount } = options
  const valid = CORE_EXERCISES.filter((e) => (allowSided || !e.sided) && e.id !== previous?.id)

  let candidates = valid.filter((e) => !used.has(e.id))
  if (candidates.length === 0) {
    // Sesión muy larga: ya salieron todos, se empieza otra vuelta.
    used.clear()
    candidates = valid
  }

  const otherFocus = candidates.filter((e) => e.focus !== previous?.focus)
  if (otherFocus.length > 0) candidates = otherFocus

  const count = (e: CoreExercise) => focusCount.get(e.focus) ?? 0
  const least = Math.min(...candidates.map(count))
  return pickRandom(candidates.filter((e) => count(e) === least), random)
}

/** Propone un ejercicio para cada hueco de trabajo. */
export function buildPlan(slots: WorkSlot[], random: Random = Math.random): PlanItem[] {
  const plan: PlanItem[] = []
  const used = new Set<string>()
  const focusCount = new Map<CoreFocus, number>()

  while (plan.length < slots.length) {
    const exercise = choose(
      { used, previous: plan[plan.length - 1]?.exercise, allowSided: fitsBothSides(slots, plan.length), focusCount },
      random,
    )
    used.add(exercise.id)
    const items = exercise.sided ? bothSides(exercise) : [{ exercise }]
    focusCount.set(exercise.focus, (focusCount.get(exercise.focus) ?? 0) + items.length)
    plan.push(...items)
  }

  return plan
}

/**
 * Cambia el ejercicio de la posición `index` por otro. Si es de un lado, cambia
 * los dos huecos a la vez: nunca queda un lado suelto.
 */
export function swapExercise(plan: PlanItem[], index: number, random: Random = Math.random): PlanItem[] {
  const start = plan[index].side === 'derecho' ? index - 1 : index
  const size = plan[start].side ? 2 : 1
  const used = new Set(plan.map((item) => item.exercise.id))
  const pick = (previous: CoreExercise, allowSided: boolean) =>
    choose({ used, previous, allowSided, focusCount: new Map() }, random)

  const first = pick(plan[start].exercise, size === 2)
  let replacement: PlanItem[] = first.sided ? bothSides(first) : [{ exercise: first }]
  if (replacement.length < size) {
    used.add(first.id)
    replacement = [...replacement, { exercise: pick(first, false) }]
  }

  return [...plan.slice(0, start), ...replacement, ...plan.slice(start + size)]
}
