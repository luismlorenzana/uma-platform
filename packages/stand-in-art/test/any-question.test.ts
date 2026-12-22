import { describe, expect, it } from 'vitest'
import { GAMES, SLOT_KINDS, standIn } from '../src/index.js'
import { whole } from './every-slot.js'

describe('standIn', () => {
  it.each(GAMES)('never throws, whatever %s is asked', (game) => {
    for (const { kind } of SLOT_KINDS) for (const subject of ['', '🐴', 'a'.repeat(300), '../..', '<script>', 'arclight.outer.queen', '0'])
      for (const look of [undefined, '', 'nonsense', 'rain', 'awakened/hit']) { const art = standIn({ game, kind, subject, ...(look === undefined ? {} : { look }), mood: 'nonsense' as never }); whole(art.url); expect(art.width).toBeGreaterThan(0) }
  })
})
