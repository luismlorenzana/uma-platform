// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SoundIndex, SoundSlot } from '../index.js'
import { createSound, levelOf, type Sound, type SoundLayer, type Volume } from './audio.js'

/** Enough of Web Audio to see what was started, when, and how loud. */
class Param { value = 1; set: [number, number][] = []; setTargetAtTime(v: number, at: number) { this.value = v; this.set.push([v, at]) } setValueAtTime(v: number) { this.value = v } linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} }
class Node_ { gain = new Param(); frequency = new Param(); type = ''; buffer: unknown; loop = false; to?: unknown; startedAt?: number; stoppedAt?: number
  connect(to: unknown) { this.to = to } start(at = 0) { this.startedAt = at } stop(at: number) { this.stoppedAt = at } }
class Context {
  static all: Context[] = []
  state = 'suspended'; currentTime = 10; destination = {}; sources: Node_[] = []; tones: Node_[] = []; gains: Node_[] = []
  constructor() { Context.all.push(this) }
  createGain() { const n = new Node_(); this.gains.push(n); return n }
  createBufferSource() { const n = new Node_(); this.sources.push(n); return n }
  createOscillator() { const n = new Node_(); this.tones.push(n); return n }
  async decodeAudioData(bytes: ArrayBuffer) { const name = new TextDecoder().decode(bytes); if (name === 'broken') throw new Error('not a sound'); return name }
  async resume() { this.state = 'running' }
  async suspend() { this.state = 'suspended' }
  async close() { this.state = 'closed' }
}
const layer = (source: 'authored' | 'stand-in', slots: Record<string, object>): SoundLayer => ({
  index: { schema: 1, game: 'farm', source, release: 'r', files: Object.fromEntries(Object.entries(slots).map(([slot, more]) => [slot, { path: `${source}:${slot}`, sha256: '', bytes: 1, seconds: 1, ...more }])) } as SoundIndex,
  read: vi.fn(async (path: string) => { if (path.includes('missing')) throw new Error('404'); return new TextEncoder().encode(path.includes('broken') ? 'broken' : path) }),
})
const loud: Volume = { music: 0.6, places: 0.5, effects: 0.8, ui: 0.6, muted: false, off: [] }
const settle = () => new Promise((r) => setTimeout(r, 0))
const linger = () => new Promise((r) => setTimeout(r, 270))
const touch = (type = 'pointerup') => document.dispatchEvent(new Event(type, { bubbles: true }))
const see = (state: 'visible' | 'hidden') => { Object.defineProperty(document, 'visibilityState', { value: state, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }

let sound: Sound | undefined
const make = (...layers: SoundLayer[]) => { sound = createSound(layers); return sound }
const context = () => Context.all.at(-1)!
const playing = () => context().sources.map((s) => s.buffer)
beforeEach(() => { Context.all = []; vi.stubGlobal('AudioContext', Context); see('visible') })
afterEach(() => { sound?.close(); vi.unstubAllGlobals() })

describe('waking up', () => {
  it('waits for a touch Safari counts, and wakes again after a call', async () => {
    make()
    touch('pointerdown')
    expect(Context.all).toHaveLength(0)
    touch('touchend')
    expect(context().state).toBe('running')
    context().state = 'interrupted'
    touch('click')
    expect(context().state).toBe('running')
    expect(Context.all).toHaveLength(1)
  })
  it('goes quiet when the game leaves the screen, and comes back with it', () => {
    make(); touch()
    see('hidden'); expect(context().state).toBe('suspended')
    touch(); expect(context().state).toBe('suspended')
    see('visible'); expect(context().state).toBe('running')
  })
  it('plays on without sound where there is none', async () => {
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('no device') } })
    const s = make(layer('stand-in', { 'music/title': {} }))
    touch(); s.play('ui/next'); s.music('music/title')
    await expect(s.load(['music/title'])).resolves.toBeUndefined()
  })
})

describe('finding a sound', () => {
  it('takes the authored one, then the nearest, then a made-up one, then nothing', async () => {
    const s = make(layer('authored', { 'effect/hit': {} }), layer('stand-in', { 'effect/hit': {}, 'effect/light.1': {}, 'effect/hit.weak': {} }))
    touch()
    for (const slot of ['effect/hit', 'effect/light-1', 'effect/hit-heavy', 'effect/nobody-knows', 'ui/next'] as SoundSlot[]) s.play(slot)
    await settle()
    expect(playing().sort()).toEqual(['authored:effect/hit', 'authored:effect/hit', 'stand-in:effect/light.1'])
    expect(context().tones).toHaveLength(1)
  })
  it('reads ahead, once each, and never fails', async () => {
    const shelf = layer('stand-in', { 'effect/hit': {}, 'effect/missing': {}, 'effect/broken': {}, 'music/fight.drums': {}, 'music/fight.tune': {} })
    const s = make(shelf)
    await s.load(['effect/hit', 'effect/missing', 'effect/broken', 'music/fight', 'effect/unknown'])
    expect(vi.mocked(shelf.read).mock.calls.map(([p]) => p)).toEqual(['stand-in:effect/hit', 'stand-in:effect/missing', 'stand-in:effect/broken', 'stand-in:music/fight.drums', 'stand-in:music/fight.tune'])
    expect(context().state).toBe('suspended')
    s.play('effect/hit'); await settle()
    expect(shelf.read).toHaveBeenCalledTimes(5)
    expect(playing()).toEqual(['stand-in:effect/hit'])
  })
  it('skips a hit that would land too late', async () => {
    const slow = layer('stand-in', { 'effect/hit': {} })
    let open!: (b: Uint8Array) => void
    slow.read = () => new Promise((r) => { open = r })
    const now = vi.spyOn(performance, 'now').mockReturnValue(0)
    const s = make(slow); touch(); s.play('effect/hit')
    now.mockReturnValue(900); open(new TextEncoder().encode('late')); await settle()
    expect(playing()).toEqual([])
    now.mockRestore()
  })
})

