// How far a game's bonds have come, for its side of the record the three games share. The game's spec says how many of them it takes.
import { TIERS } from '@luismlorenzana/uma-engine'
import { bondOf, type LifeState } from './life.js'

/**
 * The `count` women closest to you, each by how far along her road she is, 0 to 1 over all of them. A road her pack hasn't written the
 * end of yet still counts as unfinished.
 */
export function closestShare(state: Pick<LifeState, 'bonds'>, count: number): number {
  const far = Object.keys(state.bonds).map((id) => {
    const { tier } = bondOf(state, id)
    return tier ? (TIERS.indexOf(tier) + 1) / TIERS.length : 0
  })
  return count > 0 ? far.sort((a, b) => b - a).slice(0, count).reduce((n, v) => n + v, 0) / count : 0
}
/** Nothing's going on that a scene would break into: no evening out, and no festival. */
export const isFree = (state: Pick<LifeState, 'evening' | 'fair'>): boolean => !state.evening && !state.fair
