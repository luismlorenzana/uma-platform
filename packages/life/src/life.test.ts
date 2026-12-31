import { artKey, createRules, GAMES, story, TIERS, type ArtSlot, type BattleReport, type Command, type Game, type GameEvent, type Save, type World } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import {
  bondOf, bondView, birthdayOf, calendarOf, calendarProblems, calendarYearLabel, DATE_KINDS, keepCalendar, dateOf, DAY_MOODS, fill, datesWith, eveningWith, festivalOn, fiveOf, freeTonight, happenings, GIFTS, LANDS, lands, life, lightsOf, MAPS, mayFair, mayTake, messages, moodOf, MOMENTS_KEPT, newFace, nextFestival, nextWith, openAreas, PARTS, PORT, portOn, perksOf,
  raise, readingOf, seat, skyOf, spend, STEPS, STRANGER, today, waysFor, whereIs, whoIsAt, wishOf, itemId, itemOf, jewelleryOf, ringFor, sceneArt, TUNINGS, type Bond, type Cast, type LifeCommand, type LifeState, viewOf,
} from './index.js'
import { madeCast, simulate } from './sim.js'

const cast = madeCast(40)
const REF = { release: 'test', sha256: 'a'.repeat(64) }
const world = (game: Game = 'farm'): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const bond = (over: Partial<Bond> = {}): Bond => ({ ...STRANGER, tier: 'met', steps: 1, ...over })
const at = (over: Partial<LifeState> = {}, game: Game = 'farm'): LifeState => ({ ...life.start(world(game)), cast, ...over })
const go = (state: LifeState, command: LifeCommand, game: Game = 'farm') => life.apply(state, command, world(game)).state
const report = (over: Partial<BattleReport>): BattleReport => ({ encounter: 'e', won: true, fought: [], barSpent: {}, moments: [], ...over })
const done = (over: Partial<Extract<GameEvent, { type: 'story/done' }>>): GameEvent => ({ type: 'story/done', scene: 'heroine/actor-0/met', heroine: 'actor-0', source: 'stand-in', earned: [], again: false, ...over })
const DATING = bond({ tier: 'dating', steps: 6 })

/** A real save, so scenes and Life talk the way they do in a game. */
function game(which: Game, bonds: Record<string, Bond>, people = cast) {
  const rules = createRules(which, [story, life])
  let save: Save = rules.begin({ owner: 'test', player: { name: 'Rook' }, packs: { standIn: REF }, id: 'test-save-1', seed: 7, at: 0 })
  save = { ...save, state: { ...save.state, life: { ...(save.state.life as LifeState), cast: people, bonds } } }
  save = { ...save, checkpoint: { seq: 0, state: save.state } }
  const send = (command: object) => { save = rules.send(save, command as Command, 0) }
  return {
    send, state: () => save.state.life as LifeState,
    scene(heroine: string, name: string, earned: string[] = [], answers: Record<string, string> = {}) {
      send({ type: 'story/start', scene: `heroine/${heroine}/${name}`, heroine, source: 'stand-in', pack: REF, piece: 'b'.repeat(64) })
      for (const [choice, option] of Object.entries(answers)) send({ type: 'story/answer', choice, option, at: 1 })
      send({ type: 'story/finish', earned, asked: {} })
    },
    evening() { while (this.state().part !== 'evening') send({ type: 'life/turn' }) },
    replays: () => JSON.stringify(rules.replay(save)) === JSON.stringify(save.state),
  }
}

describe('the calendar', () => {
  it('is four seasons of thirty days in every game, with its own week and one festival a season', () => {
    for (const g of GAMES) {
      expect(dateOf(g, 1)).toMatchObject({ year: 1, season: 0, day: 1, week: 1, weekday: 0 })
      expect(dateOf(g, 120)).toMatchObject({ year: 1, season: 3, day: 30 })
      expect(dateOf(g, 121)).toMatchObject({ year: 2, season: 0, day: 1 })
      expect(calendarOf(g).festivals.map((f) => f.season)).toEqual([0, 1, 2, 3])
      expect(nextFestival(g, 119).inDays).toBeGreaterThanOrEqual(0)
    }
    expect(dateOf('quest', 44)).toMatchObject({ season: 1, day: 14, week: 8, weekday: 1 })
    expect(festivalOn('quest', 45)?.id).toBe('tourney-of-five')
    expect(() => dateOf('farm', 0)).toThrow(RangeError)
  })
  it('is called what the pack calls it, on the pack’s days, and never takes one that would move a save', () => {
    const plain = calendarOf('quest'), named = { ...plain, seasons: ['Bud', 'Leaf', 'Seed', 'Frost'] as const, festivals: [{ id: 'cheese-day', name: 'Cheese Day', season: 1, day: 3 }] }
    keepCalendar('quest', named)
    expect(festivalOn('quest', 33)?.name).toBe('Cheese Day')
    expect(festivalOn('quest', 45)).toBeUndefined()
    const short = { ...named, weekdays: ['One', 'Two'] }
    expect(calendarProblems('quest', short)).toEqual(['needs 6 days in a week'])
    keepCalendar('quest', short)
    expect(calendarOf('quest')).toBe(plain)
    expect(calendarProblems('quest', { ...named, festivals: [{ ...named.festivals[0]!, day: 31 }] })).toEqual(['has a festival on no day'])
    expect(calendarProblems('quest', { ...named, festivals: [named.festivals[0]!, { ...named.festivals[0]!, id: 'ham-day' }] })).toEqual(['has two festivals on one day'])
    expect(GAMES.flatMap((g) => calendarProblems(g, calendarOf(g)))).toEqual([])
  })
  it('labels pack years and counts a second era from the saved transition day', () => {
    try {
      const plain = calendarOf('quest')
      const years = { before: 'Wex', after: 'Hurn', offset: 4, afterWhen: 'the lamps meet' }
      expect(calendarYearLabel('quest', 121)).toBe('Year 2')
      keepCalendar('quest', { ...plain, years })
      expect(calendarYearLabel('quest', 1)).toBe('Wex · 5')
      expect(calendarYearLabel('quest', 199, 200)).toBe('Wex · 6')
      expect(calendarYearLabel('quest', 200, 200)).toBe('Hurn · 1')
      expect(calendarYearLabel('quest', 319, 200)).toBe('Hurn · 1')
      expect(calendarYearLabel('quest', 320, 200)).toBe('Hurn · 2')
      expect(calendarProblems('quest', { ...plain, years: { ...years, offset: 0.5 } })).toContain('has an invalid year count')
      keepCalendar('farm', { ...calendarOf('farm'), years: { before: 'the Nuv', after: '', format: 'since' } })
      expect(calendarYearLabel('farm', 1)).toBe('Year 1 · 1 year since the Nuv')
      expect(calendarYearLabel('farm', 121)).toBe('Year 2 · 2 years since the Nuv')
      keepCalendar('cyberpunk', { ...calendarOf('cyberpunk'), years: { before: 'Zelm Year', after: '', format: 'prefix', offset: 1 } })
      expect(calendarYearLabel('cyberpunk', 121)).toBe('Zelm Year 3')
    } finally {
      for (const game of GAMES) keepCalendar(game)
    }
  })
  it('turns through two parts and an evening, then it is morning', () => {
    let state = at()
    const parts = [state.part]
    for (let i = 0; i < 2; i++) { state = go(state, { type: 'life/turn' }); parts.push(state.part) }
    expect(parts).toEqual([...PARTS])
    expect(state.visitsLeft).toBe(0)
    const { state: next, events } = life.apply(state, { type: 'life/turn' }, world())
    expect([next.day, next.part, next.visitsLeft, events]).toEqual([2, 'first', 2, [{ type: 'life/day', day: 2 }]])
  })
  it('lets a quiet day go by, stops for a plan, and takes nothing for it', () => {
    const bonds = { 'actor-0': DATING }
    expect(go(at({ bonds }), { type: 'life/quiet-day' })).toMatchObject({ day: 2, part: 'first', bonds })
    const planned = go(at({ bonds, plans: [{ day: 1, heroine: 'actor-0', as: 'date' }] }), { type: 'life/quiet-day' })
    expect(planned).toMatchObject({ day: 1, part: 'evening', bonds })
    expect(go(planned, { type: 'life/quiet-day' })).toMatchObject({ day: 2, plans: [], bonds })
  })
})