describe('how loud', () => {
  it('has a level and a mute for each kind, and one for everything', () => {
    expect(['music', 'place', 'effect', 'ui'].map((k) => levelOf(loud, k as 'music'))).toEqual([0.6, 0.5, 0.8, 0.6])
    expect(levelOf({ ...loud, off: ['music'] }, 'music')).toBe(0)
    expect(levelOf({ ...loud, off: ['music'] }, 'effect')).toBe(0.8)
    expect(levelOf({ ...loud, muted: true }, 'ui')).toBe(0)
  })
  it('turns one kind down without touching the rest', async () => {
    const s = make(layer('stand-in', { 'effect/hit': {} }))
    touch()
    const [music, place, effect, ui] = context().gains
    s.volume({ ...loud, music: 0.2, off: ['effect'] })
    expect([music, place, effect, ui].map((g) => g!.gain.value)).toEqual([0.2, 0.5, 0, 0.6])
    s.play('effect/hit'); await settle()
    expect(playing()).toEqual([])
  })
})

describe('music', () => {
  const fight = () => layer('stand-in', { 'music/fight.drums': { bpm: 120 }, 'music/fight.tune': { bpm: 120, gain: 0.5 }, 'music/title': {}, 'music/won': { once: true }, 'place/rain': {} })
  const heard = () => context().sources.map((s) => [s.buffer, (s.to as Node_).gain.value])
  it('starts layers together, and lets them join and leave on the beat', async () => {
    const s = make(fight()); touch()
    s.music('music/fight', ['drums']); await settle()
    expect(new Set(context().sources.map((x) => x.startedAt)).size).toBe(1)
    expect(heard()).toEqual([['stand-in:music/fight.drums', 1], ['stand-in:music/fight.tune', 0]])
    context().currentTime = 10.3
    s.music('music/fight', ['drums', 'tune'])
    expect(context().sources).toHaveLength(2)
    const [value, at] = (context().sources[1]!.to as Node_).gain.set.at(-1)!
    expect([value, Number(((at - context().sources[0]!.startedAt!) / 0.5).toFixed(6)) % 1]).toEqual([0.5, 0])
    expect(at).toBeGreaterThanOrEqual(10.3)
  })
  it('keeps going for the same slot, and hands over for another', async () => {
    const s = make(fight()); touch()
    s.music('music/title'); await settle(); s.music('music/title'); await settle()
    expect(context().sources).toHaveLength(1)
    s.air('place/rain'); s.music('music/won'); await settle()
    expect(context().sources.map((x) => [x.buffer, x.loop, x.stoppedAt !== undefined])).toEqual([['stand-in:music/title', true, true], ['stand-in:place/rain', true, false], ['stand-in:music/won', false, false]])
    s.music(undefined); s.air(undefined); await linger()
    expect(context().sources.every((x) => x.stoppedAt !== undefined)).toBe(true)
  })
  it('never starts a piece the scene has already left', async () => {
    const s = make(fight()); touch()
    let arrive!: (b: Uint8Array) => void
    const arriving = new Promise<Uint8Array>((r) => { arrive = r })
    const late = make({ ...fight(), read: () => arriving }); touch()
    late.music('music/title'); late.music(undefined); await linger()
    arrive(new TextEncoder().encode('late')); await settle()
    expect(context().sources).toHaveLength(0)
    s.close()
  })
  it('does not start a tune over when one screen hands it to the next', async () => {
    const s = make(fight()); touch()
    s.music('music/title'); await settle()
    s.music(undefined); s.music('music/title'); await linger()
    expect(context().sources.map((x) => x.stoppedAt)).toEqual([undefined])
  })
  it('is ready before the first touch, and sounds with it', async () => {
    const s = make(fight())
    s.music('music/title'); await settle()
    expect(context().state).toBe('suspended')
    touch()
    expect(context().state).toBe('running')
    expect(playing()).toEqual(['stand-in:music/title'])
  })
})
