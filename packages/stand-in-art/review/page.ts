// The page to look at every stand-in, three games side by side. It asks the package the way a game does.
import { artQueue, EFFECTS, FOE_NAMES, GAMES, HOURS, ICONS, LOOKS, MAPS, MOMENTS, MOODS, PLACES, SLOT_KINDS, slotKind, standIn, usualWeapon, WARDROBE, type ArtSlot, type Game } from './from.js'
import { FOE_SLOTS, foeLook, RANK_AND_FILE } from '../src/foes.js'
import { beatOf, layersOf, soundSlots, standInSound } from '../src/sound/index.js'
import { CLEARED, HELD } from '../test/roster.js'
import { ATTACK, castSet, foeSet, pageCanvas, type BuiltSet } from '../src/sprites/index.js'

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T
const make = (tag: string, props: Record<string, string> = {}, ...inside: (Node | string)[]): HTMLElement => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'class' ? e.className = v : e.setAttribute(k, v); e.append(...inside); return e }
const NAMES: Record<Game, string> = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
/** Seven who may be drawn in a romance, and one who may not: the picker shows what each gets. */
const PEOPLE: readonly string[] = [...[0, 9, 18, 27, 36, 45, 54].map((i) => CLEARED[i]!), HELD[0]]
const who = $<HTMLSelectElement>('who'), hour = $<HTMLSelectElement>('hour'), mark = $<HTMLInputElement>('mark')
who.append(...PEOPLE.map((p, i) => make('option', { value: p }, i < 7 ? `Heroine ${i + 1}` : 'A friend: no romance'))); hour.append(...['its own', 'morning', 'day', 'dusk', 'night', 'hollow', 'rain', 'snow'].map((h) => make('option', {}, h)))

const picture = (game: Game, slot: ArtSlot, caption: string): HTMLElement => { const a = standIn({ ...slot, game, mark: mark.checked }); return make('figure', {}, make('img', { src: a.url, width: String(a.width), height: String(a.height), alt: `${NAMES[game]}: ${caption}`, loading: 'lazy' }), make('figcaption', {}, caption)) }
const three = (inside: (game: Game) => Node[], extra = '', columns = 4): HTMLElement => make('div', { class: 'three' }, ...GAMES.map((g) => make('div', { class: `game ${g} ${extra}` }, make('h3', {}, NAMES[g]), make('div', { class: 'grid', style: `grid-template-columns: repeat(${columns}, minmax(0, 1fr))` }, ...inside(g)))))
const at = (game: Game): string => hour.value === 'its own' ? HOURS[game][0]! : hour.value

