// The place you run: the stores it keeps, the upkeep that settles each day (or at a game's own beat), what builds up while you play,
// and the runs that come back. One engine for all three games, each passing its own names and numbers (docs/ecosystem/place.md, "What
// the shared packages give"). The rules there hold here: game days and fights, never real time; a shortfall counts days short and never
// ends the game; a run never fails; one action gathers everything.
import { refuse, type GameEvent, type Module, type World } from '@luismlorenzana/uma-engine'

export type Amounts = Readonly<Record<string, number>>

export interface StoresConfig {
  /** Each store: what a new game starts with, and the most it holds (none: no limit). */
  stores: Readonly<Record<string, { start: number; cap?: number }>>
  /** Standing orders: what each costs (negative) or brings every day, by store. The first is where a new game starts. */
  orders: Readonly<Record<string, Amounts>>
  /** What builds up while you play: so much a day, to a cap, until it's gathered. The game opens one with `stores/open`. */
  sources?: Readonly<Record<string, { daily: Amounts; cap: Amounts }>>
  /** Runs: back after so many days, or so many fights, whichever comes first; never failing; with what they bring. */
  runs?: Readonly<Record<string, { days?: number; fights?: number; brings: Amounts }>>
  /**
   * The game keeps its own beat, such as a rest on the road: the standing order is paid at `stores/settle`, never at the day's end.
   * Sources and runs still move on game days only, so nothing builds faster for settling more often.
   */
  beat?: boolean
}

export interface Away { run: string; who: readonly string[]; days: number; fights: number }
export interface StoresState {
  have: Readonly<Record<string, number>>
  order: string
  /** Times in a row a store came up short, at settling or at a take. Gone once it's paid in full again. */
  short: Readonly<Record<string, number>>
  /** Each open source, and what it has built up. */
  open: Readonly<Record<string, Amounts>>
  away: readonly Away[]
  /** What changed on `day` (settling, and every take since), for the game to show once and mark with `stores/seen`. */
  last?: { day: number; changed: Amounts; short: readonly string[] }
}

export type StoresCommand =
  | { type: 'stores/order'; order: string }
  | { type: 'stores/open'; source: string }
  | { type: 'stores/send'; run: string; who: string[] }
  | { type: 'stores/gather' }
  | { type: 'stores/spend'; amounts: Amounts }
  | { type: 'stores/add'; amounts: Amounts }
  | { type: 'stores/take'; amounts: Amounts }
  | { type: 'stores/settle'; order?: string }
  | { type: 'stores/seen' }

declare module '@luismlorenzana/uma-engine' {
  interface GameEvents {
    /** Another rule takes from the stores in the same step, as `stores/take` does: what there is, and the rest counted short. */
    'stores/take': { amounts: Amounts }
    /** Another rule brings something in, as `stores/add` does: to each store's cap. */
    'stores/add': { amounts: Amounts }
    /** The game's own beat, such as a rest on the road: the standing order paid now, or the named one, as `stores/settle` does. */
    'stores/settle': { order?: string }
  }
}

const whole = (where: string, n: unknown, signed = false) => {
  if (typeof n !== 'number' || !Number.isInteger(n) || (!signed && n < 0)) throw new Error(`Stores: ${where} has to be a whole number${signed ? '' : ', 0 or more'}`)
}

/** Checks a game's stores before anything plays, so a typo fails at start and never halfway through a year. */
export function checkStores(config: StoresConfig): void {
  const ids = Object.keys(config.stores)
  if (!ids.length) throw new Error('Stores: a game keeps at least one store')
  if (!Object.keys(config.orders).length) throw new Error('Stores: a game has at least one standing order')
  const amounts = (where: string, a: Amounts, signed = false) => {
    for (const [id, n] of Object.entries(a)) { if (!ids.includes(id)) throw new Error(`Stores: ${where} names "${id}", which isn't a store`); whole(`${where}.${id}`, n, signed) }
  }
  for (const [id, s] of Object.entries(config.stores)) { whole(`${id}.start`, s.start); if (s.cap !== undefined) { whole(`${id}.cap`, s.cap); if (s.start > s.cap) throw new Error(`Stores: ${id} starts above its cap`) } }
  for (const [id, o] of Object.entries(config.orders)) amounts(`orders.${id}`, o, true)
  for (const [id, s] of Object.entries(config.sources ?? {})) { amounts(`sources.${id}.daily`, s.daily); amounts(`sources.${id}.cap`, s.cap) }
  for (const [id, r] of Object.entries(config.runs ?? {})) {
    amounts(`runs.${id}.brings`, r.brings)
    if (r.days === undefined && r.fights === undefined) throw new Error(`Stores: runs.${id} comes back after some days or some fights`)
    if (r.days !== undefined) whole(`runs.${id}.days`, r.days)
    if (r.fights !== undefined) whole(`runs.${id}.fights`, r.fights)
  }
  if (config.beat !== undefined && typeof config.beat !== 'boolean') throw new Error('Stores: beat is true or false')
}

