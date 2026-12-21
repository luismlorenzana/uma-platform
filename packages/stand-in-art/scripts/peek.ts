// Dev only: draws poses to a PNG for a look.
import { save } from './png.mjs'
import { sculpt, GLOWING, MAT, type FigureSpec } from '../src/sprites/body.js'
import { Raster } from '../src/sprites/raster.js'
import { ACTIONS } from '../src/sprites/poses.js'
import { palette, hexToRgb } from '../src/sprites/palette.js'
import type { Game } from '../src/ids.js'
const T = Number(process.argv[3] ?? 3), out = process.argv[2]!, names = (process.argv[4] ?? 'idle,swing,cast,hurt,broken,down,victory').split(','), game = (process.argv[5] ?? 'farm') as Game
const YAW = { battle: -58, left: -78, right: 78, front: 0, back: 180 } as const
const spec: FigureSpec = { traits: { hair: (process.argv[6] ?? 'long') as 'long', ears: 'uma', tail: 'uma' }, outfit: { skirt: { long: 0.42, flare: 0.5 }, legs: MAT.skin, arms: MAT.skin, top: MAT.cloth, boots: 0.7, bow: true }, ...(process.argv[7] ? { weapon: process.argv[7] as 'sword' } : {}) }
const cell = Math.ceil(264 / T), rows = names.map((n) => ACTIONS[n]!.frames), cols = Math.max(...rows.map((r) => r.length)), W = cols * cell * T, H = rows.length * cell * T, px = new Uint8ClampedArray(W * H * 4)
for (let i = 0; i < W * H; i++) px.set(game === 'cyberpunk' ? [40, 48, 66, 255] : [120, 118, 128, 255], i * 4)
const pal = palette({ theme: process.argv[8] ?? '#c2496b' }, game), t0 = performance.now()
rows.forEach((frames, r) => frames.forEach((fr, c) => {
  const ras = new Raster({ scale: 208 / 114 / T, yaw: YAW[fr.view], pitch: 8, w: cell, h: cell, ox: cell / 2, oy: Math.round(246 / T), light: [-0.5, 0.75, 0.6], rim: [0.85, 0.3, -0.4] })
  sculpt(ras, spec, fr.pose)
  const g = ras.texels({ glow: GLOWING })
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = g.px[y * g.w + x]!; if (!v) continue; const col = hexToRgb(pal[v]!); for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) px.set([...col, 255], ((r * cell * T + y * T + j) * W + c * cell * T + x * T + i) * 4) }
}))
console.log(W, H, Math.round(performance.now() - t0) + 'ms')
save(out, W, H, px)
