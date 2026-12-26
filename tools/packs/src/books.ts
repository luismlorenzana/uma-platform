// The books' accepted text. A book says what's released with its receipts, `kit/slices/<id>.json`: each names its files and their
// hashes. Text no receipt names plays golden, however finished it looks.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { Game, Piece } from '@luismlorenzana/uma-engine'
import { readJson, type Homes } from './homes.ts'

export interface Released { id: string; path: string; text: string }
interface Receipt { status: string; pieces: { id: string; path: string; sha256: string }[] }

/** Every accepted piece, as it was when it was accepted. One that's changed since isn't accepted any more. */
export function releasedText(game: Game, homes: Homes): Released[] {
  const root = join(homes.story, 'books'), folder = join(root, game, 'book'), slices = join(folder, 'kit/slices')
  if (!existsSync(slices)) return []
  const out = new Map<string, Released>()
  for (const file of readdirSync(slices).filter((name) => name.endsWith('.json')).sort()) {
    const { status, pieces } = readJson<Receipt>(join(slices, file))
    if (status === 'accepted') for (const { id, path, sha256 } of pieces) {
      // A receipt's paths are the book's, or the books folder's.
      const at = [resolve(folder, path), resolve(root, path)].find((full) => full.startsWith(root + sep) && existsSync(full))
      if (!at) throw new Error(`${game}: ${file} accepts ${id}, and its file isn't there`)
      const bytes = readFileSync(at)
      if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error(`${game}: ${id} has changed since ${file} accepted it`)
      out.set(id, { id, path, text: bytes.toString('utf8') })
    }
  }
  return [...out.values()]
}

/** Turns a book's own format into pieces. Each book's reader is added here once its first text is accepted, and not before: until then its format can still change. */
export type BookReader = (released: readonly Released[]) => Piece[]
export const BOOK_READERS: Partial<Record<Game, BookReader>> = {}

export function authoredPieces(game: Game, homes: Homes, readers = BOOK_READERS): Piece[] {
  const released = releasedText(game, homes), read = readers[game]
  if (!released.length) return []
  // Never dropped quietly: accepted text that doesn't reach the game is a bug, and this is where it's found.
  if (!read) throw new Error(`${game}: ${released.length} accepted pieces, and tools/packs can't read this book's format yet. Add its reader to src/books.ts.`)
  return read(released)
}
