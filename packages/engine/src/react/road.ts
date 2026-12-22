import type { Library } from '../content.js'
import type { HeroineId, PieceId, Source } from '../ids.js'
import { ROAD } from '../scene.js'
import { lastPlayed, type StoryState } from '../story.js'

export interface RoadStop { id: PieceId; name: string; source: Source; state: 'played' | 'next' | 'later'; /** Played as a stand-in, and written since. */ renewed: boolean }

/** Every Heroine a pack has, without opening her road. */
export function heroinesOf(library: Library): HeroineId[] {
  const ids = new Set<HeroineId>()
  for (const layer of library.layers) for (const name of Object.keys(layer.pack.parts)) { const [kind, id] = name.split('/'); if (kind === 'heroine' && id) ids.add(id) }
  return [...ids].sort()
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
