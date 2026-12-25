import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FOE_SLOTS, foeLook } from '../src/foes.js'
import { GAMES, type Game } from '../src/ids.js'
import { foeSet, WEAPONS } from '../src/sprites/index.js'
import { print, sound } from './sound.js'

// The canon's enemy roster (uma-canon/registers/roster.json): in the folder UMA_CANON names, else beside this checkout.
// CI has no canon, so the comparison runs where it is.
const canon = process.env.UMA_CANON ?? fileURLToPath(new URL('../../../../uma-canon', import.meta.url))
const rosterFile = join(canon, 'registers', 'roster.json')
const roster = existsSync(rosterFile) ? (JSON.parse(readFileSync(rosterFile, 'utf8')) as { slots: { id: string }[] }) : null

describe('foes', () => {
  it('has 90 slots, each its own', () => expect(new Set(FOE_SLOTS).size).toBe(90))
  it.skipIf(!roster)('names the canon’s 90 slots', () => expect([...FOE_SLOTS].sort()).toEqual(roster!.slots.map((s) => s.id).sort()))
  it.each(GAMES)('draws all 90 in %s, each one different, facing the party', (game) => {
    const seen = FOE_SLOTS.map((subject) => { const b = foeSet({ game, subject, actions: ['idle'] }); sound(b); return print(b, 'idle') })
    expect(new Set(seen).size).toBe(90)
  })
  it('kneels on the ground whatever she carries', () => {
    // Her chest is as high above the ground with any weapon: a tip below the floor used to lift her.
    const chest = WEAPONS.map((weapon) => foeSet({ game: 'quest', subject: 'nacre.outer.lieutenant-1', weapon, actions: ['idle', 'broken'] }).set.actions.broken!.frames[0]!.hit.y)
    expect(Math.max(...chest) - Math.min(...chest)).toBeLessThanOrEqual(6)
  })
  it('reads the live books’ own spellings', () => {
    const who = (game: Game, id: string) => { const l = foeLook(game, id); return l.kind === 'woman' ? `${l.people} ${l.rank}` : l.spec.plan }
    expect(['arclight-outer-lieutenant-3', 'iron-horde-herald', 'some-castle-bound-queen-3', 'some-castle-dimmed-gate'].map((id) => who('quest', id)).map((w) => w.split(' '))).toEqual([['orc', 'lieutenant'], ['orc', 'herald'], [expect.any(String), 'queen'], ['dimmed', 'lieutenant']])
    expect(foeLook('quest', 'arclight-outer-lieutenant-3')).toMatchObject({ spec: (foeLook('quest', 'arclight.outer.lieutenant-3') as { spec: object }).spec })
    expect(['radiance-coven-lieutenant-1', 'hollowborn-falling-skylight', 'hollowborn-the-lift-that-waits', 'hollowborn-curtain-heaps'].map((id) => who('farm', id))).toEqual(['radiance lieutenant', 'hulk', expect.not.stringMatching('^lift$'), 'floater'])
  })
  it('answers any id, and never gives a foe an Uma’s ears', () => {
    for (const game of GAMES) for (const id of ['', 'x', 'something-new', 'arclight.outer.queen', 'UPPER case!']) { const l = foeLook(game, id); if (l.kind === 'woman') expect(l.spec.traits.ears).not.toBe('uma'); sound(foeSet({ game, subject: id, actions: ['idle'] })) }
  })
})
