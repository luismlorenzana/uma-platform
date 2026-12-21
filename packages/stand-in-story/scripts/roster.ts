// The 200 Heroines' names, for reading the roads as if they were real. They're franchise names, so they never sit in git:
// this reads them from the Farm's live book on this Mac, if it's there.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { RosterEntry } from '../src/compile.ts'

export function roster(): RosterEntry[] {
  const folder = process.env.LANTERNWELL_DIR ?? join(homedir(), 'workspace/uma-farm/content/lanternwell')
  if (!existsSync(folder)) return []
  const file = readdirSync(folder).find((name) => /^book\..+\.json$/.test(name))
  if (!file) return []
  const book = JSON.parse(readFileSync(join(folder, file), 'utf8')) as { people: { id: string; name: string; quarter: string; team: number }[] }
  return book.people.map(({ id, name, quarter, team }) => ({ id, name, home: quarter, party: team }))
}
