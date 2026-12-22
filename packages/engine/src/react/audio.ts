import { nearestSound, type SoundFile, type SoundIndex, type SoundSlot } from '../sound.js'

export interface Volume { music: number; effects: number; muted: boolean }
export interface Sound {
  /** An effect or interface sound, once. Nothing happens when there's no file and no drawn one. */
  play(slot: SoundSlot): void
  /** What goes on in the background. The same slot keeps playing; undefined fades out. */
  music(slot: SoundSlot | undefined): void
  air(slot: SoundSlot | undefined): void
  volume(next: Volume): void
  close(): void
}

/** Soft made-up sounds, so the interface is never silent before real ones land. */
const NOTES: Record<string, { hz: number[]; gap: number; length: number; gain: number; shape: OscillatorType }> = {
  'ui/next': { hz: [660], gap: 0, length: 0.05, gain: 0.05, shape: 'sine' },
  'ui/move': { hz: [520], gap: 0, length: 0.04, gain: 0.04, shape: 'sine' },
  'ui/choose': { hz: [523, 784], gap: 0.06, length: 0.14, gain: 0.08, shape: 'triangle' },
  'ui/back': { hz: [440, 330], gap: 0.05, length: 0.08, gain: 0.05, shape: 'sine' },
  'ui/no': { hz: [196], gap: 0, length: 0.12, gain: 0.07, shape: 'triangle' },
  'ui/earned': { hz: [523, 659, 784, 1047], gap: 0.09, length: 0.5, gain: 0.09, shape: 'triangle' },
}

export function createSound(layers: readonly SoundIndex[], read: (path: string) => Promise<Uint8Array>): Sound {
  type Loop = { slot: SoundSlot; gain?: GainNode; source?: AudioBufferSourceNode; stopped?: boolean }
  let context: AudioContext | undefined
  let music: GainNode | undefined, effects: GainNode | undefined
  let level: Volume = { music: 0.6, effects: 0.8, muted: false }
  const buffers = new Map<string, Promise<AudioBuffer>>()
  const loops: { music?: Loop; air?: Loop } = {}
  let closed = false

  const find = (slot: SoundSlot): SoundFile | undefined => {
    for (const layer of layers) for (const near of nearestSound(slot)) { const file = layer.files[near]; if (file) return file }
    return undefined
  }
  /** Phones allow sound only after a touch, so nothing is made before the first one. */
  function wake() {
    if (closed) return
    try {
      if (!context) {
        context = new AudioContext()
        music = context.createGain(); effects = context.createGain()
        music.connect(context.destination); effects.connect(context.destination)
        apply()
        for (const line of ['music', 'air'] as const) { const loop = loops[line]; if (loop) { delete loops[line]; set(line, loop.slot) } }
      }
      if (context.state === 'suspended' && document.visibilityState === 'visible') void context.resume()
    } catch { closed = true } // No sound on this device.
  }
  const hush = () => { if (!context) return; if (document.visibilityState === 'hidden') void context.suspend(); else void context.resume() }
  document.addEventListener('pointerdown', wake, true)
  document.addEventListener('keydown', wake, true)
  document.addEventListener('visibilitychange', hush)

  function apply() {
    if (!context || !music || !effects) return
    const at = context.currentTime
    music.gain.setTargetAtTime(level.muted ? 0 : level.music, at, 0.08)
    effects.gain.setTargetAtTime(level.muted ? 0 : level.effects, at, 0.03)
  }
  const buffer = (file: SoundFile) => {
    let job = buffers.get(file.sha256)
    if (!job) {
      job = read(file.path).then((bytes) => context!.decodeAudioData((bytes as Uint8Array<ArrayBuffer>).slice().buffer))
      job.catch(() => buffers.delete(file.sha256))
      buffers.set(file.sha256, job)
    }
    return job
  }
  function set(line: 'music' | 'air', slot: SoundSlot | undefined) {
    const now = loops[line]
    if (now?.slot === slot) return
    if (now) {
      now.stopped = true
      if (context && now.gain) { now.gain.gain.setTargetAtTime(0, context.currentTime, 0.5); now.source?.stop(context.currentTime + 2.5) }
      delete loops[line]
    }
    if (!slot) return
    const loop: Loop = { slot }
    loops[line] = loop
    const file = find(slot)
    if (!context || !file) return
    void buffer(file).then((sound) => {
      if (loop.stopped || !context) return
      loop.gain = context.createGain(); loop.gain.gain.value = 0
      loop.gain.connect(line === 'music' ? music! : effects!)
      loop.source = context.createBufferSource()
      loop.source.buffer = sound; loop.source.loop = true
      loop.source.connect(loop.gain); loop.source.start()
      loop.gain.gain.setTargetAtTime(file.gain ?? 1, context.currentTime, 0.6)
    }).catch(() => undefined)
  }
  return {
    play(slot) {
      wake()
      if (!context || !effects || level.muted) return
      const file = find(slot)
      if (file) {
        void buffer(file).then((sound) => {
          if (!context) return
          const gain = context.createGain(), source = context.createBufferSource()
          gain.gain.value = file.gain ?? 1; source.buffer = sound
          source.connect(gain); gain.connect(effects!); source.start()
        }).catch(() => undefined)
        return
      }
      const made = NOTES[slot]
      made?.hz.forEach((hz, i) => {
        const at = context!.currentTime + i * made.gap, tone = context!.createOscillator(), gain = context!.createGain()
        tone.type = made.shape; tone.frequency.value = hz
        gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(made.gain, at + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, at + made.length)
        tone.connect(gain); gain.connect(effects!); tone.start(at); tone.stop(at + made.length + 0.02)
      })
    },
    music: (slot) => set('music', slot),
    air: (slot) => set('air', slot),
    volume: (next) => { level = next; apply() },
    close: () => {
      closed = true
      document.removeEventListener('pointerdown', wake, true); document.removeEventListener('keydown', wake, true)
      document.removeEventListener('visibilitychange', hush)
      void context?.close().catch(() => undefined)
    },
  }
}
