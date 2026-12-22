// The page to listen to every stand-in sound, by game and by moment. It plays them the way the engine does: layers start
// together and change volume on a beat, a place loops underneath, and short sounds land on top.
import { GAMES, type Game } from '../src/ids.js'
import { beatOf, layersOf, standInSound } from '../src/sound/index.js'
import { GROUPS, LAYERS, musicOf, slotOf, type Moment } from './moments.js'

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T
const make = (tag: string, props: Record<string, string> = {}, ...inside: (Node | string)[]): HTMLElement => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'class' ? e.className = v : e.setAttribute(k, v); e.append(...inside); return e }
const button = (props: Record<string, string>, press: () => void, ...inside: (Node | string)[]): HTMLElement => { const b = make('button', { type: 'button', ...props }, ...inside); b.onclick = press; return b }
const NAMES: Record<Game, string> = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
let game: Game = GAMES.find((g) => `#${g}` === location.hash) ?? 'farm'

/** Made on the first press: a browser stays silent until one. */
let audio: AudioContext | null = null, master: GainNode
const volume = $<HTMLInputElement>('volume')
function open(): AudioContext {
  if (!audio) { audio = new AudioContext(); master = audio.createGain(); master.gain.value = Number(volume.value) / 80; master.connect(audio.destination) }
  void audio.resume(); return audio
}
volume.oninput = () => { if (audio) master.gain.setTargetAtTime(Number(volume.value) / 80, audio.currentTime, 0.02) }
const made = new Map<string, AudioBuffer>()
function buffer(slot: string): AudioBuffer {
  const key = `${game}/${slot}`, had = made.get(key)
  if (had) return had
  const s = standInSound(slot, game), b = open().createBuffer(1, s.samples.length, s.rate); b.copyToChannel(s.samples, 0)
  if (made.size > 80) made.delete(made.keys().next().value!)
  made.set(key, b); return b
}

interface Line { slot: string; on: boolean; gain: GainNode; source: AudioBufferSourceNode }
interface Playing { names: string; what: string; lines: Line[]; at: number; beat: number; stop(): void }
/** One piece of music and one place at a time. */
const playing: { music: Playing | null; place: Playing | null } = { music: null, place: null }
type Channel = keyof typeof playing
function stop(channel: Channel): void { playing[channel]?.stop(); playing[channel] = null; show() }
function start(channel: Channel, names: string, what: string, slots: readonly string[], loop: boolean, beat = 0, on: (i: number) => boolean = () => true): void {
  const ctx = open(); stop(channel)
  const buffers = slots.map(buffer), at = ctx.currentTime + 0.08
  const lines = slots.map((slot, i): Line => { const source = ctx.createBufferSource(), gain = ctx.createGain(); source.buffer = buffers[i]!; source.loop = loop; gain.gain.value = on(i) ? 1 : 0; source.connect(gain).connect(master); source.start(at); return { slot, on: on(i), gain, source } })
  const me: Playing = { names, what, lines, at, beat, stop: () => { for (const l of lines) { l.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03); l.source.stop(ctx.currentTime + 0.2) } } }
  if (!loop) lines[0]!.source.onended = () => { if (playing[channel] === me) { playing[channel] = null; show() } }
  playing[channel] = me; show()
}
/** A layer joins or leaves on the next beat, as in the game. */
function turn(p: Playing, line: Line, on: boolean, beats = 0): void {
  const now = audio!.currentTime, next = p.beat ? p.at + Math.ceil((now - p.at) / p.beat + 0.05 + beats) * p.beat : now
  line.on = on; line.gain.gain.setTargetAtTime(on ? 1 : 0, Math.max(now, next), 0.02); show()
}
const startMusic = (names: string, what: string, on?: (i: number) => boolean): void => { const first = names.split(' ')[0]!, layers = layersOf(game, first), { bpm, loop } = beatOf(game, first); start('music', names, what, layers.length > 1 ? layers : [`music/${first}`], loop, 60 / bpm, on) }

let queue: ReturnType<typeof setTimeout> | undefined, queued: HTMLElement | null = null
const hush = (): void => { clearTimeout(queue); queue = undefined; if (queued) { queued.textContent = 'Play them all'; queued = null } document.querySelectorAll('.sound.now').forEach((e) => { e.classList.remove('on', 'now') }) }
/** One short sound, over whatever's playing. */
function once(slot: string, b: HTMLElement): number {
  const ctx = open(), source = ctx.createBufferSource(); source.buffer = buffer(slot); source.connect(master); source.start()
  b.classList.add('on', 'now'); setTimeout(() => b.classList.remove('on', 'now'), Math.min(1200, source.buffer.duration * 1000))
  return source.buffer.duration
}
function all(pairs: readonly (readonly [string, HTMLElement])[], b: HTMLElement): void {
  const mine = queued === b; hush(); if (mine) return
  queued = b; b.textContent = 'Stop'
  const next = (i: number): void => { const p = pairs[i]; if (!p) return hush(); p[1].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); queue = setTimeout(() => next(i + 1), once(p[0], p[1]) * 1000 + 350) }
  next(0)
}

