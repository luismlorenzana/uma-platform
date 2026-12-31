// Plays the bond half by itself, on the engine's own rules, to tune it and to catch a player who gets stuck. Tests,
// scripts/simulate.ts and Uma Design's series use it, and so does the package's paceInBand (pace.ts), which each game's tests run.
import { createRules, randomFrom, story, type BattleReport, type Command, type Game, type HeroineId, type Module, type Save, type Tier } from '@luismlorenzana/uma-engine'
// From each module, not the index, so the index can export paceInBand (pace.ts), which plays it.
import { hasTier } from './bond.js'
import { festivalOn } from './calendar.js'
import type { Cast } from './cast.js'
import { bondOf, fiveOf, life, mayFair, mayTake, nextWith, ringFor, seat, skyOf, type LifeState, type VisitKind } from './life.js'
import { MAPS } from './places.js'
import { choosePiece, datesWith, freeTonight, today } from './today.js'
import { DATE_KINDS, type RoadStep } from './tuning.js'
import { lands, moodOf, waysFor, whereIs } from './world.js'

export const PLAYERS = ['devoted', 'party', 'social', 'random', 'quiet', 'never-stays'] as const
export type Style = (typeof PLAYERS)[number]

/** Forty parties of five, or as many as asked, with ties and seven dates each. Invented ids. */
export function madeCast(size = 200): Cast {
  const id = (n: number) => `actor-${n}`
  return Object.fromEntries(Array.from({ length: size }, (_, n) => [id(n), {
    party: Math.floor(n / 5) + 1, ties: [id((n * 7 + 11) % size), id((n + 5) % size)].filter((x) => x !== id(n)),
    dates: DATE_KINDS.map((kind, i) => ({ n: i + 1, kind })),
  }]))
}

/** A big outing for the five, as each RPG has priced it so far: a night in the Hollow, a castle run, an Operation. */
const OUTING: Record<Game, number> = { farm: 30, quest: 17, cyberpunk: 25 }
const fights: Module<null, { type: 'fights/done'; report: BattleReport }> = { id: 'fights', version: 1, start: () => null, apply: (state, { report }) => ({ state, events: [{ type: 'battle/done', report }] }) }

const EARNS: Partial<Record<RoadStep, Tier>> = { met: 'met', 'friend-1': 'friend', trusted: 'trusted', courtship: 'dating', 'true-love': 'true-love' }
const REF = { release: 'sim', sha256: '0'.repeat(64) }

export interface Told { game: Game; style: Style; days: number; tierDay: Partial<Record<Tier, number>>; met: number; bar: number[]; stuck: string[]; repeats: number; threads: number[]; nights: number; fairs: number; landed: number; offered: number }

