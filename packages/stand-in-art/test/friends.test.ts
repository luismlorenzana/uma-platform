import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CLEARED_COUNT, friendMoment, HELD_COUNT, isFriend } from '../src/friends.js'
import type { Game } from '../src/ids.js'
import { artQueue, createStandIns, GAMES, LOOKS, needs, standIn, type ArtSlot, type StandInOptions } from '../src/index.js'
import { castSet } from '../src/sprites/index.js'
import { CLEARED, HELD } from './roster.js'
import { print } from './sound.js'

/** Invented ids: any id can be made a friend, and the registered eligibility list is checked against the story’s list below. */
const known = (id: string) => (id === 'friend' ? { friendsOnly: true } : undefined)
const ask = (slot: Partial<ArtSlot> & Pick<ArtSlot, 'kind'>, o: Partial<StandInOptions & Pick<ArtSlot, 'subject'>> = { known }): string => standIn({ game: 'farm', subject: 'friend', ...slot, ...o }).url
const ROMANCE = ['date-1', 'date-7', 'date-3/night', 'date-1/morning', 'date-2/invite', 'visit', 'venue', 'night', 'night-in', 'invitation', 'courtship', 'confession', 'confession-yes', 'true-love', 'oath', 'vow', 'wedding', 'wedding-night', 'honeymoon', 'kiss', 'beach', 'companion', 'after-1', 'birthday-night', 'gathering-night', 'pajamas-bedroom-recline', 'date-look-swimsuit', 'something-nobody-thought-of', '']

describe('a Heroine without a romance', () => {
  it('is drawn in day clothes where a screen asks for swimwear, sleepwear or a wedding dress', () => {
    for (const look of ['swimwear', 'pajamas', 'wedding', 'swimsuit', 'sleepwear', 'pajamas-playful', 'wedding-night', 'quarters', 'swimwear/hit']) for (const kind of ['portrait', 'expression', 'sprite', 'battle'] as const) expect(ask({ kind, look }), `${kind} ${look}`).toBe(ask({ kind, look: look.endsWith('/hit') ? 'spring/hit' : 'spring' }))
  })
  it('spends every romantic moment, and any nobody foresaw, among friends', () => { for (const game of GAMES) { const among = ask({ kind: 'splash', look: 'gathering' }, { known, game }); for (const look of [...ROMANCE, ...LOOKS.filter((l) => l !== 'combat' && l !== 'awakened')]) expect(ask({ kind: 'splash', look }, { known, game }), `${game} ${look}`).toBe(among) } })
  it('still has her own openings, seasons, battles and ending', () => { for (const look of ['met', 'festival', 'birthday', 'season-1', 'season-4', 'strike', 'lost', 'ending']) expect(friendMoment(look)).toBe(look); expect(ask({ kind: 'splash', look: 'ending' })).toBe(ask({ kind: 'splash', look: 'ending', mood: 'happy' })); expect(ask({ kind: 'portrait', look: 'combat' })).not.toBe(ask({ kind: 'portrait', look: 'spring' })) })
  it('never looks lovestruck', () => { for (const mood of ['loving', 'flustered'] as const) expect(ask({ kind: 'expression', mood })).toBe(ask({ kind: 'expression', mood: 'happy' })) })
  it('is never asked of an artist in a romance, even when a screen asked by mistake', () => {
    const roster = { heroines: ['friend', 'other'], friendsOnly: ['friend'], foes: [], places: [] }, hers = [...needs('farm', roster)].filter((n) => n.slot.subject === 'friend').map((n) => `${n.slot.kind}/${n.slot.look}/${n.slot.mood ?? '-'}`)
    expect(hers.filter((k) => /date|love|confess|swimwear|pajamas|wedding|loving|flustered/.test(k))).toEqual([]); expect(hers).toContain('splash/ending/-')
    const seen = ['portrait/friend/swimwear/-', 'splash/friend/date-1/night/-', 'portrait/friend/spring/loving'].map((key) => ({ key, count: 9 }))
    expect(artQueue('farm', roster, [], seen).rows.filter((r) => r.seen)).toEqual([])
  })
})

/** Every look and moment a romance has, by every name a game calls it. */
const DRESSED_DOWN = ['swimwear', 'swimsuit', 'pajamas', 'sleepwear', 'quarters', 'wedding'] as const
/** A caller that insists: every option says she isn't held. */
const INSIST = { friendsOnly: false, known: () => ({ friendsOnly: false }) } satisfies Partial<StandInOptions>
const insisting = (game: Game) => createStandIns({ game, known: () => ({ friendsOnly: false }) })
const UNKNOWN = ['someone', 'heroine-1', '9999', '100401', 'hero-1004', 'hsr-9999', 'gi-10000999', '', ' ', 'Constructor', '__proto__']

