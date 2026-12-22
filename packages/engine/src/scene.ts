import type { ArtSlot, Look, Mood } from './art.js'
import type { CastId, FoeSlot, HeroineId, PieceId, PlaceId } from './ids.js'
import type { SoundSlot } from './sound.js'

/** Where someone stands in the frame. `away` leaves it. */
export type Spot = 'left' | 'center' | 'right' | 'away'

/** What a scene gives when it ends: a tier, a perk line, her ending, or a fact other scenes can ask about. */
export type Earned = `tier/${Tier}` | `perk/${(typeof PERKS)[PerkName]}` | 'ending' | `fact/${string}`

export type Step =
  /** `say` is a cast id, or `her` for the scene's Heroine. */
  | { say: CastId | 'her'; line: string; mood?: Mood; thought?: true }
  | { narrate: string }
  /** The player answers. `choice` names it, so a later `when` can ask. */
  | { choice: string; prompt?: string; options: Option[] }
  /**
   * `when` is a choice in this scene, `<piece id>#<choice>` in one already played, `fact/<id>`, or `tier/<tier>`: whether
   * the scene's Heroine is that close to you, or closer.
   */
  | { when: string; is?: string; then: Step[]; else?: Step[] }
  /** A full picture over the place, until the next `show` or `place`. Null takes it down. */
  | { show: ArtSlot | null }
  | { move: CastId | 'her'; to: Spot; look?: Look }
  /** The scene goes on somewhere else. */
  | { place: PlaceId; time?: string }
  /** Music and place sounds go on until the next one; `quiet` stops them. An effect plays once, with the next line. */
  | { sound: SoundSlot | 'quiet' }
  /** Hands over to the game's battle and waits for its report. */
  | { battle: string; won?: Step[]; lost?: Step[] }
  /** Counted when the scene ends, and only if this step was reached. */
  | { earn: Earned }

export interface Option { id: string; label: string; then?: Step[]; tone?: 'warm' | 'steady' | 'wry' }

export interface Scene {
  /** A short title for the Journal. */
  title: string
  place: PlaceId | 'here'
  /** Day by default. Any `look` the game's places have. */
  time?: string
  cast: CastId[]
  /** What she wears, when the scene decides. Otherwise the game's season does. */
  look?: Look
  steps: Step[]
}

/** One line in her voice: a perk, a greeting, a battle cry. */
export interface Line { say: CastId | 'her'; line: string; mood?: Mood }

/** Names live here and nowhere else in a game. */
export interface Person {
  name: string
  /** What she's called in passing, when it isn't her name. */
  short?: string
  /** Her work, for `{work}` and her page, with its article: `the tram depot`. */
  work?: string
  home?: PlaceId
  /** Her party's number. Someone with one is a Heroine, and can be met. */
  party?: number
  /** A CSS colour: her name plate and her stand-in pictures. */
  colour?: string
}
export interface Place { name: string; area?: PlaceId; text?: string }
export interface Foe { slot: FoeSlot; name: string; title?: string; text?: string }

/**
 * A date's card: what the calendar offers. Its scenes are pieces of their own beside it: `date/<n>/invite`, `/night`,
 * `/morning` and `/not-tonight`.
 */
export interface DateCard {
  title: string
  place: PlaceId | 'here'
  /** Fits any day and any place. Every Heroine has at least one (UC57). */
  anyDay?: true
  seasons?: number[]
  /** A date at her work. */
  work?: true
}

export const TIERS = ['met', 'friend', 'trusted', 'dating', 'true-love'] as const
export type Tier = (typeof TIERS)[number]
/** The four perks and the tier that earns each. */
export const PERKS = { friend: 'friend', trusted: 'trusted', dating: 'dating', trueLove: 'true-love' } as const satisfies Record<string, Tier>
export type PerkName = keyof typeof PERKS
/** Her line for a perk: `heroine/<id>/perk/true-love`. Named by the tier that earns it, since an id has no capitals. */
export const perkPiece = (heroine: HeroineId, perk: PerkName): PieceId => `heroine/${heroine}/perk/${PERKS[perk]}`

/**
 * Who the borrowed road isn't for, and the few pieces of it they still get. Without this piece in a pack, nobody borrows.
 * `serves` names a piece, or a folder of them: `battle/*`. The tracks that write and read it add `hold` to `PieceKinds`.
 *
 * `heroines` are friends and never more (UC68). `cleared` are the ones somebody has checked and passed as adults, in their source
 * and in how they're drawn. Only they can be courted: anyone `cleared` doesn't name is held, so a Heroine nobody has looked at yet
 * is safe, and so is a pack from before there was such a list. Being in `heroines` wins over being in `cleared`.
 */
export interface Hold { heroines: HeroineId[]; cleared: HeroineId[]; serves: string[]; why?: string }
/** She's a friend and never more. */
export const isFriendOnly = (hold: Hold, heroine: HeroineId): boolean => hold.heroines.includes(heroine) || !hold.cleared.includes(heroine)
/** A piece of a road that's courting or past it. A Heroine who's a friend and never more has none, whoever wrote it (UC68). */
export const isRomance = (name: string): boolean => /^(?:courtship$|true-love$|date\/|[a-z-]+\/(?:dating|true-love)(?:\/|$))/.test(name)
/** What a scene may give a friend. */
export const asFriends = (earned: readonly Earned[]): Earned[] => earned.filter((e) => !/^(?:tier|perk)\/(?:dating|true-love)$/.test(e))
export const isHeld = (hold: Hold, heroine: HeroineId, name: string): boolean =>
  isFriendOnly(hold, heroine) && !hold.serves.some((s) => s === name || (s.endsWith('/*') && name.startsWith(s.slice(0, -1))))

/** The pieces a complete road has. A checker counts these; a stand-in covers them all. */
export const ROAD = ['opening-1', 'opening-2', 'gathering', 'met', 'friend-1', 'friend-2', 'friend-3', 'trusted', 'courtship',
  'true-love', 'birthday', 'ending'] as const
/** The scene whose end earns each tier. */
export const TIER_SCENE = { met: 'met', friend: 'friend-1', trusted: 'trusted', dating: 'courtship', 'true-love': 'true-love' } as const satisfies Record<Tier, string>

/** What the scene is about, filled in by the screen that opens it. */
export interface SceneContext { heroine?: HeroineId; season?: string; place?: PlaceId }
