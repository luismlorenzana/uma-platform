// A small synthesiser: every stand-in sound is written into a buffer of numbers, the same on every device. No Web Audio, so
// it runs in a worker, in Node and in tests.
export const RATE = 24_000
const TAU = Math.PI * 2

export type Wave = 'sine' | 'triangle' | 'saw' | 'square'
export interface Note { readonly at: number; readonly hz: number; readonly len: number; readonly gain: number }
export interface Tone extends Note { readonly wave?: Wave; readonly attack?: number; readonly release?: number; /** How fast it dies away while held, in seconds to a third; none holds. */ readonly decay?: number; readonly slide?: number; readonly vibrato?: number; /** Low-pass, in Hz, and where it goes by the end. */ readonly cut?: number; readonly cutTo?: number; readonly detune?: number }
export interface Hiss { readonly at: number; readonly len: number; readonly gain: number; readonly low?: number; readonly high?: number; readonly lowTo?: number; readonly highTo?: number; readonly attack?: number; readonly decay?: number }

/** Steady noise, so a sound is the same every time. */
export function noise(seed = 1): () => number { let s = seed * 2654435761 >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1 } }

export class Tape {
  readonly data: Float32Array<ArrayBuffer>
  /** `loop` lets whatever runs past the end come round to the start, so a loop has no seam. */
  constructor(readonly seconds: number, readonly loop = false, private readonly seed = 7) { this.data = new Float32Array(Math.round(seconds * RATE)) }
  private write(i: number, v: number): void { const n = this.data.length; if (i < n) this.data[i]! += v; else if (this.loop) this.data[i % n]! += v }

  /** A sound made earlier, laid in at a moment. */
  stamp(at: number, sound: Float32Array, gain: number): this {
    const start = Math.round(at * RATE), { data } = this, n = data.length, direct = Math.min(sound.length, Math.max(0, n - start))
    for (let i = 0; i < direct; i++) data[start + i]! += sound[i]! * gain
    if (this.loop) for (let i = direct; i < sound.length; i++) data[(start + i) % n]! += sound[i]! * gain
    return this
  }

