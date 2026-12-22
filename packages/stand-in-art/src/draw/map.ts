// Maps. A city of quarters and tram lines, a kingdom on parchment, a star system, a building's or a ship's plan, and the
// grey rooms of a dungeon. No names and no pins: the game puts those on, between 10% and 90% across and 14% and 86% down.
import { chooser, type Game } from '../ids.js'
import { mix } from '../sprites/palette.js'
import { burst, Defs, disc, group, line, n, oval, path, poly, rect, svg, type P } from './svg.js'

export type MapKind = 'city' | 'kingdom' | 'world' | 'system' | 'plan' | 'dungeon'
export const MAP_KINDS: readonly MapKind[] = ['city', 'kingdom', 'world', 'system', 'plan', 'dungeon']
const W = 1672, H = 941
export function mapKind(game: Game, id: string): MapKind {
  if (/dungeon|hollow|floor|ruin|breach|cave|crypt/.test(id)) return 'dungeon'
  if (/deck|ship|homestretch|station|hull|plan|interior/.test(id) || (/house|hall|academy/.test(id) && game !== 'quest')) return 'plan'
  if (/system|sector|orbit|galaxy|star|reach/.test(id)) return 'system'
  if (/world|realm|disc|disk|continent/.test(id)) return 'world'
  if (/city|quarter|town|district|capital|surface/.test(id) && !(game === 'quest' && /district/.test(id))) return 'city'
  return game === 'farm' ? 'city' : game === 'quest' ? 'kingdom' : 'system'
}

const INK: Readonly<Record<Game, { paper: string; edge: string; ink: string; water: string; land: string; road: string; blocks: readonly string[]; accent: string }>> = {
  farm: { paper: '#f6ead0', edge: '#d9b98a', ink: '#6b4a45', water: '#a9d3d6', land: '#dbe3b8', road: '#fffaf0', blocks: ['#eec9a0', '#e3ad95', '#c7d0a6', '#d8b8ca', '#b9cfd0'], accent: '#d9604f' },
  quest: { paper: '#e9d7a8', edge: '#a5793f', ink: '#5a3b26', water: '#a9bfb5', land: '#d6c48a', road: '#a8763e', blocks: ['#c9ab6c', '#b98f5a', '#9fa56a', '#b57a5a', '#8fa08c'], accent: '#a8323a' },
  cyberpunk: { paper: '#0b1424', edge: '#36e4ff', ink: '#7fd8f0', water: '#0f2f4c', land: '#132038', road: '#2f5f86', blocks: ['#1d3352', '#243f63', '#1b2c49', '#2c3a66', '#1d4358'], accent: '#ff4fc3' },
}
/** A rough closed coastline or cell: a circle pushed in and out. */
function blob(c: ReturnType<typeof chooser>, cx: number, cy: number, rx: number, ry: number, rough = 0.16, points = 16): string {
  const pts = Array.from({ length: points }, (_, i): P => { const a = i / points * Math.PI * 2, k = 1 - rough + c.next() * rough * 2; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] })
  return pts.map((p, i) => { const q = pts[(i + 1) % points]!, m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return i ? `Q${n(p[0])} ${n(p[1])} ${n(m[0])} ${n(m[1])}` : `M${n((pts[points - 1]![0] + p[0]) / 2)} ${n((pts[points - 1]![1] + p[1]) / 2)}Q${n(p[0])} ${n(p[1])} ${n(m[0])} ${n(m[1])}` }).join('') + 'Z'
}

