// The people in a place, and you: upright pictures that face the camera, from a walking sheet (`sprite` art, the stand-ins'
// too), from one of our sprite sets, or from only a face. Each one's frames are packed onto a page no bigger than they're drawn.
import type { MeshStandardMaterial, Object3D } from 'three'
import type { Faces } from '../formats/index.js'
import { atlasFigure } from '../look/atlas-figure.js'
import { FIGURE_HEIGHT, type LookSprite } from '../look/figures.js'
import { fieldPose } from '../sprites/facing.js'
import { drawStandee, STANDEE } from '../sprites/standee.js'

export interface PlaceFigure {
  /** Stands with her feet at nothing. */
  readonly root: Object3D
  /** Metres to the top of her head. */
  readonly height: number
  update(seconds: number, faces: Faces, moving: boolean): void
  /** How much of her own colour shows whatever the light, from 0 to 1, so nobody's a shadow at night. */
  lift?(level: number): void
  dispose(): void
}
/** A sheet as the art gives it: rows called `stand-` and `walk-` with the way she faces, so many frames each. */
export interface WalkSheet { columns: number; rows: readonly string[]; frames: number; fps: number }
type Page = HTMLCanvasElement | HTMLImageElement

/** The biggest a frame is kept, in texels. A figure is about a sixth of the screen's height, so more is never seen. */
const CELL = 128
/** The camera looks down, so an upright picture is drawn this much taller to come out right. */
export const STRETCH = 1 / Math.cos((31 * Math.PI) / 180)

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  return [c, g]
}

interface Cells { page: Page; w: number; h: number; pageW: number; pageH: number; foot: { x: number; y: number }; tall: number; head: number; frameOf(faces: Faces, moving: boolean, clock: number): { x: number; y: number } }
function figure({ page, w, h, pageW, pageH, foot, tall, head, frameOf }: Cells, bob = false): PlaceFigure {
  const f = atlasFigure(page, { width: w, height: h }, { width: pageW, height: pageH }, foot, tall)
  f.actor.scale.y = STRETCH
  const skin = f.actor.material as MeshStandardMaterial
  skin.emissiveMap = skin.map
  skin.emissive.set('#ffffff')
  skin.emissiveIntensity = 0.12
  let clock = 0, was = ''
  const show = (faces: Faces, moving: boolean) => { const at = frameOf(faces, moving, clock), key = `${at.x},${at.y}`; if (key !== was) { was = key; f.frame(at) } }
  show('front', false)
  return {
    root: f.sprite, height: head,
    update(seconds, faces, moving) { clock += seconds; show(faces, moving); if (bob) f.actor.position.y = moving ? Math.abs(Math.sin(clock * 8)) * 0.06 : 0 },
    lift(level) { skin.emissiveIntensity = level },
    dispose: () => f.dispose(),
  }
}

/** Somebody from a walking sheet: `art`'s `sprite` slot, whether it's drawn or a stand-in. Its feet are at the sprite format's
 * place in the cell unless you say. */
export function sheetFigure(image: Page, sheet: WalkSheet, more: { foot?: { x: number; y: number }; height?: number } = {}): PlaceFigure {
  const cw = image.width / sheet.columns, ch = image.height / sheet.rows.length, k = Math.min(1, CELL / ch), w = Math.round(cw * k), h = Math.round(ch * k)
  let page = image
  if (k < 1) {
    const [c, g] = canvas(w * sheet.columns, h * sheet.rows.length)
    g.drawImage(image, 0, 0, c.width, c.height)
    page = c
  }
  // In the sprite format she's 210 of her cell's 256 texels tall, with her feet 16 from the bottom.
  const foot = more.foot ?? { x: 0.5, y: 240 / 256 }, height = more.height ?? FIGURE_HEIGHT, row = (name: string) => Math.max(0, sheet.rows.indexOf(name))
  return figure({ page, w, h, pageW: w * sheet.columns, pageH: h * sheet.rows.length, foot: { x: foot.x * w, y: foot.y * h }, tall: height * (256 / 210), head: height,
    frameOf: (faces, moving, clock) => ({ x: (Math.floor(clock * sheet.fps * (moving ? 1 : 0.35)) % sheet.frames) * w, y: row(`${moving ? 'walk' : 'stand'}-${faces}`) * h }) })
}

/** Somebody from one of our sprite sets: only the frames a place shows are kept. */
export function setFigure({ set, pages }: LookSprite): PlaceFigure {
  const ways: readonly Faces[] = ['front', 'back', 'left', 'right'], k = Math.min(1, CELL / set.cell), cell = Math.round(set.cell * k)
  const rows = [false, true].flatMap((moving) => ways.map((faces) => {
    const pose = fieldPose(set, faces, moving, false), all = set.actions[pose.action]?.frames ?? []
    return { key: `${moving}-${faces}`, frames: pose.kind === 'still' ? all.slice(pose.frame, pose.frame + 1) : all }
  }))
  const columns = Math.max(1, ...rows.map((r) => r.frames.length)), [page, g] = canvas(cell * columns, cell * rows.length)
  rows.forEach((r, y) => r.frames.forEach((f, x) => { const from = pages[f.page]; if (from) g.drawImage(from, f.x, f.y, f.w, f.h, (x * set.cell + f.dx) * k, (y * set.cell + f.dy) * k, f.w * k, f.h * k) }))
  const long = rows.map((r) => r.frames.reduce((sum, f) => sum + (f.ms || 200), 0))
  return figure({ page, w: cell, h: cell, pageW: page.width, pageH: page.height, foot: { x: set.foot.x * k, y: set.foot.y * k }, tall: FIGURE_HEIGHT * (set.cell / 210), head: FIGURE_HEIGHT,
    frameOf(faces, moving, clock) {
      const y = rows.findIndex((r) => r.key === `${moving}-${faces}`), frames = rows[y]!.frames
      let at = (clock * 1000) % (long[y] || 1), x = 0
      while (x < frames.length - 1 && at >= (frames[x]!.ms || 200)) at -= frames[x++]!.ms || 200
      return { x: x * cell, y: y * cell }
    } })
}

/** Somebody with only a face so far: a card on a stand, that hops along. */
export function cardFigure(face: CanvasImageSource | null): PlaceFigure {
  const page = drawStandee(face), height = 1.75
  return figure({ page, w: STANDEE.w, h: STANDEE.h, pageW: STANDEE.w, pageH: STANDEE.h, foot: { x: STANDEE.w / 2, y: STANDEE.h - 8 }, tall: height, head: height, frameOf: () => ({ x: 0, y: 0 }) }, true)
}
