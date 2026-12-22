// Dev only: lays frames of packed sets out on one PNG. sheet.ts out.png <what> [game]
import { save } from './png.mjs'
import { castSet, foeSet, type BuiltSet, type SpriteRequest } from '../src/sprites/index.js'
import { FOE_SLOTS, RANK_AND_FILE } from '../src/foes.js'
import { LOOKS, type Game } from '../src/ids.js'
const [, , out, what, game = 'farm', extra = 'idle'] = process.argv as [string, string, string, string, Game, string]
interface Cell { b: BuiltSet; action: string; frame: number }
let rows: Cell[][] = []
const t0 = performance.now()
if (what === 'foes') { const l = FOE_SLOTS.map((s) => ({ b: foeSet({ game, subject: s, actions: extra.split(',') }), action: extra.split(',').at(-1)!, frame: extra === 'idle' ? 0 : 2 })); for (let i = 0; i < 90; i += 9) rows.push(l.slice(i, i + 9)) }
if (what === 'file') rows = RANK_AND_FILE[game].map((s) => { const b = foeSet({ game, subject: s, actions: ['idle', 'swing', 'cast', 'hurt', 'broken', 'down', 'walk'] }); return [['idle', 0], ['idle', 2], ['walk', 1], ['swing', 1], ['swing', 3], ['cast', 4], ['hurt', 0], ['broken', 0], ['down', 2]].map(([a, f]) => ({ b, action: a as string, frame: f as number })) })
if (what === 'looks') rows = ['a-1', 'b-2', 'c-3'].map((id) => LOOKS.map((look) => ({ b: castSet({ game, subject: id, look, actions: ['idle', 'turnaround'] }), action: extra === 'front' ? 'turnaround' : 'idle', frame: 0 })))
if (what === 'crowd') { const l = Array.from({ length: 60 }, (_, i) => ({ b: castSet({ game, subject: `person-${i}`, look: 'spring', actions: ['turnaround'] }), action: 'turnaround', frame: 0 })); for (let i = 0; i < 60; i += 12) rows.push(l.slice(i, i + 12)) }
if (what === 'asks') rows = [[{ game: 'quest', subject: 'arclight.outer.lieutenant-1', weapon: 'trough', shield: { kind: 'door', planks: 4 } }, 'foe'], [{ game: 'quest', subject: 'arclight.outer.lieutenant-1', weapon: 'hammer', shield: { kind: 'door', planks: 2 } }, 'foe'], [{ game: 'cyberpunk', subject: 'chorus.arclight.outer', weapon: 'gun', shield: { kind: 'plate' } }, 'foe'], [{ game: 'cyberpunk', subject: 'mute-walker' }, 'foe'], [{ game: 'cyberpunk', subject: 'goods-lift' }, 'foe'], [{ game: 'farm', subject: 'hollowborn-clock' }, 'foe'], [{ game: 'farm', subject: 'hollowborn-radio' }, 'foe'], [{ game: 'quest', subject: 'baker', people: 'orc', look: 'summer', actions: 'all' }, 'cast']].map(([q, k]) => { const b = k === 'foe' ? foeSet(q as SpriteRequest) : castSet(q as SpriteRequest); return [['idle', 0], ['windup', 0], ['attack', 3], ['cast', 4], ['guard', 1], ['hurt', 0], ['broken', 0], ['leave', 1], ['leave', 4]].map(([a, f]) => ({ b, action: a as string, frame: f as number })) })
if (what === 'rig') rows = [[[], 'front'], [['nearArm'], 'front'], [['legs', 'visor'], 'front'], [['core', 'farArm', 'nearArm'], 'front'], [[], 'rear']].map(([broken, from]) => { const b = castSet({ game: 'cyberpunk', subject: 'a-1', look: 'combat', weapon: 'gun', broken, from, actions: 'battle' } as SpriteRequest); return [['idle', 0], ['shoot', 1], ['shoot', 2], ['guard', 1], ['hurt', 0], ['rig-break', 0], ['kneel', 0], ['walk', 2], ['down', 2]].map(([a, f]) => ({ b, action: a as string, frame: f as number })) })
const ms = performance.now() - t0, cw = Math.max(...rows.flat().map((c) => c.b.set.cell)) * (what === 'foes' || what === 'file' || what === 'rig' || what === 'asks' ? 0.78 : 0.62), W = Math.round(cw * Math.max(...rows.map((r) => r.length))), rh = 262, H = rh * rows.length, px = new Uint8ClampedArray(W * H * 4)
for (let i = 0; i < W * H; i++) px.set(game === 'cyberpunk' ? [34, 40, 56, 255] : game === 'quest' ? [116, 124, 104, 255] : [92, 84, 104, 255], i * 4)
rows.forEach((r, j) => r.forEach((c, i) => {
  const f = c.b.set.actions[c.action]!.frames[c.frame] ?? c.b.set.actions[c.action]!.frames[0]!, p = c.b.pages[f.page]!, X = Math.round((i + 0.5) * cw) - c.b.set.foot.x + f.dx, Y = j * rh + 250 - c.b.set.foot.y + f.dy
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const s = ((f.y + y) * p.width + f.x + x) * 4, dx = X + x, dy = Y + y; if (p.data[s + 3] && dx >= 0 && dy >= 0 && dx < W && dy < H) px.set(p.data.subarray(s, s + 4), (dy * W + dx) * 4) }
}))
console.log(what, game, `${W}x${H}`, Math.round(ms) + ' ms', new Set(rows.flat().map((c) => c.b)).size + ' sets', Math.round(new Set(rows.flat().map((c) => c.b)).size && [...new Set(rows.flat().map((c) => c.b))].reduce((s, b) => s + b.pages.reduce((t, p) => t + p.data.length, 0), 0) / 1e6) + ' MB')
save(out, W, H, px)
