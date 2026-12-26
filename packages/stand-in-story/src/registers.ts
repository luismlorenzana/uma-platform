// Who's who in a game, as the compiler needs it: who belongs to which party, pair and home, and which foes are theirs. The
// packs read it from the private registers (tools/packs); a test makes up its own. Nothing here names anybody.
import type { HeroineId } from './contracts.ts'
import { TEMPERS, type Temper } from './tempers.ts'
import type { Rank } from './campaign.ts'

export interface RosterEntry {
  id: HeroineId; name: string; party: number; home?: string; work?: string; colour?: string; temper?: Temper
  /** What Life and the battle read of her besides, as her `person` piece carries it: `area`, `ties`. */
  more?: Readonly<Record<string, unknown>>
}
/** Five of them. The first steps up as Leader. */
export interface PartyEntry { n: number; name?: string; members: readonly HeroineId[]; pair: number; wave?: number; lieutenant?: string }
export interface PairEntry { n: number; home: string; herald?: string }
export interface HomeEntry { id: string; name: string; herald?: string; queens?: readonly string[] }
export interface FoeEntry { slot: string; name: string; rank: Rank; title?: string; /** What her game's battle reads of her besides. */ more?: Readonly<Record<string, unknown>> }
export interface Registers { people: readonly RosterEntry[]; parties: readonly PartyEntry[]; pairs: readonly PairEntry[]; homes: readonly HomeEntry[]; foes: readonly FoeEntry[]; /** The game's last foe, when she isn't a home's. */ last?: readonly string[] }

/** What's wrong with it, in words. A chapter filled from a broken register would name the wrong woman. */
export function registerProblems({ people, parties, pairs, homes, foes, last = [] }: Registers): string[] {
  const found: string[] = [], say = (ok: unknown, what: string) => { if (!ok) found.push(what) }
  const twice = (ids: readonly (string | number)[]) => [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]
  const who = new Map(people.map((p) => [p.id, p])), slots = new Set(foes.map((f) => f.slot)), pairOf = new Set(pairs.map((p) => p.n)), homeOf = new Set(homes.map((h) => h.id))
  for (const [what, ids] of [['Heroine', people.map((p) => p.id)], ['party', parties.map((p) => p.n)], ['pair', pairs.map((p) => p.n)], ['home', homes.map((h) => h.id)], ['foe', foes.map((f) => f.slot)], ['party member', parties.flatMap((p) => p.members)]] as const) for (const id of twice(ids)) found.push(`${what} ${id} is there twice`)
  for (const p of people) { say(p.name.trim(), `${p.id} has no name`); say(!p.temper || TEMPERS.includes(p.temper), `${p.id} has no temperament called ${p.temper}`); say(parties.some((x) => x.n === p.party && x.members.includes(p.id)), `${p.id} isn't in party ${p.party}`) }
  for (const p of parties) { say(p.members.length === 5, `party ${p.n} has ${p.members.length} members`); for (const id of p.members) say(who.has(id), `party ${p.n} has somebody nobody knows`); say(pairOf.has(p.pair), `party ${p.n} is in no pair`); say(!p.lieutenant || slots.has(p.lieutenant), `party ${p.n}'s foe isn't in the register`) }
  for (const p of pairs) { say(parties.filter((x) => x.pair === p.n).length === 2, `pair ${p.n} isn't two parties`); say(homeOf.has(p.home), `pair ${p.n} has no home`); say(!p.herald || slots.has(p.herald), `pair ${p.n}'s foe isn't in the register`) }
  for (const h of homes) for (const slot of [...(h.herald ? [h.herald] : []), ...(h.queens ?? [])]) say(slots.has(slot), `${h.id}'s foe isn't in the register`)
  for (const slot of last) say(slots.has(slot), "the last foe isn't in the register")
  return found
}
