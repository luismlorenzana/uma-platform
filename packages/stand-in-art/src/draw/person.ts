// A person, head to thigh, at the art team's portrait frame (525 × 700, her chin at (262, 254)). One set of paths, dressed from
// the same wardrobe as her sprite, so the portrait and the figure on the stage are plainly the same woman.
import type { Game, Mood } from '../ids.js'
import type { Emblem, Person } from '../person.js'
import { hexToRgb, hsl, mix, rgbToHsl } from '../sprites/palette.js'
import { MAT, type HairStyle, type Outfit, type Traits } from '../sprites/body.js'
import { burst, Defs, disc, group, limb, line, n, oval, path, poly, rect, type P } from './svg.js'
import { face, FEELINGS, mark, type Feeling } from './face.js'
import { TRIM } from './look.js'

export interface Sitter {
  readonly game: Game; readonly person: Person; readonly outfit: Outfit; readonly mood: Mood
  readonly traits?: Partial<Traits>; readonly skin?: string; readonly cloth?: string; readonly foe?: boolean
}
/** Everything one figure is painted with. */
export interface Paint { skin: string; skinShade: string; hair: string; hairShade: string; hairLight: string; cloth: string; clothShade: string; clothLight: string; second: string; secondShade: string; trim: string; metal: string; metalShade: string; rim: string; ink: string; glow: string }

export function paintOf(s: Pick<Sitter, 'game' | 'person' | 'skin' | 'cloth'>): Paint {
  const { game, person: p } = s, [h, sat0, l0] = rgbToHsl(hexToRgb(p.theme)), sat = Math.min(h > 75 && h < 165 ? 0.5 : 0.7, sat0), l = Math.max(0.32, Math.min(0.62, l0)), cyber = game === 'cyberpunk'
  const shadow = game === 'farm' ? '#3a2b52' : game === 'quest' ? '#2c2440' : '#0b1530', warm = game === 'farm' ? '#ffdca0' : game === 'quest' ? '#fff0cf' : '#cfefff'
  const cloth = s.cloth ?? (cyber ? mix(hsl(h, sat, l), '#1c2740', 0.5) : hsl(h, sat, l)), hair = cyber ? mix(p.hairColour, '#101a30', 0.42) : p.hairColour, skin = s.skin ?? (cyber ? mix(hsl(h, sat * 0.5, 0.7), '#a9bdd6', 0.6) : mix(hsl(h, sat * 0.5, 0.84), '#f9dcc6', 0.86))
  const second = cyber ? mix(hsl(h, sat * 0.6, 0.26), '#141d30', 0.55) : hsl(h + (game === 'quest' ? -18 : 14), sat * 0.62, l * 0.6), metal = cyber ? '#64758f' : game === 'quest' ? '#aab1c1' : '#c8bba3'
  return {
    skin, skinShade: mix(skin, mix(mix(hair, '#a8584e', 0.5), shadow, 0.25), 0.26), hair, hairShade: mix(hair, shadow, 0.45), hairLight: mix(hair, warm, 0.34), cloth, clothShade: mix(cloth, shadow, 0.42), clothLight: mix(cloth, warm, 0.3),
    second, secondShade: mix(second, shadow, 0.45), trim: cyber ? hsl(h, 0.95, 0.64) : p.accent, metal, metalShade: mix(metal, shadow, 0.5), rim: game === 'farm' ? '#ffc772' : game === 'quest' ? '#f2d187' : hsl(h, 1, 0.7), ink: TRIM[game].ink, glow: cyber ? hsl(h, 1, 0.68) : mix(p.accent, '#fff3cf', 0.55),
  }
}