const small = (names: string): HTMLElement => make('small', {}, names.replaceAll(/\b(ui|place)\//g, '').split(' ').join(' · '))
const label = ([names, what]: Moment, press: () => void): HTMLElement => button({ class: 'sound', 'data-names': names }, press, what, small(names))
const checked = (l: Line | undefined): string => String(!!l?.on)
/** Marks what's playing, on the page and in the bar at the bottom. */
function show(): void {
  for (const e of document.querySelectorAll<HTMLElement>('.sound[data-channel]')) { const p = playing[e.dataset.channel as Channel], on = p?.names === e.dataset.names; e.classList.toggle('on', on); e.setAttribute('aria-pressed', String(on)) }
  const m = playing.music, fight = m?.what === 'The fight' ? m : null
  document.querySelectorAll<HTMLElement>('#fight .switch').forEach((e, i) => { e.setAttribute('aria-checked', fight ? checked(fight.lines[i]) : String(wanted[i] ?? true)) })
  const go = document.querySelector('#fight .go'); if (go) go.textContent = fight ? 'Stop' : 'Play the fight'
  const parts: (Node | string)[] = []
  if (m) { parts.push(make('strong', {}, m.what)); if (m.lines.length > 1) parts.push(...m.lines.map((l) => button({ role: 'switch', 'aria-checked': checked(l) }, () => flip(l), l.slot.split('.').at(-1)!))); parts.push(button({}, () => stop('music'), 'Stop')) }
  if (playing.place) parts.push(make('strong', {}, playing.place.what), button({}, () => stop('place'), 'Stop'))
  $('now').replaceChildren(...(parts.length ? parts : ['Nothing’s playing']))
}
/** The fight's switches keep their places while it's silent. */
let wanted: boolean[] = []
function flip(l: Line): void { const m = playing.music!; turn(m, l, !l.on); if (m.what === 'The fight') wanted = m.lines.map((x) => x.on) }

function draw(): void {
  document.body.className = game; wanted = LAYERS[game].map(() => true)
  $('games').replaceChildren(...GAMES.map((g) => button({ role: 'tab', 'aria-selected': String(g === game) }, () => { if (g === game) return; hush(); stop('music'); stop('place'); game = g; history.replaceState(null, '', `#${g}`); draw() }, NAMES[g])))
  const [fight, ...music] = musicOf(game), loops = LAYERS[game]
  const switches = loops.map(([, name, when], i) => button({ class: 'switch', role: 'switch', 'aria-checked': 'true' }, () => { const m = playing.music; if (m?.what === 'The fight') flip(m.lines[i]!); else { wanted[i] = !wanted[i]; show() } }, name, make('i'), make('small', {}, when)))
  const build = (): void => {
    startMusic(fight![0], fight![1], (i) => i === 0)
    // One more layer every four bars.
    const m = playing.music!, { beats } = beatOf(game, 'fight'), step = (i: number): void => { if (playing.music !== m || !m.lines[i]) return; if (!m.lines[i]!.on) turn(m, m.lines[i]!, true); wanted = m.lines.map((x) => x.on); setTimeout(() => step(i + 1), beats * 4 * m.beat * 1000) }
    wanted = m.lines.map((x) => x.on); show(); setTimeout(() => step(1), beats * 4 * m.beat * 1000)
  }
  const fightBox = make('section', { id: 'fight' }, make('div', { class: 'head' }, make('h2', {}, 'The fight’s music')), make('p', {}, 'It’s one piece in layers. The game brings each layer in as the fight heats up, always on a beat. Switch them on and off while it plays.'),
    make('div', { class: 'row' }, button({ class: 'go' }, () => (playing.music?.what === 'The fight' ? stop('music') : startMusic(fight![0], fight![1], (i) => wanted[i] ?? true)), 'Play the fight'), button({ class: 'other' }, build, 'Hear it build up')), make('div', { class: 'grid' }, ...switches))
  const toggle = (channel: Channel, m: Moment, play: () => void): HTMLElement => { const b = label(m, () => (playing[channel]?.names === m[0] ? stop(channel) : play())); b.dataset.channel = channel; b.setAttribute('aria-pressed', 'false'); return b }
  $('main').replaceChildren(fightBox,
    make('section', {}, make('div', { class: 'head' }, make('h2', {}, 'The rest of the music')), make('p', {}, 'Where a piece has layers, their switches are in the bar at the bottom while it plays.'), make('div', { class: 'grid' }, ...music.map((m) => toggle('music', m, () => startMusic(m[0], m[1]))))),
    ...GROUPS[game].map(([title, moments]) => {
      if (moments[0]![0].startsWith('place/')) return make('section', {}, make('div', { class: 'head' }, make('h2', {}, title)), make('div', { class: 'grid' }, ...moments.map((m) => toggle('place', m, () => start('place', m[0], m[1], [m[0].split(' ')[0]!], true)))))
      const pairs = moments.map((m) => { const slot = slotOf(m[0].split(' ')[0]!), b: HTMLElement = label(m, () => { hush(); once(slot, b) }); return [slot, b] as const }), every = button({ class: 'all' }, () => all(pairs, every), 'Play them all')
      return make('section', {}, make('div', { class: 'head' }, make('h2', {}, title), every), make('div', { class: 'grid' }, ...pairs.map(([, b]) => b)))
    }))
  show()
}
draw()
