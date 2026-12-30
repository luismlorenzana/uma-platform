import { createRules, story, type BattleReport, type GameEvent, type Save, type World } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { checkStores, ledger, life, ready, settle, shortOf, stores, STRANGER, viewOf, type StoresCommand, type StoresConfig, type StoresState } from './index.js'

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
  it('refuse a game’s numbers that would fail halfway through a year', () => {
    expect(() => checkStores({ stores: {}, orders: { a: {} } })).toThrow(/at least one store/)
    expect(() => checkStores({ ...KINGDOM, orders: {} })).toThrow(/standing order/)
    expect(() => checkStores({ ...KINGDOM, orders: { a: { gold: -1 } } })).toThrow(/isn't a store/)
    expect(() => checkStores({ ...KINGDOM, stores: { rations: { start: 40, cap: 30 } } })).toThrow(/above its cap/)
    expect(() => checkStores({ ...KINGDOM, runs: { x: { brings: {} } } })).toThrow(/days or some fights/)
    expect(() => checkStores({ ...KINGDOM, sources: { mine: { daily: { ore: 1.5 }, cap: {} } } })).toThrow(/whole number/)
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
})