describe('who may be drawn in a romance (UC68)', () => {
  it('holds 132 of the 200, clears 68, and counts nobody twice', () => {
    expect([HELD.length, CLEARED.length, new Set([...HELD, ...CLEARED]).size]).toEqual([132, 68, 200]); expect([HELD_COUNT, CLEARED_COUNT]).toEqual([132, 68])
    expect(HELD.filter((id) => !isFriend(id))).toEqual([]); expect(CLEARED.filter(isFriend)).toEqual([])
    expect(HELD.filter((id) => !isFriend(` ${id.toUpperCase()} `))).toEqual([])
  })
  it('keeps anyone nobody has judged a friend', () => {
    expect(UNKNOWN.filter((id) => !isFriend(id))).toEqual([])
    expect(Array.from({ length: 200_000 }, (_, i) => `pc-${100000 + i}`).filter((id) => !isFriend(id))).toEqual(CLEARED.filter((id) => id.startsWith('pc-')))
  })
  // Uma Life holds the ids too. A missing list fails here: a check that quietly stops running protects nobody.
  it('holds everyone Uma Life holds', async () => {
    const { HELD: theirs } = await import(/* @vite-ignore */ fileURLToPath(new URL('../../life/src/held.ts', import.meta.url))) as { HELD: ReadonlySet<string> }
    expect(theirs.size).toBeGreaterThan(0); expect([...theirs].filter((id) => !(HELD as readonly string[]).includes(id))).toEqual([])
  })
  it.each(GAMES)('never draws one of the 132, or a stranger, in a romance in %s, whoever asks', (game) => {
    const layer = insisting(game)
    for (const subject of [...HELD, ...UNKNOWN.slice(0, 6)]) {
      const o = { ...INSIST, game, subject }, spring = ask({ kind: 'portrait', look: 'spring' }, o), among = ask({ kind: 'splash', look: 'gathering' }, o)
      for (const look of DRESSED_DOWN) { expect(ask({ kind: 'portrait', look }, o), `${subject} ${look}`).toBe(spring); expect(layer.find('x', { kind: 'portrait', subject, look }).url).toBe(layer.find('y', { kind: 'portrait', subject, look: 'spring' }).url) }
      for (const look of ROMANCE) expect(ask({ kind: 'splash', look }, o), `${subject} ${look}`).toBe(among)
      for (const look of ['date-1', 'true-love', 'date-1/night']) expect(layer.find('x', { kind: 'splash', subject, look }).url).toBe(layer.find('y', { kind: 'splash', subject, look: 'gathering' }).url)
      for (const mood of ['loving', 'flustered'] as const) expect(ask({ kind: 'expression', mood }, o)).toBe(ask({ kind: 'expression', mood: 'happy' }, o))
    }
  })
  it.each(GAMES)('dresses every one of them for the day on the stage in %s', (game) => {
    for (const subject of HELD) { const wears = (look: string): string => print(castSet({ game, subject, look, actions: ['idle'], still: true }), 'idle'), day = wears('spring'); for (const look of ['swimwear', 'pajamas', 'wedding']) expect(wears(look), `${subject} ${look}`).toBe(day) }
  })
  it('walks and fights in day clothes too', () => { for (const subject of [HELD[0], HELD[131], 'someone']) for (const kind of ['sprite', 'battle'] as const) for (const look of ['swimwear', 'pajamas', 'wedding']) expect(ask({ kind, look }, { ...INSIST, subject })).toBe(ask({ kind, look: 'spring' }, { ...INSIST, subject })) })
  it.each(GAMES)('never puts one of them in the art queue of %s for a romance, even when a screen asked', (game) => {
    const romance = /date|love|confess|swimwear|pajamas|wedding|loving|flustered/, seen = HELD.flatMap((id) => [`portrait/${id}/swimwear/-`, `portrait/${id}/pajamas/-`, `portrait/${id}/wedding/-`, `splash/${id}/date-1/night/-`, `splash/${id}/true-love/-`, `expression/${id}/spring/loving`].map((key) => ({ key, count: 9 })))
    const { rows } = artQueue(game, { heroines: [...HELD, ...CLEARED], foes: [], places: [] }, [], seen), held = new Set<string>(HELD)
    expect(rows.filter((r) => held.has(r.slot.subject) && romance.test(r.key)).map((r) => r.key)).toEqual([])
    // The cleared ones are still asked for, so the check above isn't passing on an empty queue.
    expect(new Set(rows.filter((r) => /splash\/.*date-1/.test(r.key)).map((r) => r.slot.subject)).size).toBe(68); expect(new Set(rows.map((r) => r.slot.subject)).size).toBeGreaterThanOrEqual(200)
  })
  it('keeps them out of the background of somebody else’s romance', () => {
    const she = CLEARED[0]!, held = HELD[0]!, other = CLEARED[1]!
    for (const look of [...ROMANCE, 'swimwear', 'ending', undefined]) { const o = (ids?: string[]) => ({ ...INSIST, subject: she, ...(ids ? { with: ids } : {}) }), slot = { kind: 'splash' as const, ...(look ? { look } : {}) }; expect(ask(slot, o([held, 'someone'])), String(look)).toBe(ask(slot, o())); if (!/night|invit/.test(look ?? '')) expect(ask(slot, o([held, other]))).toBe(ask(slot, o([other]))) }
    expect(ask({ kind: 'splash', look: 'gathering' }, { ...INSIST, subject: she, with: [held] })).not.toBe(ask({ kind: 'splash', look: 'gathering' }, { ...INSIST, subject: she }))
  })
  it('still draws a cleared Heroine’s own', () => {
    for (const subject of CLEARED) { const o = { ...INSIST, subject }; expect(ask({ kind: 'portrait', look: 'swimwear' }, o)).not.toBe(ask({ kind: 'portrait', look: 'spring' }, o)); expect(ask({ kind: 'splash', look: 'date-1' }, o)).not.toBe(ask({ kind: 'splash', look: 'gathering' }, o)) }
    expect(ask({ kind: 'splash', look: 'date-1' }, { subject: CLEARED[0]!, friendsOnly: true })).toBe(ask({ kind: 'splash', look: 'gathering' }, { subject: CLEARED[0]!, friendsOnly: true }))
  })
})
