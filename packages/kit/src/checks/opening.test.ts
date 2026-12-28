import { describe, expect, it } from 'vitest'
import { verifyOpening, type Opening } from './opening.js'

const digest = 'a'.repeat(64)
const proof = { save: digest, day: digest, first: digest, second: digest }

describe('the pack that actually played', () => {
  it('accepts all four receipts together', () => {
    expect(verifyOpening(proof, digest)).toBe(digest)
  })
  for (const key of Object.keys(proof) as (keyof Opening)[]) {
    it(`requires the supplied digest on ${key}`, () => {
      expect(() => verifyOpening({ ...proof, [key]: 'b'.repeat(64) }, digest)).toThrow(key)
      expect(() => verifyOpening({ ...proof, [key]: undefined }, digest)).toThrow(key)
    })
  }
})
