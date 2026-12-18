import { ART_FRANCHISE_BOARDS } from './art-franchise-boards.js'

/** Shared names for galleries and publish catalogs. Saved Ranker and game IDs keep their original values. */
export const ART_UNIVERSES = [
  { id: 'uma-farm', label: 'Uma Farm', legacy: 'farm-life', enemyBoard: null },
  { id: 'uma-cyberpunk', label: 'Uma Cyberpunk', legacy: 'cyberpunk', enemyBoard: 'cyberpunk' },
  { id: 'uma-quest', label: 'Uma Quest', legacy: 'high-fantasy', enemyBoard: 'quest' },
] as const

export const ART_ROLES = [
  { id: 'uma', label: 'Uma', ranker: 'uma' },
  { id: 'human', label: 'Human', ranker: 'human' },
  { id: 'elf', label: 'Elf', ranker: 'elf' },
  { id: 'devil', label: 'Devil', ranker: 'tiefling' },
  { id: 'angel', label: 'Angel', ranker: 'aasimar' },
] as const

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
  roles: ART_ROLES,
  categories: ART_CATEGORIES,
} as const

export type ArtRole = typeof ART_ROLES[number]['id']
export type ArtUniverse = typeof ART_UNIVERSES[number]['id']
export type ArtCategory = typeof ART_CATEGORIES[number]['id']

export const artRoleOf = (id: string) => ART_ROLES.find(role => role.id === id || role.ranker === id)
export const artUniverseOf = (id: string) => ART_UNIVERSES.find(universe => universe.id === id || universe.legacy === id)
