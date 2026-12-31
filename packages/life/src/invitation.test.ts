import { createRules, DATE_LOOKS, story, type Command, type Game, type Save, type BattleReport, type World } from '@luismlorenzana/uma-engine'
import { expect, it, describe } from 'vitest'
import { life, STRANGER, datesWith, companyToday, nextWith, perksOf, PARTS, PORT, portOn, isOff, weatherOn, placeOf, birthdayOf, sinceBirthday, festivalOn, mayMeet, moodOf, skyOf, messages, type Bond, viewOf, type LifeState } from './index.js'
import { today } from './wardrobe.js'
import { madeCast } from './sim.js'

const report = (over: Partial<BattleReport>): BattleReport => ({ encounter: 'e', won: true, fought: [], barSpent: {}, moments: [], ...over })
const world = (game: Game = 'farm'): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const cast = Object.fromEntries(Object.entries(madeCast(40)).slice(0, 5))
const REF = { release: 'test', sha256: 'a'.repeat(64) }
const bond = (over: Partial<Bond> = {}): Bond => ({ ...STRANGER, tier: 'met', steps: 1, ...over })
const DATING = bond({ tier: 'dating', steps: 6, aboard: true })

function game(which: Game, bonds: Record<string, Bond>, people = cast, restore?: Save) {
  const rules = createRules(which, [story, life])
  let save: Save = rules.begin({ owner: 'test', player: { name: 'Rook' }, packs: { standIn: REF }, id: 'test-save-1', seed: 7, at: 0 })
  save = { ...save, state: { ...save.state, life: { ...(save.state.life as LifeState), cast: people, bonds } } }
  save = { ...save, checkpoint: { seq: 0, state: save.state } }
  if (restore) save = structuredClone(restore)
  const send = (command: object) => { save = rules.send(save, command as Command, 0) }
  return {
    send, resume: () => JSON.parse(JSON.stringify(save)) as Save, state: () => save.state.life as LifeState,
    scene(heroine: string, name: string, earned: string[] = [], answers: Record<string, string> = {}) {
      send({ type: 'story/start', scene: `heroine/${heroine}/${name}`, heroine, source: 'stand-in', pack: REF, piece: 'b'.repeat(64) })
      for (const [choice, option] of Object.entries(answers)) send({ type: 'story/answer', choice, option, at: 1 })
      send({ type: 'story/finish', earned, asked: {} })
    },
    evening() { while (this.state().part !== 'evening') send({ type: 'life/turn' }) },
    replays: () => JSON.stringify(rules.replay(save)) === JSON.stringify(save.state),
  }
}
const games: Game[] = ["farm","quest","cyberpunk"]
const her = 'actor-0', other = 'actor-1'

function fromInvite(which: Game, date = 1) {
  const g = game(which, { [her]: DATING, [other]: DATING })
  g.evening()
  g.send({ type: 'life/evening', as: 'date', with: [her], date })
  g.scene(her, `date/${date}/together`)
  g.send({ type: 'life/played' })
  return g.resume()
}