describe('the four lights', () => {
  it('burns while there is anything left', () => {
    expect([0, 1, 25, 26, 50, 51, 75, 76, 100].map(lightsOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4])
    expect([-5, 140, Number.NaN].map(lightsOf)).toEqual([0, 4, 0])
  })
  it('lights only what her tier has earned, and goes out from the top', () => {
    expect(perksOf('met', 100)).toEqual({ friend: false, trusted: false, dating: false, trueLove: false })
    const lit = (bar: number) => Object.values(perksOf('true-love', bar)).filter(Boolean).length
    expect([100, 75, 50, 25, 0].map(lit)).toEqual([4, 3, 2, 1, 0])
    expect(perksOf('true-love', 60)).toEqual({ friend: true, trusted: true, dating: true, trueLove: false })
  })
  it('stays between empty and full, and never takes a tier back', () => {
    expect(spend({ bar: 10 }, 25).bar).toBe(0)
    expect(fill({ bar: 90 }, 'meal', 25).bar).toBe(100)
    expect(spend({ bar: 10 }, -25).bar).toBe(10)
    for (const tier of TIERS) expect([raise({ tier: null }, tier).tier, raise({ tier: 'true-love' as const }, tier).tier]).toEqual([tier, 'true-love'])
  })
})

describe('everyone’s day', () => {
  const sky = skyOf(at({ bonds: {} }), 'farm')
  it('is the same however often you look, and different tomorrow', () => {
    const day = (n: number) => Object.keys(cast).map((id) => whereIs(sky, id, n, 'first').spot).join()
    expect(day(3)).toBe(day(3))
    expect(day(3)).not.toBe(day(4))
  })
  it('puts all 200 somewhere real in every game, and is quick about it', () => {
    const all = madeCast(200)
    for (const g of GAMES) {
      const here = { ...sky, game: g, cast: all }, spots = new Set(MAPS[g].areas.flatMap((a) => a.spots.map((s) => `${a.id}/${s.id}`)))
      const began = performance.now()
      for (const part of PARTS) for (const id of Object.keys(all)) { const w = whereIs(here, id, 9, part); expect(spots.has(`${w.area}/${w.spot}`)).toBe(true) }
      expect(performance.now() - began).toBeLessThan(400)
    }
  })
  it('spreads people out: no quarter is ever empty with everyone in', () => {
    const state = at({ cast: madeCast(200) })
    for (let day = 1; day <= 14; day++) for (const area of MAPS.farm.areas) expect(whoIsAt({ ...state, day }, 'farm', area.id, 'second').length).toBeGreaterThan(4)
  })
  it('always offers a way that lands, for every mood', () => {
    for (let day = 1; day <= 40; day++) for (const id of Object.keys(cast).slice(0, 10)) {
      const ways = waysFor(sky, id, day)
      expect(new Set(ways).size).toBe(3)
      expect(ways.some((w) => lands(moodOf(sky, id, day), w))).toBe(true)
    }
    expect(DAY_MOODS.every((m) => LANDS[m].length === 2)).toBe(true)
  })
  it('keeps birthdays off festivals, and the same in every save', () => {
    for (const g of GAMES) for (const id of Object.keys(cast)) {
      const b = birthdayOf(g, id)
      expect(calendarOf(g).festivals.some((f) => f.season === b.season && f.day === b.day)).toBe(false)
    }
  })
  it('has something going on between two different women every day', () => {
    for (let day = 1; day <= 30; day++) for (const h of happenings(sky, day)) expect(h.a).not.toBe(h.b)
  })
})

describe('a visit', () => {
  const met = { 'actor-0': bond(), 'actor-1': bond(), 'actor-2': bond() }
  const together = (state: LifeState, ids: string[]) => ids.every((id) => whereIs(skyOf(state, 'cyberpunk'), id, state.day, state.part).area === whereIs(skyOf(state, 'cyberpunk'), ids[0]!, state.day, state.part).area)
  it('costs a visit, warms her bar and counts towards her next scene', () => {
    const state = at({ bonds: met }), ways = waysFor(skyOf(state, 'farm'), 'actor-0', 1), good = ways.find((w) => lands(moodOf(skyOf(state, 'farm'), 'actor-0', 1), w))!, poor = ways.find((w) => !lands(moodOf(skyOf(state, 'farm'), 'actor-0', 1), w))!
    const well = go(state, { type: 'life/visit', with: ['actor-0'], as: 'talk', way: good }), fine = go(state, { type: 'life/visit', with: ['actor-0'], as: 'talk', way: poor })
    expect([well.bonds['actor-0']!.bar, fine.bonds['actor-0']!.bar]).toEqual([15, 10])
    expect([well.last!.landed, fine.last!.landed]).toEqual([true, false])
    expect(fine).toMatchObject({ visitsLeft: 1, visited: ['actor-0'], read: ['actor-0'], bonds: { 'actor-0': { together: 1 } } })
  })
  it('is once a day each, and says so', () => {
    const once = go(at({ bonds: met }), { type: 'life/visit', with: ['actor-0'], as: 'talk' })
    expect(() => go(once, { type: 'life/visit', with: ['actor-0'], as: 'talk' })).toThrow(/already/)
    expect(() => go(at({ bonds: met, visitsLeft: 0 }), { type: 'life/visit', with: ['actor-1'], as: 'talk' })).toThrow(/time/)
    expect(() => go(at({ bonds: met, part: 'evening' }), { type: 'life/visit', with: ['actor-1'], as: 'talk' })).toThrow(/tonight/)
    expect(() => go(at(), { type: 'life/visit', with: ['actor-1'], as: 'talk' })).toThrow(/met/)
  })
  it('seats three to eat, on a channel or in a room, and brings them closer', () => {
    const state = at({ bonds: met, cast: Object.fromEntries(Object.entries(cast).map(([id, c], i) => [id, { ...c, party: i }])) }, 'cyberpunk')
    expect(together(state, ['actor-0', 'actor-1', 'actor-2'])).toBe(true)
    const fed = go(state, { type: 'life/visit', with: ['actor-0', 'actor-1', 'actor-2'], as: 'eat' }, 'cyberpunk')
    expect(Object.values(fed.bonds).map((b) => b.bar)).toEqual([20, 20, 20])
    expect(fed.ties['actor-0+actor-1']).toBe(1)
  })
  it('takes one road a day in Uma Quest, with company if you like', () => {
    const state = at({ bonds: { 'actor-0': bond(), 'actor-1': bond({ tier: 'friend', steps: 2, together: 3 }) } }, 'quest')
    const walk = (over: object) => go(state, { type: 'life/visit', with: ['actor-0'], as: 'talk', to: 'mill-town', ...over } as LifeCommand, 'quest')
    const set = walk({ way: waysFor(skyOf(state, 'quest'), 'actor-0', 1)[0] })
    expect(set).toMatchObject({ at: 'mill-town', beside: 'actor-0', visitsLeft: 1, visited: ['actor-0'], bonds: { 'actor-0': { together: 1 } } })
    // The town is for the whole day, and whoever walked there with you has tonight free.
    const later = go(set, { type: 'life/turn' }, 'quest')
    expect(later).toMatchObject({ at: 'mill-town', part: 'second', visitsLeft: 2 })
    for (let seed = 0; seed < 20; seed++) expect(freeTonight({ ...later, seed, day: 9 }, 'quest')).toContain('actor-0')
    const dawn = go(go(go(later, { type: 'life/turn' }, 'quest'), { type: 'life/evening', as: 'early', with: [] }, 'quest'), { type: 'life/turn' }, 'quest')
    expect(dawn.at).toBeUndefined(); expect(dawn.beside).toBeUndefined()
    // Her next scene can happen on the way. Supper can't.
    expect(walk({ with: ['actor-1'], as: 'road' }).visited).toEqual(['actor-1'])
    expect(() => walk({ as: 'eat' })).toThrow(/on the road/)
    expect(() => walk({ to: 'nowhere' })).toThrow(/no road/)
    expect(() => go(set, { type: 'life/go', to: 'mirrorgate' }, 'quest')).toThrow(/already set out/)
    expect(go(state, { type: 'life/go', to: 'mirrorgate' }, 'quest')).toMatchObject({ at: 'mirrorgate', visitsLeft: 2 })
    expect(() => go(at(), { type: 'life/go', to: 'rookhaven' })).toThrow(/no road/)
  })
  it('takes you across town once a morning', () => {
    const state = at({ cast: madeCast(200), bonds: Object.fromEntries(Object.keys(madeCast(200)).map((id) => [id, bond()])) })
    const where = (id: string) => whereIs(skyOf(state, 'farm'), id, 1, 'first').area
    const near = 'actor-0', far = Object.keys(state.cast).find((id) => where(id) !== where(near))!
    const there = go(state, { type: 'life/visit', with: [near], as: 'talk' })
    expect(() => go(there, { type: 'life/visit', with: [far], as: 'talk' })).toThrow(/across town/)
    expect(go(there, { type: 'life/turn' }).at).toBeUndefined()
  })
})

