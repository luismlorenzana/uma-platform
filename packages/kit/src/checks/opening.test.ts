import { describe, expect, it } from 'vitest'
import { verifyOpening, type Opening } from './opening.js'

const digest = 'a'.repeat(64)
const proof = { save: digest, day: digest, first: digest, second: digest }

describe('the pack that actually played', () => {
  it('accepts all four receipts together', () => {
    expect(verifyOpening(proof, digest)).toBe(digest)
  })
  it('recognizes only the template’s direct route and still requires both opening parts', () => {
    const direct = { ...proof, day: undefined }
    expect(verifyOpening(direct, digest, 'opening-1')).toBe(digest)
    expect(() => verifyOpening(proof, digest, 'opening-1')).toThrow('Unexpected first day')
    expect(() => verifyOpening({ ...direct, first: undefined }, digest, 'opening-1')).toThrow('first')
    expect(() => verifyOpening({ ...direct, second: undefined }, digest, 'opening-1')).toThrow('second')
  })
  for (const key of Object.keys(proof) as (keyof Opening)[]) {
    it(`requires the supplied digest on ${key}`, () => {
      expect(() => verifyOpening({ ...proof, [key]: 'b'.repeat(64) }, digest)).toThrow(key)
      expect(() => verifyOpening({ ...proof, [key]: undefined }, digest)).toThrow(key)
    })
  }
})