const capOf = (config: StoresConfig, id: string) => config.stores[id]?.cap ?? Number.POSITIVE_INFINITY
const put = (config: StoresConfig, have: Readonly<Record<string, number>>, more: Amounts): Record<string, number> => {
  const next = { ...have }
  for (const [id, n] of Object.entries(more)) next[id] = Math.min(capOf(config, id), (next[id] ?? 0) + n)
  return next
}
/** Amounts a rule asks of the stores: kept stores only, whole numbers, 0 or more. */
const kept = (config: StoresConfig, where: string, amounts: Amounts) => {
  for (const [id, n] of Object.entries(amounts)) { if (!config.stores[id]) refuse('That isn’t kept here.'); whole(`${where}.${id}`, n) }
}
/** What changed, added to an unseen `last` of the same day, so a take never hides the settling the game hasn't shown yet. */
const noted = (last: StoresState['last'], day: number, changed: Amounts, came: readonly string[]): NonNullable<StoresState['last']> => {
  if (last?.day !== day) return { day, changed: { ...changed }, short: [...came] }
  const sum: Record<string, number> = { ...last.changed }
  for (const [id, n] of Object.entries(changed)) { sum[id] = (sum[id] ?? 0) + n; if (!sum[id]) delete sum[id] }
  return { day, changed: sum, short: [...new Set([...last.short, ...came])] }
}
/** Life's day, which `last` is noted on; a game without Life keeps the day it last noted. */
const today = (state: StoresState, world: World | undefined): number =>
  (typeof world?.read === 'function' ? world.read<{ day?: number }>('life')?.day : undefined) ?? state.last?.day ?? 0
/** One standing order's amounts paid: never below nothing, never above a cap, a store that can't pay counted short and one paid cleared. */
function pay(state: StoresState, config: StoresConfig, amounts: Amounts, day: number): StoresState {
  const have: Record<string, number> = { ...state.have }, short: Record<string, number> = { ...state.short }
  const changed: Record<string, number> = {}, came: string[] = []
  for (const [id, n] of Object.entries(amounts)) {
    const was = have[id] ?? 0, want = was + n
    if (want < 0) { have[id] = 0; short[id] = (short[id] ?? 0) + 1; came.push(id) } else { have[id] = Math.min(capOf(config, id), want); delete short[id] }
    if (have[id] !== was) changed[id] = have[id]! - was
  }
  return { ...state, have, short, last: noted(state.last, day, changed, came) }
}

/** A run that's back: its days or its fights are done. */
export const isBack = (config: StoresConfig, away: Away): boolean => {
  const run = config.runs?.[away.run]
  return !!run && ((run.days !== undefined && away.days >= run.days) || (run.fights !== undefined && away.fights >= run.fights))
}

/** What one gather would bring: everything built up, and every run that's back. */
export function ready(state: StoresState, config: StoresConfig): { amounts: Amounts; back: readonly Away[] } {
  const back = state.away.filter((a) => isBack(config, a))
  const amounts: Record<string, number> = {}
  for (const built of Object.values(state.open)) for (const [id, n] of Object.entries(built)) amounts[id] = (amounts[id] ?? 0) + n
  for (const a of back) for (const [id, n] of Object.entries(config.runs![a.run]!.brings)) amounts[id] = (amounts[id] ?? 0) + n
  return { amounts, back }
}

/** Before a big fight: what's kept up and what's missing, store by store. */
export function ledger(state: StoresState, needs: Amounts): { rows: readonly { store: string; have: number; need: number; ok: boolean }[]; ok: boolean } {
  const rows = Object.entries(needs).map(([store, need]) => ({ store, have: state.have[store] ?? 0, need, ok: (state.have[store] ?? 0) >= need }))
  return { rows, ok: rows.every((r) => r.ok) }
}

/** Times in a row this store has come up short. The game says what that does, a step at a time. */
export const shortOf = (state: StoresState, store: string): number => state.short[store] ?? 0

/**
 * Takes what there is of each store, never below nothing, and never refuses a store the game keeps. A store that can't pay in full
 * gives what it has and counts one more short, as settling does; paid in full, its count goes. `last` gets what changed, on `day`.
 * `stores/take` (the command, or the event from another rule) is this.
 */
export function take(state: StoresState, config: StoresConfig, amounts: Amounts, day: number): StoresState {
  kept(config, 'take', amounts)
  const have: Record<string, number> = { ...state.have }, short: Record<string, number> = { ...state.short }
  const changed: Record<string, number> = {}, came: string[] = []
  for (const [id, n] of Object.entries(amounts)) {
    if (!n) continue
    const was = have[id] ?? 0
    if (was < n) { have[id] = 0; short[id] = (short[id] ?? 0) + 1; came.push(id) } else { have[id] = was - n; delete short[id] }
    if (have[id] !== was) changed[id] = have[id]! - was
  }
  if (!Object.keys(changed).length && !came.length) return state
  return { ...state, have, short, last: noted(state.last, day, changed, came) }
}

