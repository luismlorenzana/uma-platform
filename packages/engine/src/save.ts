import type { Game } from './ids.js'
import type { PackPins } from './pack.js'
import type { Player } from './player.js'
import type { Command } from './rules.js'

/** Every module's slice, by module id. A slice whose module is missing is kept as it is. */
export type State = Record<string, unknown>

export interface Entry { seq: number; at: number; command: Command }

/**
 * One playthrough. `state` is always `checkpoint` with `journal` played on it, so a save opens at once and can still be
 * replayed, undone and checked.
 */
export interface Save {
  schema: 1
  game: Game
  /** A family of its own. Live saves are never read, moved or written. */
  family: SaveFamily
  owner: string
  /** This playthrough. Another device's copy of the same one shares it. */
  id: string
  seed: number
  player: Player
  packs: PackPins
  /** The version of each module that wrote `state`. */
  rules: Record<string, number>
  checkpoint: { seq: number; state: State }
  journal: Entry[]
  seq: number
  state: State
  /** The screen to open on Continue. */
  where?: string
  savedAt: number
}

export type SaveFamily = `${Game}-next`
export const saveFamily = (game: Game): SaveFamily => `${game}-next`

/** What the server keeps. `revision` goes up by one on every write, and a write must name the one it read. */
export interface CloudSave { revision: number; device: string; save: Save | null }
