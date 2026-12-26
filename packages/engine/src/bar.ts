import type { BattleOrder, BattleReport, BondView, Lights } from './battle.js'
import type { Game, HeroineId } from './ids.js'
import { PERKS, TIERS, type PerkName, type Tier } from './scene.js'

/**
 * The romance bar: one for each Heroine, the same in all three games. Life keeps it, a battle reads it and says what it used.
 * The rules are the canon's (uma-canon, `pages/duality.md`, "The romance bar"). A game tunes how much, and never what.
 */
export const FULL_BAR = 100
/** Each perk is lit while her bar is above its line. */
export const PERK_LINES: Readonly<Record<PerkName, number>> = { friend: 0, trusted: 25, dating: 50, trueLove: 75 }
/** What each game's own screens call it. No scene ever says the word, or a number. */
export const BAR_NAMES: Readonly<Record<Game, string>> = { farm: 'Spark', quest: 'Vow', cyberpunk: 'Morale' }

/** The perks in the order they light, so the top one goes out first. */
export const PERK_ORDER = (Object.keys(PERK_LINES) as PerkName[]).sort((a, b) => PERK_LINES[a] - PERK_LINES[b])

/** A number a battle or a rule gave, made safe: anything that isn't one counts as nothing. */
const points = (n: number | undefined) => (typeof n === 'number' && n > 0 ? n : 0)
/** Between empty and full, whatever went in. */
export const inBar = (bar: number): number => Math.min(FULL_BAR, points(bar))
/** A light burns while there's anything left in it: 25 is one light and 26 is two. */
export const lightsOf = (bar: number): Lights => PERK_ORDER.filter((perk) => inBar(bar) > PERK_LINES[perk]).length as Lights

export const hasTier = (tier: Tier | null, wanted: Tier): boolean => tier !== null && TIERS.indexOf(tier) >= TIERS.indexOf(wanted)

const perks = (is: (perk: PerkName) => boolean) => Object.fromEntries(PERK_ORDER.map((perk) => [perk, is(perk)])) as Record<PerkName, boolean>
/** Hers for good, whatever her bar says. */
export const earnedPerks = (tier: Tier | null): Record<PerkName, boolean> => perks((perk) => hasTier(tier, PERKS[perk]))
/** Working right now: earned, and lit. */
export const litPerks = (tier: Tier | null, bar: number): Record<PerkName, boolean> => perks((perk) => hasTier(tier, PERKS[perk]) && inBar(bar) > PERK_LINES[perk])

/** Her bond as a battle may see it. Somebody you haven't met, or an empty bar, is her base: no perks, and nothing taken away. */
export function viewBond(heroine: HeroineId, { tier, bar }: { tier: Tier | null; bar: number }, ties: readonly HeroineId[] = []): BondView {
  return { heroine, tier: tier ?? 'met', bar: inBar(bar), lights: lightsOf(bar), earned: earnedPerks(tier), perks: litPerks(tier, bar), ties: [...ties] }
}

/**
 * The only things that fill it, and every one is time with her. There's no gift and no item here on purpose: neither fills it
 * alone, and a rule that tried wouldn't compile.
 */
export type TimeTogether = 'visit' | 'meal' | 'outing' | 'birthday' | 'festival' | 'date' | 'night'
/** Her night fills it to full. Anything else adds what the game gives for it. */
export const fillBar = (bar: number, time: TimeTogether, gives = 0): number => (time === 'night' ? FULL_BAR : inBar(inBar(bar) + points(gives)))
/** Only a battle takes from it, and never past empty. */
export const drainBar = (bar: number, used: number): number => inBar(inBar(bar) - points(used))

/** What a battle used, for each Heroine who was in it and nobody else. */
export const barsUsed = ({ fought, barSpent }: Pick<BattleReport, 'fought' | 'barSpent'>): Record<HeroineId, number> => Object.fromEntries([...new Set(fought)].map((id) => [id, points(barSpent[id])]))

/** A battle's order, with everybody's bond in it. */
export const battleOrder = (party: readonly HeroineId[], encounter: string, seed: number, bond: (heroine: HeroineId) => BondView): BattleOrder => ({ party: [...party], bonds: party.map(bond), encounter, seed })