describe('an evening', () => {
  it('is worth four lights: all to one, or one each to four', () => {
    const ids = ['actor-0', 'actor-1', 'actor-2', 'actor-3'], bonds = Object.fromEntries(ids.map((id) => [id, DATING]))
    const supper = go(at({ part: 'evening', bonds }), { type: 'life/evening', as: 'supper', with: ids })
    expect(ids.map((id) => lightsOf(supper.bonds[id]!.bar))).toEqual([1, 1, 1, 1])
    const g = game('farm', bonds)
    g.evening()
    g.send({ type: 'life/evening', as: 'date', with: ['actor-0'], date: 1 })
    g.send({ type: 'life/played' })
    g.send({ type: 'life/played' })
    g.send({ type: 'life/answer', answer: 'stay' })
    expect(lightsOf(g.state().bonds['actor-0']!.bar)).toBe(4)
  })
  it('goes from the date to her move to the morning, and keeps its place', () => {
    const g = game('farm', { 'actor-0': DATING })
    g.evening(); g.send({ type: 'life/evening', as: 'date', with: ['actor-0'], date: 3 })
    expect(() => g.send({ type: 'life/turn' })).toThrow(/right here/)
    g.scene('actor-0', 'date/3/together'); expect(g.state().evening!.stage).toBe('play')
    g.send({ type: 'life/played' }); expect(g.state().evening!.stage).toBe('invite')
    g.scene('actor-0', 'date/3/invite', [], { hand: 'stay' }); expect(g.state().evening!.stage).toBe('night')
    g.send({ type: 'life/turn' })
    expect(g.state()).toMatchObject({ day: 2, part: 'first', morning: { heroine: 'actor-0', date: 3 } })
    expect(moodOf(skyOf(g.state(), 'farm'), 'actor-0', 2)).toBe('sunny')
    expect(g.replays()).toBe(true)
  })
  it('counts the same whichever answer you give, and asks nothing for "not tonight"', () => {
    const after = (answer: string) => {
      const g = game('farm', { 'actor-0': bond({ tier: 'dating', steps: 6, bar: 40 }) })
      g.evening(); g.send({ type: 'life/evening', as: 'date', with: ['actor-0'], date: 1 })
      g.scene('actor-0', 'date/1/together'); g.send({ type: 'life/played' }); g.scene('actor-0', 'date/1/invite', [], { hand: answer })
      g.send({ type: 'life/turn' })
      return g.state()
    }
    const yes = after('stay'), no = after('not-tonight')
    expect(nextWith(no, 'farm', 'actor-0')).toEqual(nextWith(yes, 'farm', 'actor-0'))
    expect([yes.bonds['actor-0']!.bar, no.bonds['actor-0']!.bar]).toEqual([100, 50])
    expect([!!yes.morning, !!no.morning]).toEqual([true, false])
    expect(no.bonds['actor-0']!.tier).toBe('dating')
  })
  it('goes on without a scene her pack hasn’t got', () => {
    const g = game('farm', { 'actor-0': DATING })
    g.evening(); g.send({ type: 'life/evening', as: 'date', with: ['actor-0'], date: 1 })
    g.send({ type: 'life/played' }); g.send({ type: 'life/played' })
    expect(g.state().evening!.stage).toBe('invite')
    expect(() => g.send({ type: 'life/played' })).toThrow(/finish/)
  })
  it('starts early when the whole afternoon is free', () => {
    const g = game('farm', { 'actor-0': DATING })
    g.send({ type: 'life/turn' }); g.send({ type: 'life/evening', as: 'date', with: ['actor-0'], date: 1, early: true })
    expect(g.state()).toMatchObject({ part: 'evening', evening: { early: true, stage: 'date' } })
    expect(() => game('farm', { 'actor-0': DATING }).send({ type: 'life/evening', as: 'date', with: ['actor-0'], date: 1, early: true })).toThrow(/evening/)
  })
  it('brings a guest to supper, who is about tomorrow', () => {
    const state = go(at({ part: 'evening', bonds: { 'actor-0': bond() } }), { type: 'life/evening', as: 'supper', with: ['actor-0'], guest: 'actor-9' })
    expect(today(go(state, { type: 'life/turn' }), 'farm').some((t) => t.kind === 'new' && t.heroine === 'actor-9')).toBe(true)
  })
  it('opens a date only once you both said yes, and never a second one that night', () => {
    const state = at({ part: 'evening', bonds: { 'actor-0': bond({ tier: 'trusted', steps: 5 }), 'actor-1': DATING } })
    expect(() => go(state, { type: 'life/evening', as: 'date', with: ['actor-0'], date: 1 })).toThrow(/together/)
    const out = go(state, { type: 'life/evening', as: 'out', with: ['actor-0'] })
    expect(out.bonds['actor-0']).toMatchObject({ evenings: 1, together: 2 })
    expect(() => go(out, { type: 'life/evening', as: 'date', with: ['actor-1'], date: 1 })).toThrow(/taken/)
  })
})

