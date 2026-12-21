// The shapes in docs/ecosystem/contracts.md, version 0, copied until @luismlorenzana/uma-engine ships them.
// Swap this file for the import then. What this package needed beyond version 0 is marked "asked".

export type Game = 'farm' | 'quest' | 'cyberpunk'
export const GAMES: readonly Game[] = ['farm', 'quest', 'cyberpunk']
export type HeroineId = string
export type PlaceId = string
export type Source = 'stand-in' | 'authored'

export const MOODS = ['neutral', 'happy', 'laugh', 'tease', 'shy', 'soft', 'sad', 'angry', 'surprised', 'determined', 'tired'] as const
export type Mood = (typeof MOODS)[number]

export interface ArtSlot {
  kind: 'portrait' | 'expression' | 'splash' | 'place' | 'map' | 'sprite' | 'battle' | 'foe' | 'icon' | 'fx'
  subject: string
  look?: string
  mood?: Mood
}

export interface Option { id: string; label: string; then?: Step[] }

export type Step =
  | { say: string; line: string; mood?: Mood }
  | { narrate: string }
  | { choice: string; options: Option[] }
  | { when: string; is: string; then: Step[]; else?: Step[] }
  | { show: ArtSlot }
  | { move: string; to: string }
  | { battle: string }
  | { earn: string }

/** `title` is asked: the Journal and the chapter list need a name to show. */
export interface Scene { id: string; title?: string; place: PlaceId | 'here'; cast: string[]; steps: Step[] }

export interface Piece<T> { id: string; source: Source; heroine?: HeroineId; data: T }

export interface PackPart { path: string; sha256: string; bytes: number }
export interface Pack { schema: 1; game: Game; release: string; previous?: string; parts: Record<string, PackPart> }

/** Asked: the people and places a stand-in names, so a screen can label a speaker. */
export interface Guide {
  cast: { id: string; name: string; who: string }[]
  places: { id: string; name: string }[]
  /** What each token means, and what it says when a Heroine's data has nothing for it. */
  tokens: Record<string, { means: string; fallback: string }>
}

/** Asked: Heroines a road isn't served to, and the pieces they still get. See README, "Who gets the road". */
export interface Hold { heroines: HeroineId[]; serves: string[]; why: string }
