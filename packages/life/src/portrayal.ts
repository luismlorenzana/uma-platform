import type { HeroineId, Tier } from '@luismlorenzana/uma-engine'

/** Highest bond tier when courtship content is unavailable. */
export const COURTSHIP_LIMIT: Tier = 'trusted'
export const isCourtshipRestricted = (cast: Readonly<Record<HeroineId, { courtshipRestricted?: true }>>, heroine: HeroineId): boolean =>
  cast[heroine]?.courtshipRestricted === true