/** An emblem about 40 units across, around (0, 0): each Heroine keeps one. */
export function emblem(kind: Emblem): string {
  switch (kind) {
    case 'star': return burst(0, 0, 5, 21, 9)
    case 'moon': return 'M8-19A20 20 0 1 0 8 19A15.6 15.6 0 1 1 8-19Z'
    case 'leaf': return 'M0-22C18-10 18 10 0 22C-18 10-18-10 0-22ZM-1.4-14V18H1.4V-14Z'
    case 'flower': return [0, 72, 144, 216, 288].map((a) => { const t = (a - 90) * Math.PI / 180, x = Math.cos(t) * 11, y = Math.sin(t) * 11; return `M${n(x - 8.6)} ${n(y)}a8.6 8.6 0 1 0 17.2 0a8.6 8.6 0 1 0-17.2 0Z` }).join('')
    case 'ribbon': return 'M0-3L-22-14V14L0 4L22 14V-14ZM-5 6L-13 24L-4 19L0 8L4 19L13 24L5 6Z'
    case 'drop': return 'M0-23C15-3 16 4 16 8A16 14 0 0 1-16 8C-16 4-15-3 0-23Z'
    case 'flame': return 'M1-24C17-13 20 2 15 13C11 21 5 23 0 23C-8 23-17 16-16 4C-15-3-9-7-7-13C-3-10-1-6-1-2C4-8 4-17 1-24Z'
    case 'diamond': return 'M0-23L17 0L0 23L-17 0Z'
    case 'clover': return 'M0-2C-9-22-22-8-3 0C-23 6-10 20 0 3C10 20 23 6 3 0C22-8 9-22 0-2ZM-1.6 4L-4 23H4L1.6 4Z'
    case 'feather': return 'M14-22C-8-18-18 0-12 14L-18 23H-13L-8 16C8 16 18-2 14-22Z'
    case 'wave': return 'M-22 10C-22-14 0-22 14-10C4-12-2-4 4 2C10 8 18 4 22 0C20 16 2 20-8 14C-13 11-18 10-22 10Z'
    case 'horseshoe': return 'M-15 20C-26-6-14-22 0-22S26-6 15 20H7C15-2 9-13 0-13S-15-2-7 20Z'
  }
}

const SHOULDERS = 'M236 288C210 300 180 304 164 326C160 350 174 374 186 398C196 422 204 440 206 462C200 500 180 540 172 600L166 704H358L352 600C344 540 324 500 318 462C320 440 328 422 338 398C350 374 364 350 360 326C344 304 314 300 288 288C282 300 242 300 236 288Z'
const TORSO = 'M226 294C204 302 180 306 168 326C163 350 176 374 187 398C197 422 205 440 206 462C206 470 205 474 204 480H320C319 474 318 470 318 462C319 440 327 422 337 398C348 374 361 350 356 326C344 306 320 302 298 294C290 322 234 322 226 294Z'
const HIPS = 'M204 470C198 506 180 542 172 600L166 704H358L352 600C344 542 326 506 320 470Z'

function hairBack(style: HairStyle): string {
  switch (style) {
    case 'long': return 'M206 150C176 210 182 300 170 380C162 440 170 500 186 540C214 520 236 540 262 530C290 542 312 520 340 540C356 500 362 440 354 380C342 300 348 210 318 150Z'
    case 'wavy': return 'M204 150C168 200 186 260 158 312C136 356 172 380 156 430C150 462 176 486 206 476C240 486 284 486 318 476C348 486 374 462 368 430C352 380 388 356 366 312C338 260 356 200 320 150Z'
    case 'ponytail': return 'M300 120C352 104 392 150 388 222C386 300 414 350 392 430C382 400 360 392 352 340C342 280 348 210 306 166Z'
    case 'twin': return 'M208 132C164 112 128 160 134 226C140 300 104 360 124 446C146 420 164 400 170 340C176 280 174 210 212 174ZM316 132C360 112 396 160 390 226C384 300 420 360 400 446C378 420 360 400 354 340C348 280 350 210 312 174Z'
    case 'braid': return 'M204 160C190 220 200 262 214 284H310C324 262 334 220 320 160ZM296 262C330 280 344 312 336 344C354 366 350 392 336 408C348 430 342 456 326 468L320 500L306 470C292 452 292 432 304 412C290 392 292 368 306 348C296 322 290 292 282 276Z'
    case 'bun': return 'M204 160C190 214 200 256 216 280H308C324 256 334 214 320 160ZM262 40C300 40 316 66 312 92C308 118 288 126 262 126S216 118 212 92C208 66 224 40 262 40Z'
    case 'bob': return 'M206 150C178 190 178 250 186 284C208 296 226 284 236 288H288C298 284 316 296 338 284C346 250 346 190 318 150Z'
    case 'short': return 'M208 150C188 190 190 232 202 262C218 262 228 256 236 262H288C296 256 306 262 322 262C334 232 336 190 316 150Z'
  }
}
const FRINGES = [
  'M212 200C200 140 224 106 264 104C308 104 326 146 312 200C308 184 304 172 294 160C290 172 286 178 278 184C278 172 274 164 268 156C262 170 250 180 238 184C240 174 238 166 234 160C222 170 216 184 212 200Z',
  'M212 204C198 144 218 104 262 104C306 104 326 144 312 204C306 182 298 164 278 146C262 166 236 176 218 178C214 188 212 196 212 204Z',
  'M212 202C200 142 220 104 262 104C304 104 324 142 312 202C308 188 304 180 300 178H224C220 180 216 188 212 202Z',
  'M212 204C198 146 218 104 262 104C306 104 326 146 312 204C310 182 296 156 262 140C228 156 214 182 212 204Z',
]
/** Side locks that frame the face, by the same number as the fringe. */
const LOCKS = ['M212 176C202 210 206 250 214 280C222 262 222 230 218 200ZM312 176C322 210 318 250 310 280C302 262 302 230 306 200Z', 'M212 180C206 206 208 226 212 244C219 230 219 212 217 196ZM312 170C324 210 322 262 310 296C300 270 302 230 306 198Z', 'M211 176C202 214 206 254 210 286L222 272C220 240 220 220 218 194ZM313 176C322 214 318 254 314 286L302 272C304 240 304 220 306 194Z', '']

