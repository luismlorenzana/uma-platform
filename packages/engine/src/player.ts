/** The player: named and pronouned by the player, never drawn, never speaking except through choices. */
export const PRONOUNS = ['they', 'she', 'he'] as const
export type Pronouns = (typeof PRONOUNS)[number]
export interface Player { name: string; pronouns: Pronouns }

export const NAME_LIMIT = 24

/** A name the save can keep: trimmed, 1 to 24 characters, nothing invisible. Null when it isn't one. */
export function playerName(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const name = value.trim().normalize('NFC').replace(/\s+/gu, ' ')
  return name && [...name].length <= NAME_LIMIT && !/[\p{Cc}\p{Cf}{}]/u.test(name) ? name : null
}

export function parsePlayer(value: unknown): Player | null {
  const row = value as Partial<Player> | null
  const name = playerName(row?.name)
  const pronouns = PRONOUNS.find((p) => p === row?.pronouns)
  return name && pronouns ? { name, pronouns } : null
}

const WORDS: Record<Pronouns, { they: string; them: string; their: string; theirs: string; themself: string }> = {
  they: { they: 'they', them: 'them', their: 'their', theirs: 'theirs', themself: 'themself' },
  she: { they: 'she', them: 'her', their: 'her', theirs: 'hers', themself: 'herself' },
  he: { they: 'he', them: 'him', their: 'his', theirs: 'his', themself: 'himself' },
}

/** What a line may name besides the player. Missing words fall back to a plain one, never to a raw token. */
export interface Words { her?: string; place?: string; season?: string; work?: string; title?: string }

export const TOKENS = ['name', 'they', 'them', 'their', 'theirs', 'themself', 'title', 'her', 'place', 'season', 'work'] as const
const PLAIN = { her: 'she', place: 'here', season: 'the season', work: 'work', title: 'you' }

/** Fills a line's tokens. `{They}` with a capital starts a sentence; `{they|walk|walks}` picks the verb that agrees. */
export function fill(line: string, player: Player, words: Words = {}): string {
  const all: Record<string, string> = { name: player.name, ...WORDS[player.pronouns] }
  for (const key of Object.keys(PLAIN) as (keyof typeof PLAIN)[]) all[key] = words[key] ?? PLAIN[key]
  return line.replace(/\{([A-Za-z]+)(?:\|([^{}|]*)\|([^{}|]*))?\}/g, (raw, token: string, many?: string, one?: string) => {
    const word = all[token[0]!.toLowerCase() + token.slice(1)]
    if (word === undefined) return raw
    const cased = token[0] === token[0]!.toUpperCase() ? word[0]!.toUpperCase() + word.slice(1) : word
    return many === undefined ? cased : `${cased} ${player.pronouns === 'they' ? many : one}`
  })
}

/** The tokens in a line that no game can fill. A content check refuses them. */
export function unknownTokens(line: string, also: readonly string[] = []): string[] {
  return [...line.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!).filter((raw) => {
    const token = raw.split('|')[0]!
    const agrees = raw.split('|').length === 1 || (raw.split('|').length === 3 && token.toLowerCase() === 'they')
    return !agrees || !token || !((TOKENS as readonly string[]).includes(token[0]!.toLowerCase() + token.slice(1)) || also.includes(token))
  })
}
