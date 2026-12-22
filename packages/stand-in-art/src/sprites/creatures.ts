// The rank and file, and the beasts: four body plans (a floater, a beast on four legs, a hulk on two, a crawler), dressed as
// the Farm's hollowborn, Quest's wild things and Cyberpunk's machines. Each plays the same states as a figure.
import { MAT, Sculptor, type Material, type Points } from './body.js'

import type { Raster } from './raster.js'
import type { Drawable, Subject } from './set.js'
import { at, child, ORIGIN, rx, ry, rz, type V } from './vec.js'

export type Plan = 'floater' | 'beast' | 'hulk' | 'crawler' | 'lift'
export interface CreatureSpec {
  readonly plan: Plan
  /** Machines are cut square and lit; the hollow and the wild are round. */
  readonly make: 'hollow' | 'wild' | 'machine'
  readonly variant: number
}

/** How a creature's body moves on one frame: 0–1 dials the body plans read. */
interface Motion { readonly t: number; readonly bob: number; readonly lunge: number; readonly rear: number; readonly squash: number; readonly fall: number; readonly step: number; readonly open: number; readonly dark: boolean }
const REST: Motion = { t: 0, bob: 0, lunge: 0, rear: 0, squash: 0, fall: 0, step: 0, open: 0, dark: false }
function motion({ action, index, count }: Drawable): Motion {
  const u = index / Math.max(1, count - 1), wave = Math.sin(index / count * Math.PI * 2), m = (e: Partial<Motion>): Motion => ({ ...REST, t: index / count, ...e })
  switch (action) {
    case 'idle': return m({ bob: wave })
    case 'weary': return m({ bob: wave * 0.5, squash: 0.18 })
    case 'walk': case 'walk-left': case 'walk-right': case 'walk-front': case 'walk-back': return m({ bob: Math.abs(wave), step: index / count })
    case 'swing': case 'thrust': return m([{ rear: 0.5 }, { rear: 1 }, { lunge: 0.6, open: 1 }, { lunge: 1, open: 0.7 }, { lunge: 0.7 }, { lunge: 0.2 }][index]!)
    case 'shoot': case 'cast': return m([{ squash: 0.12 }, { squash: 0.2, open: 0.4 }, { rear: 0.5, open: 0.7 }, { rear: 0.6, open: 0.9 }, { lunge: 0.45, open: 1 }, { lunge: 0.1, open: 0.2 }][index]!)
    case 'windup-swing': case 'windup-thrust': case 'windup-shoot': case 'windup-cast': return m({ rear: 0.85 + wave * 0.12, open: 0.6 + wave * 0.2, squash: 0.06 })
    // It goes home: up and away, or off on its own feet.
    case 'leave': return m({ bob: 3 + wave, step: index / count })
    case 'limit': return m([{ squash: 0.3 }, { squash: 0.34, open: 0.5 }, { lunge: 1, open: 1, rear: 0.3 }, { lunge: 0.9, open: 1 }][index]!)
    case 'guard': return m({ squash: 0.26 })
    case 'hurt': return m({ rear: 0.9 - u * 0.6, squash: 0.1 })
    case 'broken': return m({ squash: 0.38 + wave * 0.02, fall: 0.22, dark: true })
    case 'down': case 'kneel': return m({ fall: 0.4 + u * 0.6, squash: 0.35 + u * 0.4, dark: true })
    case 'rise': return m({ squash: 0.3 * (1 - u) })
    case 'hop': return m({ bob: 2 * index, rear: 0.4 })
    default: return m({ bob: wave })
  }
}

export const creature = (spec: CreatureSpec): Subject => ({ sculpt: (out, frame) => body(out, spec, motion(frame)) })

