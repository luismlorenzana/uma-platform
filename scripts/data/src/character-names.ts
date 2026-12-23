// Master data and Uma Character Art use the same name key (P207). It ignores punctuation, case and accents.

/** A name reduced to its letters and digits, lowercased, accents dropped. */
export const nameKey = (name: string): string => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '')

interface Named<Id> { id: Id; name: { global?: string | null; en?: string | null; ja?: string | null } }

/** Each character by every name master data has for her (global, English, Japanese); a name two share stays the first's. */
export function characterLookup<Id>(characters: readonly Named<Id>[]): (name: string) => Id | null {
  const ids = new Map<string, Id>()
  for (const c of characters) {
    for (const name of [c.name.global, c.name.en, c.name.ja]) {
      const key = name ? nameKey(name) : ''
      if (key && !ids.has(key)) ids.set(key, c.id)
    }
  }
  return (name) => ids.get(nameKey(name)) ?? null
}
