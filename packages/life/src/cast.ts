import { isId, refuse, TIERS, type HeroineId, type PlaceId, type Tier } from '@luismlorenzana/uma-engine'
import { DATE_KINDS, STEPS, type DateKind, type RoadStep } from './tuning.js'

export interface DateOffer { n: number; kind: DateKind; place?: PlaceId; season?: number }
/** What the rules know about a Heroine: ids only. It comes from the pack, so a new release brings it up to date. */
export interface CastEntry {
  /** The one of 40 she's in, and the women she's closest to outside it. */
  party?: number
  ties?: HeroineId[]
  /** Her quarter, town or deck, and where she works there. */
  area?: string
  work?: PlaceId
  /**
   * The last tier her pack has a scene for. What isn't written for her is never offered: no button, no hint, no date.
   * Leave it out and her road goes all the way.
   */
  upTo?: Tier
  /** Smaller scenes her pack doesn't have. Her road goes past them. */
  missing?: RoadStep[]
  dates?: DateOffer[]
  /**
   * A friend and never more, whichever pack is loaded: no flirting, no dates, no courtship. The story track holds the women
   * who are drawn as girls in the games they come from, and Life keeps to it.
   */
  held?: true
  /** There's no first scene for her yet, so nobody offers to introduce her. */
  unwritten?: boolean
  /** Uma Cyberpunk: her party's own chapters bring the ship to her, so her road waits for them. */
  waits?: true
}
export type Cast = Record<HeroineId, CastEntry>

/** Refuses a cast that would break the rules later. */
export function checkCast(cast: unknown): Cast {
  if (!cast || typeof cast !== 'object') return refuse('The list of Heroines can’t be read.', 'cast')
  for (const [id, row] of Object.entries(cast as Cast)) {
    const fine = isId(id) && row && typeof row === 'object' && (row.upTo === undefined || TIERS.includes(row.upTo)) && (row.ties ?? []).every(isId) && (row.missing ?? []).every((m) => STEPS.includes(m))
      && (row.dates ?? []).every((d) => Number.isInteger(d.n) && d.n > 0 && DATE_KINDS.includes(d.kind))
    if (!fine) return refuse('The list of Heroines can’t be read.', 'cast')
  }
  return cast as Cast
}

/** Everyone she's close to: her five first, then her ties. */
export function closeTo(cast: Cast, heroine: HeroineId): HeroineId[] {
  const her = cast[heroine]
  if (!her) return []
  const five = her.party === undefined ? [] : Object.keys(cast).filter((id) => id !== heroine && cast[id]!.party === her.party).sort()
  return [...new Set([...five, ...(her.ties ?? []).filter((id) => id !== heroine && cast[id])])]
}
