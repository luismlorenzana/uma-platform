import type { Game, World } from '@luismlorenzana/uma-engine'
import { afterEach, describe, expect, it } from 'vitest'
import { calendarOf, dateOf, DEFAULT_MAPS, isOff, isOpen, life, MAPS, openAreas, placeLife, skyOf, STRANGER, viewOf, whereIs, whoIsAt, type AreaOptions, type LifeCommand, type LifeState } from './index.js'
import { madeCast } from './sim.js'

const cast = madeCast(40)
const world = (game: Game = 'quest'): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const at = (over: Partial<LifeState> = {}): LifeState => ({ ...life.start(world()), cast, ...over })
const go = (state: LifeState, command: LifeCommand) => life.apply(state, command, world()).state
/** One capital, as Quest passes them: the kingdom's fives live there two days a week, and the castle home opens on a crowning. */
const capital = (over: Partial<AreaOptions> = {}): AreaOptions => ({
  id: 'capital-north', closed: true, residents: ({ party }) => party === 1 || party === 2, days: 2,
  spots: [{ id: 'academy-yard-north', work: true }, { id: 'bath-house-north', indoors: true }, { id: 'capital-inn-north', indoors: true, table: true }, { id: 'castle-home-north', indoors: true, table: true, closed: true }],
  ...over,
})
const fives = Object.keys(cast).filter((id) => cast[id]!.party! <= 2), others = Object.keys(cast).filter((id) => cast[id]!.party! > 2)
const DAYS = Array.from({ length: 24 }, (_, i) => i + 3)

describe("a game's own areas", () => {
  afterEach(() => placeLife('quest'))

  it('come after the shared areas, as its own', () => {
    placeLife('quest', {}, { areas: [capital()] })
    expect(MAPS.quest.areas.map((a) => a.id)).toEqual([...DEFAULT_MAPS.quest.areas.map((a) => a.id), 'capital-north'])
    expect(MAPS.quest.areas.at(-1)).toMatchObject({ id: 'capital-north', own: true, closed: true, days: 2 })
  })

  it('are shut until the save opens them, and a spot in a shut area is shut', () => {
    placeLife('quest', {}, { areas: [capital()] })
    let state = at()
    expect(openAreas(state, 'quest').map((a) => a.area.id)).not.toContain('capital-north')
    expect(() => go(state, { type: 'life/go', to: 'capital-north' })).toThrow(/no road/)
    expect(isOpen('quest', 'bath-house-north', state.opened)).toBe(false)
    state = go(state, { type: 'life/open', place: 'capital-north' })
    expect(state.opened).toEqual(['capital-north'])
    expect(go(state, { type: 'life/open', place: 'capital-north' })).toBe(state)
    expect(openAreas(state, 'quest').map((a) => a.area.id)).toContain('capital-north')
    expect(isOpen('quest', 'bath-house-north', state.opened)).toBe(true)
    expect(isOpen('quest', 'castle-home-north', state.opened)).toBe(false)
    expect(go(state, { type: 'life/go', to: 'capital-north' }).at).toBe('capital-north')
  })

  it('refuse opening a place that was never shut, or isn’t there', () => {
    placeLife('quest', {}, { areas: [capital()] })
    expect(() => go(at(), { type: 'life/open', place: 'mill-town' })).toThrow(/nothing shut/)
    expect(() => go(at(), { type: 'life/open', place: 'capital-south' })).toThrow(/nothing shut/)
  })

  it('have their residents on their own days of the week once open, at open spots, and nobody else', () => {
    placeLife('quest', {}, { areas: [capital()] })
    const shut = at(), open = go(shut, { type: 'life/open', place: 'capital-north' })
    const week = calendarOf('quest').weekdays.length
    for (const id of fives) {
      const there = DAYS.filter((day) => whereIs(skyOf(open, 'quest'), id, day, 'first').area === 'capital-north')
      for (const day of there) expect(isOff(skyOf(open, 'quest'), id, day)).toBe(false)
      const weekdays = new Set(there.map((day) => dateOf('quest', day).weekday))
      expect(weekdays.size).toBeLessThanOrEqual(2)
      expect(there.length).toBeGreaterThan(0)
      expect(there.length).toBeLessThanOrEqual(Math.ceil(DAYS.length / week) * 2)
      for (const day of DAYS) {
        expect(whereIs(skyOf(shut, 'quest'), id, day, 'first').area).not.toBe('capital-north')
        expect(whereIs(skyOf(open, 'quest'), id, day, 'second').spot).not.toBe('castle-home-north')
        expect(whereIs(skyOf(open, 'quest'), id, day, 'evening').area).not.toBe('capital-north')
      }
    }
    for (const id of others) for (const day of DAYS) expect(whereIs(skyOf(open, 'quest'), id, day, 'first').area).not.toBe('capital-north')
    expect(whoIsAt(shut, 'quest', 'capital-north')).toEqual([])
  })

  it('change nobody else’s day, but for a friend who’s away in the capital', () => {
    const before = others.flatMap((id) => DAYS.map((day) => whereIs(skyOf(at(), 'quest'), id, day, 'first')))
    placeLife('quest', {}, { areas: [capital()] })
    const open = go(at(), { type: 'life/open', place: 'capital-north' })
    const after = others.flatMap((id) => DAYS.map((day) => whereIs(skyOf(open, 'quest'), id, day, 'first')))
    const kept = before.map((w, i) => [w, after[i]!] as const).filter(([w]) => !(w.doing === 'with' && fives.includes(w.with!)))
    expect(kept.length).toBeGreaterThan(before.length / 2)
    for (const [was, now] of kept) expect(now).toEqual(was)
  })

  it('keep a married woman out of a home that isn’t open yet', () => {
    placeLife('quest', {}, { areas: [capital()] })
    const her = fives[0]!, base = go(at({ promises: { [her]: { agreed: 1, married: 2 } } }), { type: 'life/open', place: 'capital-north' })
    const home = { part: 'first' as const, area: 'capital-north', spot: 'castle-home-north' }
    expect(() => go(base, { type: 'life/home', heroine: her, home })).toThrow(/isn’t open yet/)
    expect(go(go(base, { type: 'life/open', place: 'castle-home-north' }), { type: 'life/home', heroine: her, home }).homes?.[her]).toEqual(home)
  })

  it('refuse a taken id, a resident without her days, days out of the week and an area with no spots', () => {
    expect(() => placeLife('quest', {}, { areas: [capital({ id: 'mill-town' })] })).toThrow(/already there/)
    expect(() => placeLife('quest', {}, { areas: [capital({ spots: [{ id: 'smithy' }] })] })).toThrow(/already in mill-town/)
    expect(() => placeLife('quest', {}, { areas: [capital({ days: undefined })] })).toThrow(/both its residents and their days/)
    expect(() => placeLife('quest', {}, { areas: [capital({ days: 9 })] })).toThrow(/1 to 6 days a week/)
    expect(() => placeLife('quest', {}, { areas: [capital({ spots: [] })] })).toThrow(/no spots/)
    expect(MAPS.quest).toBe(DEFAULT_MAPS.quest)
  })
})
