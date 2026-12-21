import { describe, expect, it } from 'vitest'
import roster from '../../../docs/canon/roster.json' with { type: 'json' }
import { FOE_SLOTS, foeLook } from '../src/foes.js'
import { GAMES } from '../src/ids.js'
import { foeSet } from '../src/sprites/index.js'
import { print, sound } from './sound.js'

describe('foes', () => {
  it('names the canon’s 90 slots', () => expect([...FOE_SLOTS].sort()).toEqual(roster.slots.map((s) => s.id).sort()))
  it.each(GAMES)('draws all 90 in %s, each one different, facing the party', (game) => {
    const seen = FOE_SLOTS.map((subject) => { const b = foeSet({ game, subject, actions: ['idle'] }); sound(b); return print(b, 'idle') })
    expect(new Set(seen).size).toBe(90)
  })
  it('answers any id, and never gives a foe an Uma’s ears', () => {
    for (const game of GAMES) for (const id of ['', 'x', 'something-new', 'arclight.outer.queen', 'UPPER case!']) { const l = foeLook(game, id); if (l.kind === 'woman') expect(l.spec.traits.ears).not.toBe('uma'); sound(foeSet({ game, subject: id, actions: ['idle'] })) }
  })
})
