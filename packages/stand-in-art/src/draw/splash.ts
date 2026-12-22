// Full-screen moments: a date, a festival, a wedding, a strike. A place, the hour, and her in it, by the moment's name.
import { chooser, isLook, lookOf, moodOf, type Game, type Look, type Mood } from '../ids.js'
import type { Theme } from '../person.js'
import { personOf } from '../person.js'
import { dress } from '../sprites/wardrobe.js'
import { hsl, mix, hexToRgb, rgbToHsl } from '../sprites/palette.js'
import { burst, Defs, disc, group, line, n, path, poly, rect, svg } from './svg.js'
import { draw, emblem, figure, type Sitter } from './person.js'
import { hourOf, SKIES, TRIM, weatherOf, type Hour, type Weather } from './look.js'
import { PLACE, placeKind, scenery, type PlaceKind } from './place.js'

const W = PLACE.width, H = PLACE.height
export interface Moment { readonly kind: PlaceKind; readonly hour: Hour; readonly weather: Weather; readonly look: Look; readonly mood: Mood; readonly scene: 'figure' | 'door' | 'strike' | 'place'; readonly prop: 'none' | 'cups' | 'cake' | 'petals' | 'fireworks' }

/** Where a numbered date goes, so seven dates are seven different evenings. */
const VENUES: Readonly<Record<Game, readonly (readonly [PlaceKind, Hour, Look, Moment['prop']])[]>> = {
  farm: [['cafe', 'dusk', 'spring', 'cups'], ['park', 'day', 'spring', 'petals'], ['harbour', 'dusk', 'summer', 'none'], ['market', 'dusk', 'outing', 'fireworks'], ['tower', 'night', 'fall', 'none'], ['beach', 'day', 'summer', 'none'], ['rooftop', 'night', 'outing', 'fireworks'], ['library', 'day', 'fall', 'cups']],
  quest: [['tavern', 'night', 'spring', 'cups'], ['river', 'day', 'spring', 'petals'], ['market', 'dusk', 'summer', 'fireworks'], ['hall', 'night', 'outing', 'none'], ['camp', 'night', 'fall', 'none'], ['castle', 'dusk', 'outing', 'none'], ['forest', 'morning', 'summer', 'petals'], ['mountain', 'day', 'winter', 'none']],
  cyberpunk: [['lounge', 'night', 'spring', 'cups'], ['skyline', 'dusk', 'outing', 'none'], ['market', 'night', 'summer', 'none'], ['park', 'dusk', 'fall', 'petals'], ['rooftop', 'night', 'outing', 'fireworks'], ['beach', 'dusk', 'summer', 'none'], ['arena', 'dusk', 'spring', 'none'], ['tower', 'night', 'winter', 'none']],
}
export function momentOf(game: Game, name: string, id: string): Moment {
  const t = name.toLowerCase(), num = Number(/(\d+)/.exec(t)?.[1] ?? 0), v = VENUES[game], c = chooser('moment/' + id + '/' + t)
  const m = (kind: PlaceKind, hour: Hour, look: Look, mood: Mood, scene: Moment['scene'] = 'figure', prop: Moment['prop'] = 'none', weather: Weather = 'clear'): Moment => ({ kind, hour, weather, look, mood, scene, prop })
  if (/night-in|(^|[-/. ])night|ember|invit/.test(t) && !/not-tonight|lantern-night/.test(t)) return m('bedroom', 'night', 'outing', 'loving', 'door')
  if (/not-tonight|farewell|decline/.test(t)) return m('street', 'night', 'outing', 'tender')
  if (/morning/.test(t)) return m('kitchen', 'morning', 'spring', 'tender', 'figure', 'cups')
  // Each world has its own promise (UC64): a wedding, an oath on the Empty Crown, a vow aboard.
  if (/wedding|true-love|vow|oath/.test(t)) return game === 'farm' ? m('chapel', 'day', 'wedding', 'loving', 'figure', 'petals') : game === 'quest' ? m('hall', 'dusk', 'outing', 'loving', 'figure', 'petals') : m('lounge', 'night', 'outing', 'loving')
  // Before the ship comes, she's a voice on a channel, and so are you (UC66).
  if (/channel|call|radio/.test(t) || (game === 'cyberpunk' && /(^|[-/])met/.test(t))) return m('rooftop', 'night', 'spring', 'thinking')
  if (/ending|after|epilogue/.test(t)) return m('rooftop', 'dusk', 'spring', 'loving', 'figure', 'fireworks')
  if (/birthday/.test(t)) return m('cafe', 'dusk', 'outing', 'tearful-joy', 'figure', 'cake')
  if (/strike|battle|limit|signature|finisher|bloom|combat|duel|break/.test(t)) return m(game === 'farm' ? 'well' : game === 'quest' ? 'gate' : 'corridor', 'hollow', /bloom|awaken|limit|finisher/.test(t) ? 'awakened' : 'combat', 'determined', 'strike')
  if (/festival|fair|lantern|fireworks/.test(t)) return m('market', 'dusk', 'outing', 'laughing', 'figure', 'fireworks')
  if (/beach|swim|sea/.test(t)) return m('beach', 'day', 'swimwear', 'happy')
  if (/confess|courtship/.test(t)) return m('rooftop', 'dusk', 'outing', 'flustered', 'figure', 'petals')
  if (/met|meeting|introduc|recruit|opening/.test(t)) return m(game === 'cyberpunk' ? 'street' : 'square', 'day', 'spring', num > 1 ? 'determined' : 'happy')
  if (/gather|crew|party/.test(t)) return m(game === 'cyberpunk' ? 'lounge' : 'tavern', 'dusk', 'spring', 'laughing', 'figure', 'cups')
  if (/lost|crossing|sad|defeat/.test(t)) return m('road', 'dusk', 'fall', 'sad', 'figure', 'none', 'rain')
  if (/spring|summer|fall|winter|season/.test(t)) { const s = /summer/.test(t) || num === 2 ? 'summer' : /fall/.test(t) || num === 3 ? 'fall' : /winter/.test(t) || num === 4 ? 'winter' : 'spring'; return m(s === 'summer' ? 'beach' : s === 'winter' ? 'snowfield' : s === 'fall' ? 'forest' : 'park', s === 'fall' ? 'dusk' : 'day', s, 'happy', 'figure', s === 'spring' ? 'petals' : 'none', s === 'winter' ? 'snow' : s === 'spring' ? 'petals' : 'clear') }
  if (isLook(t.replace(/^date-look-/, ''))) { const look = lookOf(t.replace(/^date-look-/, '')); return m(look === 'pajamas' ? 'bedroom' : look === 'swimwear' ? 'beach' : look === 'workwear' ? (game === 'farm' ? 'farm' : 'workshop') : 'park', 'dusk', look, 'happy') }
  const kind = t ? placeKind(game, t) : null
  if (/date|visit|venue/.test(t) || !kind) { const [k, h, l, p] = num ? v[(num - 1) % v.length]! : c.pick(v); return m(k, h, l, c.pick(['happy', 'tender', 'laughing', 'shy'] as const), 'figure', p) }
  return m(kind, hourOf(t, 'dusk'), 'spring', 'happy')
}

