import type { Game, HeroineId, PieceId, Source } from './ids.js'
import type { Chapter, CourtshipEligibility, DateCard, Foe, Line, Party, Person, Place, Scene } from './scene.js'

/** Points at one immutable release, by name and by the hash of its manifest. A save keeps these, never content. */
export interface PackRef { release: string; sha256: string }

export interface PackPart { path: string; sha256: string; bytes: number; pieces: number }

/** One layer of one game's content. The two layers are two packs. */
export interface Pack {
  schema: 1
  game: Game
  source: Source
  release: string
  previous?: PackRef
  /**
   * By name. A part holds every piece whose id starts with its name, and the longest name wins: `heroine/<id>` holds her
   * whole road, `person` holds everyone's names. `art` holds the layer's {@link ArtIndex} instead of pieces.
   */
  parts: Record<string, PackPart>
}

/** The kinds of piece and what each holds. A track adds its own by declaring this interface again. */
export interface PieceKinds {
  scene: Scene
  line: Line
  person: Person
  place: Place
  foe: Foe
  date: DateCard
  eligibility: CourtshipEligibility
  party: Party
  /** Whose own stories this pack can start with: `release/parties`. */
  release: { parties: number[] }
  chapter: Chapter
}
export type PieceKind = keyof PieceKinds & string

export interface Piece<K extends PieceKind = PieceKind> {
  id: PieceId
  kind: K
  source: Source
  heroine?: HeroineId
  data: PieceKinds[K]
}

/** A part's file. */
export interface PartFile { schema: 1; pieces: Piece[] }

/** The part a piece lives in, or undefined when this pack has nowhere for it. */
export function partOf(id: PieceId, parts: Readonly<Record<string, unknown>>): string | undefined {
  for (let name = id; ; name = name.slice(0, name.lastIndexOf('/'))) {
    if (Object.hasOwn(parts, name)) return name
    if (!name.includes('/')) return undefined
  }
}

/** Which releases a save plays on. The authored one is missing until something is written. */
export interface PackPins { standIn: PackRef; authored?: PackRef }