/** One Uma's ear, its base at (0, 0), pointing up. */
const EAR = 'M-15 8C-24-20-13-56 3-76C17-56 24-20 14 8Z', EAR_IN = 'M-8 2C-13-20-6-44 3-58C11-44 14-20 8 2Z'
function ears(kind: Traits['ears'], angle: number, c: Paint): string {
  const pair = (d: string, inner: string, x: number, y: number, spread: number): string => [-1, 1].map((side) => group(path(d, c.hair) + (inner ? path(inner, c.skinShade) : ''), { transform: `translate(${262 + side * x} ${y}) rotate(${n(side * spread)}) scale(${side} 1)` })).join('')
  switch (kind) {
    case 'uma': return pair(EAR, EAR_IN, 31, 122, angle)
    case 'cat': return pair('M-20 10C-22-14-12-40 0-52C14-38 22-14 20 10Z', 'M-11 4C-12-12-6-28 0-36C8-26 12-12 11 4Z', 34, 126, angle * 0.6 + 12)
    case 'fox': return pair('M-21 10C-24-20-14-56-2-74C14-54 24-18 21 10Z', 'M-12 4C-14-18-8-42-2-54C8-38 14-16 12 4Z', 34, 126, angle * 0.6 + 14)
    case 'wolf': return pair('M-18 10C-22-16-14-46-2-62C12-44 20-16 18 10Z', 'M-10 4C-12-14-8-34-2-44C6-32 11-14 10 4Z', 34, 126, angle * 0.6 + 10)
    case 'round': return pair('M-19 8C-26-18-14-32 0-32S26-18 19 8Z', 'M-10 4C-14-12-8-20 0-20S14-12 10 4Z', 38, 128, angle * 0.5 + 18)
    case 'long': return [-1, 1].map((s) => path(`M${262 + s * 48} 188C${262 + s * 62} 180 ${262 + s * 84} 172 ${262 + s * 104} 156C${262 + s * 96} 184 ${262 + s * 76} 206 ${262 + s * 50} 210Z`, c.skin) + line(`M${262 + s * 58} 194Q${262 + s * 76} 186 ${262 + s * 90} 172`, c.skinShade, 3)).join('')
    case 'fin': return [-1, 1].map((s) => path(`M${262 + s * 48} 180L${262 + s * 92} 150L${262 + s * 84} 176L${262 + s * 104} 184L${262 + s * 84} 196L${262 + s * 90} 218L${262 + s * 50} 210Z`, c.trim, { opacity: 0.92 }) + line(`M${262 + s * 52} 192L${262 + s * 84} 164M${262 + s * 52} 196L${262 + s * 94} 186M${262 + s * 52} 202L${262 + s * 82} 210`, c.hairShade, 2.4)).join('')
    default: return ''
  }
}
function horns(kind: Traits['horns'], c: Paint): string {
  const both = (draw: (s: number) => string): string => draw(-1) + draw(1), X = (s: number, x: number): number => 262 + s * x
  switch (kind) {
    case 'ram': return both((s) => line(`M${X(s, 30)} 124C${X(s, 62)} 92 ${X(s, 92)} 124 ${X(s, 82)} 160C${X(s, 76)} 184 ${X(s, 54)} 180 ${X(s, 58)} 164`, c.metalShade, 21) + line(`M${X(s, 30)} 122C${X(s, 62)} 90 ${X(s, 90)} 122 ${X(s, 80)} 158C${X(s, 75)} 178 ${X(s, 58)} 176 ${X(s, 60)} 165`, c.trim, 14))
    case 'small': return both((s) => path(`M${X(s, 20)} 118C${X(s, 24)} 96 ${X(s, 34)} 84 ${X(s, 30)} 66C${X(s, 44)} 84 ${X(s, 48)} 102 ${X(s, 40)} 124Z`, c.trim))
    case 'dragon': return both((s) => path(`M${X(s, 26)} 120C${X(s, 40)} 90 ${X(s, 70)} 74 ${X(s, 84)} 38C${X(s, 88)} 84 ${X(s, 70)} 112 ${X(s, 50)} 132Z`, c.trim) + line(`M${X(s, 44)} 108L${X(s, 54)} 118M${X(s, 58)} 92L${X(s, 68)} 102`, c.metalShade, 3))
    case 'antler': return both((s) => line(`M${X(s, 24)} 118C${X(s, 34)} 86 ${X(s, 58)} 72 ${X(s, 56)} 30M${X(s, 46)} 82C${X(s, 66)} 78 ${X(s, 76)} 66 ${X(s, 82)} 50M${X(s, 34)} 98C${X(s, 24)} 84 ${X(s, 22)} 72 ${X(s, 26)} 58`, c.trim, 7))
    case 'ice': return poly([[196, 128], [204, 62], [220, 120], [234, 40], [250, 114], [262, 22], [274, 114], [290, 40], [304, 120], [320, 62], [328, 128], [262, 140]], c.glow, { opacity: 0.94 }) + line('M204 62L214 122M234 40L242 116M262 22V112M290 40L282 116M320 62L310 122', '#ffffff', 2, { opacity: 0.8 })
    default: return ''
  }
}