  tone(t: Tone): this {
    const start = Math.round(t.at * RATE), release = t.release ?? 0.04, n = Math.round((t.len + release) * RATE), attack = Math.max(1, (t.attack ?? 0.004) * RATE), hold = t.len * RATE, voices = t.detune ? [1, 1 + t.detune, 1 - t.detune] : [1], wave = t.wave ?? 'sine'
    for (const v of voices) {
      let phase = v === 1 ? 0 : 0.37 * v, low = 0
      for (let i = 0; i < n; i++) {
        const u = i / n, hz = t.hz * v * (t.slide ? 2 ** (t.slide / 12 * u) : 1) * (t.vibrato ? 1 + 0.006 * t.vibrato * Math.sin(i / RATE * TAU * 5.4) * Math.min(1, i / RATE * 3) : 1), step = hz / RATE
        phase += step; if (phase >= 1) phase -= 1
        // The corners of a saw and a square are rounded, or high notes fold back as grit.
        const edge = (p: number): number => p < step ? (p / step) * 2 - (p / step) ** 2 - 1 : p > 1 - step ? ((p - 1) / step) ** 2 + ((p - 1) / step) * 2 + 1 : 0
        let s = wave === 'sine' ? Math.sin(phase * TAU) : wave === 'triangle' ? 1 - 4 * Math.abs(phase - 0.5) : wave === 'saw' ? 2 * phase - 1 - edge(phase) : (phase < 0.5 ? 1 : -1) + edge(phase) - edge((phase + 0.5) % 1)
        if (t.cut) { const c = t.cut + ((t.cutTo ?? t.cut) - t.cut) * u, a = Math.min(1, TAU * c / RATE); low += a * (s - low); s = low }
        const env = Math.min(1, i / attack) * (i > hold ? Math.max(0, 1 - (i - hold) / (release * RATE)) : 1) * (t.decay ? Math.exp(-i / RATE / t.decay) : 1)
        this.write(start + i, s * env * t.gain / voices.length)
      }
    }
    return this
  }
  /** A struck thing: partials that each ring and die, the high ones first. */
  struck(t: Note, partials: readonly (readonly [number, number, number])[]): this {
    // Each partial is a point going round a shrinking circle: no sine to work out, and it stops once it can't be heard.
    const start = Math.round(t.at * RATE), hold = t.len * RATE, end = Math.round((t.len + 0.05) * RATE)
    for (const [ratio, gain, ring] of partials) {
      if (t.hz * ratio >= RATE * 0.45) continue
      const w = TAU * t.hz * ratio / RATE, keep = Math.exp(-1 / RATE / ring), c = Math.cos(w) * keep, s = Math.sin(w) * keep, n = Math.min(end, Math.round(ring * RATE * 9)), g = t.gain * gain
      let x = 0, y = 1
      for (let i = 0; i < n; i++) { this.write(start + i, x * g * (i < 24 ? i / 24 : 1) * (i > hold ? Math.max(0, 1 - (i - hold) / (0.05 * RATE)) : 1)); const nx = x * c + y * s; y = y * c - x * s; x = nx }
    }
    return this
  }
  /** A plucked string: a burst of noise going round a loop as long as the note is low. */
  pluck(t: Note & { bright?: number }): this {
    const size = Math.max(2, Math.round(RATE / t.hz)), line = new Float32Array(size), rnd = noise(size + this.seed), n = Math.round((t.len + 0.06) * RATE), start = Math.round(t.at * RATE), damp = 0.5 + (1 - (t.bright ?? 0.6)) * 0.35
    let last = 0
    for (let i = 0; i < size; i++) { last += ((t.bright ?? 0.6) * 0.8 + 0.2) * (rnd() - last); line[i] = last }
    for (let i = 0, k = 0, prev = 0; i < n; i++) { const s = line[k]!, next = (s * (1 - damp * 0.5) + prev * damp * 0.5) * 0.9965; prev = s; line[k] = next; k = (k + 1) % size; this.write(start + i, s * t.gain * 1.9 * (i > t.len * RATE ? Math.max(0, 1 - (i - t.len * RATE) / (0.06 * RATE)) : 1)) }
    return this
  }
  /** Noise between two pitches: wind, a blade in the air, a cymbal, static. */
  hiss(t: Hiss): this {
    const rnd = noise(Math.round(t.at * 1000) + this.seed), n = Math.round(t.len * RATE), start = Math.round(t.at * RATE), attack = Math.max(1, (t.attack ?? 0.002) * RATE)
    let a = 0, b = 0, a2 = 0
    for (let i = 0; i < n; i++) {
      const u = i / n, high = (t.high ?? 9000) + ((t.highTo ?? t.high ?? 9000) - (t.high ?? 9000)) * u, low = (t.low ?? 0) + ((t.lowTo ?? t.low ?? 0) - (t.low ?? 0)) * u
      a += Math.min(1, TAU * high / RATE) * (rnd() - a); a2 += Math.min(1, TAU * high / RATE) * (a - a2); b += Math.min(1, TAU * low / RATE) * (a2 - b)
      this.write(start + i, (a2 - (low ? b : 0)) * t.gain * Math.min(1, i / attack) * (t.decay ? Math.exp(-i / RATE / t.decay) : 1) * Math.min(1, (n - i) / (0.01 * RATE)))
    }
    return this
  }
  /** A drum's skin: a pitch that drops as it dies. */
  thump(at: number, hz: number, gain: number, ring = 0.16, drop = 1.6): this {
    const n = Math.round(ring * 5 * RATE), start = Math.round(at * RATE); let phase = 0
    for (let i = 0; i < n; i++) { const t = i / RATE; phase += hz * (1 + drop * Math.exp(-t / 0.028)) / RATE; this.write(start + i, Math.sin(phase * TAU) * Math.exp(-t / ring) * gain * Math.min(1, i / 24)) }
    return this
  }
  /** A room round it. On a loop, the room's tail comes round too. */
  room(amount: number, size = 1): this {
    const { data } = this, n = data.length, wet = new Float32Array(n), passes = this.loop ? 2 : 1
    for (const [k, delay] of [0.0297, 0.0371, 0.0411, 0.0437].entries()) {
      const line = new Float32Array(Math.round(delay * size * RATE)), back = 0.72 + size * 0.06; let p = 0, soft = 0
      for (let pass = 0; pass < passes; pass++) for (let i = 0; i < n; i++) { const out = line[p]!; soft += 0.42 * (out - soft); line[p] = data[i]! + soft * back; p = (p + 1) % line.length; if (pass === passes - 1) wet[i]! += out * (k % 2 ? -0.25 : 0.25) }
    }
    for (let i = 0; i < n; i++) data[i]! += wet[i]! * amount
    return this
  }
  mix(other: Tape, gain = 1): this { const n = Math.min(this.data.length, other.data.length); for (let i = 0; i < n; i++) this.data[i]! += other.data[i]! * gain; return this }
  /** Evens out loudness, and rounds off what would clip. */
  level(peak: number): this { let top = 1e-6; for (const v of this.data) top = Math.max(top, Math.abs(v)); const k = peak / top; for (let i = 0; i < this.data.length; i++) this.data[i]! *= k; return this }
  loudness(): number { let s = 0; for (const v of this.data) s += v * v; return Math.sqrt(s / Math.max(1, this.data.length)) }
  /** Sets the average loudness, and keeps the peaks under 0.89. */
  settle(rms: number): this { const k = rms / Math.max(1e-6, this.loudness()); for (let i = 0; i < this.data.length; i++) { const v = this.data[i]! * k; this.data[i] = Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.29 * Math.tanh((Math.abs(v) - 0.6) / 0.29)) } return this }
}

/** Sixteen-bit WAV: every browser decodes it at once. */
export function wav(data: Float32Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + data.length * 2), v = new DataView(out.buffer), text = (at: number, s: string): void => { for (let i = 0; i < s.length; i++) out[at + i] = s.charCodeAt(i) }
  text(0, 'RIFF'); v.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, data.length * 2, true)
  for (let i = 0; i < data.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i]!)) * 32767, true)
  return out
}
/** A key's number on the piano as a pitch; 69 is the A of 440. */
export const pitch = (key: number): number => 440 * 2 ** ((key - 69) / 12)

export const RINGS = {
  /** A pane of glass, a tower bell, a music box, a clean electric note. */
  glass: [[1, 1, 0.5], [2.76, 0.42, 0.26], [5.4, 0.2, 0.12], [8.93, 0.08, 0.05]], bell: [[0.5, 0.35, 1.5], [1, 1, 1.1], [1.19, 0.3, 0.8], [2, 0.5, 0.6], [2.74, 0.28, 0.36], [4.1, 0.14, 0.2]], box: [[1, 1, 0.55], [3, 0.24, 0.16], [6.2, 0.12, 0.05]], clean: [[1, 1, 0.42], [2, 0.34, 0.24], [3, 0.1, 0.12]], wood: [[1, 1, 0.05], [2.6, 0.5, 0.03], [4.7, 0.22, 0.016]], plate: [[1, 1, 0.24], [1.47, 0.7, 0.2], [2.09, 0.6, 0.15], [2.56, 0.44, 0.12], [3.9, 0.3, 0.07], [5.3, 0.2, 0.04]],
} as const satisfies Record<string, readonly (readonly [number, number, number])[]>
