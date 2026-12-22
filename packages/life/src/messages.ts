import type { Game, HeroineId } from '@luismlorenzana/uma-engine'
import { hasTier, lightsOf } from './bond.js'
import { roll, shuffled } from './dice.js'
import { wishOf } from './gifts.js'
import { isCourtshipRestricted } from './portrayal.js'
import { bondOf, mayMeet, mayTake, type LifeState } from './life.js'
import { freeTonight, tieOf } from './today.js'

/** What's come for you today (definition, "Messages are free and pay nothing"). Worked out, never stored. */
export type Message =
  /** She'd like tonight. */
  | { kind: 'asks-out'; from: HeroineId }
  /** The evening before one you'd planned. */
  | { kind: 'eve'; from: HeroineId }
  /** How she is, before you've dressed. */
  | { kind: 'how'; from: HeroineId }
  /** Something she's after. */
  | { kind: 'wish'; from: HeroineId; gift: string }
  /** Two of them, talking in front of you. */
  | { kind: 'chat'; from: HeroineId; and: HeroineId }

export const MESSAGES_A_DAY = 3

/** Three at most. The first morning has none: you've met one person, and she's outside. */
export function messages(state: LifeState, game: Game): Message[] {
  const { seed, day } = state, met = Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id] && !state.cast[id]!.unwritten).sort()
  if (day < 2 || !met.length) return []
  const out: Message[] = [], used = new Set<HeroineId>(), today = shuffled(met, seed, day, 'post')
  const add = (message: Message) => { if (out.length < MESSAGES_A_DAY && !used.has(message.from)) { out.push(message); used.add(message.from) } }
  const together = today.filter((id) => mayTake(state, id, 'date'))
  const eve = state.plans.find((p) => p.day === day + 1 && p.as !== 'supper')
  if (eve) add({ kind: 'eve', from: eve.heroine })
  const free = state.evening || state.plans.some((p) => p.day === day) ? [] : freeTonight(state, game)
  const asks = together.find((id) => free.includes(id) && (lightsOf(bondOf(state, id).bar) === 4 || roll(seed, day, id, 'asks') < 0.4))
  if (asks) add({ kind: 'asks-out', from: asks })
  const how = together.find((id) => !used.has(id) && !state.visited.includes(id))
  if (how) add({ kind: 'how', from: how })
  const wish = today.find((id) => hasTier(bondOf(state, id).tier, 'friend') && roll(seed, day, id, 'mentions') < 0.3 && !state.keepsakes.some((k) => k.to === id && k.gift === wishOf(game, seed, id)))
  if (wish) add({ kind: 'wish', from: wish, gift: wishOf(game, seed, wish) })
  if (roll(seed, day, 'chat') < 0.6) for (const a of today) {
    const b = today.find((id) => id !== a && ['friends', 'close'].includes(tieOf(state, a, id)) && mayMeet(state, game, [a, id]))
    if (b) { add({ kind: 'chat', from: a, and: b }); break }
  }
  return out.filter((m) => !isCourtshipRestricted(state.cast, m.from) || m.kind === 'wish' || m.kind === 'chat')
}
