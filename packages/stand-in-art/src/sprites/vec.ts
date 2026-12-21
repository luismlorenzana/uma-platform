// The little 3D maths the sprite renderer needs: points and rotation frames. Right-handed, y up; a figure faces +z.
export type V = readonly [number, number, number]
/** A frame: a rotation (rows of a 3 × 3) and a place. */
export interface Frame { readonly r: readonly number[]; readonly t: V }

const D = Math.PI / 180
export const ORIGIN: Frame = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }

export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Rotates a direction by a frame. */
export function turn(f: Frame, v: V): V {
  const r = f.r
  return [r[0]! * v[0] + r[1]! * v[1] + r[2]! * v[2], r[3]! * v[0] + r[4]! * v[1] + r[5]! * v[2], r[6]! * v[0] + r[7]! * v[1] + r[8]! * v[2]]
}
/** A point in a frame, in the world. */
export const at = (f: Frame, v: V): V => add(turn(f, v), f.t)

const times = (a: readonly number[], b: readonly number[]): number[] => {
  const out: number[] = []
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push(a[i * 3]! * b[j]! + a[i * 3 + 1]! * b[3 + j]! + a[i * 3 + 2]! * b[6 + j]!)
  return out
}
export const rx = (deg: number): number[] => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [1, 0, 0, 0, c, -s, 0, s, c] }
export const ry = (deg: number): number[] => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [c, 0, s, 0, 1, 0, -s, 0, c] }
export const rz = (deg: number): number[] => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [c, -s, 0, s, c, 0, 0, 0, 1] }

/** A child frame: moved by `t` in the parent, then turned by each rotation in order. */
export function child(parent: Frame, t: V, ...turns: readonly number[][]): Frame {
  let r: readonly number[] = parent.r
  for (const next of turns) r = times(r, next)
  return { r, t: at(parent, t) }
}