/** A set drawn frame by frame, as the stage draws it: at its foot, one texture pixel a screen pixel on a 3× phone. */
class Actor {
  private readonly canvases: HTMLCanvasElement[]; private action = 'idle'; private frame = 0; private clock = 0; private readonly flip: number
  constructor(readonly b: BuiltSet, readonly x: number, readonly y: number, lag = 0) { this.canvases = b.pages.map(pageCanvas); this.clock = -lag; this.flip = 1 }
  play(name: string, lag = 0): void { this.action = this.b.set.actions[name] ? name : 'idle'; this.frame = 0; this.clock = -lag }
  step(ms: number): void {
    const a = this.b.set.actions[this.action]!; this.clock += ms
    while (this.clock >= (a.frames[this.frame]!.ms ?? 1e9)) { this.clock -= a.frames[this.frame]!.ms ?? 1e9; if (this.frame + 1 < a.frames.length) this.frame++; else if (a.loop) this.frame = 0; else if (a.events.hold && a.events.hold[1] === a.frames.length - 1) { this.clock = -700; break } else { this.frame = 0; this.clock = -500 } }
  }
  draw(g: CanvasRenderingContext2D): void { const f = this.b.set.actions[this.action]!.frames[this.frame]!, { foot } = this.b.set; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(this.x, this.y, 48 * this.flip, 13, 0, 0, 7); g.fill(); g.drawImage(this.canvases[f.page]!, f.x, f.y, f.w, f.h, this.x - foot.x + f.dx, this.y - foot.y + f.dy, f.w, f.h) }
}
const running = new Set<() => boolean>()
let last = performance.now()
const tick = (now: number): void => { const ms = Math.min(60, now - last); last = now; for (const r of [...running]) if (!r()) running.delete(r); step = ms; requestAnimationFrame(tick) }
let step = 16; requestAnimationFrame(tick)
function stage(game: Game, place: string, look: string, actors: Actor[]): HTMLCanvasElement {
  // The middle of an 844 × 390 phone at three pixels a point, half as close again so the figures can be judged here.
  const c = make('canvas', { width: '1688', height: '780' }) as HTMLCanvasElement, g = c.getContext('2d')!, back = new Image(); g.imageSmoothingEnabled = false
  back.src = standIn({ kind: 'place', subject: place, look, game, mark: false }).url
  running.add(() => { if (!c.isConnected) return false; if (back.complete) { g.imageSmoothingEnabled = true; g.drawImage(back, 0, -126, 1688, 950); g.imageSmoothingEnabled = false } for (const a of actors) { a.step(step); a.draw(g) } return true })
  return c
}
const FIGHTS: Record<Game, { place: string; look: string; foes: string[] }> = { farm: { place: 'hollow-well', look: 'hollow', foes: ['nacre.inner.lieutenant-1', 'hollowborn-umbrella', 'hollowborn-suitcase'] }, quest: { place: 'road', look: 'highbell', foes: ['arclight.outer.herald-1', 'orc-soldier.arclight.outer', 'wolf'] }, cyberpunk: { place: 'hangar', look: 'night', foes: ['far-meridian.inner.herald-1', 'chorus.arclight.outer', 'mute-walker'] } }
const STATES = ['idle', 'attack', 'cast', 'guard', 'hit', 'broken', 'kneel', 'rise', 'down', 'win', 'limit', 'weary']
function fights(): HTMLElement {
  const all: Actor[] = [], bar = make('div', { class: 'states' })
  const views = make('div', { class: 'three' }, ...GAMES.map((game) => {
    const f = FIGHTS[game], team = [who.value, ...PEOPLE.filter((p) => p !== who.value)].slice(0, 4)
    const actors = [...f.foes.map((id, i) => new Actor(foeSet({ game, subject: id }), 210 + i * 235, 570 + (i % 2) * 150, i * 90)), ...team.map((id, i) => new Actor(castSet({ game, subject: id, look: i === 1 ? 'awakened' : 'combat', weapon: usualWeapon(game, id), actions: 'battle' }), 960 + i * 190, 560 + (i % 2) * 160, i * 70))].sort((a, b) => a.y - b.y)
    all.push(...actors)
    return make('div', { class: `game ${game}` }, make('h3', {}, NAMES[game]), stage(game, f.place, f.look, actors))
  }))
  for (const s of STATES) { const b = make('button', { type: 'button', 'aria-pressed': String(s === 'idle') }, s); b.onclick = () => { for (const x of bar.children) x.setAttribute('aria-pressed', String(x === b)); all.forEach((a, i) => a.play(s, i * 60)) }; bar.append(b) }
  return make('div', {}, bar, views)
}
const streets = (): HTMLElement => make('div', { class: 'three' }, ...GAMES.map((game) => {
  const walks = ['walk-left', 'walk-front', 'walk-back', 'walk-right', 'run-left', 'laugh', 'wave', 'sad'], actors = walks.map((w, i) => { const a = new Actor(castSet({ game, subject: PEOPLE[i % PEOPLE.length]!, look: LOOKS[i % 4]!, actions: [w] }), 150 + i * 198, 720 - (i % 2) * 120, i * 40); a.play(w); return a }).sort((a, b) => a.y - b.y)
  return make('div', { class: `game ${game}` }, make('h3', {}, NAMES[game]), stage(game, game === 'cyberpunk' ? 'street' : 'plaza', game === 'farm' ? 'evening' : 'day', actors))
}))

