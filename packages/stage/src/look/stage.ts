// The look stage: the look slice's two scenes, the town square by day and the tavern at night (town.ts, tavern.ts), on the
// core every look scene runs on (sceneStage.ts), with the packed kit on one pixel grid and our sprite sets.
import type { LookAssets, LookPackIndex } from './assets.js'
import type { GpuEstimate } from './bench.js'
import type { CastSpot, LookSprite } from './figures.js'
import { LookKit, PIXEL_DEFAULTS, type PixelSettings } from './kit.js'
import { SceneStage, type LookMountProfile, type SceneStageOptions } from './sceneStage.js'
import type { LookScene, SceneLight } from './scene.js'
import { buildTavern } from './tavern.js'
import { buildSquare } from './town.js'

export type LookSceneId = 'square' | 'tavern'
export const LOOK_SCENES: Record<LookSceneId, string> = { square: 'Town square, day', tavern: 'Tavern, night' }

export interface LookStageOptions extends SceneStageOptions {
  readonly assets: LookAssets
  /** Our sets as they are (null, the default) or through the pixel pass at this many texels tall. */
  readonly spritePixels?: number | null
}

export class LookStage extends SceneStage {
  readonly pixel: PixelSettings = { ...PIXEL_DEFAULTS }
  sceneId: LookSceneId = 'square'
  private index: LookPackIndex | null = null
  private kit: LookKit | null = null
  private readonly sprites = new Map<number, Promise<LookSprite | null>>()
  private loadRequest = 0

  constructor(private readonly options: LookStageOptions) { super(options) }

  /** Loads a scene (the kit and cast once) and shows it. */
  async load(id: LookSceneId): Promise<void> {
    const request = ++this.loadRequest
    const { assets } = this.options
    this.index ??= await assets.index()
    if (this.disposed || request !== this.loadRequest) return
    const kit = this.kit ?? await LookKit.parse(await assets.kit(this.index.kit.path))
    if (this.disposed || request !== this.loadRequest) { if (kit !== this.kit) kit.dispose(); return }
    this.kit = kit
    const spots: CastSpot[] = (this.index.cast[id] ?? []).map(([outfitId, x, z, action]) => (action ? { outfitId, x, z, action } : { outfitId, x, z }))
    const loaded = await Promise.all(spots.map(async (spot) => ({ spot, sprite: await this.sprite(spot.outfitId) })))
    const cast = loaded.filter((c): c is { spot: CastSpot; sprite: LookSprite } => !!c.sprite)
    if (this.disposed || request !== this.loadRequest) return
    const spritePixels = this.options.spritePixels ?? null
    const next = id === 'tavern' ? buildTavern(this.kit, cast, spritePixels) : buildSquare(this.kit, cast, spritePixels)
    this.sceneId = id
    this.mount(next)
  }

  override mount(next: LookScene, profile: LookMountProfile = {}): void {
    this.loadRequest++
    super.mount(next, profile)
  }

  private sprite(outfitId: number): Promise<LookSprite | null> {
    let p = this.sprites.get(outfitId)
    if (!p) { p = this.options.assets.sprite(outfitId).catch(() => null); this.sprites.set(outfitId, p) }
    return p
  }

  /** Every setting onto the scene, the kit's pixel grid first. */
  override apply(l?: SceneLight): void {
    this.kit?.applyPixels(this.pixel)
    super.apply(l)
  }

  /** What the stage holds, with the kit's size and what's been fetched. */
  override stats(): { calls: number; triangles: number; gpu: GpuEstimate; kitBytes: number; loadedBytes: number | null } {
    return { ...super.stats(), kitBytes: this.index?.kit.bytes ?? 0, loadedBytes: this.options.assets.bytes?.() ?? null }
  }

  override dispose(): void {
    if (this.disposed) return
    this.loadRequest++
    super.dispose()
    this.kit?.dispose()
  }
}
