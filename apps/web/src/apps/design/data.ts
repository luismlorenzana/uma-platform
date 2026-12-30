// Uma Design's bundle, as tools/design/bundle.mjs builds it and /api/design/bundle serves it, and the small rules the page
// draws it by. The bundle holds the games' own words (their reviews, their packets, the research), so it lives only in the
// app's bucket and on this signed-in page, never in this repo.
import { request } from '../../api/client'

export type PillarId = 'bonds' | 'place' | 'fight' | 'bigger'
export type GameId = 'farm' | 'quest' | 'cyberpunk'
export type Depth = 'deep' | 'precise' | 'thin'

export interface Packet {
  readonly repo: string
  readonly number: number
  readonly title: string
  readonly state: 'open' | 'closed'
  readonly url: string
  readonly closedAt: string | null
  readonly pillars: readonly PillarId[]
}
/** One game's pillar: the review's words (Markdown, links made absolute) and the packets filed under it. */
export interface Cell {
  readonly canon: string | null
  readonly docs: string
  readonly depth: Depth | null
  readonly plays: string
  readonly gaps: string
  readonly ranked: readonly string[]
  readonly alike: string | null
  readonly packets: readonly number[]
}
export interface Game {
  readonly id: GameId
  readonly title: string
  readonly repo: string
  readonly review: { readonly title: string; readonly url: string; readonly date: string | null } | null
  readonly cells: Readonly<Record<PillarId, Cell>>
  readonly packets: readonly Packet[]
}
export interface Seen { readonly name: string; readonly url: string }
export interface ShelfEntry { readonly name: string; readonly what: string; readonly seenIn: readonly Seen[] }
export type PatternGroup = 'upkeep' | 'gathering' | 'crosslink'
export interface Shelf {
  readonly source: { readonly title: string; readonly url: string; readonly status: string }
  readonly short: readonly string[]
  readonly patterns: readonly (ShelfEntry & { readonly group: PatternGroup })[]
  readonly pitfalls: readonly ShelfEntry[]
  readonly rules: readonly string[]
  readonly loops: { readonly games: Partial<Record<GameId, string>>; readonly rows: readonly { readonly aspect: string; readonly games: Partial<Record<GameId, string>> }[] }
  readonly shared: readonly { readonly name: string; readonly what: string }[]
}
/** One chart, as a game's `pnpm design:export` or Life's simulator gives it; `spec.url` links the page its numbers come from. */
export interface Chart {
  readonly id: string
  readonly pillar: PillarId
  readonly title: string
  readonly kind: 'bar' | 'line'
  readonly spec: { readonly path: string; readonly label: string; readonly url: string }
  readonly x: { readonly label: string; readonly values: readonly (string | number)[] }
  readonly y: { readonly label: string; readonly unit?: string }
  readonly series: readonly { readonly id: string; readonly label: string; readonly values: readonly (number | null)[] }[]
  readonly facet?: boolean
  readonly note?: string
  /** The game whose export it comes from; none for Life's charts, whose series are the games. */
  readonly game?: GameId
}
export interface GameMechanics {
  readonly id: GameId
  readonly export: {
    readonly builtAt: string | null
    readonly from: { readonly branch: string | null } | null
    readonly charts: readonly Chart[]
    readonly stores: unknown
  } | null
  /** Whether Life plays the shared table for it (null: Life's simulator wasn't run). */
  readonly lifeShared: boolean | null
}
export interface Mechanics {
  readonly games: readonly GameMechanics[]
  readonly life: { readonly days: number; readonly runs: number; readonly charts: readonly Chart[] } | null
}
/** An atlas route (docs/atlas/routes.json): what a player goes to and does, and what it's for. */
export interface ScreenRoute { readonly id: string; readonly area: string; readonly name: string; readonly should: string; readonly pillar: PillarId | null }
export interface Shot { readonly file: string; readonly minute: number | null; readonly did: boolean; readonly kept: boolean | null
  /** More pictures of the same route the run kept: each turn of a fight, how it ended. */
  readonly extras?: readonly { readonly file: string; readonly label: string }[] }
/** One game's recorded playthrough: when it ran, and a picture for each route it reached. */
export interface GameScreens { readonly id: GameId; readonly at: string | null; readonly routes: Readonly<Record<string, Shot>> }
export interface Screens { readonly areas: Readonly<Record<string, string>>; readonly routes: readonly ScreenRoute[]; readonly games: readonly GameScreens[] }
/** Where a screen is served, owner only. */
export const screenUrl = (game: GameId, file: string): string => `/api/design/screens/${game}/${file}`

