import { describe, expect, it } from 'vitest'
import { STRANGER, type Bond } from './bond.js'
import { closestShare, isFree } from './heart.js'

const at = (tier: Bond['tier']): Bond => ({ ...STRANGER, tier })
describe('how far the bonds have come', () => {
  it('counts the closest few, each along her own road', () => {
    const bonds = { a: at('true-love'), b: at('friend'), c: at('met'), d: at(null) }, cast = {}
    expect(closestShare({ bonds, cast }, 2)).toBeCloseTo((1 + 0.4) / 2)
    expect(closestShare({ bonds, cast }, 1)).toBe(1)
    // Fewer than it asks for: whoever's missing is a road not walked.
    expect(closestShare({ bonds: { a: at('true-love') }, cast }, 4)).toBe(0.25)
    expect([closestShare({ bonds: {}, cast }, 5), closestShare({ bonds, cast }, 0)]).toEqual([0, 0])
  })
  it('takes a friend’s road to be whole at its own end', () => {
    expect(closestShare({ bonds: { a: at('trusted') }, cast: { a: { courtshipRestricted: true } } }, 1)).toBe(1)
    expect(closestShare({ bonds: { a: at('trusted') }, cast: { a: {} } }, 1)).toBeCloseTo(0.6)
  })
  it('knows when nothing’s going on', () => {
    expect(isFree({})).toBe(true)
    expect(isFree({ evening: { as: 'out', with: ['a'], stage: 'date' } as never })).toBe(false)
  })
})
