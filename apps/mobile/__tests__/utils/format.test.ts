import { describe, it, expect } from 'vitest'
import { formatNumber, parseDecimal, toInputValue } from '../../src/utils/format'

describe('format', () => {
  it('lee decimales con coma y con punto', () => {
    expect(parseDecimal('52,5')).toBe(52.5)
    expect(parseDecimal('52.5')).toBe(52.5)
    expect(parseDecimal(' 60 ')).toBe(60)
    expect(parseDecimal('60,')).toBe(60)
  })

  it('rechaza lo que no es un número en vez de cortarlo', () => {
    for (const text of ['', 'abc', '52kg', '1.234,5', '-5']) expect(parseDecimal(text)).toBeNaN()
  })

  it('muestra como máximo un decimal, con coma', () => {
    expect(formatNumber(52.163)).toBe('52,2')
    expect(formatNumber(60)).toBe('60')
  })

  it('para editar conserva el valor exacto', () => {
    expect(parseDecimal(toInputValue(52.163))).toBe(52.163)
    expect(toInputValue(null)).toBe('')
    expect(toInputValue(0)).toBe('')
  })
})
