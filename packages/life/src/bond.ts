import { drainBar, fillBar, hasTier, type Tier, type TimeTogether } from '@luismlorenzana/uma-engine'

// The bar's rules are the engine's, so all three battles and Life count it the same way. Life only says when it fills.
export { earnedPerks, FULL_BAR, hasTier, lightsOf, litPerks as perksOf, PERK_ORDER, viewBond as viewOf, type Lights } from '@luismlorenzana/uma-engine'

export interface Bond {
  /** Null until you've met. */
  tier: Tier | null
  bar: number
  /** How many scenes of her road are behind you. */
  steps: number
  /** What you've done together since the last one. */
  together: number
  evenings: number
  dates: number
  /** The day you last spent time together, gave her something, or woke up beside her. */
  seen?: number
  gift?: number
  /** The day a gift last topped up her bar: once every `giftEvery` days (pillars.md, B1). */
  topped?: number
  night?: number
  /** The year her birthday was last kept. */
  birthday?: number
  /** Uma Cyberpunk: the ship has reached her. */
  aboard?: true
}
export const STRANGER: Readonly<Bond> = { tier: null, bar: 0, steps: 0, together: 0, evenings: 0, dates: 0 }

export const spend = <B extends Pick<Bond, 'bar'>>(bond: B, used: number): B => ({ ...bond, bar: drainBar(bond.bar, used) })
export const fill = <B extends Pick<Bond, 'bar'>>(bond: B, time: TimeTogether, gives?: number): B => ({ ...bond, bar: fillBar(bond.bar, time, gives) })
/** Tiers only ever go up: nothing earned is taken away. */
export const raise = <B extends Pick<Bond, 'tier'>>(bond: B, tier: Tier): B => (hasTier(bond.tier, tier) ? bond : { ...bond, tier })
