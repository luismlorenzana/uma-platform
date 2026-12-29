// Life and a battle, through the contract the three games share and nothing else: the battle never imports Life.
import { battleOrder, createRules, PERK_ORDER, story, type Battle, type BattleOrder, type BondView, type Command, type HeroineId, type Module, type Save, type Tier } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { life, type Cast, type LifeCommand } from './index.js'

const her = 'actor-0', other = 'actor-1', BASE = 10
const cast: Cast = { [her]: { upTo: 'true-love', dates: [{ n: 1, kind: 'table' }], ties: [other] }, [other]: { upTo: 'true-love', dates: [], ties: [her] } }

/** The smallest battle there is: everybody hits once, a lit perk adds to it, and each fight costs a little of every bar. */
interface Fight { order: BattleOrder; hits: Record<HeroineId, number>; over: boolean; finisher: boolean }
const strength = ({ perks }: BondView) => BASE + PERK_ORDER.filter((p) => perks[p]).length
const battle: Battle<Fight, 'hit' | 'finish'> = {
  prepare: (order) => ({ order, hits: Object.fromEntries(order.bonds.map((b) => [b.heroine, strength(b)])), over: false, finisher: false }),
  step: (fight, move) => ({ ...fight, over: true, finisher: move === 'finish' && fight.order.bonds.some((b) => b.perks.trueLove) }),
  result: ({ order, over, finisher }) => (over ? { encounter: order.encounter, won: true, fought: order.party, barSpent: Object.fromEntries(order.party.map((id) => [id, finisher ? 30 : 10])), moments: [] } : null),
}
/** A game's own slice: it asks for bonds, fights, and says what happened. */
interface Rpg { last?: { hits: Fight['hits'] } }
const rpg: Module<Rpg, { type: 'rpg/fight'; party: HeroineId[]; move: 'hit' | 'finish' }> = {
  id: 'rpg', version: 1, start: () => ({}),
  apply: (_, { party, move }, world) => {
    const ready = battle.prepare(battleOrder(party, 'alley', world.seq, world.bond))
    return { state: { last: { hits: ready.hits } }, events: [{ type: 'battle/done', report: battle.result(battle.step(ready, move))! }] }
  },
}
const rules = createRules('farm', [story, life, rpg])
const ref = { release: 's1', sha256: 'a'.repeat(64) }
let at = 0
const send = (save: Save, command: Command) => rules.send(save, command, ++at)
const does = (save: Save, command: LifeCommand) => send(save, command)
const fight = (save: Save, move: 'hit' | 'finish' = 'hit', party = [her]) => send(save, { type: 'rpg/fight', party, move } as Command)
const begin = () => does(rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: ref }, id: 'save-0001', seed: 7, at: 0 }), { type: 'life/cast', cast })
/** A save with her at a tier and a bar, as time together would have left her. */
function known(tier: Tier, bar: number): Save {
  const save = begin(), state = save.state.life as { bonds: object }
  const bonds = Object.fromEntries([her, other].map((id) => [id, { tier, bar, steps: 6, together: 9, evenings: 3, dates: 1 }]))
  const now = { ...save.state, life: { ...state, bonds: { ...state.bonds, ...bonds } } }
  return { ...save, state: now, checkpoint: { seq: save.seq, state: now }, journal: [] }
}
const hits = (save: Save) => (save.state.rpg as Rpg).last!.hits[her]
const bar = (save: Save, id = her) => rules.bond(save, id).bar

describe('Life and a battle, through the contract', () => {
  it('lights each perk above its own line, and only the ones her tier has earned', () => {
    for (const [points, lit] of [[0, 0], [1, 1], [25, 1], [26, 2], [50, 2], [51, 3], [75, 3], [76, 4], [100, 4]] as const) {
      const bond = rules.bond(known('true-love', points), her)
      expect([PERK_ORDER.filter((p) => bond.perks[p]).length, bond.lights], `${points}`).toEqual([lit, lit])
    }
    for (const [tier, most] of [['met', 0], ['friend', 1], ['trusted', 2], ['dating', 3], ['true-love', 4]] as const) expect(hits(fight(known(tier, 100)))).toBe(BASE + most)
  })
  it('never puts her below her base, however empty her bar or however little you know her', () => {
    for (const tier of ['met', 'friend', 'true-love'] as const) expect(hits(fight(known(tier, 0)))).toBe(BASE)
    expect(hits(fight(begin()))).toBe(BASE)
    let save = known('true-love', 15)
    for (let i = 0; i < 5; i++) save = fight(save)
    expect([bar(save), hits(save)]).toEqual([0, BASE])
  })
  it('drains whoever fought, after the fight, and nobody else', () => {
    const before = known('true-love', 80), after = fight(before, 'finish')
    // What she had at the door is what she fought with, all the way through.
    expect(hits(after)).toBe(BASE + 4)
    expect([bar(after), bar(after, other)]).toEqual([50, 80])
    expect(hits(fight(after))).toBe(BASE + 2)
  })
  it('never drains with the days', () => {
    let save = known('trusted', 40)
    for (let i = 0; i < 9; i++) save = does(save, { type: 'life/turn' })
    expect((save.state.life as { day: number }).day).toBeGreaterThan(2)
    expect(bar(save)).toBe(40)
  })
  it('fills with time together: a little for a talk, all of it for her night, and nothing for a gift', () => {
    const empty = known('dating', 0), life_ = () => empty.state.life as { bonds: object }
    const where = does(empty, { type: 'life/visit', with: [her], as: 'talk' })
    expect(bar(where)).toBeGreaterThan(0)
    expect(bar(where)).toBeLessThan(50)
    const pocket = { ...empty, state: { ...empty.state, life: { ...life_(), pocket: ['brass-tap'] } } }
    const given = does(pocket, { type: 'life/give', gift: 'brass-tap', to: her })
    expect([(given.state.life as { keepsakes: unknown[] }).keepsakes.length, bar(given)]).toEqual([1, 0])
    let night = does(does(empty, { type: 'life/turn' }), { type: 'life/turn' })
    night = does(night, { type: 'life/evening', as: 'date', with: [her], date: 1 })
    night = send(night, { type: 'life/played' } as Command)
    night = send(night, { type: 'life/played' } as Command)
    night = send(night, { type: 'life/answer', answer: 'stay' } as Command)
    expect(bar(night)).toBe(100)
  })
  it('keeps what she has earned when it goes dark, and lights it again', () => {
    const dark = rules.bond(known('trusted', 0), her), lit = rules.bond(known('trusted', 30), her)
    expect(dark).toMatchObject({ earned: { friend: true, trusted: true, dating: false, trueLove: false }, perks: { friend: false, trusted: false } })
    expect(lit).toMatchObject({ earned: dark.earned, perks: { friend: true, trusted: true, dating: false } })
    expect(lit.ties).toEqual([other])
  })
  it('replays to the same bars', () => {
    const save = fight(fight(does(begin(), { type: 'life/turn' })), 'finish', [her, other])
    expect(rules.replay(save)).toEqual(save.state)
  })
})