describe.each(games)('%s: invitation boundaries', (which) => {
  it('keeps the five choices distinct through a fresh save, both replies and tomorrow', () => {
    const activities = [...DATE_LOOKS].reverse().map((dateLook, i) => ({ n: i + 1, dateLook, kind: 'walk' as const }))
    const people = { ...cast, [her]: { ...cast[her]!, dates: activities } }
    for (const { n, dateLook } of activities) {
      const start = game(which, { [her]: DATING }, people)
      start.evening()
      const preview = start.resume()
      const offers = datesWith(start.state(), which, her, activities.length)
      expect(new Set(offers.map(d => d.dateLook)).size).toBe(5)
      expect(start.resume()).toEqual(preview)
      start.send({ type: 'life/evening', as: 'date', with: [her], date: n })
      const active = game(which, {}, people, start.resume())
      expect(active.state().evening).toMatchObject({ date: n, dateLook, stage: 'date', with: [her] })
      expect(today(active.state(), her)).toBe(today(start.state(), her))
      active.send({ type: 'life/played' })
      active.send({ type: 'life/played' })
      expect(active.state().evening?.stage).toBe('invite')
      expect(active.state().bonds[her]!.dates).toBe(0)
      for (const answer of ['stay', 'not-tonight']) {
        const exact = game(which, {}, people, active.resume())
        exact.scene(her, 'date/' + n + '/invite', [], { together: answer })
        expect(exact.state().bonds[her]!.dates).toBe(1)
        exact.scene(her, 'date/' + n + (answer === 'stay' ? '/night' : '/not-tonight'))
        exact.send({ type: 'life/turn' })
        expect(exact.state().morning).toEqual(answer === 'stay' ? { heroine: her, date: n } : undefined)
        expect(exact.replays()).toBe(true)
      }
    }
  })

  it.each<Record<string, string>>([{}, { other: 'next' }, { ask: 'stay', other: 'not-tonight' }])('takes an unresolved reply to ordinary dawn without credit (%#)', replies => {
    const g = game(which, {}, cast, fromInvite(which))
    g.scene(her, 'date/1/invite', [], replies)
    expect(g.state().evening?.stage).toBe('done')
    g.send({ type: 'life/turn' })
    expect(g.state().bonds[her]?.dates).toBe(0)
    expect(g.state().morning).toBeUndefined()
  })
  it('leaves a missing invitation unanswered without counting a date', () => {
    const g = game(which, {}, cast, fromInvite(which))
    g.send({ type: 'life/no-invite' })
    expect(g.state().evening?.reply).toBeUndefined()
    expect(g.state().bonds[her]!.dates).toBe(0)
    expect(() => g.send({ type: 'life/no-invite' })).toThrow()
    g.send({ type: 'life/turn' })
    expect(g.state().morning).toBeUndefined()
    expect(g.replays()).toBe(true)
  })
  it('rejects a card, a different speaker, or a stale activity choice as consent', () => {
    const g = game(which, {}, cast, fromInvite(which))
    g.scene(other, 'date/1/invite', [], { ask: 'stay' })
    g.scene(her, 'date/2/invite', [], { ask: 'stay' })
    g.scene(her, 'date/1/together', [], { earlier: 'stay' })
    expect(g.state().evening?.stage).toBe('invite')
    expect(g.state().bonds[her]!.dates).toBe(0)
  })
})