describe('a festival', () => {
  const DAY = 22, FRIEND = bond({ tier: 'friend', steps: 2 }), party = (n: number) => `actor-${n}`
  /** The Farm's first festival, with five women of one team known, and one of another. */
  const fest = (over: Partial<LifeState> = {}) => at({ day: DAY, bonds: Object.fromEntries([0, 1, 2, 3, 4, 7].map((n) => [party(n), FRIEND])), ...over })
  const fair = (state: LifeState, who: string[]) => [4, 0, 6, 2].reduce((s, stall) => go(s, { type: 'life/stop', stall }), go(state, { type: 'life/festival', with: who }))

  it('takes the whole day, with her: four stalls, then dusk, and that was the evening', () => {
    let state = fair(fest(), [party(0)])
    expect([state.part, state.visitsLeft, state.fair?.stops.map((s) => s.stall)]).toEqual(['first', 0, [4, 0, 6, 2]])
    expect(() => go(state, { type: 'life/stop', stall: 1 })).toThrow('nearly dusk')
    for (const type of ['life/turn', 'life/quiet-day'] as const) expect(() => go(state, { type })).toThrow('isn’t dusk')
    state = go(state, { type: 'life/dusk' })
    expect(state).toMatchObject({ part: 'evening', evening: { as: 'festival', with: [party(0)], stage: 'done' } })
    expect(state.fair).toBeUndefined()
    expect(state.bonds[party(0)]).toMatchObject({ bar: 25, together: 2, evenings: 1 })
    expect(go(state, { type: 'life/turn' })).toMatchObject({ day: DAY + 1, part: 'first', visitsLeft: 2 })
  })
  it('is for her whole five, each of them a light, and closer to one another after', () => {
    const state = fest(), five = fiveOf(state, 'farm', party(2)), after = go(fair(state, five), { type: 'life/dusk' })
    expect(five).toEqual([party(2), party(0), party(1), party(3), party(4)])
    expect(five.map((id) => lightsOf(after.bonds[id]!.bar))).toEqual([1, 1, 1, 1, 1])
    expect(Object.keys(after.ties).length).toBeGreaterThan(0)
    expect(() => go(state, { type: 'life/festival', with: [party(0), party(7)] })).toThrow('take her five')
    expect(() => go(state, { type: 'life/festival', with: [party(9)] })).toThrow('haven’t met')
  })
  it('is somebody new at every stall by yourself, the same ones every time you look', () => {
    const one = fair(fest(), []), met = one.fair!.stops.map((s) => s.met)
    expect(new Set(met).size).toBe(4)
    expect(fair(fest(), []).fair).toEqual(one.fair)
    const after = go(one, { type: 'life/dusk' })
    expect(met.map((id) => after.bonds[id!]!.bar)).toEqual([10, 10, 10, 10])
    // With one woman in the whole city, you meet her once.
    expect(go(fair(fest({ bonds: { [party(0)]: FRIEND } }), []), { type: 'life/dusk' }).evening).toMatchObject({ with: [party(0)] })
  })
  it('is there only as the day begins, and never over a promise', () => {
    expect(mayFair(fest(), 'farm')).toBe(true)
    for (const no of [fest({ day: DAY + 1 }), fest({ bonds: {} }), fest({ part: 'second' }), fest({ visited: [party(0)] })]) expect(mayFair(no, 'farm')).toBe(false)
    expect(() => go(fest({ visited: [party(0)] }), { type: 'life/festival', with: [party(1)] })).toThrow('There’s still dusk')
    const promised = fest({ plans: [{ day: DAY, heroine: party(1), as: 'supper' }] })
    expect(() => go(promised, { type: 'life/festival', with: [] })).toThrow('You’ve promised her')
    expect(go(fair(promised, [party(1)]), { type: 'life/dusk' }).plans).toEqual([])
    // An ordinary day, and everybody together at dusk, is still there.
    let state = go(go(fest(), { type: 'life/turn' }), { type: 'life/turn' })
    state = go(state, { type: 'life/evening', as: 'festival', with: [party(0), party(1)] })
    expect(state.evening).toMatchObject({ as: 'festival', stage: 'done' })
  })
  it('can be a day the save has come to keep, every year from then on', () => {
    const free = { id: 'freed-1', name: 'The Day It Rained', season: 1, day: 9 }, state = go(fest({ day: 5 }), { type: 'life/keep-day', festival: free })
    expect(state.days).toEqual([{ ...free, small: true }])
    expect(festivalOn('farm', 39, state.days)?.name).toBe('The Day It Rained')
    expect(festivalOn('farm', 159, state.days)?.name).toBe('The Day It Rained')
    expect(festivalOn('farm', 39)).toBeUndefined()
    expect(mayFair({ ...state, day: 39 }, 'farm')).toBe(true)
    expect(go(state, { type: 'life/keep-day', festival: { ...free, day: 10 } }).days).toHaveLength(1)
    expect(() => go(state, { type: 'life/keep-day', festival: { ...free, id: 'other' } })).toThrow('That’s The Day It Rained already')
    expect(() => go(state, { type: 'life/keep-day', festival: { ...free, day: 31 } })).toThrow('isn’t a day')
  })
})

