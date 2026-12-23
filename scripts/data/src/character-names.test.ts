import { describe, expect, it } from 'vitest'
import { characterLookup, nameKey } from './character-names'

const characters = [
  { id: 1, name: { ja: 'ミラ・ダヴェル', en: "Mira d'Avel", global: null } },
  { id: 2, name: { ja: 'ミラ・ヴェルン', en: 'Mira Venn', global: 'Mira Venn' } },
  { id: 3, name: { ja: 'ネリア・ヴロス', en: 'Nelia Voss', global: null } },
]

describe('finding a character by the name an author wrote (P207)', () => {
  it('matches the way Uma Character Art does: punctuation, case and accents aside', () => {
    const idOf = characterLookup(characters)
    expect(idOf('Mira d’Avel')).toBe(1)
    expect(idOf("Mira d'Avel")).toBe(1)
    expect(idOf('mira davel')).toBe(1)
    expect(idOf('Nélia Voss')).toBe(3)
    expect(idOf('Mira Venn')).toBe(2)
  })
  it('finds nobody for a name master data doesn’t have, or one with no letters', () => {
    const idOf = characterLookup(characters)
    expect(idOf('Mira')).toBeNull()
    expect(idOf('’')).toBeNull()
    expect(nameKey('Mira d’Avel')).toBe(nameKey("Mira d'Avel"))
  })
  it('keeps a name two characters share with the first', () => {
    const idOf = characterLookup([{ id: 1, name: { en: 'Twin' } }, { id: 2, name: { en: 'twin' } }])
    expect(idOf('TWIN')).toBe(1)
  })
})