function body(out: Raster, spec: CreatureSpec, m: Motion): Points {
  const s = new Sculptor(out), machine = spec.make === 'machine', hollow = spec.make === 'hollow', shell: Material = machine ? MAT.metal : MAT.cloth, under: Material = MAT.cloth2, eye: Material = m.dark ? MAT.ink : MAT.glow
  const v = spec.variant % 3, tall = 1 - m.squash
  const limb = (points: readonly V[], radii: readonly number[], mat: Material = under): void => s.strand(points.map((p): V => [p[0], Math.max(0.8, p[1]), p[2]]), radii, mat)
  switch (spec.plan) {
    case 'floater': {
      // A hollow lantern-wisp in a ragged cloak, a wild sprite in petals, or a drone.
      const y = Math.max(16, (50 + m.bob * 2.6) * (1 - m.fall * 0.72)), f = child(ORIGIN, [0, y, m.lunge * 22 - m.rear * 9], rx(m.lunge * 22 - m.rear * 16), rz(m.fall * 24))
      if (machine) {
        s.ball(f, [0, 0, 0], 15, 10.5, 15, shell); s.ball(f, [0, 1, 11.5], 6, 6, 5, MAT.ink); s.ball(f, [0, 1, 15], 3, 3, 2.4, eye)
        for (const side of [1, -1]) { limb([at(f, [side * 12, 2, -2]), at(f, [side * 22, 6 + v * 3, -4])], [2, 1.6]); const g = child(f, [side * 24, 8 + v * 3, -4], rz(side * 12)); s.loft([{ f: child(g, [0, 1, 0]), x: 9, z: 9 }, { f: child(g, [0, -1, 0]), x: 9.6, z: 9.6 }], under); s.loft([{ f: child(g, [0, -1.2, 0]), x: 6, z: 6 }, { f: child(g, [0, -2.4, 0]), x: 5, z: 5 }], eye) }
        limb([at(f, [0, -8, 5]), at(f, [0, -12, 14 + m.open * 7])], [2.6, 1.8], MAT.metal); limb([at(f, [0, 9, -4]), at(f, [0, 20, -6])], [0.8, 0.5])
      } else {
        const rag = 7, drop = (hollow ? 33 : 20) * tall
        s.loft([{ f: child(f, [0, 13, 0]), x: 3, z: 3 }, { f: child(f, [0, 8, 0]), x: 11, z: 11 }, { f: child(f, [0, -2, 0]), x: 13.5, z: 13 }, { f: child(f, [0, -drop * 0.6, -3 - m.lunge * 5]), x: 12, z: 11 }], shell)
        for (let i = 0; i < rag; i++) { const a = i / rag * Math.PI * 2 + m.t * 0.7, r = 9.5; limb([at(f, [Math.sin(a) * r, -drop * 0.5, Math.cos(a) * r - 3]), at(f, [Math.sin(a) * (r + 2), -drop * 0.85, Math.cos(a) * r - 6 - m.lunge * 8]), at(f, [Math.sin(a) * (r - 1), -drop * (1.05 + (i % 3) * 0.13), Math.cos(a) * r - 10 - m.lunge * 14])], [4.4, 3, 0.4], i % 2 ? shell : under) }
        s.ball(f, [0, 2.4, 9.4], 8, 7.4, 4.6, MAT.ink); for (const side of [1, -1]) s.ball(f, [side * 3.4, 3.6, 13.4], 1.7, 2.3 - m.open, 1.2, eye)
        for (const side of [1, -1]) limb([at(f, [side * 11, 3, 3]), at(f, [side * 19, -1 + m.open * 9, 10 + m.open * 6]), at(f, [side * 17, 1 + m.open * 15, 20 + m.open * 8])], [3, 2.3, 1.2])
        if (hollow) { if (v === 0) { const g = child(f, [0, 14, 0]); s.loft([{ f: child(g, [0, 11, 0]), x: 0.6, z: 0.6 }, { f: child(g, [0, 5, 0]), x: 14, z: 14 }, { f: child(g, [0, 1, 0]), x: 19, z: 19 }], MAT.trim) } // an umbrella nobody came back for
          else if (v === 1) { s.loft([{ f: child(f, [0, 24, 0]), x: 8, z: 8 }, { f: child(f, [0, 13, 0]), x: 8.6, z: 8.6 }], MAT.trim); s.loft([{ f: child(f, [0, 13.4, 0]), x: 13, z: 13 }, { f: child(f, [0, 12, 0]), x: 13, z: 13 }], MAT.trim) } // a lost hat
          else { limb([at(f, [17, 1 + m.open * 15, 20 + m.open * 8]), at(f, [17, -8 + m.open * 15, 21 + m.open * 8])], [0.6, 0.6]); s.ball(f, [17, -13 + m.open * 15, 21 + m.open * 8], 4.4, 5, 4.4, eye); s.loft([{ f: child(f, [17, -7.4 + m.open * 15, 21 + m.open * 8]), x: 4, z: 4 }, { f: child(f, [17, -9 + m.open * 15, 21 + m.open * 8]), x: 5.4, z: 5.4 }], MAT.trim) } }
        else for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.sheet([at(f, [Math.sin(a) * 3, 13, Math.cos(a) * 3]), at(f, [Math.sin(a - 0.4) * 13, 17, Math.cos(a - 0.4) * 13]), at(f, [Math.sin(a) * 18, 14, Math.cos(a) * 18]), at(f, [Math.sin(a + 0.4) * 13, 17, Math.cos(a + 0.4) * 13])], MAT.trim) }
      }
      const hand = at(f, [17, m.open * 15, 21 + m.open * 8])
      return { nearHand: hand, farHand: at(f, [-17, 0, 20]), weaponTip: at(f, [0, 2, 26]), chest: at(f, [0, 0, 8]), head: at(f, [0, 5, 8]) }
    }
    case 'beast': {
      const h = 33 * tall * (1 - m.fall * 0.5), f = child(ORIGIN, [0, h + m.bob * 0.9, m.lunge * 20 - m.rear * 6], rx(-m.rear * 13 + m.lunge * 8), rz(m.fall * 60)), long = 23
      s.strand([at(f, [0, 0, -long]), at(f, [0, 2.4, -long * 0.4]), at(f, [0, 2, long * 0.3]), at(f, [0, 3.6, long * 0.82])], [8, 10.5, 12, 10], shell)
      const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const
      legs.forEach(([side, end], i) => {
        const a = Math.sin((m.step + (i === 0 || i === 3 ? 0 : 0.5)) * Math.PI * 2) * (m.step || m.lunge ? 9 : 0), top = at(f, [side * 7.6, -2, end * long * 0.72]), foot: V = [side * 8.6, Math.max(0, m.rear * (end > 0 ? 16 : 0)), end * long * 0.72 + a + m.lunge * (end > 0 ? 30 : 5)]
        const knee: V = [side * 9.4, (top[1] + foot[1]) * 0.5 + 1, (top[2] + foot[2]) / 2 + (end > 0 ? 3 : -4)]
        limb([top, knee, [foot[0], foot[1] + 4, foot[2]]], [5.4, 3.6, 2.5], machine ? MAT.metal : shell); s.ball(ORIGIN, [foot[0], Math.max(2, foot[1] + 2), foot[2] + 2], 3.4, 2.4, 4.6, under)
        if (machine) s.ball(ORIGIN, [...knee], 3.4, 3.4, 3.4, eye)
      })
      const n = child(f, [0, 8, long * 0.95], rx(-10 + m.lunge * 20 + m.squash * 30))
      s.strand([at(f, [0, 3, long * 0.6]), at(n, [0, 5, 4])], [9.4, 6.6], shell); s.ball(n, [0, 8, 8], 8.2, 7.6, 9, shell)
      s.strand([at(n, [0, 6.6, 13]), at(n, [0, 4.6, 21])], [5, 3], shell); if (m.open) s.strand([at(n, [0, 3, 12]), at(n, [0, -1.6 * m.open, 19])], [3.6, 2], under)
      for (const side of [1, -1]) {
        s.ball(n, [side * 4.6, 9.8, 14.4], 1.7, 1.9, 1.3, eye)
        if (machine) limb([at(n, [side * 5, 13, 4]), at(n, [side * 8, 21, -3])], [1.9, 0.5], MAT.trim)
        else if (v === 1) { s.strand([at(n, [side * 4, 3, 17]), at(n, [side * 8, 4, 22]), at(n, [side * 8.6, 9.6, 23])], [1.7, 1.4, 0.3], MAT.trim); s.ball(n, [side * 6.6, 14.6, 4], 3, 4.4, 1.8, shell) }
        else s.strand([at(n, [side * 4.8, 13, 5]), at(n, [side * 6.4, 23, 2])], [3.2, 0.3], shell)
      }
      if (v === 2 && !machine) for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 3; s.strand([at(n, [Math.sin(a) * 6, 9 + Math.cos(a) * 6, 2]), at(n, [Math.sin(a) * 14, 9 + Math.cos(a) * 14, -3])], [4, 0.4], MAT.trim) } // a mane
      if (hollow) for (let i = 0; i < 4; i++) limb([at(f, [0, 11, -long + i * 13]), at(f, [0, 21 + (i % 2) * 4 + m.bob, -long - 6 + i * 13])], [4, 0.4], under)
      if (machine) { s.loft([{ f: child(f, [0, 15, -4]), x: 7, z: 12 }, { f: child(f, [0, 9, -4]), x: 9, z: 14 }], under); limb([at(f, [0, 17, 0]), at(f, [0, 17, 17])], [2.6, 1.9], MAT.metal) }
      limb([at(f, [0, 4, -long]), at(f, [0, 12 + m.bob * 2, -long - 12]), at(f, [0, 9 + m.bob * 3 - m.fall * 14, -long - 24])], v === 1 ? [2.4, 1.6, 1] : [4, 4.6, 0.6], machine ? MAT.metal : shell)
      const mouth = at(n, [0, 5, 24])
      return { nearHand: mouth, farHand: mouth, weaponTip: mouth, chest: at(f, [0, 2, 6]), head: at(n, [0, 9, 10]) }
    }
    case 'hulk': {
      const f = child(ORIGIN, [0, (47 + m.bob) * tall * (1 - m.fall * 0.3), m.lunge * 12 - m.rear * 6 - m.fall * 10], rx(m.lunge * 20 - m.rear * 12 + m.fall * 16))
      s.loft([{ f: child(f, [0, 33, -2]), x: 9, z: 8 }, { f: child(f, [0, 27, 0]), x: 21, z: 14 }, { f: child(f, [0, 13, 1]), x: 22, z: 15.5 }, { f: child(f, [0, 0, 0]), x: 14, z: 11.5 }, { f: child(f, [0, -7, 0]), x: 13, z: 10.5 }], shell)
      s.ball(f, [0, 32, 9], 8, 7, 7, under); for (const side of [1, -1]) s.ball(f, [side * 3.4, 33, 15], 1.8, machine ? 1.1 : 2, 1.2, eye)
      if (machine) { s.ball(f, [0, 15, 15.4], 5, 5, 2.6, eye); s.loft([{ f: child(f, [0, 31, -14]), x: 15, z: 6 }, { f: child(f, [0, 10, -15]), x: 13, z: 6 }], under) }
      else if (hollow && v === 1) { const d = child(f, [0, 16, 15], rx(90)); s.loft([{ f: child(d, [0, 1.6, 0]), x: 13, z: 13 }, { f: child(d, [0, -1, 0]), x: 13.6, z: 13.6 }], MAT.trim); s.loft([{ f: child(d, [0, 2.4, 0]), x: 10.6, z: 10.6 }, { f: child(d, [0, 1.8, 0]), x: 10.6, z: 10.6 }], eye); s.strand([at(f, [0, 16, 18.4]), at(f, [0, 23, 18.4])], [1.1, 0.8], MAT.ink); s.strand([at(f, [0, 16, 18.4]), at(f, [5 + m.open * 3, 13, 18.4])], [1.1, 0.8], MAT.ink); s.strand([at(f, [-4, 40, 0]), at(f, [0, 47, 0]), at(f, [4, 40, 0])], [2.4, 0.6, 2.4], MAT.trim) } // a clock that lost the time
      else if (hollow && v === 2) { s.loft([{ f: child(f, [-5, 20, 15.6]), x: 7, z: 1.4 }, { f: child(f, [-5, 6, 15.4]), x: 7, z: 1.4 }], MAT.ink); for (let i = 0; i < 3; i++) s.strand([at(f, [-11, 10 + i * 4, 17]), at(f, [1, 10 + i * 4, 17])], [0.8, 0.8], MAT.trim); s.ball(f, [9, 16, 16], 3.6, 3.6, 2, MAT.trim); s.ball(f, [9, 8, 16], 2, 2, 1.6, eye); s.strand([at(f, [12, 34, -2]), at(f, [22, 56 + m.bob, -4])], [0.9, 0.5], MAT.metal) } // a radio playing to nobody
      else if (hollow) { s.loft([{ f: child(f, [0, 21, 15.4]), x: 12, z: 1.4 }, { f: child(f, [0, 7, 15]), x: 12, z: 1.4 }], MAT.trim); for (const q of [-6, 6]) s.strand([at(f, [q, 22, 16.6]), at(f, [q, 6, 16.4])], [1.3, 1.3], under); s.strand([at(f, [-5, 38, 0]), at(f, [0, 43, 0]), at(f, [5, 38, 0])], [1.6, 1.6, 1.6], MAT.trim) } // a suitcase that walks
      else for (let i = 0; i < 7; i++) { const a = i * 0.9; s.ball(f, [Math.sin(a * 2.4) * 15, 34 + Math.cos(a * 1.7) * 5, -4 + Math.sin(a) * 7], 8, 6.4, 7, i % 2 ? MAT.trim : MAT.wing) }
      for (const side of [1, -1]) {
        const swing = side > 0 ? m.lunge * 60 - m.rear * 34 : m.lunge * 16, sh = child(f, [side * 21, 25, 0], rz(side * 13), rx(-18 - swing - m.open * 24)), el = child(sh, [0, -19, 0], rx(-34 + m.lunge * 20))
        s.ball(sh, [0, 0, 0], 9, 8.4, 9, machine ? MAT.metal : shell); s.strand([at(sh, [0, -3, 0]), at(el, [0, 0, 0]), at(el, [0, -13, 0])], [6.4, 6, 7], shell)
        // A machine's near arm is a cannon, level when it fires.
        if (machine && side > 0) { const mz = child(el, [0, -13, 0], rx(-20 - m.open * 26)); s.strand([at(mz, [0, 3, 0]), at(mz, [0, -14, 0]), at(mz, [0, -25, 0])], [7, 6.4, 5], MAT.metal); s.strand([at(mz, [0, -25, 0]), at(mz, [0, -28, 0])], [6, 6], under); s.strand([at(mz, [0, -28, 0]), at(mz, [0, -29.4 - m.open * 3, 0])], [3.6, 3], eye) }
        else s.ball(el, [0, -18, 0], 8.4, 7.4, 8.4, under)
        const st = Math.sin((m.step + (side > 0 ? 0 : 0.5)) * Math.PI * 2) * (m.step ? 9 : 0), hip = at(f, [side * 8, -4, 0]), foot: V = [side * 11, 4, st + (side > 0 ? 3 : -4)]
        limb([hip, [side * 11, (hip[1] + 4) / 2 + 2, (hip[2] + foot[2]) / 2 + 4], foot], [7.4, 6.6, 6], machine ? MAT.metal : shell); s.ball(ORIGIN, [foot[0], 3.4, foot[2] + 3], 7, 3.6, 9, under)
      }
      const fist = at(child(child(f, [21, 25, 0], rz(13), rx(-18 - m.lunge * 60)), [0, -19, 0], rx(-20)), [0, -20, 0])
      return { nearHand: fist, farHand: fist, weaponTip: machine ? at(f, [0, 15, 20]) : fist, chest: at(f, [0, 16, 12]), head: at(f, [0, 32, 10]) }
    }
    case 'lift': {
      // A goods lift with people in it: a cage to be kept standing. It sags, sparks and jams, and nobody inside is hurt.
      const f = child(ORIGIN, [0, 4 + m.bob * 0.4 - m.fall * 3, -m.rear * 3], rz(m.fall * 9 - m.rear * 2)), bar = (a: V, b: V, r = 1.3, mat: Material = MAT.metal): void => s.strand([at(f, a), at(f, b)], [r, r], mat)
      s.loft([{ f: child(f, [0, 3, 0]), x: 30, z: 19 }, { f: child(f, [0, -3, 0]), x: 30, z: 19 }], MAT.metal); s.loft([{ f: child(f, [0, 95, 0]), x: 31, z: 20 }, { f: child(f, [0, 89, 0]), x: 31, z: 20 }], MAT.metal)
      for (const [x, z] of [[-24, 11], [24, 11], [-24, -11], [24, -11]] as const) bar([x, 2, z], [x, 90, z], 2)
      for (const y of [22, 40]) { bar([-24, y, 12], [24, y, 12]); bar([24, y, 12], [24, y, -11]); bar([-24, y, 12], [-24, y, -11]) }
      s.ball(f, [0, 86, 6], 4, 2.4, 3, eye); bar([0, 95, 0], [0, 130, 0], 1.4, MAT.cloth2)
      for (const [x, z, k, mat] of [[-13, 1, 0.94, MAT.cloth], [2, -5, 1, MAT.cloth2], [14, 2, 0.9, MAT.trim]] as const) { const duck = 1 - m.rear * 0.12 - m.fall * 0.2; s.loft([{ f: child(f, [x, 52 * k * duck, z]), x: 3, z: 2.6 }, { f: child(f, [x, 47 * k * duck, z]), x: 7, z: 4.4 }, { f: child(f, [x, 28 * k, z]), x: 5.6, z: 4 }, { f: child(f, [x, 3, z]), x: 6.4, z: 4.6 }], mat); s.ball(f, [x, 59 * k * duck, z + 0.6], 5, 6, 5.2, MAT.skin); s.ball(f, [x, 61 * k * duck, z - 1], 5.8, 5.6, 5.6, MAT.hair) }
      if (m.dark || m.rear) for (const [x, y] of [[-22, 70], [23, 34], [8, 92]] as const) s.ball(f, [x, y, 13], 2.4 + Math.abs(Math.sin(m.t * 9 + x)) * 2, 2, 2, MAT.glow)
      const c = at(f, [0, 45, 14]); return { nearHand: c, farHand: c, weaponTip: c, chest: c, head: at(f, [0, 86, 6]) }
    }
    case 'crawler': {
      const f = child(ORIGIN, [0, (17 + m.bob * 0.8) * tall, m.lunge * 18 - m.rear * 6], rx(-m.rear * 15 + m.lunge * 9), rz(m.fall * 26), ry(0))
      s.ball(f, [0, 6, -6], 19, 15, 23, shell); if (v !== 2) s.strand([at(f, [0, 21.4, -22]), at(f, [0, 22.4, -6]), at(f, [0, 16, 13])], [0.9, 1, 0.8], under)
      s.ball(f, [0, 3, 17], 10, 8.4, 8.4, under)
      if (v === 0) limb([at(f, [0, 6, 24]), at(f, [0, 17, 32 + m.open * 4]), at(f, [0, 27, 31 + m.open * 8])], [2.8, 2.2, 0.4], MAT.trim)
      if (v === 1) for (const side of [1, -1]) limb([at(f, [side * 6, 2, 23]), at(f, [side * (9 - m.open * 4), 2, 34]), at(f, [side * 2, 2, 39])], [2.5, 2, 0.4], MAT.trim)
      if (v === 2 && !machine) for (let i = 0; i < 6; i++) { const a = i * 1.9, r = 5 + (i % 3) * 4, top = at(f, [Math.sin(a) * r, 26 + (i % 3) * 5, -7 + Math.cos(a) * r]); limb([at(f, [Math.sin(a) * r * 0.8, 15, -7 + Math.cos(a) * r]), top], [1.6, 1.3], MAT.wing); s.ball({ r: f.r, t: top }, [0, 0, 0], 5 - (i % 2), 2.8, 5 - (i % 2), hollow ? eye : MAT.trim) }
      if (v === 2 && machine) { limb([at(f, [0, 19, -8]), at(f, [0, 27, -4]), at(f, [0, 28, 19 + m.open * 6])], [5, 4, 2.4], MAT.metal); s.ball(f, [0, 28, 21 + m.open * 6], 2.4, 2.4, 2.4, eye) }
      for (const side of [1, -1]) {
        s.ball(f, [side * 4.6, 6, 24], 2, 2, 1.6, eye)
        for (let i = 0; i < 3; i++) { const z = -16 + i * 14, lift = Math.max(0, Math.sin((m.step + (i % 2 === (side > 0 ? 0 : 1) ? 0 : 0.5)) * Math.PI * 2)) * (m.step ? 6 : 0), root = at(f, [side * 14, 1, z]); limb([root, [side * 27, root[1] + 7 + lift, z + m.lunge * 10], [side * 34, 1 + lift, z + 3 + m.lunge * 12]], [3, 2.5, 1.1], machine ? MAT.metal : under) }
      }
      const jaw = at(f, [0, 6, 34])
      return { nearHand: jaw, farHand: jaw, weaponTip: v === 2 && machine ? at(f, [0, 28, 24]) : jaw, chest: at(f, [0, 8, 8]), head: at(f, [0, 6, 20]) }
    }
  }
}
