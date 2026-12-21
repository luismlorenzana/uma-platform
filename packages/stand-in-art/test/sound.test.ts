import { describe, expect, it } from 'vitest'
import { isSoundSlot, nearestSound } from '@luismlorenzana/uma-engine'
import { GAMES, type Game } from '../src/ids.js'
import { EFFECT_NAMES, recipeOf, step } from '../src/sound/effects.js'
import { beatOf, createStandInSounds, layersOf, soundSlots, standInSound, standInWav, TRACKS } from '../src/sound/index.js'
import { chord, trackOf, TUNES } from '../src/sound/music.js'
import { pitch, RATE } from '../src/sound/synth.js'

const peak = (d: Float32Array): number => { let top = 0; for (const v of d) { if (!Number.isFinite(v)) throw new Error('not a number'); top = Math.max(top, Math.abs(v)) } return top }
/** How much of one pitch is in a stretch of sound. */
function strength(d: Float32Array, hz: number, from: number, len: number): number { let re = 0, im = 0; const w = 2 * Math.PI * hz / RATE; for (let i = 0; i < len; i++) { const v = (d[from + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / len)); re += v * Math.cos(w * i); im += v * Math.sin(w * i) } return Math.hypot(re, im) / len }

describe('sounds', () => {
  it.each(GAMES)('has a recipe for every moment %s names, not a guess', (game) => expect(EFFECT_NAMES[game].filter((n) => !recipeOf('effect', n).known)).toEqual([]))
  it.each(GAMES)('makes every effect and place in %s: heard, never clipped, as long as the index says', (game) => {
    const { index } = createStandInSounds(game)
    for (const slot of soundSlots(game).filter((s) => !s.startsWith('music/'))) { const s = standInSound(slot, game), top = peak(s.samples); expect(top, slot).toBeGreaterThan(0.02); expect(top, slot).toBeLessThan(0.97); expect(44 + s.samples.length * 2, slot).toBe(index.files[slot]!.bytes); expect(isSoundSlot(slot), slot).toBe(true) }
  })
  it('tunes every chime to its game’s own scale, each step higher', () => {
    const chain: [Game, string, number][] = [['farm', 'dazzle', 5], ['quest', 'focus', 3], ['cyberpunk', 'charge', 3]]
    for (const [game, name, count] of chain) for (let n = 1; n <= count; n++) {
      const { samples } = standInSound(`effect/${name}.${n}`, game), want = pitch(step(game, n - 1)), len = Math.round(RATE * 0.06), at = Math.round(RATE * 0.01)
      // Louder than the notes a whole step either side.
      for (const off of [-2, 2]) expect(strength(samples, want, at, len), `${name}.${n}`).toBeGreaterThan(strength(samples, want * 2 ** (off / 12), at, len))
    }
  })
  it('gives the same sound every time, and a sound to a name nobody wrote down', () => { expect(standInWav('hit.weak', 'farm')).toEqual(standInWav('effect/hit.weak', 'farm')); expect(peak(standInSound('effect/something-new', 'quest').samples)).toBeGreaterThan(0.1) })
  it('serves the engine: an index of names, and a WAV when one is read', async () => {
    const { index, read, owns } = createStandInSounds('cyberpunk'), file = index.files['effect/shot.rifle']!, bytes = await read(file.path)
    expect(owns(file.path)).toBe(true); expect(bytes.length).toBe(file.bytes); expect(String.fromCharCode(...bytes.slice(0, 4), ...bytes.slice(8, 12))).toBe('RIFFWAVE')
    expect(new Set(Object.values(index.files).map((f) => f.sha256)).size).toBe(Object.keys(index.files).length)
  })
})
describe('music', () => {
  it('names every slot the way the engine reads them', () => { for (const game of GAMES) for (const slot of soundSlots(game)) expect(isSoundSlot(slot) && nearestSound(slot)[0], slot).toBe(slot) })
  it('puts a chord under every bar that holds the notes the tune rests on', () => {
    for (const game of GAMES) {
      const t = trackOf(game, 'fight'); let beat = 0, inside = 0, whole = 0
      for (const [key, len] of TUNES[game]) { if (key) { whole += len; if (chord(t.chords[Math.floor(beat / 4)]!).some((k) => (k - key) % 12 === 0)) inside += len } beat += len }
      expect(beat, game).toBe(32); expect(inside / whole, game).toBeGreaterThan(0.66)
    }
  })
  it('makes layers of one length that never clip together', () => {
    for (const game of GAMES) {
      const layers = layersOf(game, 'fight').map((l) => standInSound(l, game).samples), { seconds } = beatOf(game, 'fight'), sum = new Float32Array(layers[0]!.length)
      expect(layers.length).toBeGreaterThan(2); for (const l of layers) { expect(l.length).toBe(Math.round(seconds * RATE)); l.forEach((v, i) => { sum[i]! += v }) }
      expect(peak(sum), game).toBeLessThan(1.6)
    }
  })
  it('answers the plain names a screen would use, in every game', () => { for (const game of GAMES) { const { files } = createStandInSounds(game).index; for (const slot of ['music/title', 'music/day', 'music/night', 'music/battle', 'music/boss', 'music/win', 'music/lose', 'music/dialogue', 'music/menu', 'effect/tier-up', 'effect/hit', 'effect/hit-heavy', 'ui/menu', 'ui/choose', 'effect/tram-bell'] as const) expect(files[slot], `${game} ${slot}`).toBeDefined() } })
  it('names every track the definitions ask for', () => { for (const [game, names] of [['farm', 'street fight boss win lamp bloom'], ['quest', 'street road fight boss dungeon siege crowning dimmed won lost'], ['cyberpunk', 'fight won lost bridge deck']] as const) expect(TRACKS[game]).toEqual(expect.arrayContaining(names.split(' '))); expect([layersOf('farm', 'fight').length, layersOf('quest', 'fight').length, layersOf('cyberpunk', 'fight').length]).toEqual([4, 4, 3]) })
})