function prop(kind: Moment['prop'], game: Game, defs: Defs, id: string): string {
  const c = chooser('prop/' + id), t = TRIM[game]
  if (kind === 'cups') return rect(0, 836, W, 105, defs.linear([[0, game === 'cyberpunk' ? '#31425f' : '#8a5b3f'], [1, game === 'cyberpunk' ? '#141d30' : '#4a2f28']])) + rect(0, 830, W, 12, game === 'cyberpunk' ? t.line : '#c08d62') + [560, 760].map((x, i) => path(`M${x - 40} 768h80l-12 74h-56Z`, i ? '#f3e8d6' : t.lamp) + line(`M${x + 38} 782q34 16-4 38`, i ? '#f3e8d6' : t.lamp, 9) + line(`M${x - 8} 748q-18-24 4-48t4-46`, '#ffffff', 7, { opacity: 0.4 })).join('')
  if (kind === 'cake') return rect(0, 836, W, 105, '#6b4636') + rect(0, 830, W, 12, '#c08d62') + path('M500 842v-86q130-40 260 0v86Z', '#f7e9d8') + path('M500 756q130-40 260 0v26q-32 24-65 0t-65 0t-65 0t-65 0Z', t.lamp) + [550, 590, 630, 670, 710].map((x, i) => rect(x - 5, 692 + Math.abs(i - 2) * 3, 10, 48, i % 2 ? '#e98aa0' : '#8fc4d8') + path(`M${x} ${664 + Math.abs(i - 2) * 3}q13 18 0 30q-13-12 0-30Z`, '#ffe08a') + disc(x, 680, 60, defs.glow('#ffd36a', 0.5))).join('')
  if (kind === 'petals') return Array.from({ length: 34 }, () => { const x = c.next() * W, y = c.next() * H, k = 0.7 + c.next() * 1.4; return path('M0-12C12-8 12 8 0 12C-10 6-10-6 0-12Z', c.pick(['#f9c4d2', '#ffe1e8', '#f3a9bd']), { opacity: 0.9, transform: `translate(${n(x)} ${n(y)}) rotate(${n(c.next() * 360)}) scale(${n(k)})` }) }).join('')
  if (kind === 'fireworks') return [[300, 190, 1.2], [610, 120, 0.8], [860, 250, 1]].map(([x, y, k], i) => { const col = [t.lamp, '#ff9db0', '#9fe0e8'][i]!; return disc(x!, y!, 190 * k!, defs.glow(col, 0.4)) + Array.from({ length: 14 }, (_, j) => { const a = j / 14 * Math.PI * 2; return line(`M${n(x! + Math.cos(a) * 34 * k!)} ${n(y! + Math.sin(a) * 34 * k!)}L${n(x! + Math.cos(a) * 112 * k!)} ${n(y! + Math.sin(a) * 112 * k!)}`, col, 5 * k!) + disc(x! + Math.cos(a) * 132 * k!, y! + Math.sin(a) * 132 * k!, 6 * k!, '#fff6dc') }).join('') }).join('')
  return ''
}
/** The evening's end: her door, closed, with the lamp lit behind it. Nobody is in the picture. */
function door(game: Game, colour: string, defs: Defs): string {
  const s = SKIES[game].night, t = TRIM[game], cyber = game === 'cyberpunk', wall = cyber ? '#1e2a40' : game === 'quest' ? '#5a4b46' : '#5d4460', frame = cyber ? '#5e6e88' : '#7a5038', [h, sat] = rgbToHsl(hexToRgb(colour)), leaf = mix(hsl(h, Math.min(0.5, sat), 0.36), wall, 0.2), warm = '#ffd08a'
  let o = rect(0, 0, W, H, defs.linear([[0, mix(wall, s.near, 0.6)], [0.6, wall], [1, mix(wall, s.near, 0.4)]])) + (cyber ? line('M0 180H1672M0 700H1672M420 0V941M1252 0V941', '#0c1424', 9) + line('M0 188H1672', t.line, 3, { opacity: 0.6 }) : game === 'quest' ? line('M0 150H1672M0 560H1672M330 0V941M1342 0V941', '#3a2a28', 34) : line(Array.from({ length: 24 }, (_, i) => `M${i * 72} 0V941`).join(''), mix(wall, s.near, 0.3), 3, { opacity: 0.6 }))
  o += rect(0, 846, W, 95, mix(frame, s.near, 0.5)) + poly([[640, 846], [1032, 846], [1220, H], [452, H]], warm, { opacity: 0.4 }) + disc(836, 852, 420, defs.glow(warm, 0.6))
  const outline = game === 'quest' ? 'M630 850V330Q836 130 1042 330V850Z' : cyber ? 'M640 850V260L700 200H972L1032 260V850Z' : 'M640 850V210H1032V850Z'
  o += path(outline, warm, { stroke: frame, 'stroke-width': 34, 'stroke-linejoin': 'round' }) + path(outline, leaf, { transform: 'translate(836 846) scale(.955 .975) translate(-836 -850)' })
  o += cyber ? line('M836 240V820', '#0c1424', 9) + rect(690, 470, 292, 14, t.line, { opacity: 0.8 }) + rect(1090, 470, 66, 110, '#0c1424', { rx: 10 }) + disc(1123, 508, 13, '#7dffb0') : line(game === 'quest' ? 'M740 300V820M836 250V820M932 300V820' : 'M700 280H972V500H700ZM700 560H972V790H700Z', mix(leaf, s.near, 0.4), 8) + disc(990, 580, 17, '#e8bd5c')
  o += group(path(emblem('horseshoe'), cyber ? t.line : '#e8bd5c'), { transform: 'translate(836 400) scale(2.1)' })
  const lampX = 1190, lampY = cyber ? 330 : 380
  o += disc(lampX, lampY, 300, defs.glow(t.lamp, 0.75)) + (cyber ? rect(lampX - 50, lampY - 8, 100, 14, mix(t.lamp, '#ffffff', 0.4), { rx: 7 }) : line(`M${lampX - 70} ${lampY - 90}h70v34`, '#2c2036', 9) + path(`M${lampX - 38} ${lampY}C${lampX - 38} ${lampY - 58} ${lampX + 38} ${lampY - 58} ${lampX + 38} ${lampY}S${lampX - 38} ${lampY + 58} ${lampX - 38} ${lampY}Z`, mix(t.lamp, '#fff3d0', 0.35)))
  // Two pairs of shoes on the mat say the rest.
  const shoe = (x: number, c: string, k: number): string => path(`M${x} 890q4-30 26-30l12 14q30 6 34 20v10H${x}Z`, c, { transform: `scale(1)` }) + path(`M${x + 84} 890q4-30 26-30l12 14q30 6 34 20v10h-72Z`, mix(c, '#000000', 0.16 * k))
  return o + rect(620, 890, 432, 30, mix(leaf, '#1a1020', 0.4), { rx: 8 }) + shoe(650, mix(colour, '#3a2430', 0.35), 1) + shoe(860, '#4a4458', 1) + rect(0, 0, W, H, defs.linear([[0, s.near, 0.5], [0.4, s.near, 0], [1, s.near, 0.35]]))
}

