// The stand-in figure: a posable adult mannequin, about five and a half heads tall, dressed from a short outfit
// description, with an Uma's ears and tail or a foe's own traits. One hundred units from the sole to the crown.
import { add, at, child, lerp, ORIGIN, rx, ry, rz, turn, type Frame, type V } from './vec.js'
import type { Raster } from './raster.js'

/** The materials a palette colours. */
export const MAT = { skin: 1, hair: 2, cloth: 3, cloth2: 4, trim: 5, boot: 6, metal: 7, glow: 8, ink: 9, blade: 10, wing: 11, spark: 12 } as const
export type Material = (typeof MAT)[keyof typeof MAT]
export const GLOWING: ReadonlySet<number> = new Set([MAT.glow, MAT.ink, MAT.spark])

/** Joint angles in degrees. `near` is the arm or leg nearer the viewer in the battle facing, which holds the weapon. */
export interface Limb { readonly swing: number; readonly out: number; readonly bend: number; readonly twist: number }
export interface Pose {
  readonly x: number; readonly y: number; readonly z: number
  /** The hips: lean forward, tip sideways, turn. */
  readonly lean: number; readonly tip: number; readonly turn: number
  /** The back and the head, on top of the hips: forward, sideways, turn. */
  readonly spine: number; readonly spineTip: number; readonly spineTurn: number
  readonly head: number; readonly headTip: number; readonly headTurn: number
  readonly nearArm: Limb; readonly farArm: Limb; readonly nearLeg: Limb; readonly farLeg: Limb
  /** How high the tail lifts, how far it and the hair swing back, and the weapon's angle from the forearm. */
  readonly tail: number; readonly sway: number; readonly grip: number
  /** Lying down: the whole figure tips back by this much about the ground. */
  readonly fall: number
  /** 1 keeps both soles flat on the ground, 0 lets the feet follow the shins. */
  readonly flat: number
}
const limb = (swing = 0, out = 0, bend = 0, twist = 0): Limb => ({ swing, out, bend, twist })
export const STAND: Pose = {
  x: 0, y: 0, z: 0, lean: 0, tip: 0, turn: 0, spine: 0, spineTip: 0, spineTurn: 0, head: 0, headTip: 0, headTurn: 0,
  nearArm: limb(4, 10, 12), farArm: limb(4, 10, 12), nearLeg: limb(2, 3, 2), farLeg: limb(-2, 3, 2), tail: 28, sway: 0, grip: 80, fall: 0, flat: 1,
}
export type PoseEdit = Partial<Omit<Pose, 'nearArm' | 'farArm' | 'nearLeg' | 'farLeg'>> & { nearArm?: Partial<Limb>; farArm?: Partial<Limb>; nearLeg?: Partial<Limb>; farLeg?: Partial<Limb> }
export const pose = (edit: PoseEdit, from: Pose = STAND): Pose => ({
  ...from, ...edit, nearArm: { ...from.nearArm, ...edit.nearArm }, farArm: { ...from.farArm, ...edit.farArm },
  nearLeg: { ...from.nearLeg, ...edit.nearLeg }, farLeg: { ...from.farLeg, ...edit.farLeg },
})
export function between(a: Pose, b: Pose, t: number): Pose {
  const n = (x: number, y: number) => x + (y - x) * t, l = (x: Limb, y: Limb): Limb => limb(n(x.swing, y.swing), n(x.out, y.out), n(x.bend, y.bend), n(x.twist, y.twist))
  return {
    x: n(a.x, b.x), y: n(a.y, b.y), z: n(a.z, b.z), lean: n(a.lean, b.lean), tip: n(a.tip, b.tip), turn: n(a.turn, b.turn), spine: n(a.spine, b.spine),
    spineTip: n(a.spineTip, b.spineTip), spineTurn: n(a.spineTurn, b.spineTurn), head: n(a.head, b.head), headTip: n(a.headTip, b.headTip), headTurn: n(a.headTurn, b.headTurn),
    nearArm: l(a.nearArm, b.nearArm), farArm: l(a.farArm, b.farArm), nearLeg: l(a.nearLeg, b.nearLeg), farLeg: l(a.farLeg, b.farLeg),
    tail: n(a.tail, b.tail), sway: n(a.sway, b.sway), grip: n(a.grip, b.grip), fall: n(a.fall, b.fall), flat: n(a.flat, b.flat),
  }
}

/** Bends both legs so the feet stand on the ground, `near` and `far` units ahead of the hips, at the pose's own height. */
export function planted(p: Pose, near: number, far: number, out = 5): Pose {
  const solve = (ahead: number): Limb => {
    const down = 53 + p.y - 1 - 4.9, d = Math.min(47.4, Math.hypot(ahead, down)), A = 24.5, B = 23, deg = 180 / Math.PI
    return limb((Math.atan2(ahead, down) + Math.acos((d * d + A * A - B * B) / (2 * d * A))) * deg, out, 180 - Math.acos((A * A + B * B - d * d) / (2 * A * B)) * deg)
  }
  return { ...p, nearLeg: solve(near), farLeg: solve(far), flat: 1 }
}

export type HairStyle = 'long' | 'bob' | 'ponytail' | 'twin' | 'braid' | 'short' | 'wavy' | 'bun'
export type Weapon = 'sword' | 'greatsword' | 'katana' | 'axe' | 'lance' | 'bow' | 'staff' | 'tome' | 'gun' | 'cannon' | 'wand' | 'fan' | 'hammer' | 'trough'
/** What she holds before her: a plate shield, or a door somebody no longer has, with this many of its four planks left. */
export interface Shield { readonly kind: 'plate' | 'door'; readonly planks?: number }
export interface Outfit {
  /** A skirt's length down the leg (0–1) and flare, or none for trousers. */
  readonly skirt?: { readonly long: number; readonly flare: number; readonly mat?: Material }
  readonly legs: Material; readonly arms: Material; readonly top: Material
  /** Boots up the shin, 0–1. */
  readonly boots: number
  readonly coat?: number; readonly cape?: number; readonly plates?: boolean; readonly bow?: boolean; readonly hat?: 'sun' | 'knit' | 'hard'; readonly scarf?: boolean
  readonly visor?: boolean; readonly crown?: boolean; readonly veil?: boolean; readonly apron?: boolean; readonly bulk?: number
  /** Rig parts that are broken: no plate, scorched, a spark. */
  readonly broken?: readonly string[]
}
export type Horns = 'ram' | 'small' | 'dragon' | 'antler' | 'ice'
export type Tail = 'uma' | 'fox' | 'cat' | 'wolf' | 'lion' | 'snake' | 'lizard' | 'fin' | 'spade' | 'none'
export type Ears = 'uma' | 'cat' | 'fox' | 'wolf' | 'long' | 'round' | 'fin' | 'none'
export interface Traits {
  readonly hair: HairStyle; readonly ears: Ears; readonly tail: Tail
  readonly horns?: Horns; readonly wings?: 'bat' | 'fairy' | 'dragon'; readonly tails?: number; readonly mask?: boolean; readonly halo?: boolean
}
export interface FigureSpec { readonly traits: Traits; readonly outfit: Outfit; readonly weapon?: Weapon; /** In her other hand. */ readonly second?: Weapon; readonly shield?: Shield }

