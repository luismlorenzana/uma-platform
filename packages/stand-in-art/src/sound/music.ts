// The stand-in music: one tune a game, in the key its RPG chose, played slow in the street, fast in a fight and alone when
// everything goes quiet. A track is layers of the same length, so they can join and leave on the beat.
import type { Game } from '../ids.js'
import { noise, pitch, RINGS, Tape } from './synth.js'

type Part = 'tune' | 'tune-high' | 'answer' | 'bass' | 'pulse' | 'chords' | 'stabs' | 'pad' | 'arp' | 'drums' | 'drums-soft' | 'drums-big' | 'voice' | 'drone'
interface Layer { readonly name: string; readonly parts: readonly (readonly [Part, Sound, number])[] }
type Sound = 'box' | 'guitar' | 'lute' | 'fiddle' | 'flute' | 'synth' | 'lead' | 'warm' | 'brass' | 'voice' | 'bass' | 'sub' | 'bell' | 'kazoo' | 'kit'
export interface Track { readonly bpm: number; readonly beats: number; readonly bars: number; readonly loop: boolean; readonly swing?: number; readonly chords: readonly string[]; readonly layers: readonly Layer[]; /** How many beats a beat of the tune takes. */ readonly stretch?: number; readonly up?: number; readonly loud?: number; readonly room?: number }

/** Each tune: `[key, beats]`, a rest as 0. Sixteen beats, then sixteen that answer. */
export const TUNES: Readonly<Record<Game, readonly (readonly [number, number])[]>> = {
  // D minor. The first four notes are her Bloom.
  farm: [[74, 1], [77, 1], [81, 1.5], [79, 0.5], [77, 1], [79, 1], [74, 2], [72, 1], [74, 1], [77, 1.5], [79, 0.5], [81, 3], [0, 1], [84, 1], [81, 1], [79, 1.5], [77, 0.5], [79, 1], [77, 1], [74, 2], [72, 1], [77, 1], [76, 1.5], [72, 0.5], [74, 3], [0, 1]],
  // E minor and G major share it: a jig that can turn serious.
  quest: [[76, 1], [79, 0.5], [83, 0.5], [81, 1], [79, 0.5], [78, 0.5], [79, 1], [76, 1], [71, 2], [74, 1], [76, 0.5], [79, 0.5], [78, 1], [74, 1], [76, 3], [0, 1], [83, 1], [86, 0.5], [83, 0.5], [81, 1], [79, 1], [81, 1], [78, 1], [74, 2], [76, 1], [79, 0.5], [78, 0.5], [76, 1], [74, 1], [76, 3], [0, 1]],
  // F minor, mostly long notes: a call across a channel.
  cyberpunk: [[77, 2], [72, 1], [75, 1], [77, 1], [80, 1], [79, 2], [75, 2], [72, 1], [70, 1], [72, 3], [0, 1], [84, 2], [80, 1], [82, 1], [79, 1.5], [77, 0.5], [75, 2], [77, 1], [79, 1], [80, 1], [75, 1], [77, 3], [0, 1]],
}
/** The chords under each bar of the tune, chosen by which notes the bar rests on. */
const HOME: Readonly<Record<Game, readonly string[]>> = { farm: ['Dm', 'Bb', 'F', 'Am', 'C', 'Gm', 'C', 'Dm'], quest: ['Em', 'G', 'D', 'Em', 'G', 'D', 'C', 'Em'], cyberpunk: ['Fm', 'Eb', 'Ab', 'Fm', 'Fm', 'Eb', 'Db', 'Fm'] }
const BRIGHT: Readonly<Record<Game, readonly string[]>> = { farm: ['F', 'Dm', 'Bb', 'F', 'C', 'Gm', 'C', 'Bb'], quest: ['Em', 'G', 'G', 'C', 'G', 'D', 'C', 'C'], cyberpunk: ['Ab', 'Eb', 'Eb', 'Ab', 'Ab', 'Eb', 'Db', 'Db'] }
const ROOTS: Record<string, number> = { C: 48, Db: 49, D: 50, Eb: 51, E: 52, F: 53, G: 55, Ab: 56, A: 57, Bb: 58, B: 59 }
export const chord = (name: string): number[] => { const m = /^([A-G]b?)(m?)$/.exec(name)!, r = ROOTS[m[1]!]!; return [r, r + (m[2] ? 3 : 4), r + 7] }

