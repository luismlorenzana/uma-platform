import type { BattleReport, GameEvent, World } from '@luismlorenzana/uma-engine'
import { GAMES, TIERS } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { bondView, CALENDARS, dateOf, fill, life, lightsOf, MOMENTS_KEPT, PARTS, perksOf, raise, spend, type LifeState } from './index.js'

const world: World = { game: 'farm', player: { name: 'Rook', pronouns: 'they' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined }
const start = (over: Partial<LifeState> = {}): LifeState => ({ ...life.start(world), ...over })
const turn = (state: LifeState) => life.apply(state, { type: 'life/turn' }, world)
const report = (over: Partial<BattleReport>): BattleReport => ({ encounter: 'e', won: true, fought: [], barSpent: {}, moments: [], ...over })
const done = (over: Partial<Extract<GameEvent, { type: 'story/done' }>>): GameEvent => ({ type: 'story/done', scene: 'heroine/actor-0/met', heroine: 'actor-0', source: 'stand-in', earned: [], again: false, ...over })

describe('the calendar', () => {
  it('is four seasons of thirty days in every game, with its own week', () => {
    for (const game of GAMES) {
      expect(dateOf(game, 1)).toMatchObject({ year: 1, season: 0, day: 1, week: 1, weekday: 0 })
      expect(dateOf(game, 120)).toMatchObject({ year: 1, season: 3, day: 30 })
      expect(dateOf(game, 121)).toMatchObject({ year: 2, season: 0, day: 1 })
      expect(new Set(CALENDARS[game].seasons).size).toBe(4)
    }
    expect(dateOf('quest', 44)).toMatchObject({ season: 1, day: 14, week: 8, weekday: 1 })
    expect(() => dateOf('farm', 0)).toThrow(RangeError)
  })
  it('turns through two parts and an evening, then says it is morning', () => {
    let state = start()
    const parts = [state.part]
    for (let i = 0; i < 2; i++) { state = turn(state).state; parts.push(state.part) }
    expect(parts).toEqual([...PARTS])
    expect(state.visitsLeft).toBe(0)
    expect(turn(state)).toEqual({ state: { ...start(), day: 2 }, events: [{ type: 'life/day', day: 2 }] })
  })
  it('lets a quiet day go by from any part, and takes nothing for it', () => {
    const bonds = { 'actor-0': { tier: 'dating', bar: 80 } } as const
    for (const part of PARTS) {
      const { state } = life.apply(start({ part, visitsLeft: 1, bonds }), { type: 'life/quiet-day' }, world)
      expect(state).toMatchObject({ day: 2, part: 'first', visitsLeft: 2, bonds })
    }
  })
  it('refuses what it does not know, in words a player can read', () => {
    expect(() => life.apply(start(), { type: 'life/nap' } as never, world)).toThrow(/today/)
  })
})

describe('the four lights', () => {
  it('burns while there is anything left', () => {
    expect([0, 1, 25, 26, 50, 51, 75, 76, 100].map(lightsOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4])
    expect([-5, 140, Number.NaN].map(lightsOf)).toEqual([0, 4, 0])
  })
  it('lights only what her tier has earned, and goes out from the top', () => {
    expect(perksOf('met', 100)).toEqual({ friend: false, trusted: false, dating: false, trueLove: false })
    expect(perksOf('friend', 100)).toEqual({ friend: true, trusted: false, dating: false, trueLove: false })
    const lit = (bar: number) => Object.values(perksOf('true-love', bar)).filter(Boolean).length
    expect([100, 75, 50, 25, 0].map(lit)).toEqual([4, 3, 2, 1, 0])
    expect(perksOf('true-love', 60)).toEqual({ friend: true, trusted: true, dating: true, trueLove: false })
  })
  it('stays between empty and full, and never takes a tier back', () => {
    expect(spend({ tier: 'met', bar: 10 }, 25).bar).toBe(0)
    expect(fill({ tier: 'met', bar: 90 }, 25).bar).toBe(100)
    expect(spend({ tier: 'met', bar: 10 }, -25).bar).toBe(10)
    expect(raise({ tier: 'dating', bar: 5 }, 'friend')).toEqual({ tier: 'dating', bar: 5 })
    for (const tier of TIERS) expect(raise({ tier: null, bar: 0 }, tier).tier).toBe(tier)
  })
})

describe('what Life hears', () => {
  it('raises a tier when its scene ends, once', () => {
    const met = life.hear!(start(), done({ earned: ['tier/met', 'fact/umbrella'] }), world)
    expect(bondView(met, 'actor-0')).toMatchObject({ tier: 'met', bar: 0, lights: 0 })
    expect(life.hear!(met, done({ earned: ['tier/friend'], again: true }), world)).toBe(met)
    expect(life.hear!(met, done({ earned: ['tier/friend'], heroine: undefined }), world)).toBe(met)
    expect(bondView(life.hear!(met, done({ earned: ['tier/friend'] }), world), 'actor-0').tier).toBe('friend')
  })
  it('takes what a battle used, never a day or a tier', () => {
    const before = start({ part: 'second', visitsLeft: 1, bonds: { 'actor-0': { tier: 'trusted', bar: 60 } } })
    const after = life.hear!(before, { type: 'battle/done', report: report({ fought: ['actor-0', 'actor-9'], barSpent: { 'actor-0': 20, 'actor-9': 20 } }) }, world)
    expect(after).toMatchObject({ day: 1, part: 'second', visitsLeft: 1, bonds: { 'actor-0': { tier: 'trusted', bar: 40 } } })
    expect(after.bonds['actor-9']).toBeUndefined()
    expect(before.bonds['actor-0']!.bar).toBe(60)
  })
  it('keeps the latest moments to talk about', () => {
    const moments = Array.from({ length: MOMENTS_KEPT + 3 }, (_, i) => ({ kind: `m${i}`, by: 'actor-0' }))
    const { toTalkAbout } = life.hear!(start(), { type: 'battle/done', report: report({ moments }) }, world)
    expect([toTalkAbout.length, toTalkAbout[0]!.kind]).toEqual([MOMENTS_KEPT, 'm3'])
  })
  it('gives a stranger no perks, and no error', () => {
    expect(bondView(start(), 'actor-7')).toEqual({ heroine: 'actor-7', tier: 'met', bar: 0, lights: 0, perks: perksOf('met', 0) })
  })
})