export function map(game: Game, id: string, corner: string, kind: MapKind = mapKind(game, id)): string {
  const defs = new Defs(), c = chooser(`map/${game}/${id}`), k = INK[game], cyber = game === 'cyberpunk'
  let o = rect(0, 0, W, H, k.paper)
  const edge = cyber ? line(`M40 100V40H100M${W - 40} 100V40H${W - 100}M40 ${H - 100}V${H - 40}H100M${W - 40} ${H - 100}V${H - 40}H${W - 100}`, k.edge, 5) + rect(0, 0, W, H, defs.pattern([44, 44], line('M0 .5H44M.5 0V44', k.edge, 1, { opacity: 0.12 })))
    : rect(0, 0, W, H, 'none', { stroke: k.edge, 'stroke-width': 34, opacity: 0.55 }) + rect(30, 30, W - 60, H - 60, 'none', { stroke: k.ink, 'stroke-width': 3, opacity: 0.6 }) + rect(42, 42, W - 84, H - 84, 'none', { stroke: k.ink, 'stroke-width': 1.6, opacity: 0.5 })
  const tree = (x: number, y: number, s: number): string => game === 'quest' ? path(`M${n(x)} ${n(y - 26 * s)}l${n(12 * s)} ${n(26 * s)}h${n(-24 * s)}Z`, '#7d8f55', { stroke: k.ink, 'stroke-width': 1.6 }) : disc(x, y - 9 * s, 10 * s, cyber ? '#1f6a6a' : '#9dbb7a')
  const compass = group(disc(0, 0, 44, 'none', { stroke: k.ink, 'stroke-width': 2.4, opacity: 0.7 }) + path(burst(0, 0, 4, 58, 11), k.ink) + path(burst(0, 0, 4, 34, 9, Math.PI / 4), k.accent, { opacity: 0.8 }), { transform: `translate(${W - 130} ${H - 130})` })

  if (kind === 'city') {
    // Districts are cells round a middle, cut by a river and tied by tram lines.
    const river = `M-20 ${n(300 + c.next() * 200)}C400 ${n(200 + c.next() * 260)} 620 ${n(620 + c.next() * 160)} 940 ${n(520 + c.next() * 120)}S1400 ${n(260 + c.next() * 200)} 1692 ${n(420 + c.next() * 200)}`
    o += path(blob(c, W / 2, H / 2, 780, 420, 0.07), k.land)
    for (let y = 120; y < 850; y += 74) for (let x = 130 + (y / 74 % 2) * 26; x < 1540; x += 92) {
      const dx = (x - W / 2) / 740, dy = (y - H / 2) / 385; if (dx * dx + dy * dy > 0.96 || c.next() < 0.09) continue
      const sector = (Math.floor((Math.atan2(dy, dx) / Math.PI + 1) * 2.5) + 5) % 5, w = 58 + c.next() * 22, h = 42 + c.next() * 16
      o += c.next() < 0.1 ? rect(x, y, w, h, cyber ? '#17403f' : '#bcd19a', { rx: 7 }) + tree(x + w * 0.3, y + h * 0.7, 1) + tree(x + w * 0.68, y + h * 0.8, 1.1) : rect(x, y, w, h, k.blocks[sector]!, { rx: cyber ? 0 : 6 }) + rect(x + 8, y + 8, w * 0.36, h * 0.42, mix(k.blocks[sector]!, cyber ? '#36e4ff' : '#7a4f3a', 0.24), { rx: 2 }) + (cyber && c.next() < 0.3 ? rect(x + w * 0.56, y + 8, 14, 5, k.accent) : '')
    }
    o += line(river, k.water, 54) + line(river, mix(k.water, '#ffffff', cyber ? 0.12 : 0.4), 4, { 'stroke-dasharray': '46 60', opacity: 0.8 })
    const hub: P = [W / 2, H / 2 - 20]
    for (const [i, a] of [0.3, 1.5, 2.8, 4.1, 5.3].entries()) { const e: P = [hub[0] + Math.cos(a) * 640, hub[1] + Math.sin(a) * 330], mid: P = [hub[0] + Math.cos(a + 0.35) * 330, hub[1] + Math.sin(a + 0.35) * 180], d = `M${n(hub[0])} ${n(hub[1])}Q${n(mid[0])} ${n(mid[1])} ${n(e[0])} ${n(e[1])}`; o += line(d, k.road, 15) + line(d, i % 2 ? k.accent : k.ink, 4, { opacity: 0.75 }) + disc(e[0], e[1], 15, k.road, { stroke: k.ink, 'stroke-width': 4 }) }
    o += disc(hub[0], hub[1], 52, k.road, { stroke: k.accent, 'stroke-width': 9 }) + path(burst(hub[0], hub[1], 8, 30, 13), k.accent)
  } else if (kind === 'kingdom' || kind === 'world') {
    o += rect(0, 0, W, H, defs.pattern([60, 26], line('M0 13q15-10 30 0t30 0', k.ink, 1.6, { opacity: cyber ? 0.2 : 0.13 })))
    if (kind === 'world') {
      // Five realms round a hub, as wedges of one disc.
      const cx = W / 2, cy = H / 2; o += oval(cx, cy + 16, 730, 420, mix(k.land, k.ink, 0.35)) + oval(cx, cy, 730, 412, k.land)
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2, b = a + Math.PI * 0.4, at = (t: number, r: number): P => [cx + Math.cos(t) * 730 * r, cy + Math.sin(t) * 412 * r]; o += poly([at(a, 0.2), ...Array.from({ length: 9 }, (_, j) => at(a + (b - a) * j / 8, 0.985)), at(b, 0.2)], k.blocks[i]!, { opacity: 0.75, stroke: k.ink, 'stroke-width': 3 }); for (let j = 0; j < 13; j++) { const p = at(a + (0.12 + c.next() * 0.76) * (b - a), 0.34 + c.next() * 0.56); o += i === 0 || i === 3 ? tree(p[0], p[1], 1.2) : i === 1 ? path(`M${n(p[0] - 24)} ${n(p[1])}l24-36l24 36Z`, mix(k.blocks[i]!, k.ink, 0.3)) : line(`M${n(p[0] - 14)} ${n(p[1])}q7-10 14 0t14 0`, k.ink, 2.6, { opacity: 0.6 }) } const m = at((a + b) / 2, 0.64); o += castle(m[0], m[1], 1, k.ink, k.accent) + line(`M${cx} ${cy}L${n(m[0])} ${n(m[1])}`, k.road, 7, { 'stroke-dasharray': '15 13' }) }
      o += oval(cx, cy, 152, 88, k.paper, { stroke: k.ink, 'stroke-width': 4 }) + castle(cx, cy + 12, 1.35, k.ink, '#d9ae4e')
    } else {
      o += path(blob(c, W / 2, H / 2, 740, 390, 0.13, 22), k.land, { stroke: k.ink, 'stroke-width': 5 })
      const ridge: P[] = Array.from({ length: 13 }, (_, i) => [430 + i * 66 + c.next() * 24, 250 + Math.sin(i * 0.6) * 60 + c.next() * 34])
      o += ridge.map(([x, y], i) => { const s = 34 + (i % 3) * 14; return path(`M${n(x - s)} ${n(y + s)}L${n(x)} ${n(y - s)}L${n(x + s)} ${n(y + s)}Z`, mix(k.land, k.ink, 0.22), { stroke: k.ink, 'stroke-width': 3 }) + path(`M${n(x)} ${n(y - s)}L${n(x + s)} ${n(y + s)}H${n(x + s * 0.2)}Z`, mix(k.land, k.ink, 0.44)) }).join('')
      for (let g = 0; g < 4; g++) { const gx = 330 + g * 300 + c.next() * 60, gy = 600 + (g % 2) * 90; for (let i = 0; i < 13; i++) o += tree(gx + c.next() * 190 - 95, gy + c.next() * 110 - 55, 1.3) }
      const river = `M760 330C820 460 700 540 790 640S900 780 860 880`; o += line(river, mix(k.water, k.ink, 0.12), 21) + line(river, k.water, 13)
      const towns: P[] = [[300, 420], [560, 500], [860, 470], [1130, 420], [1380, 520], [1080, 700], [600, 760]]
      o += line(`M${towns.map((p, i) => i ? `Q${n((p[0] + towns[i - 1]![0]) / 2 + 30)} ${n((p[1] + towns[i - 1]![1]) / 2 - 46)} ${p[0]} ${p[1]}` : `${p[0]} ${p[1]}`).join('')}`, k.road, 7, { 'stroke-dasharray': '16 14' }) + towns.map((p, i) => i === 3 ? castle(p[0], p[1], 1.5, k.ink, k.accent) : i % 2 ? castle(p[0], p[1], 0.9, k.ink, k.accent) : [-19, 6].map((d) => path(`M${p[0] + d} ${p[1]}v-17l12-13l12 13v17Z`, k.paper, { stroke: k.ink, 'stroke-width': 3 })).join('')).join('')
    }
  } else if (kind === 'system') {
    const cx = 420, cy = H / 2, warm = c.pick(['#ffb347', '#ff7a8a', '#ffe07a', '#8fd6ff'])
    if (!cyber) o = rect(0, 0, W, H, '#1a2038')
    o += Array.from({ length: 130 }, () => disc(c.next() * W, c.next() * H, 0.8 + c.next() * 1.9, '#ffffff', { opacity: 0.7 })).join('') + disc(cx, cy, 420, defs.glow(warm, 0.6)) + disc(cx, cy, 88, mix(warm, '#ffffff', 0.4)) + disc(cx, cy, 110, 'none', { stroke: warm, 'stroke-width': 3, opacity: 0.6 })
    const spots: P[] = []
    for (let i = 0; i < 6; i++) { const r = 210 + i * 172, a = -0.55 + c.next() * 1.1, ry = r * 0.62, x = cx + Math.cos(a) * r, y = Math.max(130, Math.min(H - 130, cy + Math.sin(a) * ry)), s = 24 + c.next() * 36, col = c.pick(['#5f8fd6', '#c46a8f', '#6fb59a', '#c99a5a', '#8f7ad6']); spots.push([x, y]); o += oval(cx, cy, r, ry, 'none', { stroke: '#7fd8f0', 'stroke-width': 2, opacity: 0.35, 'stroke-dasharray': i % 2 ? '5 9' : undefined }) + disc(x, y, s * 2.4, defs.glow(col, 0.5)) + disc(x, y, s, defs.linear([[0, mix(col, '#ffffff', 0.35)], [1, mix(col, '#0a1226', 0.65)]], [0, 0, 1, 1])) + (i % 3 === 1 ? oval(x, y, s * 1.9, s * 0.5, 'none', { stroke: mix(col, '#ffffff', 0.5), 'stroke-width': 4, transform: `rotate(-18 ${n(x)} ${n(y)})` }) : '') + (i % 2 ? disc(x + s * 1.7, y - s, 7, '#cfe4f5') : '') }
    o += line('M' + spots.map((p) => `${n(p[0])} ${n(p[1])}`).join('L'), '#ff4fc3', 3, { 'stroke-dasharray': '10 12', opacity: 0.7 })
  } else if (kind === 'plan') {
    const wall = cyber ? '#36e4ff' : k.ink, fill = cyber ? '#13233c' : mix(k.paper, '#ffffff', 0.4)
    const hull = cyber ? 'M150 470L330 190H1210L1560 400V540L1210 750H330Z' : 'M190 150H1482V790H190Z'
    const from = cyber ? 330 : 190, to = cyber ? 1210 : 1482
    o += path(hull, fill, { stroke: wall, 'stroke-width': 9, 'stroke-linejoin': 'round' }) + line(`M${from} 410H${cyber ? 1420 : to}M${from} 530H${cyber ? 1420 : to}`, wall, 5)
    // Rooms share the length out between them, each a little wider or narrower than the next.
    const wide = Array.from({ length: cyber ? 5 : 7 }, () => 1 + c.next() * 0.7), whole = wide.reduce((a, b) => a + b, 0), cells: number[] = [from]; for (const w of wide) cells.push(cells[cells.length - 1]! + (to - from) * w / whole)
    for (const [top, y, hh] of [[true, cyber ? 200 : 160, cyber ? 205 : 245], [false, 535, cyber ? 205 : 248]] as const) for (let i = 0; i + 1 < cells.length; i++) { const x = cells[i]!, w = cells[i + 1]! - x, col = k.blocks[(i + (top ? 0 : 2)) % 5]!; o += rect(x + 5, y + 5, w - 10, hh - 10, col, { opacity: 0.8 }) + line(`M${n(x)} ${y}v${hh}`, wall, 5) + line(`M${n(x + w / 2 - 20)} ${top ? 410 : 530}h40`, fill, 9) + (i % 3 === 0 ? rect(x + 20, y + 30, w * 0.4, 40, mix(col, wall, 0.3), { rx: 5 }) + rect(x + 20, y + 84, 28, 28, mix(col, wall, 0.3), { rx: 5 }) : i % 3 === 1 ? disc(x + w / 2, y + hh / 2, 32, mix(col, wall, 0.3)) + [0, 1, 2, 3].map((q) => disc(x + w / 2 + Math.cos(q * 1.57) * 50, y + hh / 2 + Math.sin(q * 1.57) * 50, 10, mix(col, wall, 0.3))).join('') : [0, 1, 2].map((q) => rect(x + 18, y + 26 + q * 44, w - 36, 22, mix(col, wall, 0.24), { rx: 3 })).join('')) }
    o += line(`M${from + 20} 470H${cyber ? 1420 : to - 20}`, cyber ? k.accent : k.edge, 4, { 'stroke-dasharray': '18 16', opacity: 0.8 })
    if (cyber) o += path('M1210 400L1210 540L1420 520V420Z', '#1d3f5a') + disc(1330, 470, 30, k.accent, { opacity: 0.7 }) + path('M150 470L60 400V540Z', '#1d3352', { stroke: wall, 'stroke-width': 5 })
  } else {
    // A dungeon: rooms and passages in the Hollow's grey, or a machine's red.
    const dark = game === 'farm' ? '#33353d' : game === 'quest' ? '#2a2038' : '#170a14', room = game === 'farm' ? '#a4a6a8' : game === 'quest' ? '#8a7aa6' : '#7a2f4c', lit = game === 'farm' ? '#ffd98a' : game === 'quest' ? '#d2b4ff' : '#ff6f9b'
    o = rect(0, 0, W, H, dark) + rect(0, 0, W, H, defs.pattern([40, 40], line('M0 .5H40M.5 0V40', room, 1, { opacity: 0.16 })))
    const rooms: { x: number; y: number; w: number; h: number }[] = []
    for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) if ((q + r) % 5 !== 3 || r === 1) rooms.push({ x: 190 + q * 270 + c.next() * 40, y: 150 + r * 240 + c.next() * 24, w: 150 + c.next() * 60, h: 116 + c.next() * 40 })
    for (let i = 0; i + 1 < rooms.length; i++) { const a = rooms[i]!, b = rooms[i + 1]!, ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2; o += line(`M${n(ax)} ${n(ay)}H${n((ax + bx) / 2)}V${n(by)}H${n(bx)}`, mix(room, dark, 0.45), 30) }
    o += rooms.map((r, i) => rect(r.x, r.y, r.w, r.h, mix(room, dark, i === 0 || i === rooms.length - 1 ? 0 : 0.24), { rx: cyber ? 0 : 7, stroke: mix(room, '#ffffff', 0.3), 'stroke-width': 4 }) + (i === 0 ? path(`M${n(r.x + r.w / 2 - 22)} ${n(r.y + r.h / 2 + 24)}v-34a22 22 0 0 1 44 0v34Z`, lit) : i === rooms.length - 1 ? disc(r.x + r.w / 2, r.y + r.h / 2, 120, defs.glow(lit, 0.7)) + path(burst(r.x + r.w / 2, r.y + r.h / 2, 6, 32, 14), lit) : i % 4 === 2 ? rect(r.x + r.w / 2 - 20, r.y + r.h / 2 - 12, 40, 26, mix(lit, dark, 0.3), { rx: 4 }) : '')).join('')
  }
  return svg(W, H, defs, o + (kind === 'dungeon' || kind === 'system' ? (cyber ? edge : '') : edge) + (kind === 'city' || kind === 'kingdom' ? compass : '') + corner)
}
const castle = (x: number, y: number, s: number, ink: string, flag: string): string => group(path('M-34 14V-16h9v8h9v-8h9v-22h14v22h9v8h9v-8h9v30Z', mix(ink, '#ffffff', 0.55), { stroke: ink, 'stroke-width': 3.4 }) + line('M0-38v-20', ink, 3) + path('M0-58l20 8l-20 8Z', flag) + path('M-7 14V2a7 7 0 0 1 14 0v12Z', ink), { transform: `translate(${n(x)} ${n(y)}) scale(${s})` })
