// A workplace her game names (uma-platform #500): she works there in the part of the day she always works, rests on the weekday it
// names, and goes back to her cast workplace once it's cleared. A married woman's side of the day at home still wins.
import type { Game, World } from '@luismlorenzana/uma-engine'
import { afterEach, describe, expect, it } from 'vitest'
import { companyToday, dateOf, isOff, life, MAPS, placeLife, placeOf, skyOf, STRANGER, viewOf, whereIs, whoIsAt, type LifeCommand, type LifeState } from './index.js'
import { madeCast } from './sim.js'

const cast = madeCast(40)
const world = (game: Game = 'farm'): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const at = (over: Partial<LifeState> = {}, game: Game = 'farm'): LifeState => ({ ...life.start(world(game)), cast, ...over })
const go = (state: LifeState, command: LifeCommand, game: Game = 'farm') => life.apply(state, command, world(game)).state
const ids = Object.keys(cast), her = ids[3]!
// Her shop: the last spot of the last area, wherever her cast workplace is.
const area = MAPS.farm.areas.at(-1)!, spot = area.spots.at(-1)!.id
const shop = { area: area.id, spot }
const DAYS = Array.from({ length: 42 }, (_, i) => i + 3), WORK = ['first', 'second'] as const

describe('a workplace her game names', () => {
  afterEach(() => placeLife('farm'))

  it('has her there in the part of the day she works, where a visit finds her, and leaves the rest of her days alone', () => {
    const base = at(), named = go(base, { type: 'life/workplace', heroine: her, workplace: shop })
    expect(named.workplaces).toEqual({ [her]: shop })
    let worked = 0
    for (const day of DAYS) for (const part of WORK) {
      const usual = whereIs(skyOf(base, 'farm'), her, day, part), now = whereIs(skyOf(named, 'farm'), her, day, part)
      if (usual.doing === 'work') { worked++; expect(now).toEqual({ heroine: her, ...shop, doing: 'work' }) } else expect(now).toEqual(usual)
    }
    expect(worked).toBeGreaterThan(10)
    // Everybody else is where she was, unless she's gone to find her there.
    for (const id of ids.filter((x) => x !== her)) for (const day of DAYS) for (const part of [...WORK, 'evening'] as const) {
      const before = whereIs(skyOf(base, 'farm'), id, day, part), after = whereIs(skyOf(named, 'farm'), id, day, part)
      if (before.with !== her) expect(after).toEqual(before)
    }
    const day = DAYS.find((d) => WORK.some((p) => whereIs(skyOf(base, 'farm'), her, d, p).doing === 'work'))!
    const part = WORK.find((p) => whereIs(skyOf(base, 'farm'), her, day, p).doing === 'work')!, then = { ...named, day }
    expect(placeOf(then, 'farm', her, part)).toEqual({ heroine: her, ...shop, doing: 'work' })
    expect(whoIsAt(then, 'farm', area.id, part).find((w) => w.heroine === her)).toMatchObject({ spot, doing: 'work' })
    expect(companyToday(then, 'farm', her).job).toBe(spot)
  })

  it('rests on the weekday her game names, and works the rest of the week, the town’s rest day too', () => {
    const rests = 2, named = go(at(), { type: 'life/workplace', heroine: her, workplace: { ...shop, rests } }), sky = skyOf(named, 'farm')
    const week = Array.from({ length: 7 }, (_, i) => 14 + i)
    expect(week.filter((d) => isOff(sky, her, d)).map((d) => dateOf('farm', d).weekday)).toEqual([rests])
    const part = WORK.find((p) => whereIs(sky, her, week.find((d) => !isOff(sky, her, d))!, p).doing === 'work')!
    for (const d of week) {
      const there = whereIs(sky, her, d, part)
      if (dateOf('farm', d).weekday === rests) expect(there.doing).not.toBe('work')
      else expect(there).toEqual({ heroine: her, ...shop, doing: 'work' })
    }
  })

  it('goes back to her cast workplace and Life’s usual days once her game says so', () => {
    const base = at(), named = go(base, { type: 'life/workplace', heroine: her, workplace: { ...shop, rests: 4 } })
    const cleared = go(named, { type: 'life/workplace', heroine: her })
    expect(cleared.workplaces).toEqual({})
    expect(skyOf(cleared, 'farm')).toEqual(skyOf(base, 'farm'))
    for (const day of DAYS) expect(WORK.map((p) => whereIs(skyOf(cleared, 'farm'), her, day, p))).toEqual(WORK.map((p) => whereIs(skyOf(base, 'farm'), her, day, p)))
  })

  it('gives way to a married woman’s side of the day at home: she works her own shop the other side', () => {
    const base = at({ promises: { [her]: { agreed: 1, married: 2 } } })
    const day = DAYS.find((d) => WORK.some((p) => whereIs(skyOf(base, 'farm'), her, d, p).doing === 'work'))!
    const part = WORK.find((p) => whereIs(skyOf(base, 'farm'), her, day, p).doing === 'work')!, other = part === 'first' ? 'second' : 'first'
    const home = { part, area: MAPS.farm.areas[0]!.id, spot: MAPS.farm.areas[0]!.spots[0]!.id }
    const state = { ...go(go(base, { type: 'life/home', heroine: her, home }), { type: 'life/workplace', heroine: her, workplace: shop }), day }
    expect(placeOf(state, 'farm', her, part)).toEqual({ heroine: her, area: home.area, spot: home.spot, doing: 'free' })
    expect(placeOf(state, 'farm', her, other)).toEqual({ heroine: her, ...shop, doing: 'work' })
  })

  it('refuses a stranger, a spot off the map or still shut, a rest day that isn’t a weekday, and a rest day on the ship', () => {
    const workplace = (w: object, state = at(), game: Game = 'farm') => () => go(state, { type: 'life/workplace', heroine: her, workplace: w as typeof shop }, game)
    expect(() => go(at(), { type: 'life/workplace', heroine: 'nobody', workplace: shop })).toThrow(/isn’t here/)
    expect(workplace({ area: area.id, spot: 'the-moon' })).toThrow(/no the-moon/)
    placeLife('farm', { [area.id]: [{ id: 'her-shop', work: true, closed: true }] })
    expect(workplace({ area: area.id, spot: 'her-shop' })).toThrow(/isn’t open yet/)
    const opened = go(at(), { type: 'life/open', place: 'her-shop' })
    expect(go(opened, { type: 'life/workplace', heroine: her, workplace: { area: area.id, spot: 'her-shop' } }).workplaces?.[her]).toEqual({ area: area.id, spot: 'her-shop' })
    for (const rests of [-1, 7, 1.5]) expect(workplace({ ...shop, rests })).toThrow(/day of the week/)
    const ship = MAPS.cyberpunk.areas[0]!
    expect(workplace({ area: ship.id, spot: ship.spots[0]!.id, rests: 1 }, at({}, 'cyberpunk'), 'cyberpunk')).toThrow(/watches/)
  })
})