/** Where both hands go, and the sleeves on the way. Elbows bend the way a person's do. */
const ARMS: Readonly<Record<Feeling['hands'], readonly [readonly [P, P, P], readonly [P, P, P], 'front' | 'back']>> = {
  rest: [[[182, 330], [160, 436], [172, 532]], [[342, 330], [364, 436], [352, 532]], 'back'],
  hip: [[[182, 330], [160, 436], [172, 532]], [[342, 330], [408, 424], [338, 482]], 'back'],
  think: [[[182, 330], [196, 446], [304, 440]], [[342, 330], [366, 422], [300, 278]], 'front'],
  heart: [[[182, 330], [164, 432], [258, 404]], [[342, 330], [364, 436], [352, 532]], 'front'],
  clasp: [[[182, 330], [168, 440], [252, 508]], [[342, 330], [356, 440], [272, 508]], 'front'],
  cross: [[[182, 330], [170, 432], [316, 410]], [[342, 330], [354, 436], [208, 424]], 'front'],
  cheer: [[[182, 330], [160, 436], [172, 532]], [[342, 330], [396, 398], [372, 292]], 'front'],
  laugh: [[[182, 330], [160, 424], [240, 452]], [[342, 330], [372, 404], [310, 268]], 'front'],
}
const hand = (p: P, from: P, c: Paint, gloved: boolean): string => {
  const a = Math.atan2(p[1] - from[1], p[0] - from[0]) * 180 / Math.PI - 90
  return group(path('M-11-6C-13 8-10 22-4 30C1 33 7 31 9 26C13 16 13 4 10-6Z', gloved ? c.metal : c.skin) + path('M9-2C17 4 18 14 14 20C10 18 8 10 7 4Z', gloved ? c.metalShade : c.skin) + line('M-3 28L-4 14M3 29L2 15', gloved ? c.metalShade : c.skinShade, 1.8), { transform: `translate(${n(p[0])} ${n(p[1])}) rotate(${n(a)})` })
}

export interface Drawn { /** Behind her body. */ back: string; body: string; head: string; /** The outline of all of her, to light from behind. */ shape: string; tilt: number; feeling: Feeling; paint: Paint }

