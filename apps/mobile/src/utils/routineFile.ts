import { EQUIPMENT_LABELS } from '@/constants/equipment'
import { DAY_LIST } from './dayHelpers'

/** Ejercicio disponible para el usuario (de myExercisesForRoutine). */
export interface LibraryExercise {
  id: string
  name: string
  unit: string
  group?: { name: string } | null
  equipment?: string | null
  myPerformance?: { value: number; reps?: number | null; weight?: number | null } | null
}

export interface SavedDay {
  dayOfWeek: number
  name?: string | null
  exercises: Array<{ sortOrder: number; exercise: { id: string } }>
}

export interface ImportDay {
  dayOfWeek: number
  name: string | null
  exerciseIds: string[]
}

export interface NewExercise {
  /** Ocupa su lugar en exerciseIds hasta que se crea. */
  key: string
  name: string
  unit: string
  equipment?: string
}

/** Marca que trae el archivo para un ejercicio. */
export interface FileMark {
  value: number
  reps?: number
  weight?: number
}

export interface ImportPlan {
  /** Por id (o key de uno nuevo). Solo se usan si no se conservan las propias. */
  marks: Record<string, FileMark>
  days: ImportDay[]
  /** Ejercicios del archivo que el usuario no tiene: se crean sin grupo. */
  newExercises: NewExercise[]
}

const UNITS = ['KG', 'REPS', 'MIN', 'SEC', 'M', 'REPS_AND_WEIGHT']

/** Arma el texto del archivo: la rutina semanal y todos mis ejercicios. */
export function buildRoutineFile(days: SavedDay[], library: LibraryExercise[]): string {
  const byId = new Map(library.map((e) => [e.id, e]))
  const describe = (e: LibraryExercise) => ({
    nombre: e.name,
    unidad: e.unit,
    grupo: e.group?.name,
    equipo: e.equipment || undefined,
  })

  const rutina = [...days]
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
    .filter((day) => day.exercises.length > 0)
    .map((day) => ({
      dia: DAY_LIST[day.dayOfWeek],
      nombre: day.name || undefined,
      ejercicios: [...day.exercises]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .flatMap((re) => {
          const exercise = byId.get(re.exercise.id)
          return exercise ? [describe(exercise)] : []
        }),
    }))

  // Al importar, las marcas solo se usan si se pide no conservar las propias.
  const misEjercicios = library.map((e) => {
    const mark = e.myPerformance
    return {
      ...describe(e),
      marca: mark && mark.value > 0 ? { valor: mark.value, reps: mark.reps, pesoKg: mark.weight } : null,
    }
  })

  return JSON.stringify({ app: 'fit-app', version: 1, rutina, misEjercicios }, null, 2)
}

/** Ignora mayúsculas, tildes y espacios de más. */
function normalize(text: unknown): string {
  return typeof text === 'string'
    ? text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()
    : ''
}

/**
 * Lee un archivo de rutina y lo cruza con los ejercicios del usuario.
 * Cada ejercicio puede ser solo el nombre o { nombre, unidad, grupo }.
 * Lanza un Error con un mensaje para mostrar si el archivo no sirve.
 */
export function parseRoutineFile(text: string, library: LibraryExercise[]): ImportPlan {
  let file: any
  try {
    file = JSON.parse(text.trim().replace(/^```(json)?\s*|\s*```$/g, ''))
  } catch {
    throw new Error('El contenido no es un JSON válido.')
  }
  if (!Array.isArray(file?.rutina) || file.rutina.length === 0) {
    throw new Error('No encontré la lista "rutina" con los días.')
  }

  const dayNames = DAY_LIST.map(normalize)
  const created = new Map<string, NewExercise>()
  const seen = new Set<number>()

  const days: ImportDay[] = file.rutina.map((day: any) => {
    const dayOfWeek = dayNames.indexOf(normalize(day?.dia))
    if (dayOfWeek < 0) throw new Error(`Día no reconocido: "${day?.dia ?? ''}".`)
    if (seen.has(dayOfWeek)) throw new Error(`El ${DAY_LIST[dayOfWeek]} está repetido.`)
    seen.add(dayOfWeek)
    if (!Array.isArray(day.ejercicios)) {
      throw new Error(`Al ${DAY_LIST[dayOfWeek]} le falta la lista "ejercicios".`)
    }

    const ids: string[] = []
    for (const item of day.ejercicios) {
      const wanted = typeof item === 'string' ? { nombre: item } : item
      const matches = library.filter((e) => normalize(e.name) === normalize(wanted?.nombre))
      // Con nombres repetidos, gana el que coincida en grupo y unidad.
      const score = (e: LibraryExercise) =>
        (normalize(e.group?.name) === normalize(wanted.grupo) ? 2 : 0) + (e.unit === wanted.unidad ? 1 : 0)
      const [best] = matches.sort((a, b) => score(b) - score(a))
      let id = best?.id
      if (!id) {
        const exerciseName = typeof wanted?.nombre === 'string' ? wanted.nombre.trim().replace(/\s+/g, ' ') : ''
        if (exerciseName.length < 2 || exerciseName.length > 100) {
          throw new Error(`Hay un ejercicio sin un nombre válido el ${DAY_LIST[dayOfWeek]}.`)
        }
        id = `new:${normalize(exerciseName)}`
        if (!created.has(id)) {
          created.set(id, {
            key: id,
            name: exerciseName,
            unit: UNITS.includes(wanted.unidad) ? wanted.unidad : 'KG',
            ...(EQUIPMENT_LABELS[wanted.equipo] ? { equipment: wanted.equipo as string } : {}),
          })
        }
      }
      if (!ids.includes(id)) ids.push(id)
    }

    const name = typeof day.nombre === 'string' ? day.nombre.trim().slice(0, 100) : ''
    return { dayOfWeek, name: name || null, exerciseIds: ids }
  })

  // Un día sin ejercicios se deja como está.
  const usable = days.filter((d) => d.exerciseIds.length > 0)
  const newExercises = [...created.values()]
  const saved: any[] = Array.isArray(file.misEjercicios) ? file.misEjercicios : []
  const marks: Record<string, FileMark> = {}
  for (const id of new Set(usable.flatMap((d) => d.exerciseIds))) {
    const own = library.find((e) => e.id === id)
    const target = own ?? created.get(id)!
    const group = normalize(own?.group?.name)
    const same = saved.filter((s) => normalize(s?.nombre) === normalize(target.name) && s.unidad === target.unit)
    const mark = fileMark((same.find((s) => normalize(s.grupo) === group) ?? same[0])?.marca, target.unit)
    if (mark) marks[id] = mark
  }

  return { days: usable, newExercises, marks }
}

/** La marca del archivo, o null si no alcanza para guardarla. */
function fileMark(raw: any, unit: string): FileMark | null {
  const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0
  if (unit === 'REPS_AND_WEIGHT') {
    if (!Number.isInteger(raw?.reps) || !positive(raw.reps) || !positive(raw.pesoKg)) return null
    return { value: raw.reps * raw.pesoKg, reps: raw.reps, weight: raw.pesoKg }
  }
  return positive(raw?.valor) ? { value: raw.valor } : null
}
