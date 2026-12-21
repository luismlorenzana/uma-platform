import { describe, expect, it } from 'vitest'
import { artKey, fill, isId, isPieceId, parsePlayer, partOf, playerName, PERKS, refuse, Refusal, TIER_SCENE, TIERS, unknownTokens, ROAD,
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
