// The 200 Heroines' names, for reading the roads as if they were real. They're franchise names, so they never sit in git:
// this reads them from the Farm's live book on this Mac, if it's there, and serves them to the local page only.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export interface RosterEntry { id: string; name: string; place: string; party: number }

export function roster(): RosterEntry[] {
  const folder = process.env.LANTERNWELL_DIR ?? join(homedir(), 'workspace/uma-farm/content/lanternwell')
  if (!existsSync(folder)) return []
  const file = readdirSync(folder).find((name) => /^book\..+\.json$/.test(name))
  if (!file) return []
  try {
    const book = JSON.parse(readFileSync(join(folder, file), 'utf8')) as {
      people: { id: string; name: string; quarter: string; team: number }[]
    }
    const short = (quarter: string) => quarter.charAt(0).toUpperCase() + quarter.slice(1)
    return book.people.map(({ id, name, quarter, team }) => ({ id, name, place: short(quarter), party: team }))
  } catch { return [] }
}
