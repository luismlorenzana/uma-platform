import { nearestSound, SOUND_KINDS, type SoundFile, type SoundIndex, type SoundKind, type SoundSlot } from '../sound.js'

/** One layer of sounds and how to read them. An authored one comes first; a stand-in one can make its files on the spot. */
export interface SoundLayer { index: SoundIndex; read(path: string): Promise<Uint8Array> }

/** How loud each kind is, 0 to 1. `off` mutes a kind and keeps its level; `muted` is everything at once. */
export interface Volume { music: number; places: number; effects: number; ui: number; muted: boolean; off: readonly SoundKind[] }
const LEVEL: Record<SoundKind, 'music' | 'places' | 'effects' | 'ui'> = { music: 'music', place: 'places', effect: 'effects', ui: 'ui' }
export const levelOf = (volume: Volume, kind: SoundKind): number => (volume.muted || volume.off.includes(kind) ? 0 : volume[LEVEL[kind]])

export interface Sound {
  /** An effect or interface sound, once. With no file there's a soft made-up one, or nothing. */
  play(slot: SoundSlot): void
  /**
   * What plays in the background. The same slot keeps going; undefined fades out. Music made in layers (`music/fight.drums`,
   * `music/fight.tune`) starts them all together and lets you hear the ones in `on`: call it again with others, and they
   * join and leave on the beat. Without `on`, every layer is heard.
   */
  music(slot: SoundSlot | undefined, on?: readonly string[]): void
  /** A place's own sounds, under the music. */
  air(slot: SoundSlot | undefined): void
  /** Reads sounds before they're needed, such as while a fight opens. Never fails; a missing one is simply silent. */
  load(slots: readonly SoundSlot[]): Promise<void>
  volume(next: Volume): void
  close(): void
}

/**
 * The one switch for music and sound, in all three games. While it's off nothing plays, no sound is downloaded or made, and no
 * sound control shows. To hear one game while working on it, give its `NextApp` `sound` instead.
 */
export const SOUND_ON: boolean = false
/** What screens get while sound is off: the same calls, and nothing happens. */
export const SILENT: Sound = { play: () => {}, music: () => {}, air: () => {}, load: async () => {}, volume: () => {}, close: () => {} }

/** Soft made-up sounds, so the interface is never silent before real ones land. */
const NOTES: Record<string, { hz: number[]; gap: number; length: number; gain: number; shape: OscillatorType }> = {
  'ui/next': { hz: [660], gap: 0, length: 0.05, gain: 0.05, shape: 'sine' },
  'ui/move': { hz: [520], gap: 0, length: 0.04, gain: 0.04, shape: 'sine' },
  'ui/choose': { hz: [523, 784], gap: 0.06, length: 0.14, gain: 0.08, shape: 'triangle' },
  'ui/back': { hz: [440, 330], gap: 0.05, length: 0.08, gain: 0.05, shape: 'sine' },
  'ui/no': { hz: [196], gap: 0, length: 0.12, gain: 0.07, shape: 'triangle' },
  'ui/earned': { hz: [523, 659, 784, 1047], gap: 0.09, length: 0.5, gain: 0.09, shape: 'triangle' },
}
/** How long silence waits, in ms: one screen lets go of a tune just before the next one asks for the same. */
const LINGER = 250
/** A hit heard this late, in ms, is worse than one not heard. */
const LATE = 400
/** What Safari counts as a touch that may start sound. A finger's `pointerdown` isn't one. */
const TOUCHES = ['pointerup', 'touchend', 'click', 'keydown'] as const
/** `light.1` and `light-1` are the same moment. */
const plain = (slot: string) => slot.replaceAll('.', '-') as SoundSlot

interface Found { file: SoundFile; read: SoundLayer['read'] }
interface Voice { name: string; gain: GainNode; source: AudioBufferSourceNode; full: number }
interface Loop { slot: SoundSlot; on?: readonly string[]; voices: Voice[]; startedAt: number; beat?: number; stopped?: boolean }

