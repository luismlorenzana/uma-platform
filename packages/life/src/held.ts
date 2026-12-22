import type { HeroineId, Tier } from '@luismlorenzana/uma-engine'

/**
 * The ten who are drawn as girls in the games they come from (UC68). They get friendship, up to Trusted, and never any romance:
 * no courtship, date, evening out, night, flirting or vow, whatever a pack or a save says.
 *
 * The program's one list is the stand-in story's `src/hold.ts`, and a pack brings it as its `hold` piece. Life keeps the same
 * ten here as well, so a pack that leaves the piece out changes nothing. A test holds the two lists together.
 */
export const HELD: ReadonlySet<HeroineId> = new Set([
  'hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401', 'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta',
])
/** As far as a friendship goes. */
export const HELD_TIER: Tier = 'trusted'
export const isHeld = (cast: Readonly<Record<HeroineId, { held?: true }>>, heroine: HeroineId): boolean => HELD.has(heroine) || !!cast[heroine]?.held
