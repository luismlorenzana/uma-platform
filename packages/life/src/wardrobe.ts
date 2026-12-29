import type { Look } from '@luismlorenzana/uma-engine'
import { DAYS_A_SEASON, SEASONS_A_YEAR } from './calendar.js'
import type { DateOffer } from './cast.js'
import type { LifeState } from './life.js'

/** A venue can choose a specific outfit. Ordinary dates use the reusable outing outfit. */
export function dateLook(card: DateOffer | undefined, work?: string): Look {
  if (card?.look) return card.look
  if (card?.place && card.place === work) return 'workwear'
  return 'outing'
}

/** The date belongs to its participants. A second figure in the same scene keeps her seasonal clothes. */
export function today(value: unknown, subject: string): Look | undefined {
  const life = value as LifeState | undefined
  if (!life || !Number.isSafeInteger(life.day) || life.day < 1) return
  const season = Math.floor((life.day - 1) / DAYS_A_SEASON) % SEASONS_A_YEAR
  const daily = (['spring', 'summer', 'fall', 'winter'] as const)[season] ?? 'spring'
  const night = life.evening
  if (life.morning?.heroine === subject) return 'pajamas'
  if (!night || !Array.isArray(night.with) || !night.with.includes(subject) || night.stage === 'done') return daily
  if (night.as === 'out') return 'outing'
  if (night.as !== 'date' || night.with[0] !== subject) return daily
  if (night.stage === 'night') return 'pajamas'
  const card = life.cast?.[subject]?.dates?.find(d => d.n === night.date)
  return dateLook(card, life.cast?.[subject]?.work)
}