describe.each(games)('%s: seven stable plans', (which) => {
  for (const rank of [DATING, bond({ tier: 'true-love', steps: 7, aboard: true })]) {
    it.each([false, true])(`keeps seven offers across ${rank.tier}, skip=%s`, skip => {
      const menu = game(which, { [her]: rank }).state()
      expect(datesWith(menu, which, her, 7).map(d => d.n).sort()).toEqual([1, 2, 3, 4, 5, 6, 7])
      expect(datesWith(menu, which, her).length).toBeGreaterThan(0)
      for (const n of [1, 2, 3, 4, 5, 6, 7]) {
        const path = game(which, { [her]: rank })
        path.evening()
        path.send({ type: 'life/evening', as: 'date', with: [her], date: n })
        // Taking the activity is a separate decision, even when its option happens to say stay.
        if (skip) path.send({ type: 'life/played' })
        else path.scene(her, `date/${n}/together`, [], { previous: 'stay' })
        path.send({ type: 'life/played' })
        expect(path.state().evening?.stage).toBe('invite')
        const pending = path.resume()
        for (const reply of ['stay', 'not-tonight']) {
          const g = game(which, {}, cast, pending)
          g.scene(her, `date/${n}/invite`, [], { hand: reply })
          const after = game(which, {}, cast, g.resume())
          expect(after.state().bonds[her]).toMatchObject({ dates: 1, tier: rank.tier })
          const stay = reply === 'stay'
          expect(after.state().evening?.stage).toBe(stay ? 'night' : 'goodnight')
          after.scene(her, `date/${n}/${stay ? 'night' : 'not-tonight'}`)
          expect(after.state().evening?.stage).toBe('done')
          const dawn = game(which, {}, cast, after.resume())
          dawn.send({ type: 'life/turn' })
          expect(dawn.state().morning).toEqual(stay ? { heroine: her, date: n } : undefined)
          if (stay) {
            const opened = game(which, {}, cast, dawn.resume())
            opened.send({ type: 'life/morning-done' })
            expect(opened.state().morning).toBeUndefined()
            expect(opened.replays()).toBe(true)
          }
          expect(dawn.replays()).toBe(true)
        }
      }
    })
  }

  it('separates each wait from an authored promotion and keeps a second partner independent', () => {
    let g = game(which, { [her]: bond({ steps: 1, aboard: true }), [other]: bond({ tier: 'true-love', steps: 7 }) })
    for (const [step, of] of [['friend-1', 2], ['friend-2', 3], ['friend-3', 3], ['trusted', 4]] as const) {
      const at = (together: number) => nextWith({ ...g.state(), bonds: { [her]: { ...g.state().bonds[her]!, together } } }, which, her)
      expect(at(of - 1)).toMatchObject({ step, ready: false })
      expect(at(of)).toMatchObject({ step, ready: true })
      expect(at(of + 1)).toMatchObject({ step, ready: true })
      const reward = step === 'trusted' ? ['tier/trusted'] : step === 'friend-1' ? ['tier/friend'] : []
      g.scene(her, step, reward)
      g = game(which, {}, cast, g.resume())
      expect(g.state().bonds[other]).toMatchObject({ tier: 'true-love', steps: 7 })
    }
    expect(g.state().bonds[her]).toMatchObject({ tier: 'trusted', steps: 5 })
    expect(g.replays()).toBe(true)
  })
  it('does not let the activity or a stale invitation grant the highest rank', () => {
    const g = game(which, {}, cast, fromInvite(which))
    g.scene(her, 'date/2/invite', ['tier/true-love'], { hand: 'stay' })
    expect(g.state().bonds[her]).toEqual(DATING)
    g.scene(her, 'date/1/invite', ['tier/true-love'], { hand: 'not-tonight' })
    expect(g.state().bonds[her]).toMatchObject({ dates: 1, tier: 'dating' })
  })
  it('only promotes on the authored trust scene, once across the join', () => {
    const base = bond({ tier: 'friend', steps: 3, together: 3, aboard: true })
    const g = game(which, { [her]: base })
    const trusted = ['tier/trusted']
    g.scene(her, 'friend-3', trusted)
    expect(g.state().bonds[her]).toMatchObject({ tier: 'friend', steps: 4 })
    const loaded = game(which, {}, cast, g.resume())
    loaded.scene(her, 'trusted', trusted)
    expect(loaded.state().bonds[her]).toMatchObject({ steps: 5, tier: 'trusted' })
    const before = loaded.resume()
    loaded.scene(her, 'trusted', trusted)
    expect(loaded.state().bonds).toEqual((before.state.life as LifeState).bonds)
    expect(loaded.replays()).toBe(true)
  })
  it('requires the invitation stage for a direct answer', () => {
    const g = game(which, { [her]: DATING })
    g.evening()
    g.send({ type: 'life/evening', as: 'date', with: [her], date: 1 })
    const reply = () => g.send({ type: 'life/answer', answer: 'stay' })
    expect(reply).toThrow()
    g.send({ type: 'life/played' })
    expect(reply).toThrow()
    expect(g.state().bonds[her]?.dates).toBe(0)
    g.send({ type: 'life/played' })
    reply()
    expect(g.state().bonds[her]?.dates).toBe(1)
    expect(reply).toThrow()
  })
  it('keeps a save from before one road: already Trusted after her third friendship scene, her trust scene still counts', () => {
    // Before 29 December the Farm made her Trusted in friend-3, so a save can hold Trusted at four steps.
    for (const grants of [[], ['tier/trusted']]) {
      const g = game(which, { [her]: bond({ tier: 'trusted', steps: 4, together: 4, aboard: true }) })
      const loaded = game(which, {}, cast, g.resume())
      expect(loaded.state().bonds[her]).toMatchObject({ tier: 'trusted', steps: 4 })
      expect(nextWith(loaded.state(), which, her)).toMatchObject({ step: 'trusted', ready: true })
      loaded.scene(her, 'trusted', grants)
      expect(loaded.state().bonds[her]).toMatchObject({ tier: 'trusted', steps: 5 })
      expect(nextWith(loaded.state(), which, her)?.step).toBe('courtship')
      expect(loaded.replays()).toBe(true)
    }
  })
  it('does not award trust on an offer and does not stack the same grant', () => {
    const g = game(which, { [her]: bond({ tier: 'friend', steps: 3, together: 10, aboard: true }) })
    g.scene(her, 'friend-3')
    expect(g.state().bonds[her]?.tier).toBe('friend')
    const after = game(which, {}, cast, g.resume())
    after.scene(her, 'trusted', ['tier/trusted'])
    const grant = after.state().bonds[her]!
    expect(grant).toMatchObject({ tier: 'trusted', steps: 5 })
    expect(perksOf(grant.tier, 100).trusted).toBe(true)
    after.scene(her, 'trusted', ['tier/trusted'])
    expect(after.state().bonds[her]).toEqual(grant)
    expect(perksOf(after.state().bonds[her]!.tier, 100)).toEqual(perksOf(grant.tier, 100))
    after.scene(her, 'courtship')
    expect(after.state().bonds[her]?.tier).toBe('trusted')
    expect(after.replays()).toBe(true)
  })
})