/** Where things are on a drawn frame, in the world. */
export interface Points { nearHand: V; farHand: V; weaponTip: V; chest: V; head: V }

interface Ring { readonly f: Frame; readonly x: number; readonly z: number; readonly dx?: number; readonly dz?: number }
const SIDES = 12

/** Nothing goes through the ground: a long hem pools on it instead. */
const floor = (p: V): V => (p[1] < 0.2 ? [p[0], 0.2, p[2]] : p)

export class Sculptor {
  part = 1
  constructor(private readonly out: Raster) {}

  /** A tube through rings, each an ellipse in its frame's x and z. */
  loft(rings: readonly Ring[], material: Material, caps = true, as = 0): void {
    const part = as || this.part++
    const pts = rings.map((r) => Array.from({ length: SIDES }, (_, i) => {
      const a = i / SIDES * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      return { p: floor(at(r.f, [c * r.x + (r.dx ?? 0), 0, s * r.z + (r.dz ?? 0)])), n: turn(r.f, [c / Math.max(0.2, r.x), 0, s / Math.max(0.2, r.z)]) }
    }))
    for (let k = 0; k + 1 < pts.length; k++) for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES, a = pts[k]![i]!, b = pts[k]![j]!, c = pts[k + 1]![i]!, d = pts[k + 1]![j]!
      this.out.tri(a.p, b.p, c.p, a.n, b.n, c.n, material, part)
      this.out.tri(b.p, d.p, c.p, b.n, d.n, c.n, material, part)
    }
    if (caps) for (const [k, up] of [[0, 1], [pts.length - 1, -1]] as const) {
      const f = rings[k]!.f, n = turn(f, [0, up, 0]), mid = at(f, [rings[k]!.dx ?? 0, 0, rings[k]!.dz ?? 0])
      for (let i = 0; i < SIDES; i++) this.out.tri(mid, pts[k]![i]!.p, pts[k]![(i + 1) % SIDES]!.p, n, n, n, material, part)
    }
  }

  ball(f: Frame, c: V, x: number, y: number, z: number, material: Material): void {
    const rings: Ring[] = []
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI, r = Math.max(0.05, Math.cos(a)); rings.push({ f: child(f, add(c, [0, Math.sin(a) * y, 0])), x: x * r, z: z * r }) }
    const part = this.part++
    const pts = rings.map((r, k) => Array.from({ length: SIDES }, (_, i) => {
      const a = i / SIDES * Math.PI * 2, e = -Math.PI / 2 + k / 6 * Math.PI
      return { p: floor(at(r.f, [Math.cos(a) * r.x, 0, Math.sin(a) * r.z])), n: turn(f, [Math.cos(a) * Math.cos(e) / x, Math.sin(e) / y, Math.sin(a) * Math.cos(e) / z]) }
    }))
    for (let k = 0; k + 1 < pts.length; k++) for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES, a = pts[k]![i]!, b = pts[k]![j]!, c2 = pts[k + 1]![i]!, d = pts[k + 1]![j]!
      this.out.tri(a.p, b.p, c2.p, a.n, b.n, c2.n, material, part)
      this.out.tri(b.p, d.p, c2.p, b.n, d.n, c2.n, material, part)
    }
  }

  /** A strand: a tube along world points. */
  strand(points: readonly V[], radii: readonly number[], material: Material, flat = 1): void {
    const rings = points.map((p, i): Ring => {
      const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!
      const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, y: V = [d[0] / l, d[1] / l, d[2] / l]
      const s: V = Math.abs(y[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]
      let z: V = [s[1] * y[2] - s[2] * y[1], s[2] * y[0] - s[0] * y[2], s[0] * y[1] - s[1] * y[0]]
      const zl = Math.hypot(...z) || 1; z = [z[0] / zl, z[1] / zl, z[2] / zl]
      const x: V = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]
      return { f: { r: [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t: p }, x: radii[i]!, z: radii[i]! * flat }
    })
    this.loft(rings, material)
  }

  /** A flat blade of points, seen from both sides. */
  sheet(points: readonly V[], material: Material): void {
    const part = this.part++
    points = points.map(floor)
    const a = points[0]!
    for (let i = 1; i + 1 < points.length; i++) {
      const b = points[i]!, c = points[i + 1]!
      const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      const n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      this.out.tri(a, b, c, n, n, n, material, part)
    }
  }
}