/** Brings something in, to each store's cap. `stores/add` (the command, or the event from another rule) is this. */
export function add(state: StoresState, config: StoresConfig, amounts: Amounts): StoresState {
  kept(config, 'add', amounts)
  return { ...state, have: put(config, state.have, amounts) }
}

/**
 * The game's own beat: the standing order paid now (or the named one, once, leaving the standing order as it was), with `last`
 * noting it on `day`. Sources and runs don't move: they keep to game days. `stores/settle` (the command, or the event) is this.
 */
export function settleOrder(state: StoresState, config: StoresConfig, day: number, order?: string): StoresState {
  if (order !== undefined && !config.orders[order]) return refuse('There’s no such standing order.')
  return pay(state, config, config.orders[order ?? state.order] ?? {}, day)
}

/**
 * The day's end: the standing order's upkeep and income (unless the game settles at its own `beat`), every open source builds up, and
 * every run away one day further.
 */
export function settle(state: StoresState, config: StoresConfig, day: number): StoresState {
  const paid = config.beat ? state : pay(state, config, config.orders[state.order] ?? {}, day)
  const open = Object.fromEntries(Object.entries(state.open).map(([source, built]) => {
    const s = config.sources?.[source]
    if (!s) return [source, built]
    const next: Record<string, number> = { ...built }
    for (const [id, n] of Object.entries(s.daily)) next[id] = Math.min(s.cap[id] ?? Number.POSITIVE_INFINITY, (next[id] ?? 0) + n)
    return [source, next]
  }))
  return { ...paid, open, away: state.away.map((a) => ({ ...a, days: a.days + 1 })) }
}

/** The stores module, made from one game's names and numbers. Register it beside Life: `createRules(game, [story, life, stores(config)])`. */
export function stores(config: StoresConfig): Module<StoresState, StoresCommand> {
  checkStores(config)
  const first = Object.keys(config.orders)[0]!
  const step = (state: StoresState, command: StoresCommand, world: World): StoresState => {
    switch (command.type) {
      case 'stores/order':
        if (!config.orders[command.order]) return refuse('There’s no such standing order.')
        return { ...state, order: command.order }
      case 'stores/open':
        if (!config.sources?.[command.source]) return refuse('There’s nothing to set up there.')
        if (state.open[command.source]) return refuse('That’s already running.')
        return { ...state, open: { ...state.open, [command.source]: {} } }
      case 'stores/send': {
        if (!config.runs?.[command.run]) return refuse('There’s no such run.')
        if (!command.who.length) return refuse('Somebody has to go.')
        const out = new Set(state.away.flatMap((a) => a.who))
        if (command.who.some((id) => out.has(id))) return refuse('She’s away already.')
        return { ...state, away: [...state.away, { run: command.run, who: [...command.who], days: 0, fights: 0 }] }
      }
      case 'stores/gather': {
        const { amounts, back } = ready(state, config)
        if (!back.length && !Object.values(amounts).some((n) => n > 0)) return refuse('Nothing’s ready yet.')
        return { ...state, have: put(config, state.have, amounts), open: Object.fromEntries(Object.keys(state.open).map((source) => [source, {}])), away: state.away.filter((a) => !back.includes(a)) }
      }
      case 'stores/spend': {
        for (const [id, n] of Object.entries(command.amounts)) { if (!config.stores[id]) return refuse('That isn’t kept here.'); whole(`spend.${id}`, n); if ((state.have[id] ?? 0) < n) return refuse('There isn’t enough.') }
        const have = { ...state.have }
        for (const [id, n] of Object.entries(command.amounts)) have[id] = have[id]! - n
        return { ...state, have }
      }
      case 'stores/add':
        return add(state, config, command.amounts)
      case 'stores/take':
        return take(state, config, command.amounts, today(state, world))
      case 'stores/settle':
        return settleOrder(state, config, today(state, world), command.order)
      case 'stores/seen': {
        const { last: _, ...rest } = state
        return rest
      }
    }
  }
  return {
    id: 'stores',
    version: 1,
    start: () => ({ have: Object.fromEntries(Object.entries(config.stores).map(([id, s]) => [id, s.start])), order: first, short: {}, open: {}, away: [] }),
    apply: (state, command, world) => ({ state: step(state, command, world) }),
    hear(state, event: GameEvent, world) {
      switch (event.type) {
        case 'life/day': return settle(state, config, event.day)
        case 'battle/done': return { ...state, away: state.away.map((a) => ({ ...a, fights: a.fights + 1 })) }
        // Another rule's take, bring or beat, in the same step. A store the game doesn't keep refuses the command that sent it.
        case 'stores/take': return take(state, config, event.amounts, today(state, world))
        case 'stores/add': return add(state, config, event.amounts)
        case 'stores/settle': return settleOrder(state, config, today(state, world), event.order)
        default: return state
      }
    },
  }
}
