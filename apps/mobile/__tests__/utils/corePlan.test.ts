import { describe, it, expect, vi } from 'vitest'

vi.mock('expo-av', () => ({ Audio: {} }))
vi.mock('@/lib/sound', () => ({ BEEP_SOURCE: 0, LONG_BEEP_SOURCE: 0 }))

import { drawPose, poseAt } from '@/components/timer/illustration/figure'
import { ILLUSTRATIONS } from '@/components/timer/illustration/poses'
import { CORE_EXERCISES } from '@/constants/coreExercises'
import { buildSegments, type RestMode } from '@/hooks/useCoreTimer'
import { buildPlan, swapExercise, workSlots, type PlanItem, type WorkSlot } from '@/utils/corePlan'

/** Azar reproducible. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Todo "izquierdo" va seguido de su "derecho", y no hay lados sueltos. */
function expectSidesPaired(plan: PlanItem[]) {
  plan.forEach((item, i) => {
    expect(!!item.side).toBe(!!item.exercise.sided)
    if (item.side === 'izquierdo') {
      expect(plan[i + 1]?.exercise.id).toBe(item.exercise.id)
      expect(plan[i + 1]?.side).toBe('derecho')
    }
    if (item.side === 'derecho') expect(plan[i - 1]?.side).toBe('izquierdo')
  })
}

const sessions: WorkSlot[][] = []
for (const minutes of [1, 2, 3, 5, 7, 10, 20, 60])
  for (const workTime of [5, 25, 40, 60])
    for (const intervalTime of [3, 10, 15])
      for (const restMode of ['none', 'half', 'thirds'] as RestMode[])
        sessions.push(workSlots(buildSegments({ totalTime: minutes * 60, workTime, intervalTime, restMode, restTime: 30 })))

describe('base de ejercicios', () => {
  it('es amplia y sin repetidos', () => {
    expect(CORE_EXERCISES.length).toBeGreaterThanOrEqual(70)
    expect(new Set(CORE_EXERCISES.map((e) => e.id)).size).toBe(CORE_EXERCISES.length)
    expect(new Set(CORE_EXERCISES.map((e) => e.name)).size).toBe(CORE_EXERCISES.length)
  })
})

describe('imágenes', () => {
  it('todos los ejercicios tienen foto o dibujo, y no sobra ninguno', () => {
    const withoutPhoto = CORE_EXERCISES.filter((e) => !e.photo).map((e) => e.id)
    expect(Object.keys(ILLUSTRATIONS).sort()).toEqual(withoutPhoto.sort())
  })

  it('los de un lado indican qué lado muestra la imagen', () => {
    CORE_EXERCISES.filter((e) => e.sided).forEach((e) =>
      expect(e.photo ? e.photoSide : ILLUSTRATIONS[e.id].side, e.id).toBeTruthy(),
    )
  })

  it('el dibujo nunca se rompe ni se sale durante la animación', () => {
    Object.entries(ILLUSTRATIONS).forEach(([id, illustration]) => {
      for (let ms = 0; ms < 9000; ms += 60) {
        const { bones, head } = drawPose(poseAt(illustration, ms), illustration.width)
        ;[head, ...bones.flatMap((b) => [b.from, b.to])].forEach(([x, y]) => {
          expect(x, id).toBeGreaterThan(24)
          expect(x, id).toBeLessThan(288)
          expect(y, id).toBeGreaterThan(18)
          expect(y, id).toBeLessThan(illustration.view === 'arriba' ? 194 : 172)
        })
      }
    })
  })
})

describe('buildPlan', () => {
  it('en cualquier sesión llena cada hueco y empareja los dos lados por igual', () => {
    sessions.forEach((slots, n) => {
      const plan = buildPlan(slots, seeded(n))
      expect(plan).toHaveLength(slots.length)
      expectSidesPaired(plan)
      plan.forEach((item, i) => {
        if (item.side !== 'izquierdo') return
        expect(slots[i].duration).toBe(slots[i + 1].duration)
        expect(slots[i].restAfter).toBe(false)
      })
    })
  })

  it('no repite ejercicios en una sesión normal ni encadena la misma zona', () => {
    const slots = Array.from({ length: 12 }, () => ({ duration: 40, restAfter: false }))
    for (let n = 0; n < 200; n++) {
      const started = buildPlan(slots, seeded(n)).filter((item) => item.side !== 'derecho')
      expect(new Set(started.map((i) => i.exercise.id)).size).toBe(started.length)
      started.slice(1).forEach((item, i) => expect(item.exercise.focus).not.toBe(started[i].exercise.focus))
    }
  })

  it('con el tiempo propone toda la base', () => {
    const slots = Array.from({ length: 12 }, () => ({ duration: 40, restAfter: false }))
    const seen = new Set<string>()
    for (let n = 0; n < 400; n++) buildPlan(slots, seeded(n * 7919)).forEach((i) => seen.add(i.exercise.id))
    expect(seen.size).toBe(CORE_EXERCISES.length)
  })

  it('sin huecos no propone nada', () => expect(buildPlan([])).toEqual([]))
})

describe('swapExercise', () => {
  it('cambia el ejercicio sin dejar nunca un lado suelto', () => {
    sessions.slice(0, 200).forEach((slots, n) => {
      const random = seeded(n + 1)
      const plan = buildPlan(slots, random)
      const index = Math.floor(random() * plan.length)
      const next = swapExercise(plan, index, random)
      expect(next).toHaveLength(plan.length)
      expect(next[index].exercise.id).not.toBe(plan[index].exercise.id)
      expectSidesPaired(next)
    })
  })
})