describe('her road', () => {
  it('opens each scene after time together, and a scene moves it, never a count', () => {
    const g = game('farm', { 'actor-0': bond({ together: 2 }) })
    expect(nextWith(g.state(), 'farm', 'actor-0')).toEqual({ step: 'friend-1', done: 2, of: 2, ready: true })
    expect(g.state().bonds['actor-0']!.tier).toBe('met')
    g.send({ type: 'life/visit', with: ['actor-0'], as: 'road' }); g.scene('actor-0', 'friend-1', ['tier/friend'])
    expect(g.state().bonds['actor-0']).toMatchObject({ tier: 'friend', steps: 2, together: 0 })
    expect(nextWith(g.state(), 'farm', 'actor-0')).toEqual({ step: 'friend-2', done: 0, of: 3, ready: false })
  })
  it('leaves everything as it was after "not yet", and she can be asked again', () => {
    const g = game('farm', { 'actor-0': bond({ tier: 'trusted', steps: 5, together: 5, evenings: 1 }) })
    g.scene('actor-0', 'courtship')
    expect(g.state().bonds['actor-0']).toMatchObject({ tier: 'trusted', steps: 5, together: 5 })
    expect(nextWith(g.state(), 'farm', 'actor-0')!.ready).toBe(true)
    g.scene('actor-0', 'courtship', ['tier/dating'])
    expect(g.state().bonds['actor-0']).toMatchObject({ tier: 'dating', steps: 6 })
  })
  it('never offers what isn’t written for her', () => {
    const only: Cast = { ...cast, 'actor-0': { ...cast['actor-0'], upTo: 'friend' } }
    const friend = bond({ tier: 'friend', steps: 4, together: 9, evenings: 3 })
    expect(nextWith(at({ cast: only, bonds: { 'actor-0': friend } }), 'farm', 'actor-0')).toBeUndefined()
    expect(today(at({ cast: only, bonds: { 'actor-0': friend } }), 'farm').some((t) => t.kind === 'road')).toBe(false)
  })
  it('goes past a small scene her pack doesn’t have', () => {
    const state = go(at({ bonds: { 'actor-0': bond({ tier: 'friend', steps: 2, together: 4 }) } }), { type: 'life/know', heroine: 'actor-0', entry: { missing: ['friend-2', 'friend-3'] } })
    expect(nextWith(state, 'farm', 'actor-0')).toMatchObject({ step: 'trusted', ready: true })
    expect(state.cast['actor-0']!.party).toBe(1)
  })
  it('brings her five aboard with friend-2 in Uma Cyberpunk, or when their chapters do it', () => {
    const g = game('cyberpunk', { 'actor-0': bond({ tier: 'friend', steps: 2, together: 3 }) })
    expect(whereIs(skyOf(g.state(), 'cyberpunk'), 'actor-0', 1, 'first').area).toBe('channel')
    expect(nextWith(g.state(), 'cyberpunk', 'actor-0')).toMatchObject({ step: 'friend-2', ready: true })
    // Once her party's chapters are in the pack, the ship comes when they say.
    g.send({ type: 'life/know', heroine: 'actor-0', entry: { waits: true } })
    expect(nextWith(g.state(), 'cyberpunk', 'actor-0')).toMatchObject({ ready: false, waits: 'aboard' })
    g.scene('actor-0', 'friend-2')
    expect(whereIs(skyOf(g.state(), 'cyberpunk'), 'actor-0', 1, 'first').area).toBe('ship')
    g.scene('actor-5', 'boarding', ['fact/aboard'])
    expect(['actor-11', 'actor-5', 'actor-9'].map((id) => !!bondOf(g.state(), id).aboard)).toEqual([false, true, true])
    expect(Object.keys(g.state().cast).filter((id) => g.state().cast[id]!.party === g.state().cast['actor-0']!.party).every((id) => bondOf(g.state(), id).aboard)).toBe(true)
  })
  it('opens her ending with True Love, with nothing more to fill, and life goes on after it', () => {
    const g = game('farm', { 'actor-0': bond({ tier: 'dating', steps: 6, dates: 5 }) })
    // Not before it's hers, however it's reached.
    g.scene('actor-0', 'ending', ['ending']); expect(bondOf(g.state(), 'actor-0').steps).toBe(6)
    g.send({ type: 'life/keep', item: 'ring/plain' })
    g.scene('actor-0', 'true-love', ['tier/true-love'])
    expect(nextWith(g.state(), 'farm', 'actor-0')).toMatchObject({ step: 'ending', ready: true, of: 0 })
    const played = { ...g.state(), bonds: { 'actor-0': { ...g.state().bonds['actor-0']!, steps: STEPS.length } }, part: 'evening' as const }
    expect(nextWith(played, 'farm', 'actor-0')).toBeUndefined()
    expect(mayTake(played, 'actor-0', 'date')).toBe(true)
    // A pack without one doesn't promise one.
    expect(nextWith({ ...g.state(), cast: { ...cast, 'actor-0': { ...cast['actor-0'], missing: ['ending'] } } }, 'farm', 'actor-0')).toBeUndefined()
  })
  it('opens a save that had marked her closed, and keeps what the two of you have', () => {
    const prior = game('farm', { 'actor-0': bond({ tier: 'trusted', steps: 5, together: 9, evenings: 9 }) }).state(), row = { ...prior.cast['actor-0'], upTo: 'true-love' as const }
    // What an older version wrote beside her name, by whatever name, and that she isn't written yet.
    for (const from of [2, 3]) {
      const old = { ...prior, cast: { ...prior.cast, 'actor-0': { ...row, held: true, closed: true, unwritten: true } } }
      const upgraded = life.upgrade!(old, from) as LifeState
      expect(upgraded.cast['actor-0']).toEqual(row)
      expect({ ...upgraded, cast: {} }).toEqual({ ...prior, cast: {} })
      expect(nextWith(upgraded, 'farm', 'actor-0')).toMatchObject({ step: 'courtship', ready: true })
    }
    expect(life.version).toBe(4)
  })
  it.each(GAMES)('%s: any Heroine at all can be walked to True Love, and past it', (which) => {
    const all = madeCast(200)
    for (const her of Object.keys(all)) {
      const g = game(which, { [her]: bond({ tier: null, steps: 0, aboard: true }) }, all)
      const earned: Partial<Record<string, string[]>> = { met: ['tier/met'], 'friend-1': ['tier/friend'], trusted: ['tier/trusted'], courtship: ['tier/dating'], 'true-love': ['tier/true-love'], ending: ['ending'] }
      for (const step of STEPS) {
        expect(nextWith(g.state(), which, her)?.step, her).toBe(step)
        if (step === 'true-love') {
          for (let n = 0; n < 5; n++) {
            g.evening()
            g.send({ type: 'life/evening', as: 'date', with: [her], date: 1 })
            g.send({ type: 'life/played' })
            g.send({ type: 'life/played' })
            g.scene(her, 'date/1/invite', [], { hand: 'not-tonight' })
            g.send({ type: 'life/turn' })
          }
          expect(nextWith(g.state(), which, her)?.ready).toBe(true)
          g.send({ type: 'life/keep', item: 'ring/plain' })
        }
        g.scene(her, step, earned[step])
      }
      expect(bondOf(g.state(), her)).toMatchObject({ tier: 'true-love', steps: STEPS.length })
      expect(Object.values(bondView(g.state(), her).perks), her).toHaveLength(4)
      expect(mayTake(g.state(), her, 'date')).toBe(true)
    }
  })
  it.each(GAMES)('%s: somebody who takes their time with one woman gets there by themselves', (which) => {
    const { told, state } = simulate(which, 'devoted', 7, 120, madeCast(40), 'actor-3')
    expect(state.bonds['actor-3']!.tier).toBe('true-love'); expect(told.stuck).toEqual([])
  })
  it('brings three messages a day at most, from whoever has something to say', () => {
    const five = { 'actor-0': { ...DATING, bar: 100 }, 'actor-1': DATING, 'actor-2': bond({ tier: 'friend', steps: 2 }), 'actor-3': bond({ tier: 'friend', steps: 2 }) }, dated: Cast = Object.fromEntries(Object.entries(cast).map(([id, c]) => [id, { ...c, dates: [{ n: 1, kind: 'walk' as const }] }]))
    const kinds = new Set<string>()
    for (let day = 1; day < 120; day++) {
      const post = messages(at({ day, cast: dated, bonds: five, plans: day % 9 ? [] : [{ day: day + 1, heroine: 'actor-1', as: 'date' }] }), 'farm')
      expect(post.length).toBeLessThanOrEqual(day === 1 ? 0 : 3); expect(new Set(post.map((m) => m.from)).size).toBe(post.length)
      post.forEach((m) => kinds.add(m.kind))
    }
    expect([...kinds].sort()).toEqual(['asks-out', 'chat', 'eve', 'how', 'wish'])
  })
  it('turns up things she’s after, keeps them, and tops up her bar with one she loves', () => {
    let state = at({ bonds: { 'actor-0': bond({ tier: 'friend', steps: 2 }) } }), found = 0
    for (let day = 1; day < 60; day++) {
      const next = go({ ...state, day, part: 'evening', plans: [], bonds: { 'actor-0': bond({ tier: 'friend', steps: 2 }) } }, { type: 'life/evening', as: 'out', with: ['actor-0'] })
      if (next.last!.found) { found++; expect(GIFTS.farm).toContain(next.last!.found); expect(next.pocket).toContain(next.last!.found) }
      const { evening: _, ...rest } = next; state = { ...rest, pocket: [] }
    }
    expect(found).toBeGreaterThan(8); expect(found).toBeLessThan(30)
    const gift = wishOf('farm', state.seed, 'actor-0'), given = go({ ...state, pocket: [gift] }, { type: 'life/give', gift, to: 'actor-0' })
    expect(given.bonds['actor-0']!.bar).toBe(state.bonds['actor-0']!.bar + 10); expect(given.keepsakes).toHaveLength(1)
    expect(() => go({ ...given, pocket: [gift], day: state.day + 1 }, { type: 'life/give', gift, to: 'actor-0' })).toThrow(/still pleased/)
  })
  it('can’t be passed down a line in Uma Cyberpunk, or found on one', () => {
    const gift = GIFTS.cyberpunk[0]!, hers = (over: Partial<Bond>) => at({ pocket: [gift], bonds: { 'actor-0': bond({ tier: 'friend', steps: 2, ...over }) } }, 'cyberpunk')
    expect(() => go(hers({}), { type: 'life/give', gift, to: 'actor-0' }, 'cyberpunk')).toThrow(/down a line/)
    expect(go(hers({ aboard: true }), { type: 'life/give', gift, to: 'actor-0' }, 'cyberpunk').keepsakes).toHaveLength(1)
    for (let day = 1; day < 60; day++) expect(go({ ...hers({}), day, part: 'evening' }, { type: 'life/evening', as: 'out', with: ['actor-0'] }, 'cyberpunk').last!.found).toBeUndefined()
  })
  it('brings two strangers a day at most, and to wherever you are by the afternoon in Uma Quest', () => {
    let state = at({ day: 4, bonds: { 'actor-0': bond({ together: 1 }) } }, 'cyberpunk'), met = 0
    for (let n = 0; n < 4; n++) { const face = newFace(state, 'cyberpunk'); if (!face) break; state = { ...state, visited: [...state.visited, face.heroine], bonds: { ...state.bonds, [face.heroine]: bond() } }; met++ }
    expect(met).toBe(2)
    for (let day = 1; day < 30; day++) for (const town of MAPS.quest.areas) {
      const now = at({ day, part: 'second', at: town.id, bonds: { 'actor-0': bond({ together: 1 }) } }, 'quest'), face = newFace(now, 'quest')!
      expect(whoIsAt(now, 'quest', town.id).map((w) => w.heroine)).toContain(face.heroine)
      expect(go(now, { type: 'life/visit', with: [face.heroine], as: 'meet' }, 'quest').visited).toContain(face.heroine)
    }
  })
  it('settles a wager over supper, and gives nothing extra for it', () => {
    const walks = Array.from({ length: 40 }, (_, seed) => go(at({ seed, bonds: { 'actor-0': bond() } }, 'quest'), { type: 'life/visit', with: ['actor-0'], as: 'talk', to: 'mill-town' }, 'quest'))
    const bet = walks.filter((s) => s.owes?.['actor-0'])
    expect(bet.length).toBeGreaterThan(10); expect(new Set(bet.map((s) => s.owes!['actor-0'])).size).toBe(2)
    expect(new Set(walks.map((s) => s.bonds['actor-0']!.bar)).size).toBe(1)
    const fed = go({ ...bet[0]!, part: 'evening' }, { type: 'life/evening', as: 'supper', with: ['actor-0'] }, 'quest')
    expect(fed.owes).toEqual({}); expect(fed.last!.paid).toEqual(['actor-0'])
  })
  it('puts one matter a day on the Mayor’s desk, and nobody else’s', () => {
    const done = go(at({ day: 2 }), { type: 'life/desk', matter: 3, choice: 1 })
    expect(done.desk).toEqual({ day: 2, matter: 3, choice: 1 }); expect(done.bonds).toEqual({})
    expect(() => go(done, { type: 'life/desk', matter: 4, choice: 0 })).toThrow(); expect(() => go(at({ day: 2 }, 'quest'), { type: 'life/desk', matter: 3, choice: 1 }, 'quest')).toThrow()
  })
  it('puts in twice a week, once somebody’s aboard', () => {
    const days = Array.from({ length: 28 }, (_, i) => i + 1).filter((day) => portOn('cyberpunk', day))
    expect(days).toHaveLength(8); expect(portOn('farm', days[0]!)).toBeUndefined()
    const crew = Object.fromEntries(Object.keys(cast).slice(0, 10).map((id) => [id, bond({ aboard: true })])), ashore = at({ day: days[0]!, part: 'second', bonds: crew }, 'cyberpunk')
    expect(whoIsAt(ashore, 'cyberpunk', PORT).length).toBeGreaterThan(1)
    expect(whoIsAt({ ...ashore, day: days[0]! + 1 }, 'cyberpunk', PORT)).toEqual([]); expect(whoIsAt({ ...ashore, part: 'first' }, 'cyberpunk', PORT)).toEqual([])
    expect(openAreas(ashore, 'cyberpunk').map((a) => a.area.id)).toContain(PORT)
    expect(openAreas(at({ day: days[0]!, part: 'second', bonds: { 'actor-0': bond() } }, 'cyberpunk'), 'cyberpunk').map((a) => a.area.id)).not.toContain(PORT)
  })
  it('never offers to introduce someone with no first scene', () => {
    const none: Cast = Object.fromEntries(Object.entries(cast).map(([id, c]) => [id, { ...c, ...(id !== 'actor-0' && { unwritten: true }) }]))
    const state = at({ cast: none, bonds: { 'actor-0': bond() } })
    for (let day = 1; day < 30; day++) expect(today({ ...state, day }, 'farm').some((t) => t.kind === 'new')).toBe(false)
    expect(() => go(state, { type: 'life/ask', heroine: 'actor-1' })).toThrow(/isn’t here yet/)
  })
  it('never puts two of a five on one line before the ship reaches them', () => {
    const [a, b] = Object.keys(cast).filter((id) => cast[id]!.party === cast['actor-0']!.party) as [string, string]
    const other = Object.keys(cast).find((id) => cast[id]!.party !== cast[a]!.party)!
    const met = { [a]: bond({ tier: 'friend', steps: 2 }), [b]: bond({ tier: 'friend', steps: 2 }), [other]: bond() }
    const night = at({ part: 'evening', bonds: met })
    expect(() => go(night, { type: 'life/evening', as: 'supper', with: [a, b] }, 'cyberpunk')).toThrow(/found each other/)
    expect(go(night, { type: 'life/evening', as: 'supper', with: [a, other] }, 'cyberpunk').evening!.with).toEqual([a, other])
    expect(seat(night, 'cyberpunk', [a, b, other], 4)).toEqual([a, other])
    expect(seat(at({ part: 'evening', bonds: { ...met, [a]: { ...met[a]!, aboard: true } } }), 'cyberpunk', [a, b, other], 4)).toEqual([a, b, other])
    // Nobody says "you should meet my friend" about someone she hasn't found yet.
    for (let day = 1; day < 20; day++) { const face = newFace(at({ day, bonds: { [a]: bond() } }), 'cyberpunk'); if (face?.through) expect(cast[face.heroine]!.party).not.toBe(cast[a]!.party) }
  })
  it('finds somebody else to meet when the first woman has no story here yet', () => {
    const none: Cast = { ...cast, 'actor-3': { ...cast['actor-3'], unwritten: true } }
    const face = newFace(at({ cast: none, first: 'actor-3' }), 'farm')
    expect(face).toMatchObject({ through: 'actor-3' }); expect(face!.heroine).not.toBe('actor-3')
  })
  it('opens at night in Uma Cyberpunk, on the woman whose opening you played', () => {
    const g = game('cyberpunk', {})
    g.scene('actor-3', 'opening-1'); g.scene('actor-3', 'opening-2')
    expect(g.state()).toMatchObject({ day: 1, part: 'evening', first: 'actor-3' })
    g.send({ type: 'life/evening', as: 'meet', with: ['actor-3'] }); g.scene('actor-3', 'met', ['tier/met'])
    g.send({ type: 'life/turn' })
    expect(g.state()).toMatchObject({ day: 2, bonds: { 'actor-3': { tier: 'met' } } })
    for (const which of ['farm', 'quest'] as const) { const day = game(which, {}); day.scene('actor-3', 'opening-1'); expect(day.state().part).toBe('first') }
  })
  it('gets plainer to read the closer you are', () => {
    const read = (b: Bond, over = {}) => readingOf(at({ bonds: { 'actor-0': b }, ...over }), 'actor-0')
    expect([read(bond()), read(bond(), { read: ['actor-0'] }), read(bond({ tier: 'friend' })), read(bond({ tier: 'trusted' })), read(DATING)]).toEqual(['tell', 'name', 'name', 'reason', 'told'])
  })
})

