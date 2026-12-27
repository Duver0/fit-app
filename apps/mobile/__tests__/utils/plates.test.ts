import { describe, it, expect } from 'vitest'
import { addPlate, fromKg, guessUnit, platesFor, toKg, usuallyUsesBar, weightPlates } from '@/utils/plates'

describe('platesFor', () => {
  it('reparte el peso a los dos lados de la barra', () => {
    expect(platesFor(60, weightPlates('kg', 20))).toEqual([20])
    expect(platesFor(52.5, weightPlates('kg', 20))).toEqual([10, 5, 1.25])
    expect(platesFor(115, weightPlates('lb', 45))).toEqual([35])
    expect(platesFor(20, weightPlates('kg', 20))).toEqual([])
  })

  it('sin barra cada disco cuenta una vez', () => {
    expect(platesFor(14, weightPlates('kg', 0))).toEqual([10, 2.5, 1, 0.5])
    expect(platesFor(12, weightPlates('lb', 0))).toEqual([10, 1, 1])
  })

  it('no se cuelga con pesos imposibles o enormes', () => {
    expect(platesFor(5, weightPlates('kg', 20))).toEqual([])
    expect(platesFor(0, weightPlates('kg', 0))).toEqual([])
    expect(platesFor(99999, weightPlates('kg', 0)).length).toBeLessThanOrEqual(40)
  })
})

describe('sumar y convertir', () => {
  it('suma sin errores de decimales', () => {
    let total = 20
    for (let i = 0; i < 9; i++) total = addPlate(total, 1.25, weightPlates('kg', 20))
    expect(total).toBe(42.5)
    expect(addPlate(5, -10, weightPlates('kg', 0))).toBe(0)
  })

  it('una marca en libras vuelve a ser la misma al guardarla', () => {
    for (let lb = 1; lb <= 400; lb += 0.5) expect(fromKg(toKg(lb, 'lb'), 'lb')).toBe(lb)
  })
})

describe('opciones iniciales', () => {
  it('detecta la unidad en que se registró', () => {
    expect(guessUnit(52.163, 'kg')).toBe('lb')
    expect(guessUnit(57.5, 'lb')).toBe('kg')
    expect(guessUnit(null, 'lb')).toBe('lb')
  })

  it('propone barra solo donde se suele usar', () => {
    expect(usuallyUsesBar('Press banca')).toBe(true)
    expect(usuallyUsesBar('Curl con barra')).toBe(true)
    expect(usuallyUsesBar('Press banca mancuernas')).toBe(false)
    expect(usuallyUsesBar('Sentadilla búlgara')).toBe(false)
    expect(usuallyUsesBar('Jalón al pecho')).toBe(false)
  })
})