/** One context for the page, made on the first press: phones and browsers stay silent until one. */
let audio: AudioContext | null = null, playing: { stop(): void } | null = null
const buffer = (game: Game, slot: string): AudioBuffer => { const s = standInSound(slot, game), b = audio!.createBuffer(1, s.samples.length, s.rate); b.copyToChannel(s.samples, 0); return b }
function sounds(): HTMLElement {
  return make('div', { class: 'three' }, ...GAMES.map((game) => {
    const slots = soundSlots(game), music = slots.filter((s) => /^music\/[^.]+$/.test(s)), rest = slots.filter((s) => !s.startsWith('music/')), now = make('div', { class: 'states' })
    const quiet = (): void => { playing?.stop(); playing = null; now.replaceChildren() }
    const start = (slot: string): void => {
      audio ??= new AudioContext(); void audio.resume(); quiet()
      const layers = layersOf(game, slot), { loop } = beatOf(game, slot), names = layers.length > 1 ? layers : [slot], at = audio.currentTime + 0.12
      const lines = names.map((name) => { const source = audio!.createBufferSource(), gain = audio!.createGain(); source.buffer = buffer(game, name); source.loop = loop; source.connect(gain).connect(audio!.destination); return { name, source, gain } })
      const when = Math.max(at, audio.currentTime + 0.05); for (const l of lines) l.source.start(when)
      playing = { stop: () => { for (const l of lines) l.source.stop() } }
      const stop = make('button', { type: 'button' }, 'Stop'); stop.onclick = quiet
      now.replaceChildren(make('strong', {}, slot.slice(6)), ...lines.map((l) => { const b = make('button', { type: 'button', 'aria-pressed': 'true' }, l.name.split('.')[1] ?? 'all'); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); l.gain.gain.setTargetAtTime(on ? 1 : 0, audio!.currentTime, 0.08) }; return b }), stop)
    }
    const once = (slot: string): void => { audio ??= new AudioContext(); void audio.resume(); const s = audio.createBufferSource(); s.buffer = buffer(game, slot); s.connect(audio.destination); s.start() }
    const button = (slot: string, press: (slot: string) => void): HTMLElement => { const b = make('button', { type: 'button' }, slot.slice(slot.indexOf('/') + 1)); b.onclick = () => press(slot); return b }
    return make('div', { class: `game ${game}` }, make('h3', {}, NAMES[game]), make('h4', {}, 'Music'), make('div', { class: 'states' }, ...music.map((s) => button(s, start))), now, make('h4', {}, 'Places'), make('div', { class: 'states' }, ...rest.filter((s) => s.startsWith('place/')).map((s) => button(s, once))), make('h4', {}, 'Moments'), make('div', { class: 'states small' }, ...rest.filter((s) => !s.startsWith('place/')).map((s) => button(s, once))))
  }))
}

