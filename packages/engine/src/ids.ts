/** The three games, and the ids they share. An id never changes meaning and never holds a name. */
export const GAMES = ['farm', 'quest', 'cyberpunk'] as const
export type Game = (typeof GAMES)[number]

/** Her stable actor id from the roster: the same in every game. */
export type HeroineId = string
/** Anyone who can speak or stand in a scene: a Heroine, or a townsperson with an id of her own. */
export type CastId = string
export type PlaceId = string
/** One of the canon's 90 slots, such as `arclight.outer.queen`. */
export type FoeSlot = string
/** A path: `heroine/<id>/friend-1`, `foe/<slot>`, `person/<cast id>`. The same id in both layers is the same piece. */
export type PieceId = string

/** Who made a piece of story or art. */
export type Source = 'stand-in' | 'authored'
export const SOURCES = ['stand-in', 'authored'] as const

const ID = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/
/** Lowercase letters and digits, joined by a dot, a dash or an underscore. */
export const isId = (value: unknown): value is string => typeof value === 'string' && value.length <= 96 && ID.test(value)
export const isPieceId = (value: unknown): value is PieceId => typeof value === 'string' && value.length <= 200 && value.split('/').every(isId)
export const isGame = (value: unknown): value is Game => (GAMES as readonly unknown[]).includes(value)

/** Where a Heroine's own pieces live: `heroineId/friend-1` under `heroine/`. */
export const heroinePiece = (heroine: HeroineId, name: string): PieceId => `heroine/${heroine}/${name}`
export const personPiece = (person: CastId): PieceId => `person/${person}`
export const placePiece = (place: PlaceId): PieceId => `place/${place}`
/** The road every Heroine can borrow from while her own isn't written: `heroine/anyone/met`. Never her authored one. */
export const ANYONE: HeroineId = 'anyone'
/** The same road in another temperament, for whoever has it: `heroine/anyone-gentle/met`. It borrows {@link ANYONE}'s where it has none. */
export const anyoneIn = (temper: string): HeroineId => `${ANYONE}-${temper}`
export const isAnyone = (heroine: HeroineId): boolean => heroine === ANYONE || heroine.startsWith(`${ANYONE}-`)
/** The other four of whoever borrows a road: who speaks, and `{ally1}` in a line. */
export const ALLIES = ['ally1', 'ally2', 'ally3', 'ally4'] as const
export const RELEASE_PIECE: PieceId = 'release/parties'
export const partyPiece = (party: number): PieceId => `party/${party}`
export const foePiece = (slot: FoeSlot): PieceId => `foe/${slot}`
