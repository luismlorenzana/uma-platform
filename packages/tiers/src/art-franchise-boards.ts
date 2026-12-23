/** Ranker placements are the art album groups. Role catalogs still supply the approved media. */
export const ART_FRANCHISE_BOARDS = [
  { id: 'uma', label: 'Group 1' },
  { id: 'gen', label: 'Group 2' },
  { id: 'hsr', label: 'Group 3' },
  { id: 'wuwa', label: 'Group 4' },
  { id: 'zzz', label: 'Group 5' },
] as const

export type ArtFranchiseBoard = typeof ART_FRANCHISE_BOARDS[number]['id']
export interface RankedArtActor {
  identity: string
  name: string
  tier: string
  tierLabel: string
  spot: number
}

const row = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const rows = (value: unknown) => Array.isArray(value) ? value.map(row) : []
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function readArtFranchiseBoards(plan: unknown) {
  const canon = row(row(plan).rankerCanon)
  if (canon.schemaVersion !== 1 || typeof canon.revision !== 'number' || !Number.isSafeInteger(canon.revision)) {
    throw new Error('The current Ranker export is required for Character Art boards.')
  }
  const byId = new Map(rows(canon.franchiseRankings).map(board => [board.id, board]))
  if (byId.size !== ART_FRANCHISE_BOARDS.length || rows(canon.franchiseRankings).length !== byId.size) {
    throw new Error('The Ranker export must have the five Character Art boards.')
  }
  const placed = new Set<string>()
  const boards = ART_FRANCHISE_BOARDS.map(board => {
    const spec = byId.get(board.id)
    if (!spec) throw new Error('The Ranker export is missing a Character Art board.')
    const bandIds = Array.isArray(canon.rankBands) ? new Set(rows(canon.rankBands).map(({ id }) => id)) : null
    const ranks = rows(spec.tiers).filter(tier => bandIds ? bandIds.has(tier.tier)
      : typeof tier.tier === 'string' && /^T[1-5]$/.test(tier.tier))
    const slots = new Set<string>()
    const actors = ranks.flatMap(tier => rows(tier.slots).flatMap<RankedArtActor>(slot => {
      if (!slot.pick) return []
      const { identity, name } = row(slot.pick)
      const spot = slot.spot
      const key = String(tier.tier) + '/' + String(spot)
      if (typeof identity !== 'string' || !slug.test(identity) || typeof name !== 'string' || !name.trim() ||
          typeof spot !== 'number' || !Number.isInteger(spot) || spot < 1 || spot > 10 || placed.has(identity) || slots.has(key)) {
        throw new Error('The Ranker export has an invalid or duplicate Character Art placement.')
      }
      placed.add(identity)
      slots.add(key)
      const rank = String(tier.tier)
      return [{ identity, name, tier: rank, tierLabel: typeof tier.label === 'string' ? tier.label : 'Tier ' + rank.slice(1), spot }]
    }))
    actors.sort((a, b) => a.tier.localeCompare(b.tier) || a.spot - b.spot)
    return { ...board, actors }
  })
  return { revision: canon.revision, boards }
}

/** Select by Ranker identity and group in published board order. Preserve media references and metadata. */
export function boardArtAssets<Asset extends { actorId: string }>(actors: readonly RankedArtActor[], assets: readonly Asset[]) {
  const byActor = new Map<string, Asset[]>()
  for (const asset of assets) {
    const list = byActor.get(asset.actorId) ?? []
    list.push(asset)
    byActor.set(asset.actorId, list)
  }
  return actors.flatMap(actor => byActor.get(actor.identity) ?? [])
}
