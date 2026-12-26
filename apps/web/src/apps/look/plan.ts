// The phone test: High for ten minutes, the budget's sustained run, then Medium and Saver for three each, so the
// tiers compare on a warm phone. Each step settles for two seconds before it records. `?minutes=` shortens the High
// step for a quick look (the others scale with it).
import type { TierName } from '@luismlorenzana/uma-stage/look'

export interface TestStep { readonly tier: TierName; readonly seconds: number }
export const PHONE_TEST: readonly TestStep[] = [{ tier: 'high', seconds: 600 }, { tier: 'medium', seconds: 180 }, { tier: 'saver', seconds: 180 }]
export const SETTLE_SECONDS = 2

/** The plan with High lasting `minutes` (the others in proportion); the full test when none is given. */
export function testPlan(minutes: number | null): TestStep[] {
  if (minutes === null || !(minutes > 0)) return [...PHONE_TEST]
  const k = (minutes * 60) / PHONE_TEST[0]!.seconds
  return PHONE_TEST.map((s) => ({ ...s, seconds: Math.max(5, Math.round(s.seconds * k)) }))
}

/** The budgets a tier is held to: 30 fps sustained, about 400 MB of GPU memory; and the first load, about 15 MB. */
export const BUDGET = { sustained30: 0.95, gpuMB: 400, firstLoadMB: 15 } as const
export const meets = (s: { sustained30: number; gpuMB: number }): boolean => s.sustained30 >= BUDGET.sustained30 && s.gpuMB <= BUDGET.gpuMB

export const minutesLabel = (plan: readonly TestStep[]): string => `${Math.round((plan.reduce((a, s) => a + s.seconds + SETTLE_SECONDS, 0) / 60) * 10) / 10} minutes`

/** Where the place's phone test walks: past everybody in uma-stage's sample, behind the house, up the terrace and back. */
export const PLACE_ROUND: readonly (readonly [number, number])[] = [[19.5, 13.5], [24.5, 16.5], [15.5, 17.5], [9.5, 16.5], [1.5, 12.5], [5.5, 8.5], [10.5, 7.5], [16.5, 11.5]]
/** How long it walks: three minutes, or `?minutes=`. */
export const placeSeconds = (search: string): number => { const m = Number(new URLSearchParams(search).get('minutes')); return m > 0 ? Math.max(10, Math.round(m * 60)) : 180 }
