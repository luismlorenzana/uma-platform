/** Keep saved tier IDs and spot numbers stable across the Ranker relabel. */
export const RANKER_MAIN_BANDS = [
  { id: 'T1', kind: 'tier', label: 'Tier 1' }, { id: 'T2', kind: 'tier', label: 'Tier 2' },
  { id: 'T3', kind: 'tier', label: 'Tier 3' }, { id: 'T4', kind: 'tier', label: 'Tier 4' },
] as const

export const RANKER_DLC_BANDS = [
  { id: 'T5', kind: 'dlc', label: 'DLC 1' }, { id: 'T6', kind: 'dlc', label: 'DLC 2' },
  { id: 'T7', kind: 'dlc', label: 'DLC 3' }, { id: 'T8', kind: 'dlc', label: 'DLC 4' },
] as const

export const RANKER_BANDS = [...RANKER_MAIN_BANDS, ...RANKER_DLC_BANDS] as const
export const RANKER_SLOT = /^T[1-8]:[1-9][0-9]{0,3}$/
export const isMainRank = (slot: string): boolean => /^T[1-4]:/.test(slot)
