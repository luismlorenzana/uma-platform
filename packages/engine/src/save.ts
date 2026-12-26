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
  /** The format of everything here but `state`, whose slices have versions of their own in `rules`. */
  schema: 1
  game: Game
  /** Which line of saves this is. One of another family is never read as this one. */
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
  /** The device that wrote it last, by the name it gave itself. */
  device?: string
  savedAt: number
}

export type SaveFamily = `${Game}-v1`
export const saveFamily = (game: Game): SaveFamily => `${game}-v1`

/** What the server keeps. `revision` is its mark for this save, 0 for none. Only the server sets it, and a write names the one it read. */
export interface CloudSave { revision: number; device: string; save: Save | null }
