import { DAY_LIST } from '@/utils/dayHelpers'
import { describe, it, expect } from 'vitest'
import { buildRoutineFile, parseRoutineFile, LibraryExercise } from '@/utils/routineFile'

const library: LibraryExercise[] = [
  { id: 'a', name: 'Press de banca', unit: 'KG', group: { name: 'Gym' } },
  { id: 'b', name: 'Sentadilla', unit: 'KG', group: { name: 'Gym' } },
  { id: 'c', name: 'Sentadilla', unit: 'REPS', group: { name: 'Casa' } },
]

describe('archivo de rutina', () => {
  it('lo exportado se vuelve a importar igual, en orden', () => {
    const text = buildRoutineFile(
      [
        {
          dayOfWeek: 2,
          name: 'Full',
          exercises: [
            { sortOrder: 1, exercise: { id: 'a' } },
            { sortOrder: 0, exercise: { id: 'c' } },
          ],
        },
      ],
      library,
    )
    expect(parseRoutineFile(text, library)).toEqual({
      days: [{ dayOfWeek: 2, name: 'Full', exerciseIds: ['c', 'a'] }],
      newExercises: [],
      marks: {},
    })
  })

  it('acepta solo nombres, sin tildes ni mayúsculas, y prepara los nuevos una sola vez', () => {
    const text = '{"rutina":[{"dia":"miercoles","ejercicios":["PRESS DE BANCA","Remo"]},{"dia":"Jueves","ejercicios":["Remo"]}]}'
    expect(parseRoutineFile(text, library)).toEqual({
      days: [
        { dayOfWeek: 2, name: null, exerciseIds: ['a', 'new:remo'] },
        { dayOfWeek: 3, name: null, exerciseIds: ['new:remo'] },
      ],
      newExercises: [{ key: 'new:remo', name: 'Remo', unit: 'KG' }],
      marks: {},
    })
  })

  it.each([
    ['hola', 'JSON'],
    ['{}', 'rutina'],
    ['{"rutina":[{"dia":"Funday","ejercicios":[]}]}', 'Día no reconocido'],
    ['{"rutina":[{"dia":"Lunes","ejercicios":[]},{"dia":"lunes","ejercicios":[]}]}', 'repetido'],
  ])('rechaza %s', (text, message) => {
    expect(() => parseRoutineFile(text, library)).toThrow(message)
  })
})

describe('marcas y equipo del archivo', () => {
  const file = JSON.stringify({
    rutina: [{ dia: DAY_LIST[1], ejercicios: ['Curl', { nombre: 'Remo', unidad: 'KG', equipo: 'PULLEY' }] }],
    misEjercicios: [
      { nombre: 'Curl', unidad: 'REPS_AND_WEIGHT', marca: { valor: 100, reps: 10, pesoKg: 10 } },
      { nombre: 'Remo', unidad: 'KG', marca: null },
    ],
  })
  const library = [{ id: 'a', name: 'curl', unit: 'REPS_AND_WEIGHT' }]

  it('lee la marca de los que la traen y el equipo de los nuevos', () => {
    const plan = parseRoutineFile(file, library)
    expect(plan.marks).toEqual({ a: { value: 100, reps: 10, weight: 10 } })
    expect(plan.newExercises).toEqual([{ key: 'new:remo', name: 'Remo', unit: 'KG', equipment: 'PULLEY' }])
  })

  it('no usa una marca de otra unidad', () => {
    expect(parseRoutineFile(file, [{ id: 'a', name: 'Curl', unit: 'KG' }]).marks).toEqual({})
  })
})