const SECTIONS: [string, string, string, () => HTMLElement][] = [
  ['battle', 'Battles', 'Real sprite sets, animated, half as close again as on a phone. Pick a state. Party on the right, foes on the left.', fights],
  ['walk', 'Walking', 'Four facings, a run and three of the six emotes, in seasonal clothes.', streets],
  ['portrait', 'Portraits', 'Every outfit slot the game fills. 525 × 700, her face at 50% across and 27% down. A friend wears her day clothes instead of swimwear, sleepwear or a wedding dress.', () => three((g) => WARDROBE[g].map((look, i) => picture(g, { kind: 'portrait', subject: who.value, look, mood: MOODS[i % MOODS.length]! }, look)))],
  ['face', 'Faces', 'All sixteen moods. The second set is 40 pixels, the size of a list.', () => make('div', {}, three((g) => MOODS.map((mood) => picture(g, { kind: 'expression', subject: who.value, mood }, mood))), make('div', { style: 'height:14px' }), three((g) => MOODS.map((mood) => { const p = picture(g, { kind: 'expression', subject: who.value, mood }, ''); p.querySelector('img')!.style.width = '40px'; return p }), '', 8))],
  ['crowd', 'Different women', 'Thirty-six ids, no colours given: her id alone picks her colour, hair and emblem.', () => three((g) => Array.from({ length: 36 }, (_, i) => picture(g, { kind: 'expression', subject: `heroine-${i}` }, '')), '', 9)],
  ['splash', 'Moments', 'Dates, festivals, a wedding, a finisher. After a date night the door closes and nobody is in the picture. Only 68 of the 200 are ever drawn in a romance; pick the friend above to see what everyone else gets.', () => three((g) => MOMENTS.map((look) => picture(g, { kind: 'splash', subject: who.value, look }, look)), '', 2)],
  ['place', 'Places', 'What each id becomes. Pick an hour above to see them all in another light.', () => three((g) => PLACES[g].map((id, i) => { const look = hour.value === 'its own' ? HOURS[g][i % 4]! : at(g); return picture(g, { kind: 'place', subject: id, look }, `${id} · ${look}`) }), '', 3)],
  ['map', 'Maps', 'No names and no pins: the game adds those.', () => three((g) => MAPS[g].map((id) => picture(g, { kind: 'map', subject: id }, id)), '', 2)],
  ['foe', 'The 90 foes', 'Ten peoples a game, nine to a people: a Queen, three Heralds, five Lieutenants.', () => three((g) => FOE_SLOTS.map((id, i) => picture(g, { kind: 'foe', subject: id, look: i % 9 === 0 ? 'attack' : 'idle' }, i % 9 === 0 ? foeLook(g, id).people : FOE_NAMES[i % 9]!)), 'pixel clear', 9)],
  ['file', 'Rank and file', 'Each game’s small fry, by id.', () => three((g) => RANK_AND_FILE[g].flatMap((id) => (['idle', 'broken'] as const).map((look) => picture(g, { kind: 'foe', subject: id, look }, `${id.split('.')[0]} · ${look}`))), 'pixel clear', 4)],
  ['icon', 'Icons', 'By the words in an id. The last row is crests.', () => three((g) => [...ICONS[g], 'party-1', 'party-2', 'party-3', 'party-4', 'party-5', 'party-6', 'party-7', 'party-8'].map((id) => picture(g, { kind: 'icon', subject: id }, id)), '', 8)],
  ['fx', 'Effects', 'Eight frames each.', () => three((g) => EFFECTS[g].map((id) => { const a = standIn({ kind: 'fx', subject: id, game: g }); return make('figure', {}, make('div', { class: 'fx', style: `background-image:url("${a.url}")`, role: 'img', 'aria-label': id }), make('figcaption', {}, id)) }), '', 6)],
  ['sound', 'Music and sounds', 'Made on the spot, by the names each game’s design uses. Start a piece, then bring its layers in and out while it plays.', sounds],
  ['queue', 'The art queue', 'What still has to be drawn for 200 Heroines, by kind. The engine’s own count of what players met goes on top.', () => make('div', { class: 'three' }, ...GAMES.map((g) => { const q = artQueue(g, { heroines: [...HELD, ...CLEARED] }); return make('div', { class: `game ${g}` }, make('h3', {}, `${NAMES[g]}: ${q.rows.length.toLocaleString('en')} pictures`), make('table', {}, make('tr', {}, make('th', {}, 'Kind'), make('th', {}, 'Left'), make('th', {}, 'Size'), make('th', {}, 'Drawn by')), ...SLOT_KINDS.map((k) => make('tr', {}, make('td', {}, k.label), make('td', { class: 'n' }, q.rows.filter((r) => r.slot.kind === k.kind).length.toLocaleString('en')), make('td', {}, `${k.frame.width} × ${k.frame.height}`), make('td', {}, k.artist === 'character' ? 'Character art' : 'Code'))))) }))],
]
void slotKind; void ATTACK
$('lede').textContent = 'Every picture the three games can ask for, drawn by code until the real one lands. Nothing here is anyone: colours and hair come from an id.'
const main = $('main')
/** A section is drawn when it's near the screen, and again when a control changes. */
const seen = new IntersectionObserver((entries) => { for (const e of entries) { const s = e.target as HTMLElement & { fill?: () => void }; if (e.isIntersecting) s.fill?.() } }, { rootMargin: '500px' })
const boxes = SECTIONS.map(([id, title, text, fill]) => { const box = make('div', { style: 'min-height:420px' }), s = make('section', { id }, make('h2', {}, title), make('p', {}, text), box) as HTMLElement & { fill?: () => void; stale?: boolean }; const draw = (): void => { delete s.fill; box.replaceChildren(fill()); box.style.minHeight = '' }; s.fill = draw; main.append(s); $('nav').append(make('a', { href: `#${id}` }, title)); seen.observe(s); return { s, draw } })
$('controls').addEventListener('change', () => { for (const { s, draw } of boxes) { s.fill = draw; seen.unobserve(s); seen.observe(s) } })
