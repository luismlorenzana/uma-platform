// How far a game's bonds have come, for its side of the record the three games share. The game's spec says how many of them it takes.
import { TIERS } from '@luismlorenzana/uma-engine'
import { bondOf, type LifeState } from './life.js'
import { COURTSHIP_LIMIT, isCourtshipRestricted } from './portrayal.js'

/**
 * The `count` women closest to you, each by how far along her own road she is, 0 to 1 over all of them. Whoever stays a friend is there
 * at the end of a friend's road. A road her pack hasn't written the end of yet still counts as unfinished.
 */
export function closestShare(state: Pick<LifeState, 'bonds' | 'cast'>, count: number): number {
  const far = Object.keys(state.bonds).map((id) => {
    const { tier } = bondOf(state as LifeState, id), last = isCourtshipRestricted(state.cast, id) ? COURTSHIP_LIMIT : TIERS[TIERS.length - 1]!
    return tier ? Math.min(1, (TIERS.indexOf(tier) + 1) / (TIERS.indexOf(last) + 1)) : 0
  })
  return count > 0 ? far.sort((a, b) => b - a).slice(0, count).reduce((n, v) => n + v, 0) / count : 0
}
/** Nothing's going on that a scene would break into: no evening out, and no festival. */
export const isFree = (state: Pick<LifeState, 'evening' | 'fair'>): boolean => !state.evening && !state.fair
