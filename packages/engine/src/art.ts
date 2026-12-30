import type { Game, Source } from './ids.js'

/** Faces a line or a card can ask for. A picture in any other mood falls back to neutral. */
export const MOODS = ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'worried', 'determined',
  'pouting', 'shy', 'tender', 'flustered', 'loving', 'tearful-joy', 'sleepy', 'relieved'] as const
export type Mood = (typeof MOODS)[number]

/** The outfit slots every game shares, in the art team's order. Each game's own outfit fills the slot. */
export const DATE_LOOKS = ['pajama', 'swimsuit', 'work', 'day-out', 'night-out'] as const
export type DateLook = typeof DATE_LOOKS[number]

export const LOOKS = ['spring', 'summer', 'fall', 'winter', 'pajamas', 'swimwear', 'workwear', 'outing', 'day-out', 'night-out', 'combat',
  'awakened', 'wedding', 'pilot'] as const
export type Look = (typeof LOOKS)[number]
/** Her base outfit, and the one any missing look falls back to. */
export const BASE_LOOK: Look = 'spring'

export const ART_KINDS = ['portrait', 'expression', 'splash', 'place', 'map', 'sprite', 'battle', 'foe', 'icon', 'fx'] as const
export type ArtKind = (typeof ART_KINDS)[number]

/**
 * What a screen asks for. `subject` is an id: a cast member, a place, a foe slot, an item.
 * `look` is a {@link Look} for a person, a time or weather for a place (`night`, `rain`), a pose for a battler (`hit`),
 * and a scene's name for a splash (`date-1`).
 */
export interface ArtSlot { kind: ArtKind; subject: string; look?: string; mood?: Mood }

/** The frame each kind is laid out in, in design pixels. A picture may be larger, never another shape. */
export const ART_FRAMES: Record<ArtKind, { width: number; height: number }> = {
  /** Head to thigh, for dialogue and her page. */
  portrait: { width: 525, height: 700 },
  /** Her face, square, for lists, logs and battle bars. */
  expression: { width: 192, height: 192 },
  splash: { width: 1672, height: 941 },
  place: { width: 1672, height: 941 },
  map: { width: 1672, height: 941 },
  /** One frame of a walking sheet: the sprite format's 64-unit cell. */
  sprite: { width: 256, height: 256 },
  battle: { width: 512, height: 768 },
  foe: { width: 512, height: 768 },
  icon: { width: 96, height: 96 },
  fx: { width: 256, height: 256 },
}

/** A grid of frames in one picture: `rows` by name, each `frames` long. */
export interface Sheet { columns: number; rows: string[]; frames: number; fps: number }

/** An emote on a versioned, padded expression page. Coordinates exclude the guard pixels. */
export interface FaceTile { version: 1; x: number; y: number; size: number }
/** An approved square in the original outfit. Its position is normalized to the delivered 3:4 portrait. */
export interface ProfileFrame { x: number; y: number; size: number }
export interface Art {
  /** Complete square in a dialogue profile. Never paint it over a full-body face without a registered fit. */
  emote?: Art
  tile?: FaceTile
  profile?: ProfileFrame
  url: string
  source: Source
  width: number
  height: number
  /** Where her face or the point of interest is, 0 to 1 across and down. */
  focus?: readonly [number, number]
  sheet?: Sheet
  /** A figure on nothing. Without it, the picture has a painted background and its edges are softened. */
  cutout?: true
  /** The slot that answered: the one asked for, or a nearer one. */
  key: string
  /** Read through the signed-in API, so an `<img>` can't open `url` itself. The engine's art component does. */
  signed?: boolean
  /** The same picture for a list or a small card, so a page of faces doesn't load two hundred full ones. */
  small?: { url: string; width: number; height: number }
  /**
   * Nothing's approved yet for a moment that's never drawn as a stand-in ({@link isKeyArt}). Show what's behind it: the
   * art component draws nothing.
   */
  hold?: true
}

/** One layer's pictures, by {@link artKey}. Published beside a story pack as its `art` part. */
export interface ArtIndex {
  schema: 1
  game: Game
  source: Source
  release: string
  files: Record<string, ArtFile>
}
export interface ArtFile {
  tile?: FaceTile
  profile?: ProfileFrame
  path: string; sha256: string; bytes: number; width: number; height: number; focus?: readonly [number, number]; sheet?: Sheet; cutout?: true
  small?: { path: string; sha256: string; bytes: number; width: number; height: number }
  /** The approved picture in the art library this was made from, by its hash. */
  from?: string
}

const KEY_MOMENT = /^(?:opening-\d+|true-love|wedding|ending)(?:\/|$)/
/** The title, her opening, her promise, her ending and any wedding. They're shown in approved art, or not at all. */
export const isKeyArt = ({ kind, subject, look = '' }: ArtSlot): boolean => /^wedding(?:\/|$)/.test(look) || (kind === 'splash' && (subject === 'title' || KEY_MOMENT.test(look)))

/** A slot as a key: `portrait/<subject>/<look>/<mood>`, with `-` where the slot says nothing. */
export const artKey = (slot: ArtSlot): string => [slot.kind, slot.subject, slot.look ?? '-', slot.mood ?? '-'].join('/')

/** Finds a picture for a key, or says it has none. A layer is an index, or a generator that draws what it's asked for. */
export interface ArtLayer { source: Source; find(key: string, slot: ArtSlot): Omit<Art, 'key' | 'source'> | undefined }

/** Ask for a slot, get the best picture there is. Never throws, never returns nothing. */
export interface ArtResolver {
  resolve(slot: ArtSlot): Art
  /** Every stand-in served so far, most wanted first: the art queue. */
  wanted(): { key: string; count: number }[]
}