export interface DesignBundle {
  readonly schema: 1
  readonly builtAt: string
  readonly milestone: string | null
  readonly pillars: readonly { readonly id: PillarId; readonly title: string }[]
  readonly games: readonly Game[]
  readonly shared: readonly Packet[]
  readonly shelf: Shelf | null
  /** Each game's mechanics as charts (#473); absent from a bundle built before them. */
  readonly mechanics?: Mechanics | null
  /** The games' screens by route (#474); absent from a bundle built before them. */
  readonly screens?: Screens | null
}

export const loadBundle = (): Promise<DesignBundle> => request<DesignBundle>('/api/design/bundle')

/** What the matrix is coloured by: how deep each pillar's docs go, or how many of its packets are done. */
export type Lens = 'depth' | 'progress'

/** Each lens's steps on the ramp (colour.ts), least first, with the words the legend and the cells show. */
export const LENS_STEPS: Readonly<Record<Lens, readonly { readonly step: number; readonly label: string }[]>> = {
  depth: [{ step: 1, label: 'Thin' }, { step: 2, label: 'Precise' }, { step: 3, label: 'Deep' }],
  progress: [{ step: 0, label: 'None done' }, { step: 1, label: 'Under half' }, { step: 2, label: 'Half or more' }, { step: 3, label: 'All done' }],
}
export const LENS_WORDS: Readonly<Record<Lens, { readonly label: string; readonly none: string }>> = {
  depth: { label: 'Docs depth', none: 'Not rated' },
  progress: { label: 'Packets done', none: 'No packets' },
}
const DEPTH_STEP: Readonly<Record<Depth, number>> = { thin: 1, precise: 2, deep: 3 }
export const DEPTH_WORD: Readonly<Record<Depth, string>> = { thin: 'Thin', precise: 'Precise', deep: 'Deep' }

/** A cell's packets, done and in all. */
export function progress(game: Game, cell: Cell): { done: number; total: number; packets: Packet[] } {
  const packets = cell.packets.map((n) => game.packets.find((p) => p.number === n)).filter((p): p is Packet => p !== undefined)
  return { done: packets.filter((p) => p.state === 'closed').length, total: packets.length, packets }
}

/** The step a share of packets done takes: none, under half, half or more, all; null when there are none. */
export function progressStep(done: number, total: number): number | null {
  if (total === 0) return null
  if (done === 0) return 0
  if (done === total) return 3
  return done * 2 < total ? 1 : 2
}

/** The ramp step a cell is coloured with under a lens, or null for a cell the lens has nothing to say about. */
export function cellStep(game: Game, cell: Cell, lens: Lens): number | null {
  if (lens === 'depth') return cell.depth ? DEPTH_STEP[cell.depth] : null
  const { done, total } = progress(game, cell)
  return progressStep(done, total)
}

/** Packets filed under no pillar: the reviews, the exports and the like. */
export const unplaced = (packets: readonly Packet[]): Packet[] => packets.filter((p) => p.pillars.length === 0)

/** Markdown taken out of a review's words, for the places a link can't go (inside a cell's button). */
export const plainText = (text: string): string => text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim()

/** The address of a cell's details: /design?cell=farm.bonds. */
export const cellKey = (game: GameId, pillar: PillarId): string => `${game}.${pillar}`
export function parseCellKey(key: string | null, bundle: DesignBundle): { game: Game; pillar: PillarId } | null {
  const [gameId, pillarId] = (key ?? '').split('.')
  const game = bundle.games.find((g) => g.id === gameId), pillar = bundle.pillars.find((p) => p.id === pillarId)
  return game && pillar ? { game, pillar: pillar.id } : null
}

/** A Life chart with only one game's series: how the bond half plays for that game alone. */
export const onlyGame = (chart: Chart, game: GameId): Chart => ({ ...chart, series: chart.series.filter((s) => s.id === game) })
/** Charts that more than one game exports under the same id: the ones to set side by side. */
export function sharedIds(mechanics: Mechanics): string[] {
  const count = new Map<string, number>()
  for (const g of mechanics.games) for (const c of g.export?.charts ?? []) count.set(c.id, (count.get(c.id) ?? 0) + 1)
  return [...count].filter(([, n]) => n > 1).map(([id]) => id).sort()
}
