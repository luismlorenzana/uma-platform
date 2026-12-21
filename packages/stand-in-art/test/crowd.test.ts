import { describe, expect, it } from 'vitest'
import { castSet } from '../src/sprites/index.js'
import { print } from './sound.js'

describe('a crowd', () => {
  it('never draws two of 200 Heroines alike, and always draws one the same', () => {
    const one = (i: number) => print(castSet({ game: 'farm', subject: `heroine-${i}`, look: 'spring', actions: ['idle'] }), 'idle')
    expect(new Set(Array.from({ length: 200 }, (_, i) => one(i))).size).toBe(200)
    expect(one(7)).toBe(one(7))
  })
})