export function createSound(layers: readonly SoundLayer[]): Sound {
  let context: AudioContext | undefined
  let gains: Record<SoundKind, GainNode> | undefined
  let volume: Volume = { music: 0.6, places: 0.5, effects: 0.8, ui: 0.6, muted: false, off: [] }
  let closed = false
  const buffers = new Map<string, Promise<AudioBuffer>>()
  const loops: { music?: Loop; place?: Loop } = {}
  const leaving: { music?: ReturnType<typeof setTimeout>; place?: ReturnType<typeof setTimeout> } = {}
  const shelves = layers.map(({ index, read }) => ({ read, files: index.files, plain: new Map(Object.entries(index.files).map(([slot, file]) => [plain(slot), file])) }))

  function find(slot: SoundSlot): Found | undefined {
    for (const { files, plain: other, read } of shelves) {
      if (files[slot]) return { file: files[slot], read }
      for (const near of nearestSound(plain(slot))) { const file = other.get(near); if (file) return { file, read } }
    }
    return undefined
  }
  /** A piece's layers, by name, all from the one shelf that has it. */
  function parts(slot: SoundSlot): (Found & { name: string })[] {
    for (const { files, read } of shelves) {
      const own = Object.entries(files).filter(([key]) => key.startsWith(`${slot}.`)).map(([key, file]) => ({ name: key.slice(slot.length + 1), file, read }))
      if (own.length) return own
      if (files[slot]) return []
    }
    return []
  }

  /** The device's sound, made on first need. It stays silent until a touch wakes it. */
  function open(): AudioContext | undefined {
    if (closed) return undefined
    if (context) return context
    try {
      // With the phone's ring switch off the game is silent, and it never stops the player's own music.
      const session = (navigator as { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'ambient'
      const made = new AudioContext()
      gains = Object.fromEntries(SOUND_KINDS.map((kind) => { const gain = made.createGain(); gain.gain.value = levelOf(volume, kind); gain.connect(made.destination); return [kind, gain] })) as Record<SoundKind, GainNode>
      context = made
      return made
    } catch { closed = true; return undefined } // No sound on this device.
  }
  /** A call, a lock or another app can also stop it, so every touch checks. */
  const wake = () => { const c = open(); if (c && c.state !== 'running' && document.visibilityState === 'visible') void c.resume().catch(() => undefined) }
  const hush = () => { if (context) void (document.visibilityState === 'hidden' ? context.suspend() : context.resume()).catch(() => undefined) }
  for (const touch of TOUCHES) document.addEventListener(touch, wake, true)
  document.addEventListener('visibilitychange', hush)

  const buffer = ({ file, read }: Found) => {
    let job = buffers.get(file.path)
    if (!job) {
      job = read(file.path).then((bytes) => { const c = open(); if (!c) throw new Error('No sound here'); return c.decodeAudioData((bytes as Uint8Array<ArrayBuffer>).slice().buffer) })
      job.catch(() => buffers.delete(file.path))
      buffers.set(file.path, job)
    }
    return job
  }
  const ramp = (gain: GainNode, to: number, at: number, over: number) => gain.gain.setTargetAtTime(to, at, over)

  function stop(line: 'music' | 'place') {
    const loop = loops[line]
    if (!loop) return
    loop.stopped = true
    delete loops[line]
    if (context) for (const v of loop.voices) { ramp(v.gain, 0, context.currentTime, 0.5); v.source.stop(context.currentTime + 2.5) }
  }
  /** Lets the named layers be heard, from the next beat when the piece says how it counts. */
  function mix(loop: Loop) {
    if (!context) return
    const now = context.currentTime
    const at = loop.beat ? loop.startedAt + Math.ceil(Math.max(0, now - loop.startedAt) / loop.beat) * loop.beat : now
    for (const v of loop.voices) ramp(v.gain, !v.name || !loop.on || loop.on.includes(v.name) ? v.full : 0, at, loop.beat ? 0.04 : 0.2)
  }
  function start(line: 'music' | 'place', slot: SoundSlot | undefined, on?: readonly string[]) {
    clearTimeout(leaving[line])
    if (!slot) { leaving[line] = setTimeout(() => stop(line), LINGER); return }
    const now = loops[line]
    if (now?.slot === slot) { now.on = on; mix(now); return }
    stop(line)
    const loop: Loop = { slot, voices: [], startedAt: 0, ...(on && { on }) }
    loops[line] = loop
    const layered = parts(slot), whole = layered.length ? undefined : find(slot)
    const wanted = layered.length ? layered : whole ? [{ ...whole, name: '' }] : []
    if (!wanted.length || !open()) return
    // One that won't open leaves the rest playing.
    void Promise.all(wanted.map(async (w) => ({ ...w, sound: await buffer(w).catch(() => undefined) }))).then((ready) => {
      if (loop.stopped || !context || !gains) return
      loop.startedAt = context.currentTime + 0.05
      const bpm = wanted[0]!.file.bpm
      if (bpm) loop.beat = 60 / bpm
      for (const { name, file, sound } of ready) {
        if (!sound) continue
        const gain = context.createGain(), source = context.createBufferSource()
        gain.gain.value = 0
        source.buffer = sound; source.loop = !file.once
        source.connect(gain); gain.connect(gains[line])
        source.start(loop.startedAt)
        const voice: Voice = { name, gain, source, full: file.gain ?? 1 }
        loop.voices.push(voice)
        if (!name || !loop.on || loop.on.includes(name)) ramp(gain, voice.full, loop.startedAt, name ? 0.04 : 0.4)
      }
    })
  }

  return {
    play(slot) {
      wake()
      const kind: SoundKind = slot.startsWith('ui/') ? 'ui' : 'effect'
      if (!context || !gains || !levelOf(volume, kind)) return
      const found = find(slot), out = gains[kind], c = context
      if (found) {
        const asked = performance.now()
        void buffer(found).then((sound) => {
          if (closed || performance.now() - asked > LATE) return
          const gain = c.createGain(), source = c.createBufferSource()
          gain.gain.value = found.file.gain ?? 1; source.buffer = sound
          source.connect(gain); gain.connect(out); source.start()
        }).catch(() => undefined)
        return
      }
      const made = NOTES[slot]
      made?.hz.forEach((hz, i) => {
        const at = c.currentTime + i * made.gap, tone = c.createOscillator(), gain = c.createGain()
        tone.type = made.shape; tone.frequency.value = hz
        gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(made.gain, at + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, at + made.length)
        tone.connect(gain); gain.connect(out); tone.start(at); tone.stop(at + made.length + 0.02)
      })
    },
    music: (slot, on) => start('music', slot, on),
    air: (slot) => start('place', slot),
    load: async (slots) => {
      const all = slots.flatMap((slot): Found[] => { const own = parts(slot); const one = own.length ? undefined : find(slot); return one ? [one] : own })
      if (all.length && open()) await Promise.all(all.map((f) => buffer(f).catch(() => undefined)))
    },
    volume(next) {
      volume = next
      if (context && gains) for (const kind of SOUND_KINDS) ramp(gains[kind], levelOf(next, kind), context.currentTime, 0.05)
    },
    close() {
      closed = true
      clearTimeout(leaving.music); clearTimeout(leaving.place)
      for (const touch of TOUCHES) document.removeEventListener(touch, wake, true)
      document.removeEventListener('visibilitychange', hush)
      void context?.close().catch(() => undefined)
    },
  }
}
