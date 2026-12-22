import type { RankerCanon, TierCatalog, UmaProfiles } from '@uma-platform/tiers'

/** What `GET /api/ranker` returns: the characters, the sisters, and the five boards. */
export interface RankerData {
  release: string
  builtAt: string
  catalog: TierCatalog
  profiles: UmaProfiles
  canon?: RankerCanon | null
}
