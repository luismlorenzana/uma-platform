// The tokens a road may use. They're the engine's (contracts.md), plus the four she gathers with, which the
// compiler turns into names. Written here so the reading page needs nothing built.
export const PRONOUNS = {
  they: { they: 'they', them: 'them', their: 'their', theirs: 'theirs', themself: 'themself' },
  she: { they: 'she', them: 'her', their: 'her', theirs: 'hers', themself: 'herself' },
  he: { they: 'he', them: 'him', their: 'his', theirs: 'his', themself: 'himself' },
} as const
export type Pronouns = keyof typeof PRONOUNS

export const ALLIES = ['ally1', 'ally2', 'ally3', 'ally4'] as const
export type Ally = (typeof ALLIES)[number]
/** What a chapter, a foe's line or a chat may say besides, filled in from the registers for whoever it's about. */
export const CAST_TOKENS = ['party', 'home', 'sister', 'sister2', 'sisterparty', 'lieutenant', 'lieutenant2', 'herald', 'queen', 'queen2', 'foe', 'a', 'b'] as const
export type CastToken = (typeof CAST_TOKENS)[number]
/** Those of them who can speak. */
export const SPEAKERS = ['sister', 'sister2', 'lieutenant', 'lieutenant2', 'herald', 'queen', 'queen2', 'foe', 'a', 'b'] as const satisfies readonly CastToken[]
export const TOKENS = ['name', 'they', 'them', 'their', 'theirs', 'themself', 'title', 'her', 'place', 'season', 'work', ...ALLIES] as const
export type Token = (typeof TOKENS)[number]

export const TOKEN = /\{([^{}]*)\}/g
export const tokensIn = (text: string): string[] => [...text.matchAll(TOKEN)].map((match) => match[1]!)
