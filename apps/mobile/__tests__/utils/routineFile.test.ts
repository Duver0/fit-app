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
      missing: [],
    })
  })

  it('acepta solo nombres, sin tildes ni mayúsculas, y avisa los que faltan', () => {
    const text = '{"rutina":[{"dia":"miercoles","ejercicios":["PRESS DE BANCA","Remo"]},{"dia":"Jueves","ejercicios":["Remo"]}]}'
    expect(parseRoutineFile(text, library)).toEqual({
      days: [{ dayOfWeek: 2, name: null, exerciseIds: ['a'] }],
      missing: ['Remo'],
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
