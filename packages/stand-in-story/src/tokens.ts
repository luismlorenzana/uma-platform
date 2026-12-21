// The tokens a stand-in may use (contracts.md, UC35), and how to fill them.

export const PRONOUNS = {
  they: { they: 'they', them: 'them', their: 'their' },
  she: { they: 'she', them: 'her', their: 'her' },
  he: { they: 'he', them: 'him', their: 'his' },
} as const
export type Pronouns = keyof typeof PRONOUNS

/** `ally1`–`ally4` are asked: the four she gathers with, who are Heroines in the Ranker's party list. */
export const TOKENS = ['name', 'they', 'them', 'their', 'her', 'place', 'season', 'work', 'ally1', 'ally2', 'ally3', 'ally4'] as const
export type Token = (typeof TOKENS)[number]

export const TOKEN = /\{([^{}]*)\}/g

export function tokensIn(text: string): string[] {
  return [...text.matchAll(TOKEN)].map((match) => match[1]!)
}

export type Fill = Partial<Record<Exclude<Token, 'they' | 'them' | 'their'>, string>> & { pronouns?: Pronouns }

/** Fills every token. A token with nothing to say throws, so a hole never reaches the player. */
export function fill(text: string, values: Fill): string {
  const pronouns = PRONOUNS[values.pronouns ?? 'they']
  return text.replace(TOKEN, (_, token: string) => {
    const value = token in pronouns ? pronouns[token as keyof typeof pronouns] : values[token as keyof Fill]
    if (!value) throw new Error(`Nothing to say for {${token}}`)
    return value
  })
}