describe('plans and gifts', () => {
  it('books a week ahead, one a day, and lets go for nothing', () => {
    const state = at({ bonds: { 'actor-0': DATING, 'actor-1': DATING } })
    const pending = go(state, { type: 'life/plan', plan: { day: 4, heroine: 'actor-0', as: 'date' } })
    const replacement = { type: 'life/plan', plan: { day: 4, heroine: 'actor-1', as: 'date' } } as const
    expect(() => go(pending, replacement)).toThrow()
    const booked = go(go(pending, { type: 'life/unplan', day: 4 }), replacement)
    expect(booked.plans).toEqual([{ day: 4, heroine: 'actor-1', as: 'date' }])
    expect(go(booked, { type: 'life/unplan', day: 4 })).toEqual(state)
    expect(() => go(state, { type: 'life/plan', plan: { day: 9, heroine: 'actor-0', as: 'date' } })).toThrow(/far/)
  })
  it('keeps a gift she doesn’t love and leaves her bar as it was', () => {
    const plain = GIFTS.farm.find((g) => g !== wishOf('farm', at().seed, 'actor-0'))!
    const state = at({ day: 3, bonds: { 'actor-0': bond({ bar: 30 }) }, pocket: [plain, plain] })
    const given = go(state, { type: 'life/give', gift: plain, to: 'actor-0' })
    expect(given).toMatchObject({ pocket: [plain], keepsakes: [{ gift: plain, to: 'actor-0', day: 3 }], bonds: { 'actor-0': { bar: 30, gift: 3 } } })
    expect(given.bonds['actor-0']!.topped).toBeUndefined()
    expect(() => go(given, { type: 'life/give', gift: plain, to: 'actor-0' })).toThrow(/last one/)
  })
})

