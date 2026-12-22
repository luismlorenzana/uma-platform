import type { Game, Source } from './ids.js'

/** Music and place sounds go on until something else plays. An effect or an interface sound plays once. */
export const SOUND_KINDS = ['music', 'place', 'effect', 'ui'] as const
export type SoundKind = (typeof SOUND_KINDS)[number]
/** Ask for a moment, never a file: `music/title`, `music/tender`, `place/rain`, `effect/hit-heavy`, `ui/choose`. */
export type SoundSlot = `${SoundKind}/${string}`
export const isSoundSlot = (value: unknown): value is SoundSlot => typeof value === 'string' && /^(?:music|place|effect|ui)\/[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(value)

export interface SoundFile { path: string; sha256: string; bytes: number; seconds: number; /** 0 to 1, to even out loud and quiet files. */ gain?: number
  /** Beats a minute, so the layers of a piece join and leave on the beat. */ bpm?: number
  /** Music that ends instead of going round, such as a fight won. */ once?: true }
/**
 * One layer's sounds, published beside a pack as its `sound` part. Music in layers has a file each, all the same length:
 * `music/fight.drums`, `music/fight.tune`.
 */
export interface SoundIndex { schema: 1; game: Game; source: Source; release: string; files: Record<SoundSlot, SoundFile> }

/** The slots that could answer, nearest first: `music/tender-night` falls back to `music/tender`. */
export function nearestSound(slot: SoundSlot): SoundSlot[] {
  const found: SoundSlot[] = [slot]
  for (let s: string = slot; s.includes('-');) { s = s.slice(0, s.lastIndexOf('-')); found.push(s as SoundSlot) }
  return found
}
