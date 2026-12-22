import type { HeroineId, Tier } from '@luismlorenzana/uma-engine'

/** Highest bond tier when courtship content is unavailable. */
export const HELD_TIER: Tier = 'trusted'
export const isHeld = (cast: Readonly<Record<HeroineId, { held?: true }>>, heroine: HeroineId): boolean => cast[heroine]?.held === true
