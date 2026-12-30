// The slot names, the same as uma-engine's contracts (version 1). Copied, not imported: this package stands alone and
// loads on demand. `contracts.test.ts` keeps the two equal.
export const GAMES = ['farm', 'quest', 'cyberpunk'] as const
export type Game = (typeof GAMES)[number]
export const MOODS = ['neutral', 'happy', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'worried', 'determined',
  'pouting', 'shy', 'tender', 'flustered', 'loving', 'tearful-joy', 'sleepy', 'relieved'] as const
export type Mood = (typeof MOODS)[number]
export const LOOKS = ['spring', 'summer', 'fall', 'winter', 'pajamas', 'swimwear', 'workwear', 'outing', 'day-out', 'night-out', 'combat',
  'awakened', 'wedding', 'pilot'] as const
export type Look = (typeof LOOKS)[number]
export const ART_KINDS = ['portrait', 'expression', 'splash', 'place', 'map', 'sprite', 'battle', 'foe', 'icon', 'fx'] as const
export type ArtKind = (typeof ART_KINDS)[number]
export interface ArtSlot { kind: ArtKind; subject: string; look?: string; mood?: Mood }

/** The games' own names for a mood or an outfit, old and new, and the slot each one means. */
const MOOD_NAMES: Readonly<Record<string, Mood>> = {
  smile: 'happy', relieved: 'happy', stern: 'determined', focus: 'determined', shout: 'angry', hurt: 'sad', crying: 'sad', teasing: 'happy', smug: 'happy',
  embarrassed: 'flustered', startled: 'surprised', dreamy: 'loving', weary: 'sleepy', surprise: 'surprised',
}
const LOOK_NAMES: Readonly<Record<string, Look>> = {
  'farm-work': 'workwear', 'mechanic-work': 'workwear', 'work-outfit': 'workwear', 'garden-party': 'outing', biker: 'outing', 'night-ball': 'outing', kimono: 'outing', dinner: 'outing',
  swimsuit: 'swimwear', sleepwear: 'pajamas', 'pajamas-playful': 'pajamas', quarters: 'pajamas', 'wedding-night': 'wedding',
  'magical-transformation-var01': 'combat', 'magical-transformation-var02': 'awakened', 'magical-girl': 'combat', 'knight-armor': 'combat', 'knight-armor-arcane-wings': 'awakened',
  'body-armor': 'combat', 'armored-awakened': 'awakened', armor: 'combat', 'armor-helmet': 'combat', street: 'spring', 'ship-casual': 'summer', base: 'spring', default: 'spring',
}
export const moodOf = (name: string | undefined): Mood => (MOODS as readonly string[]).includes(name ?? '') ? name as Mood : MOOD_NAMES[name ?? ''] ?? 'neutral'
export const isLook = (name: string | undefined): boolean => (LOOKS as readonly string[]).includes(name ?? '') || (name ?? '') in LOOK_NAMES
export const lookOf = (name: string | undefined): Look => (LOOKS as readonly string[]).includes(name ?? '') ? name as Look : LOOK_NAMES[name ?? ''] ?? 'spring'

/** A steady number from an id: the same picture every time, on every device. */
export function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return h >>> 0
}
/** Steady choices from one id, one after another. */
export function chooser(text: string): { next(): number; pick<T>(from: readonly T[]): T } {
  let s = hash(text) || 1
  const next = (): number => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 }
  return { next, pick: (from) => from[Math.floor(next() * from.length)]! }
}