describe.each(games)('%s: continuing a life', (which) => {
  it('keeps a complete party of five on the same calendar after a fight, including a bystander', () => {
    const plan = { day: 2, heroine: her, as: 'date' as const }
    const base = game(which, { [her]: { ...DATING, bar: 55 }, [other]: { ...DATING, bar: 75 } }).state()
    const before = { ...base, plans: [plan], part: 'second' as const }
    const spent = life.hear!(before, { type: 'battle/done', report: report({
      fought: [her], barSpent: { [her]: 16, [other]: 22 }, moments: [{ by: her, kind: 'test' }, { by: other, kind: 'absent' }, { by: her, whom: other, kind: 'absent' }],
    }) }, world(which))
    expect(spent).toMatchObject({ day: base.day, part: 'second', visitsLeft: base.visitsLeft, plans: [plan] })
    expect(spent.bonds[her]).toMatchObject({ tier: 'dating', bar: 39 })
    expect(spent.bonds[other]).toEqual(before.bonds[other])
    expect(spent.toTalkAbout).toEqual([{ by: her, kind: 'test' }])
    const cue = companyToday(spent, which, her), absent = companyToday(spent, which, other)
    expect(cue.plans).toEqual([plan])
    expect(cue.memories).toEqual(spent.toTalkAbout)
    expect(absent.memories).toHaveLength(0)
    expect(absent.plans).toHaveLength(0)
    expect(cue.shifts).toHaveLength(3)
    expect(cue.part).toBe(before.part)
    expect(before.toTalkAbout).toHaveLength(0)
  })

  it.each([false, true])('keeps each wedding and world gate independent, world first=%s', first => {
    const eligible = { ...DATING, dates: 5 }
    const g = game(which, { [her]: eligible, [other]: eligible })
    const ceremony = (id: string) => g.scene(id, 'true-love', ['tier/true-love'])
    const book = (id: string, day: number) => g.send({ type: 'life/schedule', heroine: id, day })
    const worldBeat = () => g.scene(other, 'world', ['fact/return'])
    g.send({ type: 'life/know', heroine: her, entry: { endingAfter: 'return' } })
    expect(() => g.send({ type: 'life/know', heroine: her, entry: { endingAfter: ['return', 'extra'] } })).toThrow()
    if (first) worldBeat()
    expect(() => book(her, 2)).toThrow()
    // Her proposal and your yes are at once, ring or none; booking the wedding needs one (pillars.md, B3).
    g.send({ type: 'life/agree', heroine: her })
    g.send({ type: 'life/agree', heroine: other })
    expect(g.state().bonds[her]!.tier).toBe('dating')
    expect(g.state().promises![her]).toEqual({ agreed: 1 })
    expect(g.state().promises![other]).toEqual({ agreed: 1 })
    const days = Array.from({ length: 10 }, (_, i) => i + 2).filter(day => !festivalOn(which, day))
    expect(() => book(her, days[0]!)).toThrow(/need a ring/)
    g.send({ type: 'life/keep', item: 'ring/gold' })
    g.send({ type: 'life/keep', item: 'ring/silver' })
    book(her, days[0]!)
    expect(g.state().promises![her]).toMatchObject({ ring: 'ring/gold' })
    expect(g.state().pocket).toEqual(['ring/silver'])
    expect(() => book(other, days[0]!)).toThrow()
    book(her, days[1]!)
    book(other, days[0]!)
    expect(() => g.send({ type: 'life/plan', plan: { day: days[0], heroine: her, as: 'date' } })).toThrow()
    const later = game(which, {}, cast, g.resume())
    expect(later.state().promises).toEqual(g.state().promises)
    expect(nextWith(later.state(), which, her)).toBeUndefined()
    while (g.state().day < days[0]!) g.send({ type: 'life/quiet-day' })
    ceremony(other)
    expect(g.state().bonds[other]!.tier).toBe('true-love')
    expect(g.state().bonds[her]!.tier).toBe('dating')
    while (g.state().day < days[1]!) g.send({ type: 'life/quiet-day' })
    ceremony(her)
    expect(g.state().promises![her]).toMatchObject({ married: days[1], ring: 'ring/gold' })
    expect(g.state().promises![other]).toMatchObject({ ring: 'ring/silver' })
    expect(g.state().pocket).toEqual([])
    expect(!!nextWith(g.state(), which, her)).toBe(first)
    if (!first) worldBeat()
    const back = game(which, {}, cast, g.resume())
    expect(nextWith(back.state(), which, her)?.step).toBe('ending')
    back.scene(her, 'ending', ['ending'])
    expect(back.state().bonds[her]!).toMatchObject({ tier: 'true-love', steps: 8 })
    expect(back.state().bonds[other]!).toMatchObject({ tier: 'true-love', steps: 7 })
    expect(back.replays()).toBe(true)
  })
  it('keeps a held ending unearned, records a single ending, and permits three ordinary returns', () => {
    const g = game(which, { [her]: { ...DATING, aboard: true, dates: 5 }, [other]: { ...DATING, aboard: true } })
    expect(nextWith(g.state(), which, her)?.step).toBe('true-love')
    g.scene(her, 'ending')
    expect(g.state().bonds[her]!.steps).toBe(6)
    // Holding the wedding needs a ring (pillars.md, B3).
    expect(() => g.send({ type: 'life/visit', with: [her], as: 'road' })).toThrow(/need a ring/)
    g.send({ type: 'life/keep', item: 'ring/plain' })
    g.scene(her, 'true-love', ['tier/true-love'])
    expect(g.state().promises![her]).toMatchObject({ married: 1, ring: 'ring/plain' })
    g.scene(her, 'ending', ['ending'])
    expect(g.state().bonds[her]).toMatchObject({ steps: 8, tier: 'true-love' })
    for (let i = 0; i < 3; i++) {
      g.scene(her, 'ending', ['ending'])
      g.evening()
      g.send({ type: 'life/evening', as: 'supper', with: [her] })
      g.send({ type: 'life/turn' })
      expect(g.state().bonds[her]).toMatchObject({ steps: 8, tier: 'true-love' })
      expect(g.state().bonds[other]).toEqual({ ...DATING, aboard: true })
      expect(g.replays()).toBe(true)
    }
  })
  it('leaves an unmarked ending open while another marriage waits for its own event', () => {
    const spouse = bond({ tier: 'true-love', steps: 7, aboard: true })
    const g = game(which, { [her]: spouse, [other]: spouse })
    g.send({ type: 'life/know', heroine: her, entry: { endingAfter: 'world/one' } })
    expect(nextWith(g.state(), which, her)).toBeUndefined()
    expect(nextWith(g.state(), which, other)?.step).toBe('ending')
    g.scene(other, 'ending', ['ending'])
    expect(g.state().bonds[other]?.steps).toBe(8)
    g.scene(other, 'world', ['fact/world/other'])
    expect(nextWith(g.state(), which, her)).toBeUndefined()
    expect(datesWith(g.state(), which, her).length).toBeGreaterThan(0)
    g.scene(other, 'world', ['fact/world/one'])
    const after = game(which, {}, cast, g.resume())
    expect(nextWith(after.state(), which, her)?.step).toBe('ending')
    expect(after.replays()).toBe(true)
  })

  it('keeps the fifth date ready on either answer and does not marry on a request', () => {
    const start = game(which, { [her]: bond({ tier: 'dating', steps: 6, dates: 4, aboard: true }) })
    start.evening()
    start.send({ type: 'life/evening', as: 'date', with: [her], date: 1 })
    start.scene(her, 'date/1/together')
    start.send({ type: 'life/played' })
    for (const hand of ['not-tonight', 'stay']) {
      const g = game(which, {}, cast, start.resume())
      g.scene(her, 'date/1/invite', [], { hand })
      expect(g.state().bonds[her]).toMatchObject({ dates: 5, tier: 'dating' })
      g.send({ type: 'life/turn' })
      if (g.state().morning) g.send({ type: 'life/morning-done' })
      g.scene(her, 'true-love')
      expect(g.state().bonds[her]).toMatchObject({ dates: 5, tier: 'dating', steps: 6 })
      expect(nextWith(g.state(), which, her)).toMatchObject({ ready: true, step: 'true-love' })
      g.send({ type: 'life/keep', item: 'crafted/ring/plain' })
      const ceremony = game(which, {}, cast, g.resume())
      ceremony.scene(her, 'true-love', ['tier/true-love'])
      const married = ceremony.state().bonds[her]!
      expect(married).toMatchObject({ tier: 'true-love', dates: 5, steps: 7 })
      expect(perksOf(married.tier, 100).trueLove).toBe(true)
      ceremony.scene(her, 'true-love', ['tier/true-love'])
      expect(ceremony.state().bonds[her]).toEqual(married)
      expect(ceremony.replays()).toBe(true)
    }
  })

  it('shares one legal menu between the host, the calendar and the command', () => {
    const state = game(which, { [her]: { ...DATING, aboard: true } }).state()
    const dates = cast[her]!.dates!.map((d) => {
      switch (d.n) {
        case 1: return { ...d, anyDay: true as const }
        case 2: return { ...d, work: true as const, place: 'workplace', availability: { job: 'workplace', schedule: 'on-duty' as const } }
        case 3: return { ...d, availability: { venue: 'festival' as const } }
        case 4: return { ...d, availability: { venue: 'port' as const } }
        case 5: return { ...d, availability: { venue: 'ship' as const } }
        case 6: return { ...d, availability: { venue: 'home' as const } }
        default: return { ...d, availability: { weather: ['rain' as const] } }
      }
    })
    const local = { ...state, cast: { ...cast, [her]: { ...cast[her]!, work: 'workplace', area: 'nowhere', dates } } }
    for (let day = 1; day <= 120; day++) {
      const now = { ...local, day, part: 'second' as const }
      const visible = datesWith(now, which, her, 7).map(d => d.n)
      expect(visible).toContain(1)
      expect(visible.includes(2)).toBe(!isOff(skyOf(now, which), her, day))
      expect(visible.includes(3)).toBe(!!festivalOn(which, day))
      expect(visible.includes(4)).toBe(!!portOn(which, day))
      expect(visible.includes(5)).toBe(which === 'cyberpunk')
      expect(visible.includes(6)).toBe(false)
      expect(visible.includes(7)).toBe(weatherOn(skyOf(now, which), day) === 'rain')
    }
    const at = { ...local, part: 'evening' as const }
    const pick = (date: number) => life.apply(at, { type: 'life/evening', as: 'date', with: [her], date }, world(which)).state
    expect(() => pick(4)).toThrow()
    expect(() => pick(6)).toThrow()
    expect(pick(1).evening?.date).toBe(1)
    expect(datesWith({ ...local, bonds: { [her]: bond({ tier: 'dating', steps: 6 }) } }, which, her).length > 0).toBe(which !== 'cyberpunk')
  })
  it('rejects an offer with the wrong role, a blocked area or a reserved evening', () => {
    const s = game(which, { [her]: DATING, [other]: DATING }).state()
    const dates = cast[her]!.dates!.map(d => ({ ...d, anyDay: true as const, availability: { job: 'other-work' } }))
    const local = { ...s, cast: { ...cast, [her]: { ...cast[her]!, work: 'workplace', dates } } }
    expect(datesWith(local, which, her)).toEqual([])
    expect(datesWith({ ...s, plans: [{ day: s.day, as: 'supper', heroine: other }] }, which, her)).toEqual([])
    const g = game(which, { [her]: DATING, [other]: DATING })
    const plan = (heroine: string) => g.send({ type: 'life/plan', plan: { heroine, day: 2, as: 'date' } })
    plan(her)
    expect(() => plan(other)).toThrow()
    expect(g.state().plans[0]?.heroine).toBe(her)
    g.send({ type: 'life/unplan', day: 2 })
    plan(other)
    expect(g.replays()).toBe(true)
  })
  it('retains a daily offer and a working venue, without leaking a second season into the first', () => {
    const state = game(which, { [her]: DATING }).state()
    const dates = cast[her]!.dates!.map(d => {
      if (d.n === 1) return { ...d, anyDay: true as const }
      if (d.n === 2) return { ...d, place: 'workplace', work: true as const }
      return { ...d, seasons: [1, 3] }
    })
    const local = { ...state, cast: { ...cast, [her]: { ...cast[her]!, dates } } }
    expect(datesWith(local, which, her).map(d => d.n).sort()).toEqual([1, 2])
    expect(datesWith(local, which, her).find(d => d.n === 2)).toMatchObject({ work: true, place: 'workplace' })
    for (let day = 1; day <= 120; day++) {
      expect(datesWith({ ...local, day }, which, her).some(d => d.anyDay)).toBe(true)
    }
    expect(datesWith({ ...local, day: 31 }, which, her, 7)).toHaveLength(7)
    expect(datesWith({ ...local, day: 61 }, which, her, 7)).toHaveLength(2)
  })
  it('keeps the same owner and day through a visit, a group meal and calendar lookups', () => {
    const people: Record<string, Bond> = { [her]: { ...DATING, aboard: true }, [other]: { ...DATING, aboard: true } }
    const g = game(which, people)
    g.send({ type: 'life/visit', with: [her], as: 'talk' })
    const prior = g.state()
    expect(() => g.send({ type: 'life/visit', with: [her], as: 'talk' })).toThrow()
    const again = game(which, {}, cast, g.resume())
    expect(again.state().day).toBe(prior.day)
    expect(again.state().read).toContain(her)
    expect(moodOf(skyOf(again.state(), which), her, prior.day)).toEqual(moodOf(skyOf(prior, which), her, prior.day))
    const year = Array.from({ length: 120 }, (_, i) => i + 1)
    const jobs = new Set<string>()
    for (const day of year) {
      const current = { ...prior, day }
      for (const part of PARTS) {
        const spot = placeOf(current, which, her, part)
        jobs.add(spot.doing)
        if (part === 'evening') expect(spot.doing).not.toBe('work')
        if (spot.area === PORT) expect(part === 'second' && !!portOn(which, day)).toBe(true)
      }
    }
    expect(jobs).toContain('work')
    expect(year.filter(day => festivalOn(which, day))).toHaveLength(4)
    const birthday = birthdayOf(which, her)
    expect(sinceBirthday(which, her, birthday.season * 30 + birthday.day)).toBe(0)
    const group = game(which, people)
    group.evening()
    group.send({ type: 'life/evening', as: 'supper', with: [her, other] })
    expect(group.state().evening?.with).toEqual([her, other])
    expect(group.state().bonds[her]?.dates).toBe(0)
    expect(group.state().bonds[other]?.dates).toBe(0)
    expect(group.replays()).toBe(true)
  })
  it('keeps mood and inbox inputs stable on reload and observes the reunion gate', () => {
    const first = game(which, { [her]: bond({ tier: 'dating', steps: 6 }), [other]: bond({ tier: 'dating', steps: 6 }) })
    const after = game(which, {}, cast, first.resume())
    const read = (s: LifeState) => ({ mood: moodOf(skyOf(s, which), her, s.day), notes: messages(s, which) })
    expect(read(after.state())).toEqual(read(first.state()))
    expect(mayMeet(after.state(), which, [her, other])).toBe(which !== 'cyberpunk')
    expect(mayMeet({ ...after.state(), bonds: { [her]: { ...DATING, aboard: true }, [other]: DATING } }, which, [her, other])).toBe(true)
  })

  it('holds a fifth date off ship and preserves a pending booking for the other partner', () => {
    const state = game(which, { [her]: bond({ tier: 'dating', steps: 6, dates: 5 }), [other]: DATING }).state()
    expect(nextWith(state, which, her)?.ready).toBe(which !== 'cyberpunk')
    const promised = { ...state, part: 'evening' as const, plans: [{ day: state.day, heroine: other, as: 'date' as const }] }
    expect(datesWith(promised, which, her)).toHaveLength(0)
    expect(datesWith(promised, which, other).length).toBeGreaterThan(0)
    const pick = (id: string) => life.apply(promised, { type: 'life/evening', as: 'date', with: [id], date: 1 }, world(which)).state
    expect(() => pick(her)).toThrow()
    expect(pick(other).evening?.with).toEqual([other])
  })

  it('cannot use a stale slot or a date from the wrong season', () => {
    const state = game(which, { [her]: DATING }).state()
    const planned = { ...state, part: 'evening' as const, cast: { ...cast, [her]: { ...cast[her]!,
      dates: [{ n: 2, kind: 'walk' as const, season: 3 }, { n: 4, kind: 'quiet' as const }] } } }
    expect(datesWith(planned, which, her).map(d => d.n)).toEqual([4])
    const pick = (date: number) => life.apply(planned, { type: 'life/evening', as: 'date', with: [her], date }, world(which)).state
    expect(() => pick(9)).toThrow()
    expect(() => pick(2)).toThrow()
    expect(pick(4).evening?.date).toBe(4)
  })
})