export function simulate(game: Game, style: Style, seed: number, days = 120, cast = madeCast(), who?: HeroineId): { told: Told; save: Save; state: LifeState } {
  const rules = createRules(game, [story, life, fights]), roll = randomFrom(`${game}${style}${seed}`)
  let save = rules.begin({ owner: 'sim', player: { name: 'Sim' }, packs: { standIn: REF }, id: `sim-${seed}-0000`, seed, at: 0 })
  const send = (command: Command) => { save = rules.send(save, command, 0) }
  const state = () => save.state.life as LifeState
  const scene = (heroine: HeroineId, name: string, earned: string[] = [], answers: Record<string, string> = {}) => {
    send({ type: 'story/start', scene: `heroine/${heroine}/${name}`, heroine, source: 'stand-in', pack: REF, piece: '0'.repeat(64) } as Command)
    for (const [choice, option] of Object.entries(answers)) send({ type: 'story/answer', choice, option, at: 1 } as Command)
    send({ type: 'story/finish', earned, asked: {} } as Command)
  }
  const told: Told = { game, style, days, tierDay: {}, met: 0, bar: [], stuck: [], repeats: 0, threads: [], nights: 0, fairs: 0, landed: 0, offered: 0 }
  const first = who ?? Object.keys(cast)[Math.floor(roll() * Object.keys(cast).length)]!, five = Object.keys(cast).filter((id) => cast[id]!.party === cast[first]!.party)
  const note = (tier: Tier) => { told.tierDay[tier] ??= state().day }
  const recent: string[] = []
  send({ type: 'life/cast', cast } as Command)
  scene(first, 'opening-1')

  for (let n = 0; n < days; n++) {
    const things = today(state(), game)
    told.threads.push(things.length)
    if (!things.length) told.stuck.push(`day ${state().day}: nothing to do`)
    // An outing's worth of fighting for the five, every third day.
    if (n % 3 === 2) {
      const known = five.filter((id) => bondOf(state(), id).tier)
      if (known.length) told.bar.push(known.reduce((sum, id) => sum + bondOf(state(), id).bar, 0) / known.length)
      const fought = five.filter((id) => bondOf(state(), id).tier)
      send({ type: 'fights/done', report: { encounter: 'big', won: true, fought, barSpent: Object.fromEntries(fought.map((id) => [id, OUTING[game]])), moments: fought.slice(0, 2).map((by) => ({ kind: 'covered', by })) } } as Command)
    }
    if (mayFair(state(), game) && (style === 'quiet' ? roll() < 0.3 : roll() < 0.8)) {
      const known = Object.keys(state().bonds).filter((id) => bondOf(state(), id).tier), her = style === 'devoted' || style === 'party' ? known.find((id) => id === first) ?? known[0]! : known[Math.floor(roll() * known.length)]!
      send({ type: 'life/festival', with: style === 'party' ? fiveOf(state(), game, her) : style === 'devoted' || roll() < 0.5 ? [her] : [] } as Command)
      for (const stall of [4, 0, 6, 2]) send({ type: 'life/stop', stall } as Command)
      send({ type: 'life/dusk' } as Command)
      told.fairs++
      send({ type: 'life/turn' } as Command)
      continue
    }
    if (style === 'quiet' && roll() < 0.7) { send({ type: 'life/quiet-day' } as Command); if (state().part !== 'evening') continue }
    while (state().part !== 'evening') {
      while (state().visitsLeft > 0) if (!callOnSomeone()) break
      send({ type: 'life/turn' } as Command)
    }
    spendEvening()
    send({ type: 'life/turn' } as Command)
    const woke = state().morning
    if (woke) { scene(woke.heroine, `date/${woke.date}/morning`); send({ type: 'life/morning-done' } as Command); told.nights++ }
  }
  told.met = Object.values(state().bonds).filter((b) => b.tier).length
  return { told, save, state: state() }

  function callOnSomeone(): boolean {
    const now = state(), sky = skyOf(now, game), moves = MAPS[game].moves
    const list = today(now, game), about = [...new Set([...list.flatMap((t) => ('heroine' in t ? [t.heroine] : [])), ...Object.keys(now.bonds)])]
    const reach = about.filter((id) => !now.visited.includes(id) && (moves === 'free' || !now.at || whereIs(sky, id, now.day, now.part).area === now.at))
    // Curious players go and see who's new about half the time.
    const fresh = list.flatMap((t) => (t.kind === 'new' && roll() < 0.5 ? [t.heroine] : []))
    const threads = [...fresh, ...list.flatMap((t) => ('heroine' in t ? [t.heroine] : []))].filter((id) => reach.includes(id))
    const mine = style === 'devoted' ? [first] : style === 'party' ? five : style === 'random' ? [] : threads
    const target = [...mine, ...threads, ...reach.filter((id) => bondOf(now, id).tier)].find((id) => reach.includes(id))
    if (!target) return false
    const bond = bondOf(now, target)
    // In Quest the first thing each morning is who walks with you, and where to: towards somebody else, half the time.
    const onRoad = moves === 'day' && !now.at && !!bond.tier && roll() < 0.6 ? whereIs(sky, threads.find((id) => id !== target) ?? target, now.day, now.part).area : undefined
    const visit = (as: VisitKind, more: object = {}) => send({ type: 'life/visit', with: [target], as, ...more, ...(onRoad && { to: onRoad }) } as Command)
    if (!bond.tier) { visit('meet'); scene(target, 'met', ['tier/met']); note('met'); return true }
    const next = nextWith(now, game, target)
    if (next?.ready) {
      const earns = EARNS[next.step]
      const grants = next.step === 'ending' ? ['ending'] : earns ? [`tier/${earns}`] : []
      // Her wedding needs a ring (pillars.md, B3): the player buys one when it's next.
      if (next.step === 'true-love' && !ringFor(now, target)) send({ type: 'life/keep', item: 'ring/plain' } as Command)
      visit('road')
      scene(target, next.step, grants)
      if (earns) note(earns)
      return true
    }
    const ids = Array.from({ length: 6 }, (_, i) => `heroine/${target}/talk/${bond.tier}/${i + 1}`), piece = choosePiece(now, ids)!
    if (recent.slice(-3).includes(piece)) told.repeats++
    recent.push(piece)
    const ways = waysFor(sky, target, now.day), way = ways[Math.floor(roll() * ways.length)]!
    told.offered++
    if (lands(moodOf(sky, target, now.day), way)) told.landed++
    visit(onRoad ? 'talk' : roll() < 0.3 ? 'eat' : roll() < 0.3 ? 'hand' : 'talk', { way, piece })
    return true
  }
  function spendEvening() {
    if (state().first && !bondOf(state(), first).tier) { send({ type: 'life/evening', as: 'meet', with: [first] } as Command); scene(first, 'met', ['tier/met']); note('met'); return }
    const now = state(), pool = freeTonight(now, game), mine = style === 'party' ? pool.filter((id) => five.includes(id)) : style === 'devoted' ? pool.filter((id) => id === first) : pool
    if (festivalOn(game, now.day) && pool.length) { send({ type: 'life/evening', as: 'festival', with: seat(now, game, pool, 4) } as Command); return }
    const partner = mine.find((id) => mayTake(now, id, 'date'))
    const lover = partner && (style === 'devoted' || roll() < 0.6) ? partner : undefined
    if (lover) {
      const date = datesWith(now, game, lover)[0]!.n
      send({ type: 'life/evening', as: 'date', with: [lover], date } as Command)
      scene(lover, `date/${date}/together`)
      send({ type: 'life/played' } as Command)
      const answer = style === 'never-stays' ? 'not-tonight' : 'stay'
      scene(lover, `date/${date}/invite`, [], { hand: answer })
      scene(lover, `date/${date}/${answer === 'stay' ? 'night' : 'not-tonight'}`)
      return
    }
    // Someone who only needs an evening with you comes first.
    const out = mine.find((id) => mayTake(now, id, 'out') && nextWith(now, game, id)?.waits === 'evening') ?? (roll() < 0.4 ? mine.find((id) => mayTake(now, id, 'out')) : undefined)
    if (out) send({ type: 'life/evening', as: 'out', with: [out] } as Command)
    else if (mine.length) send({ type: 'life/evening', as: 'supper', with: seat(now, game, mine, 4) } as Command)
    else send({ type: 'life/evening', as: 'early', with: [] } as Command)
  }
}
export { hasTier }
