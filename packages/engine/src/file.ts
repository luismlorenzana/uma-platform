import { parseSave, SaveTrouble } from './game.js'
import type { Game } from './ids.js'
import type { Save } from './save.js'

/** A save as a file of the player's own. The account's id stays out of it: whoever opens the file owns the game in it. */
interface SaveFile { kind: 'uma-save'; save: Omit<Save, 'owner'> }

const KIND = 'uma-save'
const day = (at: number) => { const d = new Date(at), two = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` }

/** The file's name and what's in it. */
export function saveFile(save: Save): { name: string; text: string } {
  const { owner: _, ...rest } = save
  return { name: `uma-${save.game}-${day(save.savedAt)}.json`, text: JSON.stringify({ kind: KIND, save: rest } satisfies SaveFile) }
}

/** The save in a file, now this account's. Throws a {@link SaveTrouble} with words for the player. */
export function readSaveFile(text: string, game: Game, owner: string): Save {
  let row: Partial<SaveFile> | null
  try { row = JSON.parse(text) as Partial<SaveFile> | null } catch { row = null }
  if (row?.kind !== KIND || !row.save || typeof row.save !== 'object') throw new SaveTrouble("This file isn't a saved game.", 'damaged')
  if (row.save.game !== game) throw new SaveTrouble('This file is from another game.', 'elsewhere')
  return parseSave({ ...row.save, owner }, game, owner)
}
