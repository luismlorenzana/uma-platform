import { PERKS, TIERS, type BondView, type HeroineId, type PerkName, type Tier } from '@luismlorenzana/uma-engine'

/** Her Spark, Vow or Morale: 0 to 100, in four lights. */
export const FULL_BAR = 100
export const LIGHTS = 4
export type Lights = 0 | 1 | 2 | 3 | 4

declare module '@luismlorenzana/uma-engine' {
  interface BondView {
    /** How many of her four lights are on. Always there when Life made the view. */
    lights?: 0 | 1 | 2 | 3 | 4
  }
}

const clamp = (bar: number) => (Number.isFinite(bar) ? Math.min(FULL_BAR, Math.max(0, bar)) : 0)

/** A light burns while there's anything left in it, so 25 is one light and 26 is two (LF19). */
export const lightsOf = (bar: number): Lights => Math.ceil(clamp(bar) / (FULL_BAR / LIGHTS)) as Lights

/** The perks in the order they light: the lowest tier first, so the top one goes out first (UC34). */
const PERK_ORDER = (Object.keys(PERKS) as PerkName[]).sort((a, b) => TIERS.indexOf(PERKS[a]) - TIERS.indexOf(PERKS[b]))

export const hasTier = (tier: Tier | null, wanted: Tier): boolean => tier !== null && TIERS.indexOf(tier) >= TIERS.indexOf(wanted)

/** A perk works when her tier has earned it and its light is on. */
export function perksOf(tier: Tier, bar: number): Record<PerkName, boolean> {
  const lights = lightsOf(bar)
  return Object.fromEntries(PERK_ORDER.map((perk, i) => [perk, hasTier(tier, PERKS[perk]) && lights > i])) as Record<PerkName, boolean>
}

export interface Bond {
  /** Null until you've met. */
  tier: Tier | null
  bar: number
}
export const STRANGER: Readonly<Bond> = { tier: null, bar: 0 }

/** What an RPG may know. A woman you haven't met fights at her base, as someone just met would. */
export function viewOf(heroine: HeroineId, { tier, bar }: Bond): BondView {
  const known = tier ?? 'met'
  return { heroine, tier: known, bar: clamp(bar), lights: lightsOf(bar), perks: perksOf(known, bar) }
}

export const spend = (bond: Bond, points: number): Bond => ({ ...bond, bar: clamp(bond.bar - Math.max(0, points || 0)) })
export const fill = (bond: Bond, points: number): Bond => ({ ...bond, bar: clamp(bond.bar + Math.max(0, points || 0)) })
/** Tiers only ever go up: nothing earned is taken away (UC55). */
export const raise = (bond: Bond, tier: Tier): Bond => (hasTier(bond.tier, tier) ? bond : { ...bond, tier })