describe.each(games)('%s: old envelope, new day', (which) => {
  it('plays the same date on five independent evenings, all with an explicit goodnight', () => {
    const g = game(which, { [her]: DATING })
    for (let n = 1; n <= 5; ++n) {
      g.evening()
      g.send({ type: 'life/evening', as: 'date', with: [her], date: 1 })
      g.scene(her, 'date/1/together')
      g.send({ type: 'life/played' })
      g.scene(her, 'date/1/invite', [], { hand: 'not-tonight' })
      g.scene(her, 'date/1/not-tonight')
      g.send({ type: 'life/turn' })
      expect(g.state().morning).toBeUndefined()
      expect(g.state().bonds[her]).toMatchObject({ dates: n, tier: 'dating' })
      expect(g.replays()).toBe(true)
    }
  })
  it('resumes an older pending activity without granting a missing answer and keeps both recorded paths', () => {
    const fork = fromInvite(which)
    for (const reply of [undefined, 'not-tonight', 'stay'] as const) {
      const g = game(which, {}, cast, fork)
      const before = g.resume()
      if (reply) g.scene(her, 'date/1/invite', [], { hand: reply })
      else g.scene(her, 'date/1/invite')
      const again = game(which, {}, cast, g.resume())
      again.send({ type: 'life/turn' })
      expect(again.state().morning).toEqual(reply === 'stay' ? { heroine: her, date: 1 } : undefined)
      expect(again.state().bonds[her]!.dates).toBe(reply ? 1 : 0)
      expect(again.replays()).toBe(true)
      expect(fork).toEqual(before)
    }
  })
  it('requires a decision tied to the active date even with stale bond markers', () => {
    const sample = game(which, {}, cast, fromInvite(which)).state()
    const dawn = (reply?: 'stay' | 'not-tonight') => life.apply({
      ...sample, evening: { ...sample.evening!, stage: 'done', ...(reply && { reply }) },
      bonds: { ...sample.bonds, [her]: { ...sample.bonds[her]!, night: sample.day } },
    }, { type: 'life/turn' }, world(which)).state
    expect(dawn().morning).toBeUndefined()
    expect(dawn('not-tonight').morning).toBeUndefined()
    expect(dawn('stay').morning).toEqual({ heroine: her, date: 1 })
  })
  it('returns a pre-reply checkpoint to ordinary dawn without interpreting a journal entry as consent', () => {
    const archive = fromInvite(which)
    const original = archive.state.life as LifeState
    for (const stage of ['night', 'goodnight', 'done'] as const) {
      const older = { ...original, evening: { ...original.evening!, stage },
        bonds: { ...original.bonds, [her]: { ...DATING, dates: 2, night: original.day } } }
      const day = life.apply(older, { type: 'life/turn' }, world(which)).state
      expect(day.morning).toBeUndefined()
      expect(day.bonds[her]!.dates).toBe(2)
      expect(day.day).toBe(original.day + 1)
    }
  })
  it('keeps friendly evenings separate and never gives an invitation a party', () => {
    const g = game(which, { [her]: bond({ tier: 'friend', steps: 3 }) })
    g.evening()
    g.send({ type: 'life/evening', as: 'out', with: [her] })
    g.scene(her, 'out/1', [], { movement: 'stay' })
    g.send({ type: 'life/turn' })
    expect(g.state().morning).toBeUndefined()
    expect(g.state().bonds[her]!.dates).toBe(0)
  })
})
