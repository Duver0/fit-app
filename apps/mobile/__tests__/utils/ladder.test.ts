import { describe, expect, it } from 'vitest'
import { ladderReps } from '../../src/utils/ladder'

describe('ladderReps', () => {
  it('suma desde 3 hasta el último escalón', () => {
    expect(ladderReps(2)).toBe(0)
    expect(ladderReps(3)).toBe(3)
    expect(ladderReps(7)).toBe(25)
  })
})