/** Sculpts a dressed, posed figure into a raster and says where her hands, chest and head are. */
export function sculpt(out: Raster, spec: FigureSpec, p: Pose): Points {
  const s = new Sculptor(out), { outfit: o, traits: t } = spec, bulk = 1 + (o.bulk ?? 0), gone = (part: string): boolean => o.broken?.includes(part) ?? false, spark = p.sway + p.tail + p.y
  const base = child(ORIGIN, [p.x, p.y, p.z], rx(-p.fall))
  const pelvis = child(base, [0, 53, 0], ry(p.turn), rz(p.tip)), hips = child(pelvis, [0, 0, 0], rx(p.lean))
  const waist = child(hips, [0, 7, 0], ry(p.spineTurn * 0.4), rz(p.spineTip * 0.5), rx(p.spine * 0.5))
  const chest = child(waist, [0, 9, 0], ry(p.spineTurn * 0.6), rz(p.spineTip * 0.5), rx(p.spine * 0.5))
  const neck = child(chest, [0, 12.5, -0.4])
  const head = child(neck, [0, 3.5, 0.6], ry(p.headTurn), rz(p.headTip), rx(p.head))
  const skull: V = [0, 7.6, 0.4]

  // Legs.
  const legs = ([['near', 1, p.nearLeg], ['far', -1, p.farLeg]] as const).map(([, side, l]) => {
    const hip = child(pelvis, [side * 4.6, -1, 0], rz(side * l.out), rx(-l.swing), ry(side * l.twist))
    const knee = child(hip, [0, -24.5, 0], rx(l.bend))
    const ankle = child(knee, [0, -23, 0], rx(Math.max(-45, Math.min(45, l.swing - l.bend)) * (0.35 + p.flat * 0.65)))
    return { side, hip, knee, ankle }
  })
  const skirtPart = 90, under = o.skirt ? Math.min(22, 46 * o.skirt.long) : 0
  for (const { hip, knee, ankle } of legs) {
    const wide = (y: number): number => (5.4 - (5.4 - 3.3) * Math.min(1, y / 24)) * bulk, thigh = (y: number, extra = 0): Ring => ({ f: child(hip, [0, -y, 0]), x: wide(y) + extra, z: wide(y) + 0.2 + extra })
    // Under a skirt the thigh is part of the skirt, so a raised knee lifts the cloth instead of coming through it.
    if (under) s.loft([thigh(-1, 0.6), thigh(under * 0.5, 0.8), thigh(under, 1.2)], o.skirt!.mat ?? MAT.cloth, true, skirtPart)
    if (under < 21) s.loft([thigh(under ? under - 2 : -1), thigh((under + 22) / 2), { f: child(knee, [0, 0, 0.3]), x: 3.2 * bulk, z: 3.4 * bulk }], o.legs)
    const bootTop = 23 * o.boots
    s.loft([{ f: child(knee, [0, 1, 0]), x: 3.2 * bulk, z: 3.3 * bulk }, { f: child(knee, [0, -7, -0.6]), x: 3.3 * bulk, z: 3.5 * bulk }, { f: child(knee, [0, -18, 0]), x: 2.1 * bulk, z: 2.2 * bulk }, { f: ankle, x: 2, z: 2.1 }], o.legs)
    if (o.boots > 0.1) s.loft([{ f: child(knee, [0, -23 + bootTop, -0.3]), x: 4 * bulk, z: 4.2 * bulk }, { f: child(knee, [0, -23 + bootTop * 0.4, -0.3]), x: 3.4 * bulk, z: 3.5 * bulk }, { f: child(knee, [0, -22, 0]), x: 2.8, z: 2.9 }], MAT.boot)
    const foot = child(ankle, [0, -3, 0])
    s.loft([{ f: child(foot, [0, 2.6, -0.8]), x: 2.7, z: 3 }, { f: child(foot, [0, 0.4, 1.4]), x: 2.9, z: 5 }, { f: child(foot, [0, -1.8, 1.8]), x: 2.7, z: 5.6 }], MAT.boot)
    if (o.plates && !gone('legs')) { s.ball(knee, [0, 0, 2.4], 3.4, 3.8, 2.6, MAT.metal); if (o.visor) s.loft([{ f: child(knee, [0, -4, 0.4]), x: 4.4 * bulk, z: 4.6 * bulk }, { f: child(knee, [0, -17, 0.2]), x: 3.5 * bulk, z: 3.8 * bulk }], MAT.metal) }
    if (gone('legs')) s.ball(knee, [0, -2, 3.4], 2 + Math.abs(Math.sin(spark)) * 1.4, 2, 1.4, MAT.spark)
  }

  // The torso, one lofted shape from hips to shoulders.
  s.loft([{ f: child(hips, [0, -3.5, 0]), x: 7.6 * bulk, z: 5.6 * bulk }, { f: child(hips, [0, 1, 0]), x: 8 * bulk, z: 5.9 * bulk }, { f: waist, x: 5.6 * bulk, z: 4.4 * bulk }], o.skirt ? o.skirt.mat ?? MAT.cloth : o.top)
  s.loft([{ f: child(waist, [0, -0.5, 0]), x: 5.6 * bulk, z: 4.5 * bulk }, { f: child(chest, [0, -3, 0.5]), x: 6.7 * bulk, z: 5.4 * bulk }, { f: child(chest, [0, 3, 1]), x: 7.6 * bulk, z: 6.2 * bulk },
    { f: child(chest, [0, 9, 0]), x: 8 * bulk, z: 4.6 * bulk }, { f: child(chest, [0, 12, -0.4]), x: 4, z: 3.2 }], o.top)
  s.loft([{ f: child(waist, [0, 1.4, 0]), x: 6 * bulk, z: 4.9 * bulk }, { f: child(waist, [0, -1.4, 0]), x: 6.2 * bulk, z: 5 * bulk }], MAT.trim)
  s.loft([{ f: child(neck, [0, 4.5, 0.6]), x: 2.5, z: 2.6 }, { f: child(neck, [0, -1.5, 0]), x: 2.9, z: 2.9 }], MAT.skin)
  if (o.plates && !gone('core')) { s.ball(chest, [0, 4, 2.6], 7.2, 6, 4.8, MAT.metal); s.ball(chest, [0, 4.4, 7.2], 1.5, 1.5, 1, MAT.glow) }
  // A rig's back unit: its vents are lit while the core runs.
  if (o.plates && o.visor) {
    s.loft([{ f: child(chest, [0, 9, -6.4]), x: 5.4, z: 2.8 }, { f: child(chest, [0, -5, -6.4]), x: 4.6, z: 3 }], gone('core') ? MAT.boot : MAT.metal)
    for (const side of [1, -1]) s.strand([at(chest, [side * 2.5, 7, -9.4]), at(chest, [side * 2.5, -2, -9.6])], [1, 1], gone('core') ? MAT.ink : MAT.glow)
  }
  if (gone('core')) { s.ball(chest, [0, 4, 2.2], 7, 5.6, 4.6, MAT.boot); s.ball(chest, [2, 2, 6.4], 2 + Math.abs(Math.sin(spark * 2)) * 1.4, 1, 1, MAT.spark) }
  if (o.bow) { s.ball(chest, [2.6, 7.6, 5.4], 2.6, 1.8, 1.2, MAT.trim); s.ball(chest, [-2.6, 7.6, 5.4], 2.6, 1.8, 1.2, MAT.trim) }
  if (o.scarf) s.loft([{ f: child(neck, [0, 2.6, 0.2]), x: 4.6, z: 4.6 }, { f: child(neck, [0, -1.6, 0.2]), x: 5.6, z: 5 }], MAT.trim)

  // A skirt, a coat's tails and an apron hang from the hips and follow the legs.
  const drape = (long: number, flare: number, material: Material, front: boolean, inset = 0): void => {
    const [near, far] = legs as [typeof legs[number], typeof legs[number]]
    const swing = (p.nearLeg.swing + p.farLeg.swing) / 2, spread = Math.abs(p.nearLeg.swing - p.farLeg.swing)
    const f1 = child(hips, [0, -2, 0]), lie = child(hips, [0, -2, 0], rx((-swing * 0.75 + p.sway * 0.35) * (1 - Math.max(0, long - 0.5)) - p.lean), rz(-p.tip * 0.6))
    const drop = 47 * long, wide = 10 * bulk + flare * drop * 0.5 - inset, deep = 6.6 * bulk + flare * drop * 0.42 + spread * 0.1 * long - inset
    void near; void far
    s.loft([{ f: child(waist, [0, -1, 0]), x: 6.2 * bulk - inset * 0.5, z: 5 * bulk - inset * 0.5 }, { f: f1, x: 9.4 * bulk - inset, z: 6.8 * bulk - inset },
      { f: child(lie, [0, -drop * 0.5, 0]), x: 9.9 * bulk + (wide - 9.9 * bulk) * 0.62, z: 6.6 * bulk + (deep - 6.6 * bulk) * 0.62, dz: front ? 0 : -2 },
      { f: child(lie, [0, -drop, 0]), x: wide, z: deep, dz: front ? 0 : -4 }], material, false, skirtPart)
    if (long > 0.25) s.loft([{ f: child(lie, [0, -drop + 1.4, 0]), x: wide * 0.985 + 0.4, z: deep * 0.985 + 0.4, dz: front ? 0 : -3.8 }, { f: child(lie, [0, -drop - 0.8, 0]), x: wide + 0.5, z: deep + 0.5, dz: front ? 0 : -4 }], MAT.trim, false)
  }
  if (o.skirt) drape(o.skirt.long, o.skirt.flare, o.skirt.mat ?? MAT.cloth, true)
  if (o.coat) {
    // Coat tails: a sheet each side and one behind, open in front.
    const f = child(hips, [0, -1, 0], rx(p.sway * 0.55 - p.lean)), drop = 47 * o.coat
    for (const side of [1, -1]) {
      const l = side > 0 ? p.nearLeg : p.farLeg, g = child(f, [0, 0, 0], rx(-l.swing * 0.35))
      s.sheet([at(f, [side * 5.4, 2, 5.6]), at(f, [side * 9, 1, 0]), at(g, [side * 12.4, -drop, -2]), at(g, [side * 8.8, -drop, 6.5])], MAT.cloth2)
      s.sheet([at(f, [side * 9, 1, 0]), at(f, [0, 2, -6.2]), at(g, [0, -drop - 1.5, -10]), at(g, [side * 12.4, -drop, -2])], MAT.cloth2)
    }
  }
  if (o.apron) s.sheet([at(hips, [-5.6, 5, 6]), at(hips, [5.6, 5, 6]), at(child(hips, [0, 0, 0], rx(-(p.nearLeg.swing + p.farLeg.swing) * 0.36)), [6.8, -19, 9]), at(child(hips, [0, 0, 0], rx(-(p.nearLeg.swing + p.farLeg.swing) * 0.36)), [-6.8, -19, 9])], MAT.trim)
  if (o.cape) {
    const drop = 78 * o.cape, f = child(chest, [0, 10, -4.4], rx(p.sway * 0.8 - p.lean * 0.5 - p.spine * 0.4)), n = 5
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, wave = (u: number) => Math.cos(u * 6) * 1.6
      s.sheet([at(f, [a * 7.4, 0, -Math.abs(a) * -1.6]), at(f, [b * 7.4, 0, -Math.abs(b) * -1.6]), at(f, [b * 14.5, -drop, -7 + wave(b)]), at(f, [a * 14.5, -drop, -7 + wave(a)])], MAT.cloth2)
    }
  }

  // Arms.
  const arms = ([[1, p.nearArm], [-1, p.farArm]] as const).map(([side, l]) => {
    const a = l.swing * Math.PI / 180
    const shoulder = child(chest, [side * 8.3 * bulk, 8.6, 0], ry(side * l.out * Math.sin(a)), rz(side * l.out * Math.cos(a)), rx(-l.swing), ry(-side * l.twist))
    const elbow = child(shoulder, [0, -14.4, 0], rx(-l.bend))
    return { side, shoulder, elbow, hand: child(elbow, [0, -14.6, 0]) }
  })
  for (const { side, shoulder, elbow, hand } of arms) {
    s.loft([{ f: child(shoulder, [0, 2, 0]), x: 3 * bulk, z: 3.1 * bulk }, { f: child(shoulder, [0, -5, 0]), x: 2.9 * bulk, z: 3 * bulk }, { f: elbow, x: 2.2 * bulk, z: 2.3 * bulk }], o.arms)
    s.loft([{ f: child(elbow, [0, 0.8, 0]), x: 2.3 * bulk, z: 2.4 * bulk }, { f: child(elbow, [0, -5, 0]), x: 2.3 * bulk, z: 2.4 * bulk }, { f: child(elbow, [0, -13, 0]), x: 1.6 * bulk, z: 1.7 * bulk }], o.arms)
    if (o.arms !== MAT.skin) s.loft([{ f: child(elbow, [0, -10.8, 0]), x: 2.4 * bulk, z: 2.5 * bulk }, { f: child(elbow, [0, -13.4, 0]), x: 2.2 * bulk, z: 2.3 * bulk }], MAT.trim)
    s.ball(hand, [0, -1, 0], 2.1, 2.9, 2.2, o.plates ? MAT.metal : MAT.skin)
    const lost = gone(side > 0 ? 'nearArm' : 'farArm')
    if (o.plates && !lost) { s.ball(shoulder, [side * 1.2, 1.4, 0], 5, 4.4, 5, MAT.metal); if (o.visor) s.loft([{ f: child(elbow, [0, -2, 0]), x: 3.6 * bulk, z: 3.8 * bulk }, { f: child(elbow, [0, -12, 0]), x: 3.2 * bulk, z: 3.4 * bulk }], MAT.metal) }
    if (lost) { s.loft([{ f: child(elbow, [0, 1, 0]), x: 3 * bulk, z: 3 * bulk }, { f: child(elbow, [0, -11, 0]), x: 2.7 * bulk, z: 2.8 * bulk }], MAT.boot); s.ball(shoulder, [side * 2, 2.6, 0.6], 2.4 + Math.abs(Math.cos(spark)) * 1.4, 2.4, 3, MAT.spark) }
  }

  // The head, the hair, the ears.
  s.ball(head, [0, 7.2, 0.6], 6.5, 8.2, 7.1, MAT.skin)
  s.ball(head, [0, 9.6, -1], 7.9, 7.9, 8, MAT.hair)
  // The fringe: three locks across the brow, so the face shows under them.
  s.ball(head, [3.4, 11.6, 5.2], 3.4, 3.6, 2.6, MAT.hair); s.ball(head, [-3.4, 11.6, 5.2], 3.4, 3.6, 2.6, MAT.hair); s.ball(head, [0, 12.6, 5.8], 3.4, 2.7, 2.4, MAT.hair)
  s.strand([at(head, [6.6, 11, 3.2]), at(head, [7.2, 5.5, 3.2]), at(head, [6.4, 0.6, 3])], [2.1, 1.7, 0.6], MAT.hair)
  s.strand([at(head, [-6.6, 11, 3.2]), at(head, [-7.2, 5.5, 3.2]), at(head, [-6.4, 0.6, 3])], [2.1, 1.7, 0.6], MAT.hair)
  // Hair hangs in the world, not in the head: gravity and the swing decide where it goes.
  const hang = (from: V, len: number, r0: number, r1: number, side = 0, wave = 0, flat = 1, material: Material = MAT.hair): void => {
    const back = turn(child(ORIGIN, [0, 0, 0], ry(p.turn)), [0, 0, -1]), start = at(head, from), fall = p.fall * Math.PI / 180
    const pts: V[] = [], rad: number[] = [], n = 6
    for (let i = 0; i <= n; i++) {
      const u = i / n, k = len * u, away = (0.16 + p.sway / 42) * k * (0.5 + u * 0.5)
      const down = Math.sqrt(Math.max(0.05, 1 - Math.min(0.9, (p.sway / 60) ** 2)))
      const v: V = [start[0] + back[0] * away + side * k * 0.18 + Math.sin(u * 7) * wave, start[1] - k * down * Math.max(0.12, Math.cos(fall)), start[2] + back[2] * away + Math.sin(fall) * -k * 0.6]
      // Hair lies on her back, never through it.
      const q: V = [v[0] - chest.t[0], v[1] - chest.t[1], v[2] - chest.t[2]], cr = chest.r
      const ly = cr[1]! * q[0] + cr[4]! * q[1] + cr[7]! * q[2], lz = cr[2]! * q[0] + cr[5]! * q[1] + cr[8]! * q[2], clear = side ? -2.6 : -5.6
      const push = i > 0 && ly < 15 ? Math.max(0, lz - clear) : 0
      pts.push([v[0] - cr[2]! * push, Math.max(1.6, v[1] - cr[5]! * push), v[2] - cr[8]! * push])
      rad.push(r0 + (r1 - r0) * u * u + Math.sin(u * Math.PI) * r0 * 0.22)
    }
    s.strand(pts, rad, material, flat)
  }
  switch (t.hair) {
    case 'long': hang([0, 9, -5], 38, 6.4, 3.4, 0, 0, 0.62); hang([4.6, 7, -3.6], 32, 3.6, 1.4, 0.5); hang([-4.6, 7, -3.6], 32, 3.6, 1.4, -0.5); break
    case 'wavy': hang([0, 9, -5], 32, 6.8, 5, 0, 0.8, 0.7); hang([5, 7, -3], 28, 4.2, 2.6, 0.9, 1.1); hang([-5, 7, -3], 28, 4.2, 2.6, -0.9, -1.1); break
    case 'bob': s.ball(head, [0, 5.4, -2.2], 8.4, 7.4, 6.6, MAT.hair); break
    case 'short': s.ball(head, [0, 6.6, -3], 7.4, 6, 5.6, MAT.hair); break
    case 'ponytail': s.ball(head, [0, 14.4, -7.2], 2.7, 2.7, 2.7, MAT.trim); hang([0, 13.6, -8.6], 38, 3.6, 1.2); break
    case 'twin': for (const side of [1, -1]) { s.ball(head, [side * 7.8, 12, -2.8], 2.1, 2.1, 2.1, MAT.trim); hang([side * 8.8, 11, -3], 34, 3.2, 1, side) } break
    case 'braid': { hang([0, 6, -6], 40, 2.9, 1.5, 0, 0.7); s.ball(head, [0, 4.4, -4], 6.6, 5, 5, MAT.hair); break }
    case 'bun': s.ball(head, [0, 16.2, -5.6], 4.6, 4.3, 4.6, MAT.hair); s.ball(head, [0, 13.6, -5.4], 3.4, 1.4, 3.4, MAT.trim); s.ball(head, [0, 5.6, -2.6], 7.2, 5.6, 5.4, MAT.hair); break
  }
  const ear = (long: number, wide: number, up: number, spread: number, y = 15.2, x = 4.6, tilt = 0): void => {
    for (const side of [1, -1]) {
      const f = child(head, [side * x, y, -0.6], rz(-side * spread), rx(-tilt + p.head * 0.2 - Math.max(0, p.sway) * 0.4))
      s.loft([{ f: child(f, [0, -1, 0]), x: wide * 0.8, z: wide * 0.6 }, { f: child(f, [0, long * 0.36, 0]), x: wide, z: wide * 0.62 }, { f: child(f, [0, long * 0.72, 0]), x: wide * 0.66, z: wide * 0.4 }, { f: child(f, [0, long * up, 0]), x: 0.25, z: 0.2 }], MAT.hair)
      s.sheet([at(f, [-wide * 0.5, 0.6, wide * 0.72]), at(f, [wide * 0.5, 0.6, wide * 0.72]), at(f, [wide * 0.36, long * 0.6, wide * 0.6]), at(f, [0, long * 0.8, wide * 0.4]), at(f, [-wide * 0.36, long * 0.6, wide * 0.6])], MAT.skin)
    }
  }
  switch (t.ears) {
    case 'uma': ear(12.5, 2.7, 1, 14); break
    case 'cat': ear(7.4, 3.7, 1, 22, 14.4, 5); break
    case 'fox': ear(11, 4.2, 1, 24, 14, 5); break
    case 'wolf': ear(9, 3.8, 1, 18, 14.4, 5); break
    case 'round': ear(5, 3.4, 1, 34, 13.6, 6); break
    case 'fin': for (const side of [1, -1]) s.sheet([at(head, [side * 7, 9, 0]), at(head, [side * 14, 14, -4]), at(head, [side * 13, 8, -4]), at(head, [side * 14.4, 3, -4]), at(head, [side * 7, 4.6, 0])], MAT.wing); break
    case 'long': for (const side of [1, -1]) s.strand([at(head, [side * 6, 7.6, 0]), at(head, [side * 10.6, 9.2, -1.4]), at(head, [side * 15.6, 11.6, -3])], [1.8, 1.4, 0.2], MAT.skin); break
    case 'none': break
  }
  if (t.horns) for (const side of [1, -1]) {
    const q = (...pts: V[]): V[] => pts.map(([x, y, z]) => at(head, [side * x, y, z]))
    if (t.horns === 'ram') s.strand(q([5, 14, -1], [10, 16, -3], [13, 11, -3], [11, 6, 0], [8.6, 8, 3]), [2.7, 2.5, 2, 1.4, 0.4], MAT.trim)
    if (t.horns === 'small') s.strand(q([3.8, 15, 1], [5.2, 19.6, 1.4], [4.4, 23.6, 0.4]), [1.6, 1.2, 0.2], MAT.trim)
    if (t.horns === 'dragon') s.strand(q([4.6, 14.6, -1], [8.6, 19, -4], [9.6, 25, -9]), [2, 1.6, 0.2], MAT.trim)
    if (t.horns === 'antler') { s.strand(q([3.8, 15, 0], [7, 21, -1], [6, 28, -1]), [1.2, 1, 0.3], MAT.trim); s.strand(q([7, 21, -1], [11.6, 24, 0]), [0.9, 0.3], MAT.trim) }
    if (t.horns === 'ice') { s.strand(q([4.4, 15, 0], [6.6, 24.6, -1]), [1.7, 0.2], MAT.glow); s.strand(q([1.4, 16.4, 0], [1.8, 27, 0]), [1.5, 0.2], MAT.glow) }
  }
  if (o.crown) for (let i = 0; i < 7; i++) { const a = (i / 7 + 0.07) * Math.PI * 2; s.strand([at(head, [Math.sin(a) * 6, 15.6, Math.cos(a) * 6 - 0.6]), at(head, [Math.sin(a) * 6.8, i % 2 ? 19.6 : 22, Math.cos(a) * 6.8 - 0.6])], [1.5, 0.3], MAT.metal) }
  if (o.hat === 'sun') { s.loft([{ f: child(head, [0, 14.6, 0]), x: 15, z: 15 }, { f: child(head, [0, 13.4, 0]), x: 15.4, z: 15.4 }], MAT.trim); s.ball(head, [0, 15, 0], 7.4, 5.2, 7.4, MAT.trim) }
  if (o.hat === 'knit') { s.ball(head, [0, 14, -0.6], 8.4, 5.8, 8.4, MAT.trim); s.ball(head, [0, 20.6, -1], 2.6, 2.6, 2.6, MAT.cloth) }
  if (o.hat === 'hard') { s.ball(head, [0, 13.4, -0.4], 8.6, 6.2, 8.6, MAT.trim); s.loft([{ f: child(head, [0, 13.2, 3]), x: 8, z: 8.4 }, { f: child(head, [0, 12.2, 3]), x: 8, z: 8.6 }], MAT.trim) }
  if (o.veil) { const f = child(head, [0, 15, -5], rx(p.sway * 0.7)); for (const [a, b] of [[-1, -0.33], [-0.33, 0.33], [0.33, 1]] as const) s.sheet([at(f, [a * 5, 0, 0]), at(f, [b * 5, 0, 0]), at(f, [b * 13, -46, -11]), at(f, [a * 13, -46, -11])], MAT.wing) }
  if ((o.visor && !gone('visor')) || t.mask) s.loft([{ f: child(head, [0, t.mask ? 10 : 9.2, 0.8]), x: 7, z: 7.7 }, { f: child(head, [0, 6, 0.8]), x: 7, z: 7.7 }], t.mask ? MAT.metal : MAT.glow, false)
  else for (const side of [1, -1]) s.sheet([at(head, [side * 1.9, 8.6, 7.9]), at(head, [side * 3.6, 8.6, 7.5]), at(head, [side * 3.6, 5.4, 7.5]), at(head, [side * 1.9, 5.4, 7.9])], MAT.ink)
  if (t.halo) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = (i + 1) / 14 * Math.PI * 2; s.strand([at(head, [Math.sin(a) * 8, 23, Math.cos(a) * 8]), at(head, [Math.sin(b) * 8, 23, Math.cos(b) * 8])], [0.9, 0.9], MAT.glow) }

  // Tails: a curve from the small of the back that lifts, falls and swings.
  const tailCurve = (len: number, lift: number, side: number, curl: number): V[] => {
    const f = child(hips, [0, 1, -5.6], ry(side)), pts: V[] = [], n = 7
    let x = 0, y = 0, z = 0, a = (lift + p.tail) * Math.PI / 180
    for (let i = 0; i <= n; i++) {
      const w = at(f, [x, y, z]); pts.push([w[0], Math.max(1.8, w[1]), w[2]])
      const step = len / n; z -= Math.cos(a) * step; y += Math.sin(a) * step; x += Math.sin(i * 0.9 + p.sway * 0.05) * 0.5
      a -= (curl - p.sway * 0.55) * Math.PI / 180
    }
    return pts
  }
  switch (t.tail) {
    case 'uma': s.strand(tailCurve(46, 6, 0, 21), [1.9, 3, 3.9, 4.4, 4.3, 3.6, 2.4, 0.5], MAT.hair); break
    case 'fox': { const n = t.tails ?? 1; for (let i = 0; i < n; i++) s.strand(tailCurve(48, 22 + (i % 2) * 14, (i - (n - 1) / 2) * 26, 6), [1.6, 3, 4.6, 5.8, 6.2, 5.2, 3.2, 0.5], i % 2 ? MAT.cloth2 : MAT.hair); break }
    case 'wolf': s.strand(tailCurve(40, 0, 0, 13), [1.8, 3.2, 4.4, 5, 4.6, 3.6, 2.2, 0.5], MAT.hair); break
    case 'cat': s.strand(tailCurve(50, -34, 8, -17), [1.7, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.2], MAT.hair); break
    case 'lion': { const c = tailCurve(50, -26, 6, -13); s.strand(c, [1.5, 1.4, 1.3, 1.3, 1.3, 1.3, 1.3, 1.2], MAT.skin); s.ball({ r: ORIGIN.r, t: c[7]! }, [0, 0, 0], 3.4, 4.2, 3.4, MAT.hair); break }
    case 'snake': s.strand(tailCurve(62, -30, 10, 3), [4.4, 4.2, 3.9, 3.5, 3, 2.4, 1.7, 0.4], MAT.cloth2); break
    case 'lizard': s.strand(tailCurve(54, -18, 0, -4), [4.8, 4.4, 3.8, 3.2, 2.6, 2, 1.3, 0.3], MAT.cloth2); break
    case 'fin': { const c = tailCurve(44, -20, 0, 2); s.strand(c, [4, 3.6, 3, 2.5, 2, 1.6, 1.3, 1], MAT.cloth2); const e = c[7]!; s.sheet([e, add(e, [-7, 7, -5]), add(e, [0, 2, -6]), add(e, [7, 7, -5])], MAT.wing); s.sheet([e, add(e, [-7, -4, -5]), add(e, [0, 0, -6]), add(e, [7, -4, -5])], MAT.wing); break }
    case 'spade': { const c = tailCurve(50, -30, 8, -16); s.strand(c, [1.4, 1.2, 1.1, 1, 1, 1, 1, 0.8], MAT.cloth2); const e = c[7]!; s.sheet([add(e, [0, 5, 0]), add(e, [-3.4, -1, 0]), add(e, [3.4, -1, 0])], MAT.cloth2); s.sheet([add(e, [0, 5, 0]), add(e, [0, -1, -3.4]), add(e, [0, -1, 3.4])], MAT.cloth2); break }
    case 'none': break
  }
  if (t.wings) for (const side of [1, -1]) {
    const f = child(chest, [side * 2.4, 7, -5], ry(side * (30 - p.sway * 0.4)), rz(side * p.tail * 0.2)), q = (x: number, y: number, z = 0): V => at(f, [side * x, y, z])
    if (t.wings === 'fairy') { s.sheet([q(0, 0), q(12, 22), q(24, 24), q(27, 14), q(17, 3)], MAT.wing); s.sheet([q(0, -1), q(15, -2), q(21, -13), q(13, -18), q(5, -10)], MAT.wing) }
    else {
      // Three webbed panels hang between the struts, each cut in a curve.
      const k = t.wings === 'dragon' ? 1.1 : 0.94, root = q(0, 0), wrist = q(9 * k, 17 * k), tips = [q(33 * k, 19 * k, -3), q(33 * k, 1 * k, -5), q(22 * k, -11 * k, -5), q(8 * k, -11 * k, -2)]
      for (let i = 0; i < 3; i++) { const u = tips[i]!, v = tips[i + 1]!, dip = lerp(lerp(u, v, 0.5), wrist, 0.34); s.sheet([wrist, u, dip], MAT.wing); s.sheet([wrist, dip, v], MAT.wing) }
      s.sheet([wrist, tips[3]!, root], MAT.wing)
      s.strand([root, wrist], [1.7, 1.5], MAT.cloth2); for (const tip of tips.slice(0, 3)) s.strand([wrist, tip], [1.1, 0.3], MAT.cloth2)
    }
  }

  // The weapon, held in the near hand (a bow and a fan too), pointing by `grip` from the forearm.
  const near = arms[0]!, far = arms[1]!
  const wield = (weapon: Weapon | undefined, hand: Frame, grip: number): V => {
    const held = child(hand, [0, -1, 0], rx(-grip)), w = (x: number, y: number, z = 0): V => { const v = at(held, [x, y, z]); return [v[0], Math.max(0.4, v[1]), v[2]] }
    let tip = w(0, -30)
    if (weapon) switch (weapon) {
      case 'sword': case 'greatsword': case 'katana': {
        const g = weapon === 'greatsword' ? 1.35 : 1, len = weapon === 'katana' ? 46 : 42 * g, half = weapon === 'katana' ? 1.1 : 2.1 * g
        s.strand([w(0, 6), w(0, -3)], [1.2, 1.2], MAT.cloth2); s.strand([w(0, -3, -4.4 * g), w(0, -3, 4.4 * g)], [1.3, 1.3], MAT.trim)
        s.sheet([w(0, -4, -half), w(0, -len + 5, -half * 0.9), w(0, -len, 0), w(0, -len + 5, half * 0.9), w(0, -4, half)], MAT.blade); s.sheet([w(0.5, -5, -0.5), w(0.5, -len + 8, -0.4), w(0.5, -len + 8, 0.4), w(0.5, -5, 0.5)], MAT.glow); tip = w(0, -len); break
      }
      case 'axe': s.strand([w(0, 16), w(0, -34)], [1.2, 1.2], MAT.cloth2); s.sheet([w(0, -24, 1), w(0, -21, 11), w(0, -30, 13), w(0, -39, 11), w(0, -34, 1)], MAT.blade); s.sheet([w(0, -26, -1), w(0, -24, -5), w(0, -34, -5), w(0, -32, -1)], MAT.blade); tip = w(0, -32, 10); break
      case 'lance': s.strand([w(0, 30), w(0, -44)], [1.1, 1.1], MAT.cloth2); s.sheet([w(0, -42, -2.6), w(0, -60, 0), w(0, -42, 2.6)], MAT.blade); s.ball(held, [0, -43, 0], 1.9, 1.9, 1.9, MAT.trim); tip = w(0, -60); break
      case 'staff': s.strand([w(0, 28), w(0, -34)], [1.1, 1.2], MAT.cloth2); s.ball(held, [0, -38, 0], 4, 4, 4, MAT.glow); s.strand([w(0, -33, -5), w(0, -40, -6), w(0, -45, -2)], [0.9, 0.9, 0.3], MAT.trim); s.strand([w(0, -33, 5), w(0, -40, 6), w(0, -45, 2)], [0.9, 0.9, 0.3], MAT.trim); tip = w(0, -38); break
      case 'wand': s.strand([w(0, 4), w(0, -17)], [0.9, 0.8], MAT.trim); s.ball(held, [0, -20, 0], 3.2, 3.2, 3.2, MAT.glow); tip = w(0, -20); break
      case 'bow': s.strand([w(0, 24, 9), w(0, 17, 2), w(0, 0, 0), w(0, -17, 2), w(0, -24, 9)], [0.4, 1.1, 1.4, 1.1, 0.4], MAT.trim); s.strand([w(0, 24, 9), at(far.hand, [0, -1, 0]), w(0, -24, 9)], [0.35, 0.35, 0.35], MAT.glow); tip = w(0, 0, -8); break
      case 'tome': { const b = child(far.hand, [0, -2, 0], rx(-p.farArm.bend - 60)); s.sheet([at(b, [-7, 0, -5]), at(b, [0, -1.4, -5]), at(b, [0, -1.4, 6]), at(b, [-7, 0, 6])], MAT.trim); s.sheet([at(b, [7, 0, -5]), at(b, [0, -1.4, -5]), at(b, [0, -1.4, 6]), at(b, [7, 0, 6])], MAT.trim); s.ball(b, [0, 5, 0], 2.4, 2.4, 2.4, MAT.glow); tip = w(0, -8); break }
      case 'gun': s.strand([w(0, 7), w(0, -22)], [1.9, 1.5], MAT.metal); s.strand([w(0, 1, 0), w(0, 2, 6)], [1.3, 1.2], MAT.cloth2); s.strand([w(0, -6, -2.2), w(0, -15, -2.2)], [0.7, 0.7], MAT.glow); tip = w(0, -23); break
      case 'cannon': s.strand([w(0, 14, -2), w(0, 4, -2), w(0, -26, -2)], [4.4, 4.2, 3], MAT.metal); s.strand([w(0, -26, -2), w(0, -29, -2)], [3.8, 3.8], MAT.glow); tip = w(0, -30, -2); break
      case 'hammer': s.strand([w(0, 18), w(0, -34)], [1.4, 1.4], MAT.cloth2); s.strand([w(0, -36, -10), w(0, -36, 10)], [6.4, 6.4], MAT.metal); s.strand([w(0, -36, 9), w(0, -36, 12)], [7, 7], MAT.trim); tip = w(0, -36, 12); break
      case 'trough': {
        // Carried in both hands, wherever they are: water slops over the near end.
        const a = at(near.hand, [0, -2, 0]), b = at(far.hand, [0, -2, 0]), mid = lerp(a, b, 0.5), f: Frame = { r: hips.r, t: [mid[0], Math.max(7, mid[1] + 5), mid[2]] }
        s.loft([{ f: child(f, [0, 6, 0]), x: 13, z: 21 }, { f: child(f, [0, -5, 0]), x: 10, z: 18 }], MAT.cloth2); s.loft([{ f: child(f, [0, 6.6, 0]), x: 13.6, z: 21.6 }, { f: child(f, [0, 4.4, 0]), x: 13.4, z: 21.4 }], MAT.trim); s.loft([{ f: child(f, [0, 7, 0]), x: 11, z: 19 }, { f: child(f, [0, 6.8, 0]), x: 11, z: 19 }], MAT.glow); tip = at(f, [0, 0, 22]); break
      }
      case 'fan': s.sheet([w(0, 0), w(0, -9, -14), w(0, -16, -8), w(0, -18, 0), w(0, -16, 8), w(0, -9, 14)], MAT.trim); tip = w(0, -18); break
    }
    return tip
  }
  const tip = wield(spec.weapon, near.hand, p.grip)
  if (spec.second) wield(spec.second, far.hand, spec.second === 'gun' || spec.second === 'cannon' ? -18 : 76)
  if (spec.shield) {
    // Held out on the far arm, square to where she faces, its foot off the ground.
    const g: Frame = { r: child(ORIGIN, [0, 0, 0], ry(p.turn)).r, t: at(far.hand, [2, 0, 4]) }, base = Math.max(26, g.t[1]), h: Frame = { r: g.r, t: [g.t[0], base, g.t[2]] }
    if (spec.shield.kind === 'plate') { s.loft([{ f: child(h, [0, 24, 0]), x: 9, z: 1.6 }, { f: child(h, [0, 17, 1.4]), x: 13, z: 2.2 }, { f: child(h, [0, -18, 1.4]), x: 13, z: 2.2 }, { f: child(h, [0, -25, 0]), x: 9, z: 1.6 }], MAT.metal); s.loft([{ f: child(h, [0, 11, 3.6]), x: 9, z: 0.8 }, { f: child(h, [0, 8, 3.6]), x: 9, z: 0.8 }], MAT.glow) }
    else {
      const left = Math.max(0, Math.min(4, spec.shield.planks ?? 4))
      for (let i = 0; i < left; i++) { const x = -12 + i * 8, cut = i % 2 ? 1.5 : 0; s.sheet([at(h, [x, 30 - cut, 1]), at(h, [x + 7, 30 - cut * 2, 1]), at(h, [x + 7, -24 + cut, 1]), at(h, [x, -24, 1])], i % 2 ? MAT.cloth2 : MAT.boot) }
      if (left > 1) for (const y of [18, -12]) s.strand([at(h, [-13, y, 2]), at(h, [-12 + left * 8, y, 2])], [1.5, 1.5], MAT.metal)
      if (left > 2) s.ball(h, [-12 + left * 8 - 5, 2, 2.6], 1.9, 1.9, 1.6, MAT.trim)
    }
  }
  return { nearHand: at(near.hand, [0, -1, 0]), farHand: at(far.hand, [0, -1, 0]), weaponTip: tip, chest: at(chest, [0, 3, 0]), head: lerp(at(head, skull), at(head, skull), 0) }
}
