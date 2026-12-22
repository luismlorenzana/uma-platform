/** Rolls that need no memory: the same words always give the same number, so all 200 have a day and none of it is saved. */
export function hash(...parts: (string | number)[]): number {
  let h = 2166136261
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}
/** 0 up to 1. */
export const roll = (...parts: (string | number)[]): number => hash(...parts) / 4294967296
export const pick = <T>(list: readonly T[], ...parts: (string | number)[]): T => list[hash(...parts) % list.length]!
/** The list in an order of its own. */
export const shuffled = <T extends string>(list: readonly T[], ...parts: (string | number)[]): T[] =>
  [...list].sort((a, b) => hash(a, ...parts) - hash(b, ...parts) || (a < b ? -1 : 1))
