import type { FoeSlot, HeroineId } from './ids.js'
import type { PerkName, Tier } from './scene.js'

/** What a battle may know about a bond. Life makes it; a battle never writes one. */
export interface BondView {
  heroine: HeroineId
  tier: Tier
  /** 0 to 100: Spark, Vow or Morale. */
  bar: number
  /** Earned, and lit by the bar. Life decides, the same in every game: read these, don't work them out. */
  perks: Record<PerkName, boolean>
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
  /** How much of each bar the battle used. Life takes it off. */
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