// docs/ecosystem/pillars.md, B1, B3 and B4.
describe('gifts, the ring and jewellery', () => {
  const seed = at().seed, wish = wishOf('farm', seed, 'actor-0'), { bar: points, giftEvery } = TUNINGS.farm
  it('tops up her bar by a talk for a gift she loves, once every giftEvery days, and by a meal for a crafted one', () => {
    const state = at({ day: 3, bonds: { 'actor-0': bond({ tier: 'friend', steps: 2, bar: 30 }) }, pocket: [wish, wish, 'crafted/honey-cake'] })
    const loved = go(state, { type: 'life/give', gift: wish, to: 'actor-0' })
    expect(loved.bonds['actor-0']).toMatchObject({ bar: 30 + points.talk, gift: 3, topped: 3 })
    // Her birthday takes a gift any day, and it's remembered; her bar is topped up once in the week all the same.
    const { season, day } = birthdayOf('farm', 'actor-0'), birthday = season * 30 + day
    const onHerDay = go({ ...loved, day: birthday, bonds: { 'actor-0': { ...loved.bonds['actor-0']!, gift: birthday - 1, topped: birthday - 1 } } }, { type: 'life/give', gift: wish, to: 'actor-0' })
    expect(onHerDay.bonds['actor-0']!.bar).toBe(30 + points.talk); expect(onHerDay.keepsakes).toHaveLength(2)
    const crafted = go({ ...loved, day: 3 + giftEvery }, { type: 'life/give', gift: 'crafted/honey-cake', to: 'actor-0' })
    expect(crafted.bonds['actor-0']).toMatchObject({ bar: 30 + points.talk + points.eat, topped: 3 + giftEvery })
    expect(crafted.keepsakes.map((k) => k.gift)).toEqual([wish, 'crafted/honey-cake'])
  })
  it('never moves her along her road by itself: the next step still needs its time together', () => {
    let state = at({ bonds: { 'actor-0': bond({ tier: 'friend', steps: 2, together: 1 }) } })
    const before = nextWith(state, 'farm', 'actor-0')!
    for (let week = 0; week < 8; week++) state = go({ ...state, day: 1 + week * giftEvery, pocket: [wish, 'crafted/honey-cake'] }, { type: 'life/give', gift: week % 2 ? wish : 'crafted/honey-cake', to: 'actor-0' })
    expect(state.bonds['actor-0']).toMatchObject({ tier: 'friend', steps: 2, together: 1, bar: 100 })
    expect(nextWith(state, 'farm', 'actor-0')).toEqual(before)
    expect(before.ready).toBe(false)
  })
  it('keeps a ring, jewellery and anything crafted out of the pocket’s count, and reads what each is', () => {
    expect([itemOf('brass-tap'), itemOf('ring/gold'), itemOf('crafted/jewellery/locket'), itemOf('crafted/honey-cake')]).toEqual([
      { id: 'brass-tap', name: 'brass-tap', kind: 'gift', crafted: false }, { id: 'ring/gold', name: 'gold', kind: 'ring', crafted: false },
      { id: 'crafted/jewellery/locket', name: 'locket', kind: 'jewellery', crafted: true }, { id: 'crafted/honey-cake', name: 'honey-cake', kind: 'gift', crafted: true },
    ])
    expect(itemId('locket', { kind: 'jewellery', crafted: true })).toBe('crafted/jewellery/locket')
    const full = at({ pocket: GIFTS.farm.slice(0, 6) })
    expect(() => go(full, { type: 'life/find', gift: GIFTS.farm[6]! })).toThrow(/pockets are full/)
    const kept = go(go(go(full, { type: 'life/keep', item: 'ring/gold' }), { type: 'life/find', gift: 'jewellery/locket' }), { type: 'life/keep', item: 'crafted/honey-cake' })
    expect(kept.pocket.slice(6)).toEqual(['ring/gold', 'jewellery/locket', 'crafted/honey-cake'])
    expect(() => go(full, { type: 'life/keep', item: '' })).toThrow()
  })
  it('lets her propose and you say yes at once, and books and holds the wedding only with a ring', () => {
    const ready = at({ bonds: { 'actor-0': bond({ tier: 'dating', steps: 6, dates: 5 }) } })
    const agreed = go(ready, { type: 'life/agree', heroine: 'actor-0' })
    expect(agreed.promises).toEqual({ 'actor-0': { agreed: 1 } })
    expect(() => go(agreed, { type: 'life/schedule', heroine: 'actor-0', day: 4 })).toThrow('You’ll need a ring.')
    expect(() => go(ready, { type: 'life/give', gift: 'ring/gold', to: 'actor-0' })).toThrow(/haven’t got/)
    expect(() => go({ ...ready, pocket: ['ring/gold'] }, { type: 'life/give', gift: 'ring/gold', to: 'actor-0' })).toThrow(/hasn’t asked/)
    // Given in a visit, it's on her promise; booking takes one from your pocket otherwise.
    const ringed = go({ ...agreed, pocket: ['ring/gold'] }, { type: 'life/give', gift: 'ring/gold', to: 'actor-0' })
    expect(ringed).toMatchObject({ pocket: [], keepsakes: [], promises: { 'actor-0': { agreed: 1, ring: 'ring/gold' } } })
    expect(() => go({ ...ringed, pocket: ['ring/tin'] }, { type: 'life/give', gift: 'ring/tin', to: 'actor-0' })).toThrow(/has her ring/)
    expect(go(ringed, { type: 'life/schedule', heroine: 'actor-0', day: 4 }).promises).toEqual({ 'actor-0': { agreed: 1, ring: 'ring/gold', day: 4 } })
    const booked = go({ ...agreed, pocket: ['ring/tin'] }, { type: 'life/schedule', heroine: 'actor-0', day: 4 })
    expect(booked).toMatchObject({ pocket: [], promises: { 'actor-0': { agreed: 1, day: 4, ring: 'ring/tin' } } })
    // Without a booking, the road's last step is the wedding itself, and it waits for a ring too.
    const g = game('farm', { 'actor-0': bond({ tier: 'dating', steps: 6, dates: 5 }) })
    expect(nextWith(g.state(), 'farm', 'actor-0')).toMatchObject({ step: 'true-love', ready: true })
    expect(ringFor(g.state(), 'actor-0')).toBeUndefined()
    expect(() => g.send({ type: 'life/visit', with: ['actor-0'], as: 'road' })).toThrow('You’ll need a ring.')
    g.scene('actor-0', 'true-love', ['tier/true-love'])
    expect(g.state().bonds['actor-0']!.tier).toBe('dating'); expect(g.state().promises).toBeUndefined()
    const h = game('farm', { 'actor-0': bond({ tier: 'dating', steps: 6, dates: 5 }) })
    h.send({ type: 'life/keep', item: 'ring/gold' })
    h.send({ type: 'life/visit', with: ['actor-0'], as: 'road' }); h.scene('actor-0', 'true-love', ['tier/true-love'])
    expect(h.state()).toMatchObject({ pocket: [], promises: { 'actor-0': { agreed: 1, day: 1, married: 1, ring: 'ring/gold' } } })
    expect(h.state().bonds['actor-0']!.tier).toBe('true-love')
  })
  it('records jewellery on her, and plays a scene’s alternate only while she has some and one is published', () => {
    const published = (key: string) => key === 'date-1/alt'
    const state = at({ day: 3, bonds: { 'actor-0': bond({ tier: 'friend', steps: 2, bar: 30 }) }, pocket: ['jewellery/locket'] })
    expect(sceneArt(state, 'actor-0', 'date-1', published)).toBe('date-1')
    const given = go(state, { type: 'life/give', gift: 'jewellery/locket', to: 'actor-0' })
    expect(given.bonds['actor-0']!.bar).toBe(30)
    expect(jewelleryOf(given, 'actor-0')).toEqual(['jewellery/locket']); expect(jewelleryOf(given, 'actor-1')).toEqual([])
    expect(sceneArt(given, 'actor-0', 'date-1', published)).toBe('date-1/alt')
    expect(sceneArt(given, 'actor-0', 'date-2', published)).toBe('date-2')
    expect(sceneArt(given, 'actor-1', 'date-1', published)).toBe('date-1')
    expect(sceneArt(given, 'actor-0', 'date-1')).toBe('date-1')
    // With the game's art: an approved alternate of hers, never a stand-in.
    const art = (source: 'stand-in' | 'authored') => ({ resolve: (slot: ArtSlot) => ({ url: 'x', width: 1, height: 1, source, key: artKey(slot) }), wanted: () => [] })
    expect(sceneArt(given, 'actor-0', 'date-1', art('authored'))).toBe('date-1/alt')
    expect(sceneArt(given, 'actor-0', 'date-1', art('stand-in'))).toBe('date-1')
    // A crafted piece is a meal's worth as well as hers to wear.
    const made = go({ ...state, pocket: ['crafted/jewellery/locket'] }, { type: 'life/give', gift: 'crafted/jewellery/locket', to: 'actor-0' })
    expect(made.bonds['actor-0']!.bar).toBe(30 + points.eat); expect(jewelleryOf(made, 'actor-0')).toEqual(['crafted/jewellery/locket'])
  })
  it('makes a tradition the third time', () => {
    let state = at({ part: 'evening', bonds: { 'actor-0': bond({ tier: 'friend', steps: 2 }) } })
    for (let i = 0; i < 3; i++) { state = go(state, { type: 'life/evening', as: 'out', with: ['actor-0'] }); if (i < 2) { state = go(state, { type: 'life/turn' }); while (state.part !== 'evening') state = go(state, { type: 'life/turn' }) } }
    expect(state.last!.tradition).toBe('actor-0/out/evening')
  })
})

