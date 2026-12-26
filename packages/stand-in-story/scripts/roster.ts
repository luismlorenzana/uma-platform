// New named builds can explicitly take the private neutral roster feed. Installed builds still use their existing book IDs.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { RosterEntry } from '../src/registers.ts'
import type { Game } from '../src/contracts.ts'
type NeutralFeed = {
  schemaVersion: number
  souls: { id: string; displayName: string }[]
  gameCasts: Record<`uma-${Game}`, { number: number; members: string[] }[]>
}

function neutralRoster(path: string, game: Game): RosterEntry[] {
  try {
    const feed = JSON.parse(readFileSync(path, 'utf8')) as NeutralFeed
    const parties = feed.gameCasts[`uma-${game}`]
    if (feed.schemaVersion !== 1 || parties.length !== 40) throw new Error()
    const names = new Map(feed.souls.map(({ id, displayName }) => [id, displayName]))
    const seen = new Set<string>()
    const numbers = new Set<number>()
    return parties.flatMap(({ number, members }) => {
      if (!Number.isInteger(number) || number < 1 || number > 40 || numbers.has(number) || members.length !== 5) throw new Error()
      numbers.add(number)
      return members.map((id) => {
        const name = names.get(id)
        if (typeof name !== 'string' || !name.trim() || seen.has(id) ||
            !/^soul-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) throw new Error()
        seen.add(id)
        return { id, name, party: number }
      })
    })
  } catch {
    throw new Error('The neutral roster file does not contain a valid cast for this game.')
  }
}

export function roster(game: Game = 'farm'): RosterEntry[] {
  if (process.env.UMA_NEUTRAL_ROSTER) return neutralRoster(process.env.UMA_NEUTRAL_ROSTER, game)
  const folder = process.env.LANTERNWELL_DIR ?? join(homedir(), 'workspace/uma-farm/content/lanternwell')
  if (!existsSync(folder)) return []
  const file = readdirSync(folder).find((name) => /^book\..+\.json$/.test(name))
  if (!file) return []
  const book = JSON.parse(readFileSync(join(folder, file), 'utf8')) as { people: { id: string; name: string; quarter: string; team: number }[] }
  return book.people.map(({ id, name, quarter, team }) => ({ id, name, home: quarter, party: team }))
}
