import { createRules, story, type BattleReport, type GameEvent, type Module, type Save, type World } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { add, checkStores, ledger, life, ready, settle, settleOrder, shortOf, stores, STRANGER, take, viewOf, type StoresCommand, type StoresConfig, type StoresState } from './index.js'

// Quest's kind of kingdom, in made-up numbers: rations eaten each day, coin coming in, ore from a mine, a caravan back in three days.
const KINGDOM: StoresConfig = {
  stores: { rations: { start: 10, cap: 30 }, ore: { start: 0, cap: 50 }, coin: { start: 5 } },
  orders: { steady: { rations: -2, coin: 1 }, feast: { rations: -4 } },
  sources: { mine: { daily: { ore: 3 }, cap: { ore: 7 } } },
  runs: { caravan: { days: 3, brings: { rations: 12, coin: 4 } }, patrol: { fights: 2, brings: { ore: 5 } } },
}
const world: World = { game: 'quest', player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) }
const kingdom = stores(KINGDOM)
const go = (state: StoresState, command: StoresCommand) => kingdom.apply(state, command, world).state
const dawn = (state: StoresState, day = 2) => kingdom.hear!(state, { type: 'life/day', day } as GameEvent, world)
const fought: GameEvent = { type: 'battle/done', report: { encounter: 'e', won: true, fought: [], barSpent: {}, moments: [] } as BattleReport } as GameEvent
// Life's day, as a take or a beat reads it to note `last`.
const on = (day: number): World => ({ ...world, read: <T,>(module: string) => (module === 'life' ? { day } as T : undefined) })
// The road's kind of kingdom: the same stores, eaten at the road's own rests, a ration each, and a feast when the five come home.
const ROAD: StoresConfig = { ...KINGDOM, orders: { rest: { rations: -1 }, homecoming: { rations: -3, coin: 2 } }, beat: true }
const road = stores(ROAD)
const rest = (state: StoresState, day = 2, order?: string) => road.apply(state, { type: 'stores/settle', ...(order && { order }) }, on(day)).state

