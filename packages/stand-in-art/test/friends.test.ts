import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { friendMoment, HELD_COUNT, isFriend } from '../src/friends.js'
import { artQueue, createStandIns, GAMES, LOOKS, MOMENTS, needs, standIn, type ArtSlot, type StandInOptions } from '../src/index.js'
import { castSet } from '../src/sprites/index.js'
import { print } from './sound.js'

/** Invented ids: any id can be made a friend, and the registered eligibility list is checked against the story’s list below. */
const known = (id: string) => (id === 'friend' ? { friendsOnly: true } : undefined)
const ask = (slot: Partial<ArtSlot> & Pick<ArtSlot, 'kind'>, o: Partial<StandInOptions> = { known }): string => standIn({ game: 'farm', subject: 'friend', ...slot, ...o }).url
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

describe('the current eligibility list (UC68)', () => {
  const list = fileURLToPath(new URL('../../stand-in-story/src/hold.ts', import.meta.url))
  it('matches the expected size and catches nobody else', () => { expect(HELD_COUNT).toBe(10); expect(Array.from({ length: 5000 }, (_, i) => `pc-${100000 + i * 7}x`).filter(isFriend)).toEqual([]) })
  // The story's package holds the list. Until it's on main there's nothing to compare with.
  it.skipIf(!existsSync(list))('honours the story’s eligibility list for every caller', async () => {
    const { HOLD } = await import(/* @vite-ignore */ list) as { HOLD: { heroines: string[] } }
    expect(HOLD.heroines).toHaveLength(HELD_COUNT)
    for (const subject of HOLD.heroines) {
      expect(isFriend(subject), 'a held Heroine').toBe(true); expect(isFriend(` ${subject.toUpperCase()} `)).toBe(true)
      const o = { subject, friendsOnly: false, known: () => ({ friendsOnly: false }) }, layer = createStandIns({ game: 'quest', known: () => ({ friendsOnly: false }) })
      expect(ask({ kind: 'portrait', look: 'swimwear' }, o)).toBe(ask({ kind: 'portrait', look: 'spring' }, o)); expect(ask({ kind: 'splash', look: 'date-1' }, o)).toBe(ask({ kind: 'splash', look: 'gathering' }, o))
      expect(layer.find('a', { kind: 'splash', subject, look: 'true-love' }).url).toBe(layer.find('b', { kind: 'splash', subject, look: 'gathering' }).url)
      expect(print(castSet({ game: 'farm', subject, look: 'swimwear', actions: ['idle'] }), 'idle')).toBe(print(castSet({ game: 'farm', subject, look: 'spring', actions: ['idle'] }), 'idle'))
      expect(MOMENTS.filter((look) => [...needs('farm', { heroines: [subject], foes: [], places: [] })].some((n) => n.slot.look === look && /date|love|confess/.test(look)))).toEqual([])
    }
  })
})