export interface SplashRequest { readonly game: Game; readonly subject: string; readonly name: string; readonly theme?: Theme; readonly mood?: string; readonly sitter?: (look: Look, mood: Mood) => Sitter; /** Others in the picture with her. */ readonly others?: readonly Sitter[] }
export function splash(q: SplashRequest, corner: string): string {
  const { game, subject, name } = q, defs = new Defs(), m = momentOf(game, name, subject), person = personOf(subject, q.theme), mood = q.mood ? moodOf(q.mood) : m.mood
  if (m.scene === 'door') return svg(W, H, defs, door(game, person.theme, defs) + corner)
  const back = scenery({ game, id: `${subject}/${name}`, kind: m.kind, hour: m.hour, weather: m.weather === 'clear' ? weatherOf(name) : m.weather }, defs)
  if (m.scene === 'place') return svg(W, H, defs, back + corner)
  const wear = dress(game, m.look), sitter: Sitter = q.sitter?.(m.look, mood) ?? { game, person, outfit: wear.outfit, mood, traits: wear.wings ? { wings: wear.wings } : {}, ...(m.look === 'wedding' ? { cloth: '#f4eee6' } : {}) }
  const stand = (s: Sitter, x: number, k: number, y = 0): string => group(figure(draw(s), game, defs), { transform: `translate(${n(x - 262 * k)} ${n(H - 700 * k + y)}) scale(${n(k)})` })
  let front = ''
  if (m.scene === 'strike') {
    const col = game === 'cyberpunk' ? hsl(rgbToHsl(hexToRgb(person.theme))[0], 1, 0.64) : mix(person.theme, '#fff0c4', 0.35)
    front += group(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, w = 0.018 + (i % 3) * 0.012; return poly([[1010 + Math.cos(a) * 330, 430 + Math.sin(a) * 330], [1010 + Math.cos(a - w) * 1700, 430 + Math.sin(a - w) * 1700], [1010 + Math.cos(a + w) * 1700, 430 + Math.sin(a + w) * 1700]], i % 2 ? '#ffffff' : col, { opacity: 0.32 }) }).join('')) + disc(1010, 430, 520, defs.glow(col, 0.7))
      + path('M-40 780Q560 800 1010 430Q1330 160 1720 40Q1400 260 1090 540Q640 900-40 860Z', col, { opacity: 0.55 }) + path('M60 812Q620 800 1040 460Q1330 220 1640 90Q1360 270 1070 520Q640 850 60 828Z', '#ffffff', { opacity: 0.9 })
  }
  const others = (q.others ?? []).slice(0, 4), slots = others.length ? [700, 1360, 420, 1580].slice(0, others.length) : []
  front += others.map((s, i) => stand(s, slots[i]!, 1.02, 70)).join('') + stand(sitter, m.scene === 'strike' ? 1040 : others.length ? 1040 : 1130, 1.24, 26)
  return svg(W, H, defs, back + front + prop(m.prop, game, defs, subject + name) + (m.scene === 'strike' ? group(path(burst(0, 0, 4, 74, 13), '#ffffff'), { transform: 'translate(600 700)' }) : '') + corner)
}