describe('stores', () => {
  it('start with what the game says, on its first standing order', () => {
    expect(kingdom.start(world)).toEqual({ have: { rations: 10, ore: 0, coin: 5 }, order: 'steady', short: {}, open: {}, away: [] })
  })
  it('settle at the day’s end on the standing order, and say what changed once', () => {
    const next = dawn(kingdom.start(world))
    expect(next.have).toEqual({ rations: 8, ore: 0, coin: 6 })
    expect(next.last).toEqual({ day: 2, changed: { rations: -2, coin: 1 }, short: [] })
    expect(go(next, { type: 'stores/seen' }).last).toBeUndefined()
    expect(dawn(go(next, { type: 'stores/order', order: 'feast' })).have.rations).toBe(4)
  })
  it('come up short a day at a time, and never below nothing; paid again, the count goes', () => {
    let s: StoresState = { ...kingdom.start(world), have: { rations: 3, ore: 0, coin: 0 } }
    s = dawn(s); expect([s.have.rations, shortOf(s, 'rations')]).toEqual([1, 0])
    s = dawn(s); expect([s.have.rations, shortOf(s, 'rations')]).toEqual([0, 1])
    s = dawn(s); expect([s.have.rations, shortOf(s, 'rations'), s.last!.short]).toEqual([0, 2, ['rations']])
    s = dawn(go(s, { type: 'stores/add', amounts: { rations: 5 } }))
    expect([s.have.rations, shortOf(s, 'rations')]).toEqual([3, 0])
  })
  it('build up while you play, to a cap, until it’s gathered with one action', () => {
    let s = go(kingdom.start(world), { type: 'stores/open', source: 'mine' })
    expect(() => go(s, { type: 'stores/open', source: 'mine' })).toThrow(/already/)
    expect(() => go(s, { type: 'stores/gather' })).toThrow(/Nothing/)
    s = dawn(dawn(dawn(s)))
    expect(s.open.mine).toEqual({ ore: 7 })
    s = go(s, { type: 'stores/gather' })
    expect([s.have.ore, s.open.mine]).toEqual([7, {}])
  })
  it('send runs that come back after their days or their fights, and never fail', () => {
    let s = go(go(kingdom.start(world), { type: 'stores/send', run: 'caravan', who: ['actor-1'] }), { type: 'stores/send', run: 'patrol', who: ['actor-2'] })
    expect(() => go(s, { type: 'stores/send', run: 'patrol', who: ['actor-1'] })).toThrow(/away/)
    expect(() => go(s, { type: 'stores/send', run: 'caravan', who: [] })).toThrow(/Somebody/)
    s = kingdom.hear!(kingdom.hear!(s, fought, world), fought, world)
    expect(ready(s, KINGDOM).back.map((a) => a.run)).toEqual(['patrol'])
    s = go(s, { type: 'stores/gather' })
    expect([s.have.ore, s.away.map((a) => a.run)]).toEqual([5, ['caravan']])
    s = dawn(dawn(dawn(s)))
    s = go(s, { type: 'stores/gather' })
    expect(s.away).toEqual([])
    expect(s.have.rations).toBe(Math.min(30, 10 - 6 + 12))
  })
  it('spend only what there is, and hold no more than the cap', () => {
    const s = kingdom.start(world)
    expect(go(s, { type: 'stores/spend', amounts: { coin: 5 } }).have.coin).toBe(0)
    expect(() => go(s, { type: 'stores/spend', amounts: { coin: 6 } })).toThrow(/enough/)
    expect(() => go(s, { type: 'stores/spend', amounts: { gold: 1 } })).toThrow(/kept/)
    expect(go(s, { type: 'stores/add', amounts: { rations: 100 } }).have.rations).toBe(30)
  })
  it('show what’s kept up before a big fight, store by store', () => {
    const s = kingdom.start(world)
    expect(ledger(s, { rations: 8, ore: 1 })).toEqual({ rows: [{ store: 'rations', have: 10, need: 8, ok: true }, { store: 'ore', have: 0, need: 1, ok: false }], ok: false })
    expect(settle(s, KINGDOM, 5).last!.day).toBe(5)
  })
  it('take what there is, and say what changed on Life’s day', () => {
    const s = kingdom.apply(kingdom.start(world), { type: 'stores/take', amounts: { rations: 4, coin: 5 } }, on(3)).state
    expect(s.have).toEqual({ rations: 6, ore: 0, coin: 0 })
    expect(s.short).toEqual({})
    expect(s.last).toEqual({ day: 3, changed: { rations: -4, coin: -5 }, short: [] })
    expect(take(s, KINGDOM, { rations: 0 }, 3)).toBe(s)
  })
  it('take short: what there is goes, the store counts one more short, and paid in full the count goes', () => {
    let s: StoresState = { ...kingdom.start(world), have: { rations: 3, ore: 0, coin: 0 } }
    s = take(s, KINGDOM, { rations: 5 }, 4)
    expect([s.have.rations, shortOf(s, 'rations'), s.last]).toEqual([0, 1, { day: 4, changed: { rations: -3 }, short: ['rations'] }])
    s = take(s, KINGDOM, { rations: 2 }, 4)
    expect([s.have.rations, shortOf(s, 'rations'), s.last]).toEqual([0, 2, { day: 4, changed: { rations: -3 }, short: ['rations'] }])
    s = take(add(s, KINGDOM, { rations: 6 }), KINGDOM, { rations: 4 }, 5)
    expect([s.have.rations, shortOf(s, 'rations'), s.last]).toEqual([2, 0, { day: 5, changed: { rations: -4 }, short: [] }])
  })
  it('add a take to the day’s settling the game hasn’t shown yet, and start afresh on a new day', () => {
    let s = dawn(kingdom.start(world), 2)
    s = take(s, KINGDOM, { rations: 3, coin: 1 }, 2)
    expect(s.last).toEqual({ day: 2, changed: { rations: -5 }, short: [] })
    s = dawn(s, 3)
    expect(s.last).toEqual({ day: 3, changed: { rations: -2, coin: 1 }, short: [] })
  })
  it('settle at the game’s own beat: nothing at the day’s end, and the standing order once a settle', () => {
    let s = road.start(world)
    s = road.hear!(s, { type: 'life/day', day: 2 } as GameEvent, world)
    expect([s.have, s.last]).toEqual([{ rations: 10, ore: 0, coin: 5 }, undefined])
    s = rest(rest(s, 2), 2)
    expect([s.have.rations, s.last]).toEqual([8, { day: 2, changed: { rations: -2 }, short: [] }])
    s = rest(s, 3, 'homecoming')
    expect([s.have, s.order, s.last]).toEqual([{ rations: 5, ore: 0, coin: 7 }, 'rest', { day: 3, changed: { rations: -3, coin: 2 }, short: [] }])
    s = rest({ ...s, have: { ...s.have, rations: 0 } }, 4)
    expect([s.have.rations, shortOf(s, 'rations'), s.last!.short]).toEqual([0, 1, ['rations']])
    expect(settleOrder(kingdom.start(world), KINGDOM, 2).have).toEqual(dawn(kingdom.start(world)).have)
  })
  it('build up sources and bring runs home on game days only, however often the game settles', () => {
    let s = road.apply(road.apply(road.start(world), { type: 'stores/open', source: 'mine' }, world).state, { type: 'stores/send', run: 'caravan', who: ['actor-1'] }, world).state
    for (let i = 0; i < 10; i++) s = rest(s)
    expect([s.open.mine, s.away[0]!.days]).toEqual([{}, 0])
    s = road.hear!(s, { type: 'life/day', day: 2 } as GameEvent, world)
    expect([s.open.mine, s.away[0]!.days, s.have.rations]).toEqual([{ ore: 3 }, 1, 0])
  })
  it('refuse a store the game doesn’t keep, and a standing order it hasn’t', () => {
    const s = kingdom.start(world)
    expect(() => go(s, { type: 'stores/take', amounts: { gold: 1 } })).toThrow(/kept/)
    expect(() => go(s, { type: 'stores/take', amounts: { rations: 1.5 } })).toThrow(/whole number/)
    expect(() => go(s, { type: 'stores/settle', order: 'banquet' })).toThrow(/no such standing order/)
    expect(() => kingdom.hear!(s, { type: 'stores/take', amounts: { gold: 1 } } as GameEvent, world)).toThrow(/kept/)
    expect(() => kingdom.hear!(s, { type: 'stores/settle', order: 'banquet' } as GameEvent, world)).toThrow(/no such standing order/)
    expect(() => kingdom.hear!(s, { type: 'stores/add', amounts: { gold: 1 } } as GameEvent, world)).toThrow(/kept/)
  })
  it('refuse a game’s numbers that would fail halfway through a year', () => {
    expect(() => checkStores({ stores: {}, orders: { a: {} } })).toThrow(/at least one store/)
    expect(() => checkStores({ ...KINGDOM, orders: {} })).toThrow(/standing order/)
    expect(() => checkStores({ ...KINGDOM, orders: { a: { gold: -1 } } })).toThrow(/isn't a store/)
    expect(() => checkStores({ ...KINGDOM, stores: { rations: { start: 40, cap: 30 } } })).toThrow(/above its cap/)
    expect(() => checkStores({ ...KINGDOM, runs: { x: { brings: {} } } })).toThrow(/days or some fights/)
    expect(() => checkStores({ ...KINGDOM, sources: { mine: { daily: { ore: 1.5 }, cap: {} } } })).toThrow(/whole number/)
    expect(() => checkStores({ ...KINGDOM, beat: 'rest' as unknown as boolean })).toThrow(/beat/)
  })
  it('play beside Life in a real game, and settle when Life starts a new day', () => {
    const rules = createRules('quest', [story, life, kingdom])
    const save: Save = rules.begin({ owner: 'test', player: { name: 'Rook' }, packs: { standIn: { release: 'test', sha256: 'a'.repeat(64) } }, id: 'stores-save', seed: 7, at: 0 })
    expect(save.state.stores).toEqual(kingdom.start(world))
    expect(save.rules.stores).toBe(1)
    const next = rules.send(save, { type: 'life/quiet-day' }, 0)
    expect((next.state.life as { day: number }).day).toBe(2)
    expect((next.state.stores as StoresState).have).toEqual({ rations: 8, ore: 0, coin: 6 })
  })
  it('hear another rule’s take, bring and beat in the same step, and refuse the command that names a store it doesn’t keep', () => {
    type Road = { rested: number }
    type RoadCommand = { type: 'road/rest' } | { type: 'road/siege'; needs: Readonly<Record<string, number>> } | { type: 'road/chest' }
    const roadside: Module<Road, RoadCommand> = {
      id: 'road', version: 1, start: () => ({ rested: 0 }),
      apply(state, command) {
        if (command.type === 'road/rest') return { state: { rested: state.rested + 1 }, events: [{ type: 'stores/settle' }] }
        if (command.type === 'road/siege') return { state, events: [{ type: 'stores/take', amounts: command.needs }] }
        return { state, events: [{ type: 'stores/add', amounts: { coin: 3 } }] }
      },
    }
    const rules = createRules('quest', [story, life, road, roadside])
    let save: Save = rules.begin({ owner: 'test', player: { name: 'Rook' }, packs: { standIn: { release: 'test', sha256: 'a'.repeat(64) } }, id: 'beat-save', seed: 7, at: 0 })
    const kept = (s: Save) => s.state.stores as StoresState
    save = rules.send(save, { type: 'life/quiet-day' }, 0)
    expect(kept(save).have.rations).toBe(10)
    save = rules.send(rules.send(save, { type: 'road/rest' }, 0), { type: 'road/chest' }, 0)
    expect([kept(save).have, kept(save).last]).toEqual([{ rations: 9, ore: 0, coin: 8 }, { day: 2, changed: { rations: -1 }, short: [] }])
    const siege = (needs: Readonly<Record<string, number>>): RoadCommand => ({ type: 'road/siege', needs })
    save = rules.send(save, siege({ rations: 4, ore: 4 }), 0)
    expect([kept(save).have, kept(save).short, kept(save).last]).toEqual([{ rations: 5, ore: 0, coin: 8 }, { ore: 1 }, { day: 2, changed: { rations: -5 }, short: ['ore'] }])
    expect(() => rules.send(save, siege({ gold: 1 }), 0)).toThrow(/kept/)
  })
})