export function draw(s: Sitter): Drawn {
  const c = paintOf(s), o = s.outfit, f = FEELINGS[s.mood], t: Partial<Traits> = { ears: 'uma', tail: 'uma', ...s.traits }, p = s.person, bare = o.arms === MAT.skin
  const by = (m: number | undefined): [string, string] => m === MAT.skin ? [c.skin, c.skinShade] : m === MAT.cloth2 ? [c.second, c.secondShade] : m === MAT.trim ? [c.trim, mix(c.trim, c.ink, 0.35)] : m === MAT.metal ? [c.metal, c.metalShade] : m === MAT.boot ? [c.secondShade, c.ink] : [c.cloth, c.clothShade]
  const [arm, armShade] = by(o.arms), [top, topShade] = by(o.top), [legs, legShade] = by(o.legs), [skirt, skirtShade] = by(o.skirt?.mat ?? MAT.cloth)
  let back = '', body = '', shape = ''
  const tailUp = f.tail * 36

  if (t.wings) back += t.wings === 'fairy' ? [-1, 1].map((k) => path(`M${262 + k * 60} 380C${262 + k * 150} 180 ${262 + k * 300} 120 ${262 + k * 288} 220C${262 + k * 280} 300 ${262 + k * 190} 380 ${262 + k * 60} 400Z`, c.glow, { opacity: 0.5 }) + path(`M${262 + k * 60} 400C${262 + k * 170} 400 ${262 + k * 262} 440 ${262 + k * 236} 520C${262 + k * 200} 580 ${262 + k * 110} 500 ${262 + k * 60} 430Z`, c.trim, { opacity: 0.42 }) + line(`M${262 + k * 64} 390Q${262 + k * 170} 250 ${262 + k * 270} 190M${262 + k * 64} 410Q${262 + k * 160} 440 ${262 + k * 220} 510`, c.rim, 2.4, { opacity: 0.8 })).join('')
    : [-1, 1].map((k) => path(`M${262 + k * 50} 360C${262 + k * 90} 240 ${262 + k * 130} 170 ${262 + k * 170} 120C${262 + k * 220} 140 ${262 + k * 262} 190 ${262 + k * 290} 260Q${262 + k * 236} 262 ${262 + k * 226} 330Q${262 + k * 176} 312 ${262 + k * 158} 392Q${262 + k * 116} 372 ${262 + k * 70} 430Z`, c.secondShade) + line(`M${262 + k * 60} 380Q${262 + k * 110} 230 ${262 + k * 170} 122M${262 + k * 170} 122Q${262 + k * 200} 220 ${262 + k * 224} 326M${262 + k * 170} 122Q${262 + k * 160} 250 ${262 + k * 158} 388`, c.trim, 4)).join('')
  if (o.cape) back += path('M176 306C130 420 120 560 96 704H428C404 560 394 420 348 306Z', c.secondShade) + path('M176 306C150 420 146 560 138 704H190C190 560 196 420 210 320Z', c.second)
  if (o.veil) back += path('M212 112C150 220 120 460 104 704H420C404 460 374 220 312 112Z', '#ffffff', { opacity: 0.34 }) + line('M212 118C160 230 136 460 122 700M312 118C364 230 388 460 402 700', '#ffffff', 2.4, { opacity: 0.7 })
  if (t.tail === 'uma') back += group(path('M318 540C372 520 430 540 438 604C444 650 430 690 420 720H384C392 680 396 640 376 614C356 592 336 586 318 588Z', c.hair) + line('M340 560C390 556 414 596 408 700', c.hairLight, 4, { opacity: 0.6 }), { transform: `rotate(${n(-tailUp * 0.5)} 320 560)` })
  else if (t.tail === 'fox' || t.tail === 'wolf') { const k = t.tails ?? 1; for (let i = 0; i < Math.min(5, k); i++) back += group(path('M312 580C360 520 420 440 484 420C494 490 470 590 392 640C360 656 324 640 312 620Z', i % 2 ? c.hairShade : c.hair) + path('M484 420C494 450 488 490 474 520C462 500 456 470 460 434Z', c.trim), { transform: `rotate(${n((i - (k - 1) / 2) * 21 + (i > 0 ? 0 : 0))} 312 600)` }) }
  else if (t.tail === 'cat' || t.tail === 'lion' || t.tail === 'spade') back += line('M316 590C390 610 440 560 424 490C414 450 440 420 466 424', t.tail === 'lion' ? c.skin : c.hair, t.tail === 'spade' ? 10 : 15) + (t.tail === 'lion' ? oval(470, 424, 22, 16, c.hair) : t.tail === 'spade' ? path('M458 404L500 424L458 446Q468 424 458 404Z', c.hair) : '')
  else if (t.tail === 'snake' || t.tail === 'lizard' || t.tail === 'fin') back += path('M312 560C390 560 450 600 470 700L510 720H400C390 670 350 640 312 640Z', c.second) + line('M336 588C396 590 438 640 452 712', c.trim, 5, { 'stroke-dasharray': '3 13' }) + (t.tail === 'fin' ? path('M452 640L520 560L508 640L524 700L470 700Z', c.trim, { opacity: 0.8 }) : '')
  const hb = hairBack(t.hair ?? p.hair)
  back += path(hb, c.hairShade)
  shape += hb + (o.cape ? 'M176 306C130 420 120 560 96 704H428C404 560 394 420 348 306Z' : '')

  // The body under the clothes, then the clothes.
  body += path(SHOULDERS, c.skin) + path('M242 226V292C248 304 276 304 282 292V226Z', c.skin) + path('M242 244C250 262 274 262 282 244V262C274 280 250 280 242 264Z', c.skinShade)
  shape += SHOULDERS
  body += path(HIPS, legs) + path('M262 548C258 600 254 660 250 706H274C270 660 266 600 262 548Z', mix(c.secondShade, c.ink, 0.35)) + path('M330 520C338 580 342 640 340 704H358L352 600C344 560 336 536 330 520Z', legShade, { opacity: 0.6 })
  if (o.skirt) { const wide = o.skirt.flare * 46 + 8, hem = 470 + o.skirt.long * 420, d = `M206 466C196 500 ${n(176 - wide * 0.4)} 560 ${n(168 - wide)} ${n(hem)}Q262 ${n(hem + 26)} ${n(356 + wide)} ${n(hem)}C${n(348 + wide * 0.4)} 560 328 500 318 466Z`
    body += path(d, skirt) + [-0.62, -0.2, 0.24, 0.66].map((u) => line(`M${n(262 + u * 60)} 492Q${n(262 + u * 104)} 580 ${n(262 + u * (92 + wide))} ${n(hem + 6)}`, skirtShade, 5, { opacity: 0.6 })).join('') + line(`M${n(170 - wide)} ${n(hem - 7)}Q262 ${n(hem + 18)} ${n(354 + wide)} ${n(hem - 7)}`, c.trim, 7); shape += d }
  // The neckline: open for bare arms, closed for a coat, a suit or armour.
  const closed = !!o.scarf || !!o.plates || (!bare && !o.skirt)
  body += path(closed ? 'M236 282C206 302 180 306 168 326C163 350 176 374 187 398C197 422 205 440 206 462L204 480H320L318 462C319 440 327 422 337 398C348 374 361 350 356 326C344 306 318 302 288 282C280 294 244 294 236 282Z' : TORSO, top)
  body += path('M318 462C319 440 327 422 337 398C348 374 361 350 356 326C350 316 342 310 332 306C338 350 322 380 312 410C304 440 306 462 306 480H320Z', topShade) + line('M214 446Q238 440 250 424M306 446Q290 442 282 430', topShade, 3.6, { opacity: 0.5 })
  if (!closed) body += line('M226 296C236 322 288 322 298 296', s.game === 'cyberpunk' ? c.clothShade : c.trim, 5)
  if (o.coat) { body += path('M206 300C176 306 162 330 166 356C172 400 196 430 198 470C186 540 160 620 150 704H214C222 620 222 540 220 470C218 410 220 350 226 298Z', c.second) + path('M318 300C348 306 362 330 358 356C352 400 328 430 326 470C338 540 364 620 374 704H310C302 620 302 540 304 470C306 410 304 350 298 298Z', c.second) + line('M226 298C220 350 218 410 220 470C222 540 222 620 214 704M298 298C304 350 306 410 304 470C302 540 302 620 310 704', c.trim, 4); shape += 'M206 300C176 306 162 330 166 356L150 704H374L358 356C362 330 348 306 318 300Z'; back += path('M206 300C176 306 162 330 166 356L150 704H374L358 356C362 330 348 306 318 300Z', c.secondShade) }
  if (o.apron) body += path('M218 372H306L322 480L336 660Q262 684 188 660L202 480Z', c.trim, { opacity: 0.94 }) + path('M226 540H298V586Q262 600 226 586Z', mix(c.trim, c.ink, 0.18)) + line('M218 372L232 300M306 372L292 300', c.trim, 8)
  body += rect(203, 458, 118, 17, c.trim, { rx: 5 }) + rect(252, 455, 20, 23, mix(c.trim, c.ink, 0.35), { rx: 5 })
  if (o.plates) body += path('M190 340C214 324 246 326 262 340C278 326 310 324 334 340C338 384 316 424 262 436C208 424 186 384 190 340Z', c.metal) + path('M262 340C278 326 310 324 334 340C338 384 316 424 262 436Z', c.metalShade) + line('M190 340C214 324 246 326 262 340C278 326 310 324 334 340M262 340V432', s.game === 'quest' ? c.trim : c.metalShade, 4) + disc(262, 366, 13, c.ink) + disc(262, 366, 9, c.glow)
  if (o.bow && !o.plates) body += path('M262 326L214 304L220 352ZM262 326L310 304L304 352Z', c.trim) + path('M256 330L236 392L254 380L262 336L270 380L288 392L268 330Z', c.trim) + disc(262, 328, 9, mix(c.trim, c.ink, 0.3))
  if (o.scarf) body += path('M218 272C240 292 284 292 306 272L316 306C290 330 234 330 208 306Z', c.trim) + path('M284 312L300 420L276 428L262 318Z', c.trim) + line('M212 296C240 316 284 316 312 296', mix(c.trim, c.ink, 0.3), 3.4)
  if (!o.plates && !o.bow && !o.scarf) body += group(path(emblem(p.emblem), c.trim), { transform: `translate(${262 + p.side * 40} 352) scale(.5)` })

  const [far, near, layer] = ARMS[f.hands], sleeve = (a: readonly [P, P, P]): string => path(limb(a[0], a[1], a[2], 40, 31, 21), arm) + path(limb([a[0][0] + 6, a[0][1] + 4], [a[1][0] + 6, a[1][1]], [a[2][0] + 3, a[2][1]], 24, 17, 11), armShade, { opacity: 0.45 })
  const whole = (a: readonly [P, P, P]): string => { const cuff: P = [a[2][0] + (a[1][0] - a[2][0]) * 0.1, a[2][1] + (a[1][1] - a[2][1]) * 0.1]; return hand(a[2], a[1], c, !!o.plates) + sleeve(a) + (bare ? '' : line(`M${n(cuff[0] - (a[2][1] - a[1][1]) * 0.1)} ${n(cuff[1] + (a[2][0] - a[1][0]) * 0.1)}L${n(cuff[0] + (a[2][1] - a[1][1]) * 0.1)} ${n(cuff[1] - (a[2][0] - a[1][0]) * 0.1)}`, c.trim, 7)) + (o.plates ? path(`M${a[0][0] - 34} 340C${a[0][0] - 38} 306 ${a[0][0] - 14} 290 ${a[0][0]} 290S${a[0][0] + 38} 306 ${a[0][0] + 34} 340Q${a[0][0]} 326 ${a[0][0] - 34} 340Z`, c.metal) + line(`M${a[0][0] - 34} 340Q${a[0][0]} 326 ${a[0][0] + 34} 340`, c.trim, 4) : '') }
  // Cyberpunk's light is on her sleeve, never at her neck.
  const band = near[0][0] + (near[1][0] - near[0][0]) * 0.34, bandY = near[0][1] + (near[1][1] - near[0][1]) * 0.34
  const arms = whole(far) + whole(near) + (s.game === 'cyberpunk' && !s.foe && !o.plates ? line(`M${n(band - 17)} ${n(bandY + 2)}Q${n(band)} ${n(bandY + 9)} ${n(band + 17)} ${n(bandY - 2)}`, c.glow, 7) : '')
  shape += limb(...far, 40, 31, 21) + limb(...near, 40, 31, 21)
  if (layer === 'back') back += arms; else body += arms

  // The head: skull, face, hair and ears turn together.
  const cover = o.hat === 'sun' ? path('M126 146C180 112 344 112 398 146C404 160 380 166 262 166S120 160 126 146Z', c.trim) + path('M208 140C204 84 230 62 262 62S320 84 316 140Q262 156 208 140Z', c.trim) + line('M209 136Q262 154 315 136', mix(c.trim, c.ink, 0.4), 9)
    : o.hat === 'knit' ? path('M204 154C196 90 226 64 262 64S328 90 320 154Q262 132 204 154Z', c.trim) + path('M200 160C196 142 204 136 262 128S328 142 324 160Q262 136 200 160Z', mix(c.trim, c.ink, 0.2)) + disc(262, 60, 17, c.cloth) : o.hat === 'hard' ? path('M206 150C200 88 228 72 262 72S324 88 318 150Z', c.trim) + path('M188 150H336Q340 164 262 164T188 150Z', mix(c.trim, c.ink, 0.25)) + rect(254, 66, 16, 84, mix(c.trim, c.ink, 0.15), { rx: 6 }) : ''
  const crown = o.crown ? poly([[212, 128], [206, 74], [232, 104], [262, 56], [292, 104], [318, 74], [312, 128]], c.metal === '#64758f' ? c.trim : '#e9c15c') + disc(262, 100, 7, c.glow) + line('M212 126H312', mix('#a6802e', c.trim, 0.2), 6) : ''
  const mask = t.mask ? path('M212 178C230 170 246 176 262 184C278 176 294 170 312 178C314 204 296 214 280 210C270 206 266 202 262 202S254 206 244 210C228 214 210 204 212 178Z', c.metal) + path('M224 188Q238 180 250 192Q238 200 224 188ZM300 188Q286 180 274 192Q286 200 300 188Z', c.ink) + path('M230 189Q238 185 246 191Q238 195 230 189ZM294 189Q286 185 278 191Q286 195 294 189Z', c.glow) + line('M212 178C230 170 246 176 262 184C278 176 294 170 312 178', c.trim, 3.4) : ''
  const visor = o.visor ? path('M206 178H318L314 206Q262 216 210 206Z', c.glow, { opacity: 0.6 }) + line('M206 178H318L314 206Q262 216 210 206Z', c.glow, 3) + line('M218 186H262', '#ffffff', 3, { opacity: 0.8 }) : ''
  const halo = t.halo ? tagHalo(c) : ''
  const earAngle = f.ears
  const headShape = 'M212 176C196 120 220 100 262 100S328 120 312 176C312 214 298 238 262 256C226 238 212 214 212 176Z'
  shape += headShape
  const head = halo + (o.hat ? '' : ears(t.ears ?? 'uma', earAngle, c)) + (o.hat && t.ears === 'uma' ? ears('uma', earAngle + 14, c) : '') + horns(t.horns, c) + path(headShape, c.skin) + path('M212 176C212 214 226 238 262 256C298 238 312 214 312 176L314 150H210Z', c.skin) + path('M296 150C304 200 292 232 262 256C298 238 312 214 312 176Z', c.skinShade, { opacity: 0.7 })
    + face(f, mix(c.hairShade, c.ink, 0.6), mix(p.theme, c.ink, 0.12), '#f0787a', '#fff8ec') + mask + visor + path('M209 198C190 116 222 95 262 95S334 116 315 198C316 172 304 146 262 146S208 172 209 198Z', c.hair) + path(LOCKS[p.fringe]!, c.hair) + path(FRINGES[p.fringe]!, c.hair) + line('M232 128Q262 112 296 128', c.hairLight, 7, { opacity: 0.55 }) + cover + crown
    + (cover || crown || t.ears !== 'uma' ? '' : group(path(emblem(p.emblem), c.trim, { stroke: mix(c.trim, c.ink, 0.5), 'stroke-width': 3 }), { transform: `translate(${262 + p.side * 45} 136) rotate(${p.side * 16}) scale(.62)` }))
  return { back, body, head, shape, tilt: f.tilt, feeling: f, paint: c }
}
const tagHalo = (c: Paint): string => oval(262, 58, 74, 17, 'none', { stroke: c.glow, 'stroke-width': 13, opacity: 0.32 }) + oval(262, 58, 74, 17, 'none', { stroke: c.glow, 'stroke-width': 5 })

