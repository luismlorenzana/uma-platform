import type { FoeSlot, HeroineId } from './ids.js'
import type { PerkName, Tier } from './scene.js'

export type Lights = 0 | 1 | 2 | 3 | 4

/** What a battle may know about a bond, from `world.bond(her)` or `useGame().bond(her)`. A battle never writes one. */
export interface BondView {
  heroine: HeroineId
  tier: Tier
  /** Her romance bar, 0 to 100. At 0 she fights at her base, and never below it. */
  bar: number
  /** How many of her four lights are on. */
  lights: Lights
  /** Hers for good. A screen may show one that isn't lit. */
  earned: Record<PerkName, boolean>
  /** Working in this battle: earned, and lit by her bar. The same in every game: read these, don't work them out. */
  perks: Record<PerkName, boolean>
  /** Her party, her sisters and her own picks. */
  ties: HeroineId[]
}

export interface BattleOrder { party: HeroineId[]; bonds: BondView[]; encounter: string; seed: number }

/** A game's battle. Pure, seeded and replayable. */
export interface Battle<State, Move> {
  prepare(order: BattleOrder): State
  step(state: State, move: Move): State
  /** Null while it's still being fought. */
  result(state: State): BattleReport | null
}

export interface BattleReport {
  encounter: string
  won: boolean
  fought: HeroineId[]
  /** How much of each bar the battle used, win or lose. It comes off afterwards, and only from those who fought. */
  barSpent: Record<HeroineId, number>
  /** Things worth talking about later. */
  moments: Moment[]
  /** What was picked up, for a story or a shop to know about. The RPG keeps its own purse. */
  found?: { id: string; count: number }[]
  /** Foes who were freed or knelt, by slot. */
  freed?: FoeSlot[]
}

/** Who did what for whom: `{ kind: 'covered', by, whom }`. The words are the story's. */
export interface Moment { kind: string; by: HeroineId; whom?: HeroineId; foe?: string }
