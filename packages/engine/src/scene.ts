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
  /**
   * A line for the journal, once the scene ends, and one thread home: what's next, in the story's own words. The last one
   * reached is the one that's written.
   */
  | { note: string; thread?: string }
  /**
   * The night closes at the threshold. It fades here, and nothing after it is ever shown: only what the scene gives. The
   * morning is a scene of its own.
   */
  | { door: true }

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
  /** A short talk that waits until it's wanted. It opens once everything in `after` is done, in the menu and at a place. */
  opens?: { after: PieceId[]; at?: PlaceId }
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
  /** How she'd say it: which telling of a borrowed road is hers. */
  temper?: string
}
/** Five who belong together, the one who leads first. */
export interface Party {
  number: number
  members: HeroineId[]
  name?: string
  /** The other party of its pair. */
  sister?: number
  /** The two of them, 1 to 20. */
  pair?: number
  /** When they join the story, 1 to 4. */
  wave?: number
  /** Where they're from: `place/<id>`. */
  home?: PlaceId
  /** The foe with a name who's theirs. */
  foe?: FoeSlot
}

/** What a part of a chapter is for. A quiet chapter is one `scene`. */
export type ChapterPart = 'hook' | 'road' | 'choice' | 'fight' | 'camp' | 'end' | 'scene'
/**
 * A chapter of the game's story. It opens once everything in `after` is done: chapters, or a scene of somebody's own road.
 * Its last step ends it.
 */
export interface Chapter {
  title: string
  /** 0 is before the first act, and 5 is the ending. */
  act: 0 | 1 | 2 | 3 | 4 | 5
  steps: { kind: ChapterPart; scene: PieceId }[]
  after: PieceId[]
  /** Who's in it, the one who leads first. */
  cast: HeroineId[]
  foes: FoeSlot[]
  /** What the journal says when it's over, and one thread home. */
  journal: string
  thread: string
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
  /** Fits any day and any place. Every Heroine has at least one. */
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

export const COURTSHIP_ELIGIBILITY = 'eligibility/stand-in'

/** Reviewed identities and the shared scenes available while review is pending. */
export interface CourtshipEligibility { approved: HeroineId[]; shared: string[] }

export const requiresCourtship = (name: string): boolean =>
  /^(?:courtship$|true-love$|ending$|after(?:\/|$)|date\/|[a-z-]+\/(?:dating|true-love)(?:\/|$))/.test(name)

export const eligibleRewards = (earned: readonly Earned[]): Earned[] => earned.filter((e) => e !== 'ending' && !/^(?:tier|perk)\/(?:dating|true-love)$/.test(e))

export const canBorrow = (policy: CourtshipEligibility, heroine: HeroineId, name: string): boolean =>
  policy.approved.includes(heroine) || policy.shared.some((scene) => scene === name || (scene.endsWith('/*') && name.startsWith(scene.slice(0, -1))))

/** The pieces a complete road has. A checker counts these; a stand-in covers them all. */
export const ROAD = ['opening-1', 'opening-2', 'gathering', 'met', 'friend-1', 'friend-2', 'friend-3', 'trusted', 'courtship',
  'true-love', 'birthday', 'ending'] as const
/** The scene whose end earns each tier. */
export const TIER_SCENE = { met: 'met', friend: 'friend-1', trusted: 'trusted', dating: 'courtship', 'true-love': 'true-love' } as const satisfies Record<Tier, string>

/** What the scene is about, filled in by the screen that opens it. */
export interface SceneContext { heroine?: HeroineId; season?: string; place?: PlaceId }
