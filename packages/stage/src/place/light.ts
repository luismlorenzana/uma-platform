// The light of each part of the day, and the way from one to the next. A game can add its own by name. Pure.
import type { SceneLight } from '../look/scene.js'

export interface PlaceLight extends SceneLight {
  /** How lit the windows, lamps and screens are, from 0 to 1. */
  readonly lamps: number
}

const DAY: PlaceLight = {
  key: { colour: '#ffe9cc', intensity: 4.2, from: [-22, 30, 12], to: [0, 0, 0], box: 18 },
  hemi: { sky: '#a9c0f2', ground: '#3c4640', intensity: 1.2 },
  fog: { colour: '#bccbd6', density: 0.006 },
  sky: ['#5f88c4', '#a9c4e0', '#dfe6da'], exposure: 1, post: {},
  rim: { strength: 0.75, dir: [-0.62, 0.78], colour: '#ffd9a0' }, lamps: 0,
}
export const PLACE_LIGHTS = {
  morning: { ...DAY, key: { ...DAY.key, colour: '#ffdcb0', intensity: 3.6, from: [-30, 20, 10] }, hemi: { sky: '#b6c8ee', ground: '#454a46', intensity: 1.15 },
    fog: { colour: '#d6d3cf', density: 0.011 }, sky: ['#7ea2d0', '#c9d3de', '#f3e2cc'], lamps: 0.15 },
  day: DAY,
  dusk: { ...DAY, key: { ...DAY.key, colour: '#ffb072', intensity: 3.1, from: [28, 15, 10] }, hemi: { sky: '#8a86c4', ground: '#40343a', intensity: 1.05 },
    fog: { colour: '#c79a90', density: 0.011 }, sky: ['#3f4a86', '#b8748a', '#f2b27a'], rim: { strength: 0.95, dir: [0.7, 0.7], colour: '#ffb880' }, lamps: 0.7 },
  night: { ...DAY, key: { ...DAY.key, colour: '#a9bff5', intensity: 1.7, from: [-16, 30, 8] }, hemi: { sky: '#5a6cab', ground: '#2a2e44', intensity: 1.5 },
    fog: { colour: '#1d2540', density: 0.014 }, sky: ['#0b1024', '#1a2446', '#2c3a62'], exposure: 1.12, post: { saturation: 1.06, contrast: 1.16, bloomStrength: 0.32 }, rim: { strength: 0.7, dir: [-0.5, 0.8], colour: '#a8c0ff' }, lamps: 1 },
  indoor: { ...DAY, key: { ...DAY.key, colour: '#ffedd6', intensity: 2.1, from: [-10, 26, 14] }, hemi: { sky: '#d8dcf0', ground: '#6a5a4c', intensity: 1.5 },
    fog: null, sky: ['#15131a'], post: { bloomStrength: 0.3 }, lamps: 0.3 },
  'indoor-night': { ...DAY, key: { ...DAY.key, colour: '#ffcf9a', intensity: 1.25, from: [-8, 26, 12] }, hemi: { sky: '#9d97bf', ground: '#54423a', intensity: 1.45 },
    fog: null, sky: ['#0b0a10'], post: { bloomStrength: 0.4 }, lamps: 1 },
} as const satisfies Record<string, PlaceLight>

/** The light for a part of the day: what the place says, or the light of that name, or the plain one. */
export function lightFor(place: { light?: Readonly<Record<string, string>>; around?: string }, part: string, more: Readonly<Record<string, PlaceLight>> = {}): PlaceLight {
  const all: Readonly<Record<string, PlaceLight>> = { ...PLACE_LIGHTS, ...more }, said = place.light?.[part]
  if (said && !all[said]) throw new Error(`There's no light called ${said}`)
  return all[said ?? (place.around ? part : `indoor-${part}`)] ?? (place.around ? all.day! : all.indoor!)
}

const channels = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
export function mixColour(a: string, b: string, t: number): string {
  const x = channels(a), y = channels(b)
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const each = <T extends readonly number[]>(a: T, b: T, t: number): T => a.map((v, i) => mix(v, b[i]!, t)) as unknown as T
/** A sky's colour partway down it. */
function skyAt(sky: readonly string[], k: number): string {
  const at = k * (sky.length - 1), i = Math.min(sky.length - 2, Math.floor(at))
  return sky.length < 2 ? sky[0] ?? '#000000' : mixColour(sky[i]!, sky[i + 1]!, at - i)
}

/** The light partway from one to another. At 0 and 1 it's exactly the one or the other. */
export function mixLight(a: PlaceLight, b: PlaceLight, t: number): PlaceLight {
  if (t <= 0) return a
  if (t >= 1) return b
  // No fog is the other one's fog, gone thin.
  const fa = a.fog ?? (b.fog && { ...b.fog, density: 0 }), fb = b.fog ?? (a.fog && { ...a.fog, density: 0 })
  return {
    key: { colour: mixColour(a.key.colour, b.key.colour, t), intensity: mix(a.key.intensity, b.key.intensity, t), from: each(a.key.from, b.key.from, t), to: each(a.key.to, b.key.to, t), box: mix(a.key.box, b.key.box, t) },
    hemi: { sky: mixColour(a.hemi.sky, b.hemi.sky, t), ground: mixColour(a.hemi.ground, b.hemi.ground, t), intensity: mix(a.hemi.intensity, b.hemi.intensity, t) },
    fog: fa && fb ? { colour: mixColour(fa.colour, fb.colour, t), density: mix(fa.density, fb.density, t) } : null,
    sky: [0, 0.5, 1].map((k) => mixColour(skyAt(a.sky, k), skyAt(b.sky, k), t)),
    exposure: mix(a.exposure, b.exposure, t), post: t < 0.5 ? a.post : b.post,
    rim: { strength: mix(a.rim.strength, b.rim.strength, t), dir: each(a.rim.dir, b.rim.dir, t), colour: mixColour(a.rim.colour, b.rim.colour, t) },
    lamps: mix(a.lamps, b.lamps, t),
  }
}