const V: Readonly<Record<Game, { tune: Sound; under: Sound; pad: Sound; bass: Sound }>> = { farm: { tune: 'box', under: 'guitar', pad: 'warm', bass: 'bass' }, quest: { tune: 'fiddle', under: 'lute', pad: 'warm', bass: 'bass' }, cyberpunk: { tune: 'lead', under: 'synth', pad: 'warm', bass: 'sub' } }
const L = (name: string, ...parts: Layer['parts'][number][]): Layer => ({ name, parts })

/** Every track by name. Layers are in the order they join. */
export function trackOf(game: Game, name: string): Track {
  const v = V[game], home = HOME[game], bright = BRIGHT[game], fast = game === 'farm' ? 146 : game === 'quest' ? 152 : 132, slow = game === 'farm' ? 80 : game === 'quest' ? 104 : 92
  const t = (e: Partial<Track> & Pick<Track, 'layers'>): Track => ({ bpm: slow, beats: 4, bars: 16, loop: true, chords: home, ...e })
  switch (name) {
    case 'fight': return game === 'farm' ? t({ bpm: fast, layers: [L('drums', ['drums', 'kit', 0.9], ['bass', 'bass', 0.8]), L('chords', ['stabs', 'guitar', 0.5], ['pad', 'warm', 0.22]), L('tune', ['tune', 'box', 0.7], ['tune', 'lead', 0.2]), L('voice', ['voice', 'voice', 0.5], ['arp', 'bell', 0.16])] })
      : game === 'quest' ? t({ bpm: fast, layers: [L('drums', ['drums-big', 'kit', 0.9], ['bass', 'bass', 0.7]), L('strings', ['pulse', 'fiddle', 0.34], ['pad', 'warm', 0.2]), L('tune', ['tune', 'fiddle', 0.6], ['stabs', 'lute', 0.4]), L('all', ['tune-high', 'flute', 0.4], ['stabs', 'brass', 0.4])] })
        : t({ bpm: fast, layers: [L('calm', ['drums-soft', 'kit', 0.8], ['pulse', 'sub', 0.8], ['pad', 'warm', 0.24]), L('trouble', ['drums', 'kit', 0.6], ['arp', 'synth', 0.34], ['tune', 'lead', 0.34]), L('attack', ['drone', 'brass', 0.4], ['pulse', 'synth', 0.36])] })
    case 'boss': return t({ bpm: game === 'farm' ? 118 : fast - 6, beats: game === 'farm' ? 3 : 4, bars: game === 'farm' ? 32 : 16, up: game === 'quest' ? 2 : 0, layers: [L('mask-1', ['stabs', game === 'quest' ? 'brass' : 'guitar', 0.4], ['bass', 'bass', 0.8]), L('mask-2', ['drums-big', 'kit', 1], ['pulse', 'brass', 0.34]), L('mask-3', ['tune', v.tune, 0.7], ['voice', 'voice', 0.24])] })
    case 'street': case 'day': return t(game === 'cyberpunk' ? { layers: [L('base', ['drums-soft', 'kit', 0.6], ['bass', 'sub', 0.6], ['pad', 'warm', 0.3]), L('warm', ['tune', 'lead', 0.3], ['arp', 'synth', 0.16])] } : { chords: name === 'day' ? bright : home, layers: [L('base', ['tune', v.tune, 0.6], ['drums-soft', 'kit', 0.5], ['bass', 'bass', 0.45]), L('warm', ['chords', v.under, 0.42], ['pad', 'warm', 0.24])] })
    case 'road': case 'siege': return t({ bpm: name === 'siege' ? 96 : 112, layers: [L('base', ['tune', 'flute', 0.4], ['chords', v.under, 0.44], ['bass', 'bass', 0.5], ['drums-soft', 'kit', 0.5]), L('near', ['pulse', 'fiddle', 0.3], [name === 'siege' ? 'drums-big' : 'drums', 'kit', 0.5])] })
    case 'dungeon': case 'dimmed': case 'hollow': return t({ bpm: 66, bars: 8, room: 0.7, layers: [L('base', ['drone', 'warm', 0.5], ['answer', 'bell', 0.24])] })
    case 'title': return t({ bpm: slow - 8, stretch: 1, room: 0.5, layers: [L('base', ['pad', 'warm', 0.42], ['tune', v.tune, 0.5], ['arp', v.under, 0.2]), L('full', ['bass', v.bass, 0.5], ['voice', 'voice', 0.26], ['drums-soft', 'kit', 0.4])] })
    case 'evening': case 'tender': case 'bridge': case 'deck': return t({ bpm: name === 'bridge' ? 84 : 72, chords: bright, room: 0.45, layers: [L('tune', ['tune', game === 'cyberpunk' ? 'synth' : v.under, 0.5]), L('base', ['pad', 'warm', 0.4], ['bass', v.bass, 0.4]), ...(name === 'bridge' ? [L('beat', ['drums-soft', 'kit', 0.4] as const)] : [])] })
    // The evening's piece with everything taken out but one instrument.
    case 'hush': return t({ bpm: 72, chords: bright, room: 0.55, layers: [L('tune', ['tune', game === 'cyberpunk' ? 'synth' : v.under, 0.4])] })
    case 'lamp': case 'crowning': return t({ bpm: 70, room: 0.4, layers: [L('base', ['voice', 'voice', 0.4], ['chords', 'guitar', 0.5])] })
    case 'festival': return t({ bpm: slow + 34, chords: bright, layers: [L('base', ['drums', 'kit', 0.7], ['bass', v.bass, 0.6], ['chords', v.under, 0.5]), L('tune', ['tune', v.tune, 0.6], ['answer', 'flute', 0.3])] })
    case 'won': case 'win': return t({ bpm: game === 'cyberpunk' ? 112 : 126, bars: 4, loop: false, chords: bright, room: 0.4, layers: [L('base', ['tune', v.tune, 0.6], ['stabs', game === 'farm' ? 'guitar' : 'brass', 0.4], ['bass', v.bass, 0.6], ['drums', 'kit', 0.6])] })
    case 'lost': return t({ bpm: 76, bars: 4, loop: false, room: 0.4, layers: [L('base', ['tune', game === 'quest' ? 'kazoo' : v.tune, 0.5], ['pad', 'warm', 0.3])] })
    case 'bloom': return t({ bpm: 60, bars: 2, loop: false, room: 0.7, layers: [L('base', ['tune', 'bell', 0.8], ['voice', 'voice', 0.6], ['pad', 'warm', 0.6], ['drums-big', 'kit', 0.6])] })
    default: return SAME[name] ? trackOf(game, SAME[name]!) : trackOf(game, /fight|battle|boss/.test(name) ? 'fight' : /night|even|tender|date|love|sad/.test(name) ? 'evening' : /dark|hollow|dungeon|danger/.test(name) ? 'dungeon' : /festival|party/.test(name) ? 'festival' : 'day')
  }
}
/** Pieces the stories and screens name that play as one of the others, until each has its own. */
export const SAME: Readonly<Record<string, string>> = { night: 'evening', battle: 'fight', win: 'won', lose: 'lost', dialogue: 'evening', menu: 'title', fair: 'festival', band: 'festival', tavern: 'street', kitchen: 'day', theatre: 'evening', cinema: 'evening', seaside: 'day', council: 'day', waltz: 'evening', run: 'road', chase: 'fight', duel: 'fight', brawl: 'fight' }
export const TRACKS: Readonly<Record<Game, readonly string[]>> = {
  farm: ['title', 'street', 'fight', 'boss', 'win', 'won', 'lost', 'lamp', 'bloom', 'day', 'evening', 'tender', 'hush', 'festival', 'hollow'],
  quest: ['title', 'street', 'road', 'fight', 'boss', 'dungeon', 'siege', 'crowning', 'dimmed', 'won', 'lost', 'day', 'evening', 'tender', 'hush', 'festival'],
  cyberpunk: ['title', 'street', 'fight', 'boss', 'won', 'lost', 'bridge', 'deck', 'day', 'evening', 'tender', 'hush', 'festival', 'dungeon'],
}
export const trackSeconds = (t: Track): number => t.bars * t.beats * 60 / t.bpm + (t.loop ? 0 : 2.2)

