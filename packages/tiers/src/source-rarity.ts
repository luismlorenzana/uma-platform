// Original release rarity. The ordering is meaningful within a franchise page.
const rarityOrder = {
  N: 1, R: 2, Elite: 3, SR: 4, SSR: 5, PR: 5, UR: 6, DR: 6,
  'B-rank': 1, 'A-rank': 2, 'S-rank': 3,
  '1★': 1, '2★': 2, '3★': 3, '4★': 4, '5★': 5, '6★': 6,
} as const

export type SourceRarity = keyof typeof rarityOrder

export function compareSourceRarity(a: SourceRarity | undefined, b: SourceRarity | undefined): number {
  return (b ? rarityOrder[b] : 0) - (a ? rarityOrder[a] : 0)
}

export function parseSourceRarities(value: unknown): Map<string, SourceRarity> {
  if (!value || typeof value !== 'object' || !('schemaVersion' in value) || value.schemaVersion !== 1 ||
      !('rarities' in value) || !value.rarities || typeof value.rarities !== 'object' || Array.isArray(value.rarities)) {
    throw new Error('Invalid Ranker source rarity catalog.')
  }
  const rarities = new Map<string, SourceRarity>()
  for (const [id, rarity] of Object.entries(value.rarities)) {
    if (!/^[a-z0-9][a-z0-9-]{0,99}$/.test(id) || typeof rarity !== 'string' || !Object.hasOwn(rarityOrder, rarity)) {
      throw new Error('Invalid Ranker source rarity entry.')
    }
    rarities.set(id, rarity as SourceRarity)
  }
  return rarities
}
