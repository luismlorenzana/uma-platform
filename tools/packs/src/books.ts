// The books' accepted text. A book says what's released with its receipts, `kit/slices/<id>.json`: each names its files and their
// hashes. Text no receipt names plays golden, however finished it looks.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { Chapter, Game, Piece, Scene } from '@luismlorenzana/uma-engine'
import type { Registers } from '@uma-platform/stand-in-story/tools'
import { readJson, type Homes } from './homes.ts'
import { farm } from './books/farm.ts'
import { cyberpunk } from './books/cyberpunk.ts'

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

/** The existing pieces supply references and metadata the book does not carry. */
export interface BookContext {
  homes: Homes
  registers?: Registers
  byId: ReadonlyMap<string, Piece>
  chapter: (id: string) => Chapter | undefined
  scene: (id: string) => Scene | undefined
  unread: (kind: string, count?: number) => void
}

export interface Unread { kind: string; count: number }
export type BookReader = (released: readonly Released[], context: BookContext) => Piece[]
export const BOOK_READERS: Partial<Record<Game, BookReader>> = { farm, cyberpunk }

const frequencyFile = /^(?:cyberpunk\/book\/)?stories\/frequency\/[^/]+\.json$/

/** Refuse earlier editions from the receipt metadata before opening any referenced text. */
function checkFrequencyReceipts(homes: Homes) {
  const slices = join(homes.story, 'books/cyberpunk/book/kit/slices')
  if (!existsSync(slices)) return
  for (const name of readdirSync(slices).filter((file) => file.endsWith('.json'))) {
    const receipt = readJson<Receipt>(join(slices, name))
    if (receipt.status === 'accepted' && receipt.pieces.some(({ path }) => !frequencyFile.test(path))) {
      throw new Error('Cyberpunk receipts must use the current stories/frequency edition')
    }
  }
}

export function authoredPieces(
  game: Game, homes: Homes, readers = BOOK_READERS,
  options: { pieces?: readonly Piece[]; registers?: Registers; unread?: Unread[] } = {},
): Piece[] {
  if (game === 'cyberpunk') checkFrequencyReceipts(homes)
  const released = releasedText(game, homes), read = readers[game]
  if (!released.length) return []
  // Never dropped quietly: accepted text that doesn't reach the game is a bug, and this is where it's found.
  if (!read) throw new Error(`${game}: ${released.length} accepted pieces, and tools/packs can't read this book's format yet. Add its reader to src/books.ts.`)
  const byId = new Map(options.pieces?.map((piece) => [piece.id, piece]))
  const countByKind = new Map<string, number>()
  const get = <K extends 'scene' | 'chapter'>(id: string, kind: K): Piece<K>['data'] | undefined => {
    const piece = byId.get(id)
    return piece?.kind === kind ? (piece as Piece<K>).data : undefined
  }
  const authored = read(released, {
    homes, byId, chapter: (id) => get(id, 'chapter'), scene: (id) => get(id, 'scene'),
    ...(options.registers && { registers: options.registers }),
    unread: (kind, count = 1) => { if (count) countByKind.set(kind, (countByKind.get(kind) ?? 0) + count) },
  })
  options.unread?.push(...[...countByKind].sort(([a], [b]) => a.localeCompare(b)).map(([kind, count]) => ({ kind, count })))
  return authored
}
