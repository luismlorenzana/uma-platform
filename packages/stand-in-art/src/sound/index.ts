// Stand-in music and sounds. Ask for a moment by name, get a WAV the engine can play, made on the spot and the same every
// time. Everything here is plain arithmetic, so it can run in a worker: a long piece of music takes a moment to make.
import type { Game } from '../ids.js'
import { AIR_NAMES, EFFECT_NAMES, recipeOf, renderEffect, UI_NAMES } from './effects.js'
import { renderMusic, SAME, trackOf, TRACKS, trackSeconds } from './music.js'
import { RATE, wav, type Tape } from './synth.js'

export type SoundKind = 'music' | 'place' | 'effect' | 'ui'
export interface SoundSource { readonly slot: string; readonly kind: SoundKind; readonly name: string; readonly layer?: string }
/** `music/fight`, the RPGs' `music.fight` and `hit.weak`, or one layer: `music/fight.drums`. */
export function soundOf(slot: string): SoundSource {
  const m = /^(music|place|effect|ui)[/](.+)$/.exec(slot) ?? /^(music|place|ui)\.(.+)$/.exec(slot), kind = (m?.[1] ?? 'effect') as SoundKind, rest = m?.[2] ?? slot
  if (kind !== 'music') return { slot: `${kind}/${rest}`, kind, name: rest }
  const dot = rest.indexOf('.'), name = dot < 0 ? rest : rest.slice(0, dot)
  return { slot: `music/${rest}`, kind, name, ...(dot < 0 ? {} : { layer: rest.slice(dot + 1) }) }
}
/** The layers of a piece, in the order they join. They're the same length, so start them together and bring them in by volume. */
export const layersOf = (game: Game, music: string): string[] => { const { name } = soundOf(music.includes('/') || music.includes('.') ? music : `music/${music}`); return trackOf(game, name).layers.map((l) => `music/${name}.${l.name}`) }
/** How a piece counts, to bring a layer in on the beat. */
export const beatOf = (game: Game, music: string): { bpm: number; beats: number; bars: number; seconds: number; loop: boolean } => { const t = trackOf(game, soundOf(music.includes('/') || music.includes('.') ? music : `music/${music}`).name); return { bpm: t.bpm, beats: t.beats, bars: t.bars, seconds: trackSeconds(t), loop: t.loop } }

export interface MadeSound { /** One channel, at `rate` samples a second. */ samples: Float32Array<ArrayBuffer>; rate: number; seconds: number; loop: boolean }
export function standInSound(slot: string, game: Game): MadeSound {
  const s = soundOf(slot); let tape: Tape, loop: boolean
  if (s.kind === 'music') { const t = trackOf(game, s.name); tape = renderMusic(game, s.name, s.layer); loop = t.loop; tape.settle(s.layer ? 0.085 : 0.12) } // a layer leaves room for the others
  else { const { recipe } = recipeOf(s.kind, s.name); tape = renderEffect(game, s.kind, s.name); loop = !!recipe.loop; if (loop) tape.settle(recipe.loud); else tape.level(recipe.loud) }
  return { samples: tape.data, rate: RATE, seconds: tape.seconds, loop }
}
export const standInWav = (slot: string, game: Game): Uint8Array<ArrayBuffer> => wav(standInSound(slot, game).samples)

/** Every sound a game's definitions name, as slots. */
export function soundSlots(game: Game): string[] {
  const music = [...new Set([...TRACKS[game], 'road', 'dungeon', ...Object.keys(SAME)])]
  return [...music.flatMap((t) => [`music/${t}`, ...(trackOf(game, t).layers.length > 1 ? trackOf(game, t).layers.map((l) => `music/${t}.${l.name}`) : [])]), ...AIR_NAMES.map((n) => `place/${n}`), ...EFFECT_NAMES[game].map((n) => `effect/${n}`), ...UI_NAMES.map((n) => `ui/${n}`)]
}
const VERSION = 1
/**
 * The engine's stand-in sound layer: a `SoundIndex` that names every sound, and the `read` that makes one when it's first
 * played. The index is only names and lengths, so making it costs nothing.
 */
export function createStandInSounds(game: Game): { index: { schema: 1; game: Game; source: 'stand-in'; release: string; files: Record<string, { path: string; sha256: string; bytes: number; seconds: number }> }; read(path: string): Promise<Uint8Array<ArrayBuffer>>; owns(path: string): boolean } {
  const files: Record<string, { path: string; sha256: string; bytes: number; seconds: number }> = {}, root = `stand-in-sound/${game}/`
  for (const slot of soundSlots(game)) { const s = soundOf(slot), seconds = s.kind === 'music' ? trackSeconds(trackOf(game, s.name)) : recipeOf(s.kind, s.name).recipe.seconds; files[slot] = { path: root + slot, sha256: `stand-in-${VERSION}-${game}-${slot}`, bytes: 44 + Math.round(seconds * RATE) * 2, seconds: Math.round(seconds * 1000) / 1000 } }
  return { index: { schema: 1, game, source: 'stand-in', release: `stand-in-sound-${VERSION}`, files }, owns: (path) => path.startsWith(root), read: async (path) => standInWav(path.slice(root.length), game) }
}
export { AIR_NAMES, EFFECT_NAMES, step, UI_NAMES } from './effects.js'
export { TRACKS } from './music.js'
export { RATE } from './synth.js'
