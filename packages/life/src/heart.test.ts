import { describe, expect, it } from 'vitest'
import { STRANGER, type Bond } from './bond.js'
import { closestShare, isFree } from './heart.js'

const at = (tier: Bond['tier']): Bond => ({ ...STRANGER, tier })
describe('how far the bonds have come', () => {
  it('counts the closest few, each along her own road', () => {
    const bonds = { a: at('true-love'), b: at('friend'), c: at('met'), d: at(null) }
    expect(closestShare({ bonds }, 2)).toBeCloseTo((1 + 0.4) / 2)
    expect(closestShare({ bonds }, 1)).toBe(1)
    // Fewer than it asks for: whoever's missing is a road not walked.
    expect(closestShare({ bonds: { a: at('true-love') } }, 4)).toBe(0.25)
    expect([closestShare({ bonds: {} }, 5), closestShare({ bonds }, 0)]).toEqual([0, 0])
  })
  it('knows when nothing’s going on', () => {
    expect(isFree({})).toBe(true)
    expect(isFree({ evening: { as: 'out', with: ['a'], stage: 'date' } as never })).toBe(false)
  })
})
