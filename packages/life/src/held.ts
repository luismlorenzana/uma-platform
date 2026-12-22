import type { HeroineId, Tier } from '@luismlorenzana/uma-engine'

/**
 * Current relationship eligibility for authored portrayals (UC10, UC68). Life serves friendship through Trusted where
 * courtship content is unavailable, across packs and saves.
 *
 * The story’s `src/hold.ts` supplies the eligibility list via its `hold` piece. Life also enforces the list locally,
 * and a test keeps both lists in sync.
 */
export const HELD: ReadonlySet<HeroineId> = new Set([
  'hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401', 'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta',
])
/** As far as a friendship goes. */
export const HELD_TIER: Tier = 'trusted'
export const isHeld = (cast: Readonly<Record<HeroineId, { held?: true }>>, heroine: HeroineId): boolean => HELD.has(heroine) || !!cast[heroine]?.held
