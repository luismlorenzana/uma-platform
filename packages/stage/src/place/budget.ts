// What a place may cost on a mid-range phone, and what the stage does when it costs more. Pure.
import type { TierName } from '../look/sceneStage.js'

export const PLACE_BUDGET = {
  /** 30 frames a second, sustained. */
  frameMs: 1000 / 30,
  /** Draws a frame, over every pass. */
  calls: 220,
  triangles: 180_000,
  /** What the GPU holds: textures, shapes and the screen's own buffers. */
  gpuMB: 140,
} as const

export interface PlaceCost { calls: number; triangles: number; gpuMB: number; frameMs?: number }
/** What's over budget, in words. Empty when it fits. */
export function overBudget(cost: PlaceCost): string[] {
  const rows = [['calls', 'draws a frame'], ['triangles', 'triangles'], ['gpuMB', 'MB on the GPU'], ['frameMs', 'ms a frame']] as const
  return rows.flatMap(([key, what]) => { const is = cost[key]; return is !== undefined && is > PLACE_BUDGET[key] ? [`${Math.round(is)} ${what}, of ${Math.round(PLACE_BUDGET[key])}`] : [] })
}

const LOWER: Readonly<Record<TierName, TierName | null>> = { high: 'medium', medium: 'saver', saver: null }
/** Watches the frames and says when to draw less. It never goes back up in the same place, so it can't see-saw. */
export class TierKeeper {
  private readonly recent: number[] = []
  private wait = 0
  constructor(public tier: TierName) { this.settle() }
  /** A new place, or a new tier: its first second is loading, not drawing. */
  settle(): void { this.recent.length = 0; this.wait = 1000 }
  /** One frame took so long. The tier to drop to, when it's time. */
  push(ms: number): TierName | null {
    // A gap that long is the app coming back, not a slow frame.
    if (!(ms > 0) || ms > 500) return null
    if (this.wait > 0) { this.wait -= ms; return null }
    this.recent.push(ms)
    if (this.recent.length < 90) return null
    const slow = [...this.recent].sort((a, b) => a - b)[Math.floor(this.recent.length * 0.75)]!
    this.recent.splice(0, 45)
    const lower = LOWER[this.tier]
    if (slow <= PLACE_BUDGET.frameMs * 1.08 || !lower) return null
    this.tier = lower
    this.settle()
    return lower
  }
}
