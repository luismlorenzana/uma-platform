import { ART_FRANCHISE_BOARDS } from './art-franchise-boards.js'

/** Shared names for galleries and publish catalogs. Saved Ranker and game IDs keep their original values. */
export const ART_UNIVERSES = [
  { id: 'uma-farm', label: 'Uma Farm', legacy: 'farm-life', enemyBoard: null },
  { id: 'uma-cyberpunk', label: 'Uma Cyberpunk', legacy: 'cyberpunk', enemyBoard: 'cyberpunk' },
  { id: 'uma-quest', label: 'Uma Quest', legacy: 'high-fantasy', enemyBoard: 'quest' },
] as const

/** Published art is filed by the Ranker's five groups (UC60, P259): `character-art/<world>/<group>/<category>/`. */
export const ART_GROUPS = ART_FRANCHISE_BOARDS
/** The old role folders. Nothing is written there; earlier copies stay readable until the owner clears them. */
export const RETIRED_ART_FOLDERS = ['human', 'elf', 'devil', 'angel'] as const
/** Every folder a published picture can be read from, the groups first. */
export const ART_FOLDERS: readonly string[] = [...ART_GROUPS.map(group => group.id), ...RETIRED_ART_FOLDERS]

export const ART_CATEGORIES = [
  { id: 'base-art', label: 'Base Art' },
  { id: 'expressions', label: 'Expressions' },
  { id: 'splash-art', label: 'Splash Art' },
  { id: 'sprites', label: 'Sprites' },
  { id: 'duos', label: 'Duos' },
] as const

export const ART_TAXONOMY = {
  schemaVersion: 1,
  characterRoot: 'character-art',
  enemyRoot: 'enemy-art',
  universes: ART_UNIVERSES,
  characterGrouping: 'franchise-board',
  boards: ART_FRANCHISE_BOARDS,
  categories: ART_CATEGORIES,
} as const

export type ArtUniverse = typeof ART_UNIVERSES[number]['id']
export type ArtCategory = typeof ART_CATEGORIES[number]['id']

export const artUniverseOf = (id: string) => ART_UNIVERSES.find(universe => universe.id === id || universe.legacy === id)
