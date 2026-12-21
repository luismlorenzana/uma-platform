import { refuse, TIERS, type BondView, type GameEvent, type HeroineId, type Module, type Moment, type Tier } from '@luismlorenzana/uma-engine'
import { raise, spend, STRANGER, viewOf, type Bond } from './bond.js'
import { PARTS, VISITS_A_PART, type DayPart } from './calendar.js'

export interface LifeState {
  /** Day 1 is the first of the save. */
  day: number
  part: DayPart
  visitsLeft: number
  bonds: Record<HeroineId, Bond>
  /** What happened in battle and hasn't come up in talk yet, oldest first. */
  toTalkAbout: Moment[]
}

export type LifeCommand =
  /** The next part of the day, or the next morning. */
  | { type: 'life/turn' }
  /** Let the rest of the day go by. Nothing is lost by it. */
  | { type: 'life/quiet-day' }

declare module '@luismlorenzana/uma-engine' {
  interface GameEvents {
    /** A new morning. */
    'life/day': { day: number }
  }
}

/** Enough for a few evenings of talk. The oldest go first, because nobody brings up last month's fight. */
export const MOMENTS_KEPT = 12

const morning = (state: LifeState): { state: LifeState; events: GameEvent[] } => {
  const day = state.day + 1
  return { state: { ...state, day, part: PARTS[0], visitsLeft: VISITS_A_PART }, events: [{ type: 'life/day', day }] }
}

export const bondOf = (state: LifeState, heroine: HeroineId): Bond => state.bonds[heroine] ?? STRANGER
/** Her bond, as a battle may see it. */
export const bondView = (state: LifeState, heroine: HeroineId): BondView => viewOf(heroine, bondOf(state, heroine))

const isTier = (word: string): word is Tier => (TIERS as readonly string[]).includes(word)

/** The bond half's slice of a save. A battle never costs a day, and a day never costs a bond (UC32, UC34). */
export const life: Module<LifeState, LifeCommand> = {
  id: 'life',
  version: 1,
  start: () => ({ day: 1, part: PARTS[0], visitsLeft: VISITS_A_PART, bonds: {}, toTalkAbout: [] }),
  apply(state, command) {
    switch (command.type) {
      case 'life/turn': {
        const next = PARTS[PARTS.indexOf(state.part) + 1]
        return next ? { state: { ...state, part: next, visitsLeft: next === 'evening' ? 0 : VISITS_A_PART } } : morning(state)
      }
      case 'life/quiet-day':
        return morning(state)
      default:
        return refuse("That isn't something you can do today.")
    }
  },
  hear(state, event) {
    if (event.type === 'story/done') {
      // A replay from the Journal gives nothing twice, and a scene about nobody moves no bond.
      if (!event.heroine || event.again) return state
      const tiers = event.earned.flatMap((earned) => (earned.startsWith('tier/') ? [earned.slice('tier/'.length)] : [])).filter(isTier)
      if (!tiers.length) return state
      return { ...state, bonds: { ...state.bonds, [event.heroine]: tiers.reduce(raise, bondOf(state, event.heroine)) } }
    }
    if (event.type === 'battle/done') {
      const { barSpent, moments } = event.report
      const bonds = { ...state.bonds }
      for (const [heroine, points] of Object.entries(barSpent)) if (bonds[heroine]) bonds[heroine] = spend(bonds[heroine], points)
      return { ...state, bonds, toTalkAbout: [...state.toTalkAbout, ...moments].slice(-MOMENTS_KEPT) }
    }
    return state
  },
}
