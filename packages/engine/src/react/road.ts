import type { Library } from '../content.js'
import { ANYONE, type CastId, type HeroineId, type PieceId, type Source } from '../ids.js'
import { ROAD, type Person } from '../scene.js'
import { lastPlayed, type StoryState } from '../story.js'

export interface RoadStop { id: PieceId; name: string; source: Source; state: 'played' | 'next' | 'later'; /** Played as a stand-in, and written since. */ renewed: boolean }

/** Everyone who can be met, without opening their roads. */
export const heroinesOf = (library: Library): readonly HeroineId[] => library.heroines()

const FIRST = ['opening-1', 'met'] as const
/** The scene a new game opens on: the game's own, then her opening, whoever was picked. Nothing when none can be read. */
export async function openingOf(library: Library, wanted?: PieceId, her?: HeroineId): Promise<{ scene: PieceId; heroine?: HeroineId } | undefined> {
  const written = (id: PieceId) => library.find(id, 'scene').catch(() => undefined)
  if (wanted) {
    const piece = await written(wanted), whose = piece?.heroine ?? her ?? /^heroine\/([^/]+)\//.exec(wanted)?.[1]
    if (piece) return { scene: wanted, ...(whose && { heroine: whose }) }
  }
  for (const heroine of her ? [her] : (library.released().length ? library.released() : heroinesOf(library)).slice(0, 5)) for (const name of FIRST) if (await written(`heroine/${heroine}/${name}`)) return { scene: `heroine/${heroine}/${name}`, heroine }
  return undefined
}

/** Where she works, once that's hers. A Heroine on the borrowed road has the same job as all the others, so it isn't shown. */
export function workOf(person: (id: CastId) => Person | undefined, id: HeroineId): string | undefined {
  const work = person(id)?.work
  return work === person(ANYONE)?.work ? undefined : work
}

/** Her main road in order, and where the player is on it. */
export async function roadOf(library: Library, heroine: HeroineId, state: StoryState | undefined): Promise<RoadStop[]> {
  const rows = new Map((await library.list(`heroine/${heroine}`)).filter((r) => r.kind === 'scene').map((r) => [r.id, r]))
  let next = true
  return ROAD.flatMap((name): RoadStop[] => {
    const row = rows.get(`heroine/${heroine}/${name}`)
    if (!row) return []
    const last = lastPlayed(state, row.id)
    const stop: RoadStop = { id: row.id, name, source: row.source, state: last ? 'played' : next ? 'next' : 'later', renewed: last?.source === 'stand-in' && row.source === 'authored' }
    if (!last) next = false
    return [stop]
  })
}

export function ago(at: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - at) / 60_000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  return days < 30 ? `${days} day${days === 1 ? '' : 's'} ago` : new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}