describe('what Life hears', () => {
  it('takes what a battle used, never a day or a tier', () => {
    const before = at({ part: 'second', visitsLeft: 1, bonds: { 'actor-0': bond({ tier: 'trusted', bar: 60 }) } })
    const stayed = life.hear!(before, { type: 'battle/done', report: report({ fought: ['actor-9'], barSpent: { 'actor-0': 20 } }) }, world())
    expect(stayed.bonds['actor-0']!.bar).toBe(60)
    const after = life.hear!(before, { type: 'battle/done', report: report({ fought: ['actor-0', 'actor-9'], barSpent: { 'actor-0': 20, 'actor-9': 20 } }) }, world())
    expect(after).toMatchObject({ day: 1, part: 'second', visitsLeft: 1, bonds: { 'actor-0': { tier: 'trusted', bar: 40 } } })
    expect(after.bonds['actor-9']).toBeUndefined()
    expect(before.bonds['actor-0']!.bar).toBe(60)
  })
  it('keeps the latest moments, and lets one go once she has brought it up', () => {
    const moments = Array.from({ length: MOMENTS_KEPT + 3 }, (_, i) => ({ kind: `m${i}`, by: i === MOMENTS_KEPT + 2 ? 'actor-0' : 'actor-1' }))
    const told = life.hear!(at({ bonds: { 'actor-0': bond() } }), { type: 'battle/done', report: report({ fought: ['actor-0', 'actor-1'], moments }) }, world())
    expect([told.toTalkAbout.length, told.toTalkAbout[0]!.kind]).toEqual([MOMENTS_KEPT, 'm3'])
    expect(go(told, { type: 'life/visit', with: ['actor-0'], as: 'talk' }).toTalkAbout.some((m) => m.by === 'actor-0')).toBe(false)
  })
  it('gives nothing twice for a replay, and an RPG a stranger with no perks', () => {
    const once = life.hear!(at(), done({ earned: ['tier/met'] }), world())
    expect(once.bonds['actor-0']).toMatchObject({ tier: 'met', steps: 1 })
    expect(life.hear!(once, done({ earned: ['tier/friend'], again: true }), world())).toBe(once)
    expect(bondView(at(), 'actor-7')).toMatchObject({ tier: 'met', bar: 0, lights: 0, perks: perksOf('met', 0) })
    expect(bondView(at(), 'actor-0').ties).toContain('actor-1')
  })
  it('opens a save from 0.1.0 where it was', () => {
    const old = { day: 9, part: 'second', visitsLeft: 1, bonds: { 'actor-0': { tier: 'trusted', bar: 55 } }, toTalkAbout: [] }
    expect(life.upgrade!(life.upgrade!(old, 1), 2)).toMatchObject({ day: 9, part: 'second', bonds: { 'actor-0': { tier: 'trusted', bar: 55, steps: 5 } } })
  })
  it('refuses a cast it can’t trust', () => {
    expect(() => go(at(), { type: 'life/cast', cast: { 'Not An Id': {} } })).toThrow(/read/)
    expect(() => go(at(), { type: 'life/cast', cast: { a: { dates: [{ n: 1, kind: 'duel' as never }] } } })).toThrow(/read/)
    expect(DATE_KINDS).toHaveLength(7)
  })
})
