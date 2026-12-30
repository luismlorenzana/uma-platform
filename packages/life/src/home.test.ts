import type { Game, World } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { life, MAPS, placeOf, PARTS, skyOf, STRANGER, viewOf, whereIs, whoIsAt, type LifeCommand, type LifeState } from './index.js'
import { madeCast } from './sim.js'

const cast = madeCast(40)
const world = (game: Game = 'farm'): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const at = (over: Partial<LifeState> = {}, game: Game = 'farm'): LifeState => ({ ...life.start(world(game)), cast, ...over })
const go = (state: LifeState, command: LifeCommand, game: Game = 'farm') => life.apply(state, command, world(game)).state
const her = Object.keys(cast)[3]!
const area = MAPS.farm.areas[0]!, spot = area.spots[0]!.id
const married = (over: Partial<LifeState> = {}) => at({ promises: { [her]: { agreed: 1, married: 2 } }, ...over })
/** A day she works, and the part she'd work it. */
function workday(state: LifeState): { day: number; part: 'first' | 'second' } {
  for (let day = 3; day < 60; day++) for (const part of ['first', 'second'] as const)
    if (whereIs(skyOf(state, 'farm'), her, day, part).doing === 'work') return { day, part }
  throw new Error('she never works')
}

describe('a married woman at home', () => {
  it('is at home on her side of the day, and works the other side instead', () => {
    const base = married(), { day, part } = workday(base), other = part === 'first' ? 'second' : 'first'
    const usual = whereIs(skyOf(base, 'farm'), her, day, part)
    const state = { ...go(base, { type: 'life/home', heroine: her, home: { part, area: area.id, spot } }), day }
    expect(placeOf(state, 'farm', her, part)).toEqual({ heroine: her, area: area.id, spot, doing: 'free' })
    expect(placeOf(state, 'farm', her, other)).toEqual(usual)
    expect(whoIsAt(state, 'farm', area.id, part).find((w) => w.heroine === her)).toMatchObject({ spot, doing: 'free' })
    expect(placeOf(state, 'farm', her, 'evening')).toEqual(whereIs(skyOf(state, 'farm'), her, day, 'evening'))
  })

  it('goes back to her own day once her game says so', () => {
    const base = married(), { day, part } = workday(base)
    const home = go(base, { type: 'life/home', heroine: her, home: { part, area: area.id, spot } })
    const gone = { ...go(home, { type: 'life/home', heroine: her }), day }
    expect(gone.homes).toEqual({})
    expect(placeOf(gone, 'farm', her, part)).toEqual(whereIs(skyOf(gone, 'farm'), her, day, part))
  })

  it('refuses a woman you haven’t married, a spot off the map and the evening', () => {
    expect(() => go(at(), { type: 'life/home', heroine: her, home: { part: 'first', area: area.id, spot } })).toThrow(/married/)
    expect(() => go(married(), { type: 'life/home', heroine: her, home: { part: 'first', area: area.id, spot: 'the-moon' } })).toThrow(/no the-moon/)
    expect(() => go(married(), { type: 'life/home', heroine: her, home: { part: 'evening' as 'first', area: area.id, spot } })).toThrow(/first part/)
  })
})

describe('a guest who stayed', () => {
  const supper = (with_: string[]) => at({ part: PARTS[2], evening: { as: 'supper', with: with_, stage: 'done' } })

  it('is where her game says the next morning, then has her day as usual', () => {
    const state = go(supper([her]), { type: 'life/stayed', heroine: her, area: area.id, spot })
    expect(state.stayed).toEqual({ heroine: her, day: state.day + 1, area: area.id, spot })
    const morning = { ...state, day: state.day + 1, part: PARTS[0] }
    expect(placeOf(morning, 'farm', her, 'first')).toEqual({ heroine: her, area: area.id, spot, doing: 'free' })
    expect(placeOf(morning, 'farm', her, 'second')).toEqual(whereIs(skyOf(morning, 'farm'), her, morning.day, 'second'))
    const later = { ...morning, day: morning.day + 1 }
    expect(placeOf(later, 'farm', her, 'first')).toEqual(whereIs(skyOf(later, 'farm'), her, later.day, 'first'))
  })

  it('must have been at supper tonight', () => {
    const other = Object.keys(cast)[5]!
    expect(() => go(supper([other]), { type: 'life/stayed', heroine: her, area: area.id, spot })).toThrow(/supper/)
    expect(() => go(at(), { type: 'life/stayed', heroine: her, area: area.id, spot })).toThrow(/supper/)
  })
})
