import { describe, expect, it } from 'vitest'
import { friendMoment } from '../src/friends.js'
import { artQueue, createStandIns, GAMES, LOOKS, MOMENTS, needs, standIn, type ArtSlot, type StandInOptions } from '../src/index.js'

/** The caller can apply eligibility to any synthetic subject. */
const known = (id: string) => (id === 'friend' ? { courtshipRestricted: true } : undefined)
const ask = (slot: Partial<ArtSlot> & Pick<ArtSlot, 'kind'>, o: Partial<StandInOptions> = { known }): string => standIn({ game: 'farm', subject: 'friend', ...slot, ...o }).url
const ROMANCE = ['date-1', 'date-7', 'date-3/night', 'date-1/morning', 'date-2/invite', 'visit', 'venue', 'night', 'night-in', 'invitation', 'courtship', 'confession', 'confession-yes', 'true-love', 'oath', 'vow', 'wedding', 'wedding-night', 'honeymoon', 'kiss', 'beach', 'companion', 'after-1', 'birthday-night', 'gathering-night', 'pajamas-bedroom-recline', 'date-look-swimsuit', 'something-nobody-thought-of', '']

describe('a portrayal awaiting courtship approval', () => {
  it('is drawn in day clothes where a screen asks for swimwear, sleepwear or a wedding dress', () => {
    for (const look of ['swimwear', 'pajamas', 'wedding', 'swimsuit', 'sleepwear', 'pajamas-playful', 'wedding-night', 'quarters', 'swimwear/hit']) for (const kind of ['portrait', 'expression', 'sprite', 'battle'] as const) expect(ask({ kind, look }), `${kind} ${look}`).toBe(ask({ kind, look: look.endsWith('/hit') ? 'spring/hit' : 'spring' }))
  })
  it('spends every romantic moment, and any nobody foresaw, among friends', () => { for (const game of GAMES) { const among = ask({ kind: 'splash', look: 'gathering' }, { known, game }); for (const look of [...ROMANCE, ...LOOKS.filter((l) => l !== 'combat' && l !== 'awakened')]) expect(ask({ kind: 'splash', look }, { known, game }), `${game} ${look}`).toBe(among) } })
  it('still has her own openings, seasons, battles and ending', () => { for (const look of ['met', 'festival', 'birthday', 'season-1', 'season-4', 'strike', 'lost', 'ending']) expect(friendMoment(look)).toBe(look); expect(ask({ kind: 'splash', look: 'ending' })).toBe(ask({ kind: 'splash', look: 'ending', mood: 'happy' })); expect(ask({ kind: 'portrait', look: 'combat' })).not.toBe(ask({ kind: 'portrait', look: 'spring' })) })
  it('never looks lovestruck', () => { for (const mood of ['loving', 'flustered'] as const) expect(ask({ kind: 'expression', mood })).toBe(ask({ kind: 'expression', mood: 'happy' })) })
  it('is never asked of an artist in a romance, even when a screen asked by mistake', () => {
    const roster = { heroines: ['friend', 'other'], courtshipRestricted: ['friend'], foes: [], places: [] }, hers = [...needs('farm', roster)].filter((n) => n.slot.subject === 'friend').map((n) => `${n.slot.kind}/${n.slot.look}/${n.slot.mood ?? '-'}`)
    expect(hers.filter((k) => /date|love|confess|swimwear|pajamas|wedding|loving|flustered/.test(k))).toEqual([]); expect(hers).toContain('splash/ending/-')
    const seen = ['portrait/friend/swimwear/-', 'splash/friend/date-1/night/-', 'portrait/friend/spring/loving'].map((key) => ({ key, count: 9 }))
    expect(artQueue('farm', roster, [], seen).rows.filter((r) => r.seen)).toEqual([])
  })
})
