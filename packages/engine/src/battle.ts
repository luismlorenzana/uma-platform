import type { ArtSlot } from './art.js'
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

/** Which side someone fights on. Ours are drawn as `battle/<id>/<look>/<pose>`, theirs as `foe/<id>/<pose>`. */
export type ClashSide = 'ours' | 'theirs'
/** What the one who strikes is doing: a blow, a spell, or her limit. */
export type ClashPose = 'attack' | 'cast' | 'limit'
/** How long a clash takes: a quick one for a chain, a full one for a blow, a big one for a finisher. */
export type ClashSize = 'quick' | 'full' | 'big'
/** The player's setting for clashes: every one, only our side's, or none. */
export type Splashes = 'full' | 'ours' | 'off'
export const SPLASHES: readonly Splashes[] = ['full', 'ours', 'off']
/** How long each size plays, in ms, from its first frame to its last. A tap ends it sooner. */
export const CLASH_TIME: Readonly<Record<ClashSize, number>> = { quick: 650, full: 1000, big: 1600 }

/** Someone in a clash: a Heroine's id, or a foe's art subject (one of the ninety, or a game's own rank-and-file id). */
export interface Fighter {
  id: string
  side: ClashSide
  /** Her outfit, for ours: `awakened` for a Bloom. Left out, `combat`. */
  look?: string
}
/** What one blow did to one of them. hp after more than before is healing. */
export interface ClashHit extends Fighter {
  hp: { before: number; after: number; most: number }
  weak?: boolean
  crit?: boolean
  miss?: boolean
  broke?: boolean
  down?: boolean
}
/**
 * One blow, cut to as still pictures: who strikes (`by`), everyone it lands on (`at`), the skill, and how big a moment it is.
 * The rules make it from what they already know; `<ClashCut>` in `/react` plays it.
 */
export interface Clash {
  by: Fighter & { pose?: ClashPose }
  at: readonly ClashHit[]
  /** Its name as the player reads it (the pack's words), its element, and its kind in the game's own terms (`blade`, `rifle`). */
  skill: { name: string; element?: string; kind: string }
  size: ClashSize
}

/** The pose a blow leaves someone in. Ours kneel where theirs go down. */
export function hitPose(hit: ClashHit): string {
  if (hit.down) return hit.side === 'ours' ? 'kneel' : 'down'
  if (hit.broke) return 'broken'
  if (hit.miss || hit.hp.after > hit.hp.before) return 'idle'
  return 'hit'
}
const pictureOf = (who: Fighter, pose: string): ArtSlot =>
  who.side === 'ours' ? { kind: 'battle', subject: who.id, look: `${who.look ?? 'combat'}/${pose}` } : { kind: 'foe', subject: who.id, look: pose }
/** The pictures a clash shows, the one who strikes first. A game can warm them before the blow is chosen. */
export const clashPictures = (clash: Clash): ArtSlot[] => [pictureOf(clash.by, clash.by.pose ?? 'attack'), ...clash.at.map((hit) => pictureOf(hit, hitPose(hit)))]
/** Whether the setting lets a clash play. */
export const clashShown = (clash: Clash, splashes: Splashes): boolean => splashes === 'full' || (splashes === 'ours' && clash.by.side === 'ours')
