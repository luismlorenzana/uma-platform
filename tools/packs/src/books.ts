// The books' accepted text. A book says what's released with its receipts, `kit/slices/<id>.json`: each names its files and their
// hashes. Text no receipt names plays golden, however finished it looks.
import { createHash } from 'node:crypto'
import { existsSync, realpathSync, readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { Chapter, Game, Piece, Scene } from '@luismlorenzana/uma-engine'
import type { Registers } from '@uma-platform/stand-in-story/tools'
import { readJson, type Homes } from './homes.ts'
import { farm } from './books/farm.ts'
import { quest } from './books/quest.ts'
import { cyberpunk } from './books/cyberpunk.ts'
import { reviewedRoad } from './relationships.ts'

const relationshipFile = /^(?:[a-z]+\/book\/)?text\/relationships\/[a-z0-9-]+\.json$/

export interface Released { id: string; path: string; text: string }
export interface CheckedFile extends Released { physical: string; sha256: string; selector?: string }

export const cleanAddress = (path: string) => !isAbsolute(path) && !path.includes('\\') &&
  path.split('/').every(part => /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(part) && !/private|owner-only|handoff/i.test(part))

function verifiedPath(folder: string, path: string): string | undefined {
  if (!cleanAddress(path)) return undefined
  const book = realpathSync(folder)
  const file = resolve(book, path)
  const rel = relative(book, file)
  if (rel.startsWith('..' + sep) || isAbsolute(rel) || !existsSync(file))
    return undefined
  if (realpathSync(file) !== file) throw Error('Redirected source')
  return file
}

interface Receipt { status: string; review?: { decision?: string; path?: string }; pieces: { id: string; path: string; sha256: string; selector?: string }[] }

/** Every accepted piece, as it was when it was accepted. One that's changed since isn't accepted any more. */
export function releasedText(game: Game, homes: Homes, checkAddress?: (path: string) => void): CheckedFile[] {
  const root = join(homes.story, 'books'), folder = join(root, game, 'book'), slices = join(folder, 'kit/slices')
  if (!existsSync(slices)) return []
  if (realpathSync(slices) !== resolve(realpathSync(root), game, 'book', 'kit/slices')) throw Error('Redirected receipts')
  const out = new Map<string, CheckedFile>()
  for (const file of readdirSync(slices).filter((name) => name.endsWith('.json')).sort()) {
    const receipt = verifiedPath(slices, file)
    if (!receipt) throw Error('Invalid receipt address')
    const { status, pieces, review } = readJson<Receipt>(receipt)
    if (status === 'accepted') for (const { id, path, sha256, selector } of pieces) {
      if (selector !== undefined && (typeof selector !== 'string' || !selector.startsWith('/') || selector.length < 2))
        throw Error('Invalid field receipt')
      if (relationshipFile.test(path) && (review?.decision !== 'accepted' || !review.path || !cleanAddress(review.path) ||
        !(verifiedPath(folder, review.path) ?? verifiedPath(homes.story, review.path)))) {
        throw Error('Missing independent relationship approval')
      }
      checkAddress?.(path)
      // A receipt's paths are the book's, or the books folder's.
      const at = verifiedPath(folder, path) ?? (path.startsWith(game + '/book/') || path.startsWith('shared/') ? verifiedPath(root, path) : undefined)
      if (!at) throw new Error(`${game}: ${file} accepts ${id}, and its file isn't there`)
      const bytes = readFileSync(at)
      if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error(`${game}: ${id} has changed since ${file} accepted it`)
      const physical = relative(realpathSync(root), at).split(sep).join('/')
      const prior = out.get(id)
      if (prior && (prior.physical !== physical || prior.sha256 !== sha256 || prior.selector !== selector)) throw Error('Ambiguous accepted piece')
      out.set(id, { id, path, physical, sha256, ...(selector && { selector }), text: bytes.toString('utf8') })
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
export const BOOK_READERS: Partial<Record<Game, BookReader>> = { farm, quest, cyberpunk }

const frequencyFile = /^(?:cyberpunk\/book\/)?stories\/frequency\/[^/]+\.json$/

export function authoredPieces(
  game: Game, homes: Homes, readers = BOOK_READERS,
  options: { pieces?: readonly Piece[]; registers?: Registers; unread?: Unread[] } = {},
): Piece[] {
  const released = releasedText(game, homes, game === 'cyberpunk' ? (path) => {
    if (!frequencyFile.test(path) && !relationshipFile.test(path)) throw new Error('Cyberpunk receipts must use the current stories/frequency edition')
  } : undefined)
  const read = readers[game]
  if (!released.length) return []
  if (released.some(file => file.selector)) throw Error('Field approvals require a bound selector, not a whole-book reader')
  // Never dropped quietly: accepted text that doesn't reach the game is a bug, and this is where it's found.
  if (!read) throw new Error(`${game}: ${released.length} accepted pieces, and tools/packs can't read this book's format yet. Add its reader to src/books.ts.`)
  const byId = new Map(options.pieces?.map((piece) => [piece.id, piece]))
  const countByKind = new Map<string, number>()
  const get = <K extends 'scene' | 'chapter'>(id: string, kind: K): Piece<K>['data'] | undefined => {
    const piece = byId.get(id)
    return piece?.kind === kind ? (piece as Piece<K>).data : undefined
  }
  const relationships = released.filter(file => relationshipFile.test(file.path))
  const other = released.filter(file => !relationshipFile.test(file.path))
  const authored = !other.length ? [] : read(other, {
    homes, byId, chapter: (id) => get(id, 'chapter'), scene: (id) => get(id, 'scene'),
    ...(options.registers && { registers: options.registers }),
    unread: (kind, count = 1) => { if (count) countByKind.set(kind, (countByKind.get(kind) ?? 0) + count) },
  })
  if (relationships.length) {
    const cast = new Map(options.registers?.people.map(p => [p.id, p.party]))
    const used = new Set(authored.map(piece => piece.id))
    for (const file of relationships) for (const piece of reviewedRoad(file, game, cast)) {
      if (used.has(piece.id)) throw Error('Overlapping personal editions')
      used.add(piece.id)
      authored.push(piece)
    }
  }
  options.unread?.push(...[...countByKind].sort(([a], [b]) => a.localeCompare(b)).map(([kind, count]) => ({ kind, count })))
  return authored
}
