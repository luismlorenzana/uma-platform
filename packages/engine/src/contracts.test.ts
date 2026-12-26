import { describe, expect, it } from 'vitest'
import { artKey, BAR_NAMES, barsUsed, drainBar, earnedPerks, fill, fillBar, FULL_BAR, GAMES, lightsOf, litPerks, PERK_LINES, PERK_ORDER, viewBond, isId, isPieceId, parsePlayer, partOf, playerName, PERKS, refuse, Refusal, TIER_SCENE, TIERS, unknownTokens, ROAD,
  type GameEvent, type Piece } from './index.js'

// A track adds its own pieces and events by declaring the engine's interfaces again.
declare module './index.js' {
  interface PieceKinds { chore: { minutes: number } }
  interface GameEvents { 'chore/done': { minutes: number } }
}

const they = { name: 'Rook', pronouns: 'they' } as const

describe('ids', () => {
  it('takes stable ids and paths, and nothing that could leave a folder', () => {
    expect(['actor-0', 'arclight.outer.queen', 'a_1'].every(isId)).toBe(true)
    expect(['', 'A', 'a..b', '../a', 'a/b', 'a b', 7].some(isId)).toBe(false)
    expect(isPieceId('heroine/actor-0/date/1/night')).toBe(true)
    expect(isPieceId('heroine//met') || isPieceId('/met') || isPieceId('heroine/../met')).toBe(false)
  })
  it('finds the part with the longest name that holds a piece', () => {
    const parts = { heroine: 0, 'heroine/actor-0': 0, person: 0 }
    expect(partOf('heroine/actor-0/met', parts)).toBe('heroine/actor-0')
    expect(partOf('heroine/actor-01/met', parts)).toBe('heroine')
    expect(partOf('person/mara', parts)).toBe('person')
    expect(partOf('party/1/strike', parts)).toBeUndefined()
  })
})

describe('the player', () => {
  it('keeps a plain name and one of three pronouns', () => {
    expect(playerName('  Rook   Vale ')).toBe('Rook Vale')
    expect(['', '   ', 'x'.repeat(25), 'a\u200bb', '{name}', 4].map(playerName)).toEqual([null, null, null, null, null, null])
    expect(parsePlayer({ name: 'Rook', pronouns: 'xe' })).toBeNull()
    expect(parsePlayer(they)).toEqual(they)
  })
  it('fills tokens, starts sentences and agrees with the verb', () => {
    const line = '{They|walk|walks} in. {name} shakes {their} coat, and {her} looks at {them}.'
    expect(fill(line, they, { her: 'Mara' })).toBe('They walk in. Rook shakes their coat, and Mara looks at them.')
    expect(fill(line, { name: 'Rook', pronouns: 'he' }, { her: 'Mara' })).toBe('He walks in. Rook shakes his coat, and Mara looks at him.')
    expect(fill('{place} in {season}', they)).toBe('here in the season')
  })
  it('names the tokens nobody can fill', () => {
    expect(unknownTokens('{name} {They|go|goes} {her}')).toEqual([])
    expect(unknownTokens('{nmae} {her|a|b} {}')).toEqual(['nmae', 'her|a|b', ''])
  })
})

describe('the romance bar', () => {
  it('has a line for each perk, lowest tier first, and a light for each line', () => {
    expect(PERK_ORDER.map((p) => [PERKS[p], PERK_LINES[p]])).toEqual([['friend', 0], ['trusted', 25], ['dating', 50], ['true-love', 75]])
    expect([0, 1, 25, 26, 50, 51, 75, 76, 100, 400, -3, Number.NaN].map(lightsOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 0, 0])
  })
  it('lights what is earned and nothing more, and keeps what is earned when it goes out', () => {
    expect(litPerks('trusted', 100)).toEqual({ friend: true, trusted: true, dating: false, trueLove: false })
    expect(litPerks('true-love', 0)).toEqual({ friend: false, trusted: false, dating: false, trueLove: false })
    expect(earnedPerks('true-love')).toEqual({ friend: true, trusted: true, dating: true, trueLove: true })
    expect(viewBond('mara', { tier: null, bar: 90 })).toMatchObject({ tier: 'met', perks: { friend: false }, ties: [] })
  })
  it('stays between empty and full, whatever a battle or a rule says', () => {
    expect([drainBar(30, 10), drainBar(5, 10), drainBar(30, -10), drainBar(30, Number.NaN)]).toEqual([20, 0, 30, 30])
    expect([fillBar(10, 'visit', 10), fillBar(95, 'meal', 25), fillBar(10, 'date', -5), fillBar(3, 'night')]).toEqual([20, FULL_BAR, 10, FULL_BAR])
    // @ts-expect-error -- a gift isn't time together, so a rule that fills with one doesn't compile
    fillBar(10, 'gift', 5)
  })
  it('takes only from those who fought', () => {
    expect(barsUsed({ fought: ['a', 'b', 'a'], barSpent: { a: 4, c: 9 } })).toEqual({ a: 4, b: 0 })
  })
  it('has a name of its own in each game', () => { expect(new Set(GAMES.map((g) => BAR_NAMES[g])).size).toBe(3) })
})

describe('the shared words', () => {
  it('has a scene for every tier and a tier for every perk', () => {
    expect(Object.keys(TIER_SCENE)).toEqual([...TIERS])
    expect(Object.values(TIER_SCENE).every((scene) => (ROAD as readonly string[]).includes(scene))).toBe(true)
    expect(Object.values(PERKS).every((tier) => TIERS.includes(tier))).toBe(true)
  })
  it('keys a slot the same way everywhere', () => {
    expect(artKey({ kind: 'portrait', subject: 'actor-0', look: 'spring', mood: 'shy' })).toBe('portrait/actor-0/spring/shy')
    expect(artKey({ kind: 'place', subject: 'the-well' })).toBe('place/the-well/-/-')
  })
  it('refuses with words the player can read', () => {
    expect(() => refuse('Tonight is already taken.', 'busy')).toThrow(Refusal)
  })
  it('lets a track add its own pieces and events', () => {
    const piece: Piece<'chore'> = { id: 'chore/1', kind: 'chore', source: 'stand-in', data: { minutes: 5 } }
    const event: GameEvent = { type: 'chore/done', minutes: piece.data.minutes }
    expect(event).toEqual({ type: 'chore/done', minutes: 5 })
  })
})