/** The whole figure, lit from behind in her game's way. `edge` is the width of the light. */
export function figure(d: Drawn, game: Game, defs: Defs): string {
  const c = d.paint, turn = `translate(0 9) rotate(${n(d.tilt)} 262 262)`, all = d.back + d.body + group(d.head, { transform: turn })
  if (game === 'farm') return group(path(d.shape, '#1c1230', { opacity: 0.3 }), { transform: 'translate(9 8)' }) + group(path(d.shape, c.rim), { transform: 'translate(-4 -3)' }) + all + path('M0 430H525V704H0Z', defs.linear([[0, '#2a1838', 0], [1, '#2a1838', 0.42]]), { 'clip-path': defs.clip(path(d.shape, '#000')) })
  if (game === 'quest') return group(path(d.shape, c.ink, { stroke: c.ink, 'stroke-width': 9, 'stroke-linejoin': 'round', opacity: 0.75 })) + group(path(d.shape, c.rim), { transform: 'translate(-3.4 -2.4)' }) + all
    // A painter's brush, across her in the light's direction.
    + group([0, 1, 2, 3, 4, 5, 6].map((i) => line(`M${120 + i * 46} 720L${200 + i * 46} 290`, i % 2 ? '#fff3d6' : '#1d1020', 15, { opacity: 0.055 })).join(''), { 'clip-path': defs.clip(path(d.shape, '#000')) })
  return line(d.shape, c.glow, 17, { opacity: 0.16 }) + line(d.shape, c.glow, 8, { opacity: 0.5 }) + all
}
/** The mood's mark, beside her head on the side her fringe leaves open. */
export const moodMark = (d: Drawn, game: Game): string => d.feeling.mark === 'none' ? '' : group(mark(d.feeling.mark, d.feeling.mark === 'heart' || d.feeling.mark === 'joy' ? '#ff7d92' : d.feeling.mark === 'anger' || d.feeling.mark === 'flame' ? '#ff8a4c' : d.feeling.mark === 'drop' || d.feeling.mark === 'sweat' ? '#8fd6f5' : game === 'cyberpunk' ? d.paint.glow : '#fff1c9', d.paint.ink), { transform: 'translate(384 122)' })