/** A piece says the same few notes many times over. Each is made once and stamped wherever it comes. */
class Notes {
  private readonly made = new Map<string, Float32Array>()
  get(key: string, seconds: number, paint: (t: Tape) => void): Float32Array { let d = this.made.get(key); if (!d) { const t = new Tape(seconds); paint(t); d = t.data; this.made.set(key, d) } return d }
}
/** How long each sound rings on after its note, in seconds. */
const TAIL: Partial<Record<Sound, number>> = { box: 1, bell: 1.5, guitar: 0.8, lute: 0.5, warm: 0.45 }
function play(tape: Tape, notes: Notes, sound: Sound, at: number, key: number, len: number, gain: number): void {
  const long = Math.round(len * 200) / 200
  tape.stamp(at, notes.get(`${sound}/${key}/${long}`, long + (TAIL[sound] ?? 0.2), (t) => voice(t, sound, key, long)), gain)
}
function voice(tape: Tape, sound: Sound, key: number, len: number): void {
  const at = 0, gain = 1, hz = pitch(key), n = { at, hz, len, gain }
  switch (sound) {
    case 'box': tape.struck({ ...n, len: Math.max(len, 0.9) }, RINGS.box); break
    case 'bell': tape.struck({ ...n, len: Math.max(len, 1.4) }, RINGS.bell); break
    case 'guitar': tape.pluck({ ...n, len: Math.max(len, 0.7), bright: 0.42 }); break
    case 'lute': tape.pluck({ ...n, len: Math.max(len * 0.9, 0.4), bright: 0.8 }); break
    case 'fiddle': tape.tone({ ...n, wave: 'saw', attack: 0.045, release: 0.08, cut: 2600, vibrato: 1, gain: gain * 0.8 }); break
    case 'flute': tape.tone({ ...n, wave: 'triangle', attack: 0.05, release: 0.09, vibrato: 0.8 }).hiss({ at, len: Math.min(len, 0.12), gain: gain * 0.12, low: 1800, high: 6000 }); break
    case 'synth': tape.tone({ ...n, wave: 'square', attack: 0.004, release: 0.09, decay: 0.34, cut: 3400, cutTo: 700, gain: gain * 0.7 }); break
    case 'lead': tape.tone({ ...n, wave: 'saw', attack: 0.02, release: 0.12, cut: 2300, detune: 0.004, vibrato: 0.7 }); break
    case 'warm': tape.tone({ ...n, wave: 'saw', attack: Math.min(0.5, len * 0.4), release: 0.4, cut: 700, detune: 0.0035 }); break
    case 'brass': tape.tone({ ...n, wave: 'saw', attack: 0.03, release: 0.08, cut: 900, cutTo: 2100, detune: 0.002, gain: gain * 0.9 }); break
    case 'voice': for (const [k, g] of [[1, 1], [2, 0.5], [3, 0.34], [4, 0.1], [5, 0.12]] as const) tape.tone({ ...n, hz: hz * k, attack: 0.09, release: 0.16, vibrato: 1.2, gain: gain * g * 0.6 }); break
    case 'kazoo': tape.tone({ ...n, wave: 'square', attack: 0.03, release: 0.05, cut: 1500, vibrato: 2.4 }).tone({ ...n, wave: 'saw', hz: hz * 1.01, attack: 0.03, cut: 2600, gain: gain * 0.4 }); break
    case 'bass': tape.tone({ ...n, wave: 'triangle', attack: 0.008, release: 0.06, decay: 0.6 }); break
    case 'sub': tape.tone({ ...n, wave: 'saw', attack: 0.006, release: 0.05, decay: 0.4, cut: 420 }).tone({ ...n, hz: hz / 2, gain: gain * 0.5, decay: 0.5 }); break
    case 'kit': break
  }
}
function part(tape: Tape, notes: Notes, game: Game, t: Track, kind: Part, sound: Sound, gain: number): void {
  const beat = 60 / t.bpm, total = t.bars * t.beats, up = t.up ?? 0, chordAt = (b: number): number[] => chord(t.chords[Math.floor(b / t.beats) % t.chords.length]!).map((k) => k + up)
  if (kind === 'tune' || kind === 'tune-high' || kind === 'answer' || kind === 'voice') {
    const lift = kind === 'tune-high' ? 12 : kind === 'voice' ? 0 : 0; let b = kind === 'answer' ? 2 : 0
    for (let i = 0; b < total; i++) { const [key, len] = TUNES[game][i % TUNES[game].length]!; if (key && (kind !== 'answer' || i % 3 === 0) && (kind !== 'voice' || len >= 1)) play(tape, notes, sound, b * beat, key + up + lift, Math.min(len, total - b) * beat * 0.94, gain); b += kind === 'answer' ? len * 2 : len }
    return
  }
  for (let b = 0; b < total; b++) {
    const [root, third, fifth] = chordAt(b) as [number, number, number], first = b % t.beats === 0, at = b * beat
    if (kind === 'pad' && first) for (const k of [root, third, fifth]) play(tape, notes, sound, at, k + 12, t.beats * beat, gain * 0.5)
    if (kind === 'drone' && first) { play(tape, notes, sound, at, chord(t.chords[0]!)[0]! - 12 + up, t.beats * beat, gain); if (b % (t.beats * 2) === 0) play(tape, notes, sound, at, chord(t.chords[0]!)[2]! - 12 + up, t.beats * beat, gain * 0.6) }
    if (kind === 'bass') { if (b % 2 === 0) play(tape, notes, sound, at, root - 12, beat * 1.5, gain); else play(tape, notes, sound, at + beat * 0.5, fifth - 12, beat * 0.45, gain * 0.7) }
    if (kind === 'pulse') for (const h of [0, 0.5]) play(tape, notes, sound, at + h * beat, (sound === 'sub' ? root - 12 : h ? fifth : root) + (sound === 'fiddle' ? 12 : 0), beat * 0.36, gain * (h ? 0.7 : 1))
    if (kind === 'stabs' && (t.beats === 3 ? !first : b % 2 === 1)) for (const k of [root, third, fifth]) play(tape, notes, sound, at, k + 12, beat * 0.4, gain * 0.55)
    if (kind === 'chords') [root, third, fifth].forEach((k, i) => play(tape, notes, sound, at + (b % 2 ? 0.02 * i : 0.045 * i), k + (b % 2 ? 12 : 0), beat * 1.2, gain * (first ? 0.62 : 0.4)))
    if (kind === 'arp') for (let s = 0; s < 4; s++) play(tape, notes, sound, at + s * beat / 4, [root, third, fifth, root + 12][(s + b) % 4]! + 24, beat * 0.24, gain * (s ? 0.7 : 1))
    if (kind.startsWith('drums')) {
      const big = kind === 'drums-big', soft = kind === 'drums-soft', fill = b % (t.beats * 4) === t.beats * 4 - 1, hit = (when: number, name: string, seconds: number, loud: number, paint: (d: Tape) => void): void => { tape.stamp(when, notes.get('kit/' + name, seconds, paint), gain * loud) }
      if (soft ? first : big ? b % 2 === 0 : first || b % t.beats === 2) hit(at, big ? 'big' : 'kick', 1, soft ? 0.5 : 0.95, (d) => { d.thump(0, big ? 58 : 66, 1, big ? 0.2 : 0.13) })
      if (big && !first) hit(at + beat * 0.5, 'tom', 0.5, 0.5, (d) => { d.thump(0, 96, 1, 0.1) })
      if (!soft && b % 2 === 1) hit(at, 'snare', 0.3, 0.5, (d) => { d.hiss({ at: 0, len: 0.16, gain: 1, low: 700, high: 6000, decay: 0.05 }).thump(0, 180, 0.6, 0.05) })
      if (soft && b % 2 === 1) hit(at, 'brush', 0.1, 0.2, (d) => { d.hiss({ at: 0, len: 0.09, gain: 1, low: 1500, high: 6000, decay: 0.03 }) })
      for (const h of soft ? [0.5] : [0, 0.5]) hit(at + h * beat, 'hat', 0.06, h ? 0.16 : 0.1, (d) => { d.hiss({ at: 0, len: 0.05, gain: 1, low: 6000, high: 11000, decay: 0.016 }) })
      if (fill && !soft) for (let s = 0; s < 4; s++) hit(at + s * beat / 4, 'fill' + s, 0.45, 0.55, (d) => { d.thump(0, 150 - s * 18, 1, 0.09) })
    }
  }
}
/** One layer, or the whole track when no layer is named. */
export function renderMusic(game: Game, name: string, layer?: string): Tape {
  const t = trackOf(game, name), tape = new Tape(trackSeconds(t), t.loop, noise(name.length)() * 99 + 100 | 0)
  const layers = layer ? t.layers.filter((l) => l.name === layer) : t.layers
  const notes = new Notes()
  for (const l of layers.length ? layers : t.layers) for (const [kind, sound, gain] of l.parts) part(tape, notes, game, t, kind, sound, gain * 0.3)
  return tape.room(t.room ?? 0.24, 1.1)
}
