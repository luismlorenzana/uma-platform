import type { Game, World } from '@luismlorenzana/uma-engine'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_TUNING, life, STRANGER, TUNINGS, tuneLife, viewOf, type Bond, type LifeCommand, type LifeState } from './index.js'
import { madeCast } from './sim.js'

const cast = madeCast(40)
const world = (game: Game = 'farm'): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const bond = (over: Partial<Bond> = {}): Bond => ({ ...STRANGER, tier: 'met', steps: 1, ...over })
const at = (over: Partial<LifeState> = {}, game: Game = 'farm'): LifeState => ({ ...life.start(world(game)), cast, ...over })
const go = (state: LifeState, command: LifeCommand, game: Game = 'farm') => life.apply(state, command, world(game)).state
const talk: LifeCommand = { type: 'life/visit', with: ['actor-0'], as: 'talk' }

describe("each game's own tuning", () => {
  afterEach(() => { tuneLife('farm'); tuneLife('quest'); tuneLife('cyberpunk') })

  it('starts as the shared table in every game', () => {
    for (const game of ['farm', 'quest', 'cyberpunk'] as const) expect(TUNINGS[game]).toEqual(DEFAULT_TUNING)
  })
  it("is the game's own numbers over the shared ones, and touches no other game", () => {
    tuneLife('cyberpunk', { visits: 3, bar: { talk: 4 }, pace: { trusted: { together: 6 } } })
    expect(TUNINGS.cyberpunk).toMatchObject({ visits: 3, supperSeats: DEFAULT_TUNING.supperSeats })
    expect(TUNINGS.cyberpunk.bar).toEqual({ ...DEFAULT_TUNING.bar, talk: 4 })
    expect(TUNINGS.cyberpunk.pace.trusted).toEqual({ together: 6 })
    expect(TUNINGS.cyberpunk.pace.courtship).toEqual(DEFAULT_TUNING.pace.courtship)
    expect(TUNINGS.farm).toEqual(DEFAULT_TUNING)
    expect(DEFAULT_TUNING.bar.talk).toBe(10)
  })
  it('is what play uses: the visits a part, and what a talk gives', () => {
    const met = { 'actor-0': bond() }
    const shared = go(at({ bonds: met }), talk).bonds['actor-0']!.bar
    tuneLife('farm', { visits: 3, bar: { talk: 2 } })
    expect(at().visitsLeft).toBe(3)
    expect(go(at({ bonds: met }), talk).bonds['actor-0']!.bar).toBe(shared - DEFAULT_TUNING.bar.talk + 2)
  })
  it('starts from the shared table on every call, so passing nothing puts it back', () => {
    tuneLife('quest', { bar: { eat: 1 }, visits: 4 })
    tuneLife('quest', { giftEvery: 3 })
    expect(TUNINGS.quest).toEqual({ ...DEFAULT_TUNING, giftEvery: 3 })
    tuneLife('quest')
    expect(TUNINGS.quest).toEqual(DEFAULT_TUNING)
  })
  it('refuses a number that could break a day', () => {
    expect(() => tuneLife('farm', { visits: -1 })).toThrow(/whole number/)
    expect(() => tuneLife('farm', { bar: { talk: 2.5 } })).toThrow(/bar.talk/)
    expect(() => tuneLife('farm', { pace: { trusted: { together: Number.NaN } } })).toThrow(/pace.trusted.together/)
    expect(() => tuneLife('farm', { moods: [] })).toThrow(/moods/)
    expect(TUNINGS.farm).toEqual(DEFAULT_TUNING)
  })
})
