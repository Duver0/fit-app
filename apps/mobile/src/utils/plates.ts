import { KG_TO_LB } from '@/constants/units'

export type WeightUnit = 'kg' | 'lb'

export interface PlateSet {
  /** Valor de cada disco, de mayor a menor. */
  plates: readonly number[]
  /** Peso de la barra vacía (0 = sin barra). */
  bar: number
  /** Con barra, cada disco se pone a los dos lados. */
  sides: 1 | 2
}

/** Barras disponibles en cada unidad; 0 es para mancuernas, poleas y máquinas. */
export const BARS: Record<WeightUnit, readonly number[]> = { kg: [20, 10, 0], lb: [45, 25, 0] }

const BAR_PLATES: Record<WeightUnit, readonly number[]> = {
  kg: [25, 20, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
}
const LOOSE_PLATES: Record<WeightUnit, readonly number[]> = {
  kg: [20, 10, 5, 2.5, 1, 0.5],
  lb: [45, 25, 10, 5, 2.5, 1],
}
export function weightPlates(unit: WeightUnit, bar: number): PlateSet {
  return bar > 0
    ? { plates: BAR_PLATES[unit], bar, sides: 2 }
    : { plates: LOOSE_PLATES[unit], bar: 0, sides: 1 }
}

/** Suma sin arrastrar errores de decimales (0,1 + 0,2). */
const clean = (value: number) => Math.round(value * 1000) / 1000

/** Discos necesarios para llegar a un total. Lo que no se pueda formar se ignora. */
export function platesFor(total: number, { plates, bar, sides }: PlateSet): number[] {
  let rest = clean((total - bar) / sides)
  const result: number[] = []
  for (const plate of plates) {
    while (rest >= plate - 0.0005 && result.length < 40) {
      result.push(plate)
      rest = clean(rest - plate)
    }
  }
  return result
}

/** Total tras poner o quitar un disco. */
export function addPlate(total: number, plate: number, { sides }: PlateSet): number {
  return Math.max(0, clean(total + plate * sides))
}

export const toKg = (value: number, unit: WeightUnit) =>
  unit === 'kg' ? value : clean(value / KG_TO_LB)

export const fromKg = (kg: number, unit: WeightUnit) =>
  unit === 'kg' ? kg : Math.round(kg * KG_TO_LB * 10) / 10

const isMultiple = (value: number, step: number) => {
  const times = value / step
  return Math.abs(times - Math.round(times)) < 0.02
}

/** Unidad en la que se registró una marca: la que da un número redondo. */
export function guessUnit(kg: number | null | undefined, fallback: WeightUnit): WeightUnit {
  if (!kg) return fallback
  if (isMultiple(kg, 0.5)) return 'kg'
  return isMultiple(kg * KG_TO_LB, 1) ? 'lb' : fallback
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

/** ¿Suele hacerse con barra? Solo decide la opción inicial; se recuerda la que se elija. */
export function usuallyUsesBar(exerciseName: string): boolean {
  const name = normalize(exerciseName)
  if (/mancuerna|maquina|polea|smith|bulgara|hack|kettlebell/.test(name)) return false
  return /barra|press banca|press militar|sentadilla|peso muerto|hip thrust/.test(name)
}
