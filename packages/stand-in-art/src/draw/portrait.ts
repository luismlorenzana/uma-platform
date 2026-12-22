// The portrait and the face: a person before her game's backdrop.
import type { Game } from '../ids.js'
import { hsl, hexToRgb, mix, rgbToHsl } from '../sprites/palette.js'
import { Defs, disc, group, line, oval, path, poly, rect, svg } from './svg.js'
import { draw, emblem, figure, moodMark, type Sitter } from './person.js'
import { chooser } from '../ids.js'
import { TRIM } from './look.js'

export const PORTRAIT = { width: 525, height: 700 } as const
/** The square the face is cut from, in portrait units. */
export const FACE_VIEW = [142, 28, 240, 240] as const

function backdrop(s: Sitter, defs: Defs): string {
  const { game, person: p } = s, [h, sat] = rgbToHsl(hexToRgb(p.theme)), c = chooser('back/' + p.id), W = 525, H = 700, t = TRIM[game]
  if (game === 'farm') {
    // Dusk paper, a great lantern behind her, small ones far off.
    const low = mix(hsl(h, Math.min(0.5, sat), 0.62), '#f3b46b', 0.55), high = mix(hsl(h, Math.min(0.45, sat), 0.3), '#33264f', 0.62)
    let out = rect(0, 0, W, H, defs.linear([[0, high], [0.62, mix(high, low, 0.62)], [1, low]])) + disc(262, 236, 330, defs.glow('#ffd58c', 0.85)) + disc(262, 236, 172, '#ffdc9a', { opacity: 0.3 }) + disc(262, 236, 172, 'none', { stroke: '#ffe9bd', 'stroke-width': 3, opacity: 0.6 })
    for (let i = 0; i < 7; i++) { const x = 30 + i * 78 + c.next() * 24, y = 40 + c.next() * 230, r = 9 + c.next() * 13; if (Math.abs(x - 262) < 120 && y > 60) continue; out += line(`M${x} 0V${y - r}`, '#2c2036', 1.4, { opacity: 0.35 }) + oval(x, y, r * 2.6, r * 2.8, defs.glow('#ffcf7d', 0.55)) + path(`M${x - r} ${y}C${x - r} ${y - r * 1.25} ${x + r} ${y - r * 1.25} ${x + r} ${y}S${x - r} ${y + r * 1.25} ${x - r} ${y}Z`, '#ffc765') + rect(x - r * 0.45, y - r * 1.06, r * 0.9, r * 0.24, '#6d4630') + rect(x - r * 0.45, y + r * 0.84, r * 0.9, r * 0.24, '#6d4630') }
    return out + path('M0 560Q120 512 262 548T525 530V700H0Z', mix(high, low, 0.3), { opacity: 0.55 }) + path('M0 626Q150 580 300 616T525 600V700H0Z', high, { opacity: 0.6 })
  }
  if (game === 'quest') {
    // A field parted in her colours, strewn with her emblem, in a gilt arch.
    const a = mix(hsl(h, Math.min(0.5, sat), 0.42), '#4b3a34', 0.34), b = mix(hsl(h + 180, 0.22, 0.32), '#33282c', 0.5), strewn = defs.pattern([92, 92], group(path(emblem(p.emblem), '#f3dfa8', { opacity: 0.2 }), { transform: 'translate(24 26) scale(.62)' }) + group(path(emblem(p.emblem), '#f3dfa8', { opacity: 0.2 }), { transform: 'translate(70 72) scale(.62)' }))
    return rect(0, 0, W, H, mix(t.paper, '#8a6a3c', 0.3)) + group(rect(0, 0, W, H, a) + path('M262 0H525V700H262Z', b) + rect(0, 0, W, H, strewn) + disc(262, 236, 320, defs.glow('#ffe7b0', 0.55)) + [0, 1, 2, 3, 4].map((i) => line(`M${-60 + i * 150} 720L${70 + i * 150} -20`, '#fff2cf', 26, { opacity: 0.045 })).join(''), { 'clip-path': defs.clip(path('M30 700V250C30 110 130 32 262 32S495 110 495 250V700Z', '#000')) })
      + line('M30 704V250C30 110 130 32 262 32S495 110 495 250V704', '#6d4c1f', 15) + line('M30 704V250C30 110 130 32 262 32S495 110 495 250V704', t.line, 9) + line('M43 704V252C43 120 138 46 262 46S482 120 482 252V704', t.line, 2.4)
      + [[34, 40], [491, 40]].map(([x, y]) => group(path(emblem(p.emblem), t.line), { transform: `translate(${x} ${y}) scale(.9)` })).join('')
  }
  const neon = hsl(h, 0.95, 0.62), grid = defs.pattern([36, 36], line('M0 .5H36M.5 0V36', '#7fb7e8', 1, { opacity: 0.13 }))
  return rect(0, 0, W, H, defs.linear([[0, '#1a2436'], [0.6, '#0f1727'], [1, '#080c16']])) + poly([[0, 0], [190, 0], [60, 700], [0, 700]], '#24324a', { opacity: 0.55 }) + poly([[525, 90], [525, 700], [360, 700], [470, 90]], '#1b2739', { opacity: 0.8 }) + rect(0, 0, W, H, grid) + disc(262, 236, 300, defs.glow(neon, 0.42))
    + [[17, 0.16], [9, 0.4], [3.4, 1]].map(([w, a]) => tagRing(neon, w!, a!)).join('') + line('M20 64V20H64M505 64V20H461M20 636V680H64M505 636V680H461', t.line, 3) + rect(20, 600, 6, 22, t.lamp) + rect(499, 78, 6, 40, neon) + [0, 1, 2, 3, 4].map((i) => rect(488, 130 + i * 11, 17 - i * 2, 4, t.line, { opacity: 0.6 })).join('')
}
const tagRing = (colour: string, w: number, a: number): string => disc(262, 226, 186, 'none', { stroke: colour, 'stroke-width': w, opacity: a, 'stroke-dasharray': w < 5 ? '820 60 180 110' : undefined })
const scan = (game: Game, defs: Defs): string => game === 'cyberpunk' ? rect(0, 0, 525, 700, defs.pattern([8, 5], rect(0, 0, 8, 1.6, '#04070f', { opacity: 0.28 }))) : ''

export interface PortraitOptions { /** False leaves the backdrop out, to stand her over a place. */ backdrop?: boolean }
export function portrait(s: Sitter, corner: string, options: PortraitOptions = {}): string {
  const defs = new Defs(), d = draw(s), solid = options.backdrop !== false
  const body = (solid ? backdrop(s, defs) : '') + figure(d, s.game, defs) + moodMark(d, s.game) + (solid ? scan(s.game, defs) : '') + corner
  return svg(PORTRAIT.width, PORTRAIT.height, defs, body)
}
/** A creature's picture on the same backdrop, whole or as a square. */
export function creatureCard(s: Sitter, image: string, corner: string, face: boolean): string {
  const defs = new Defs(), body = backdrop(s, defs) + `<image href="${image}" width="525" height="700"/>` + scan(s.game, defs)
  return face ? svg(192, 192, defs, body, [12, 150, 500, 500]) : svg(PORTRAIT.width, PORTRAIT.height, defs, body + corner)
}
export function expression(s: Sitter, corner: string, size = 192): string {
  const defs = new Defs(), d = draw(s), [x, y, w] = FACE_VIEW
  return svg(size, size, defs, backdrop(s, defs) + figure(d, s.game, defs) + group(moodMark(d, s.game), { transform: 'translate(-26 -36)' }) + group(corner, { transform: `translate(${x} ${y}) scale(${w / 525})` }), FACE_VIEW)
}
