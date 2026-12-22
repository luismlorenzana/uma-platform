import { describe, expect, it } from 'vitest'
import { GROUPS, LAYERS, musicOf, slotOf } from '../review/moments.js'
import { GAMES } from '../src/ids.js'
import { layersOf, soundSlots, standInSound } from '../src/sound/index.js'
import { trackOf } from '../src/sound/music.js'

const print = (slot: string, game: (typeof GAMES)[number]): string => { const { samples } = standInSound(slot, game), b = new Int32Array(samples.buffer); let h = b.length; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i]!, 16777619); return h.toString(36) }

describe('the page to listen to', () => {
  it.each(GAMES)('has every sound of %s, once', (game) => {
    const shown = [...musicOf(game).flatMap(([names]) => names.split(' ').map((n) => `music/${n}`)), ...GROUPS[game].flatMap(([, moments]) => moments.flatMap(([names]) => names.split(' ').map(slotOf)))]
    expect([...shown].sort()).toEqual(soundSlots(game).filter((s) => !/^music\/.*\./.test(s)).sort())
    expect(LAYERS[game].map(([l]) => `music/fight.${l}`)).toEqual(layersOf(game, 'fight'))
  })
  it.each(GAMES)('puts two names on one button only when they are one sound in %s', (game) => {
    for (const [names] of GROUPS[game].flatMap(([, moments]) => moments)) { const [first, ...rest] = names.split(' ').map((n) => print(slotOf(n), game)); for (const r of rest) expect(r, names).toBe(first) }
    // Music is made from its track alone, so one track is one piece.
    for (const [names] of musicOf(game)) { const [first, ...rest] = names.split(' ').map((n) => trackOf(game, n)); for (const r of rest) expect(r, names).toEqual(first) }
  })
})
