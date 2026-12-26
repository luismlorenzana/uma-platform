// Short talks that open as the story goes. They're free: nothing here costs a visit or a day, and nothing has to be played.
import type { Library } from './content.js'
import type { CastId, PieceId, PlaceId } from './ids.js'
import type { Scene } from './scene.js'
import { hasPlayed, type StoryState } from './story.js'

/** A talk the player can have now. */
export interface Chat { id: PieceId; title: string; cast: CastId[]; /** Where it can be had. Without one, it's in the menu only. */ at?: PlaceId; /** Nobody's heard it yet. */ fresh: boolean }

/** Whether something's behind you: a scene that ended, or a chapter whose last scene has. */
export async function isDone(library: Library, story: StoryState | undefined, id: PieceId): Promise<boolean> {
  if (hasPlayed(story, id)) return true
  const chapter = (await library.find(id, 'chapter').catch(() => undefined))?.data
  return !!chapter?.steps.length && hasPlayed(story, chapter.steps.at(-1)!.scene)
}

/** The parties the story's got to: one of theirs has played a scene, or they have. */
async function partiesMet(library: Library, story: StoryState): Promise<Set<number>> {
  const met = new Set<number>(), women = new Set<string>()
  for (const { scene, heroine } of story.played) {
    const [kind, n] = scene.split('/')
    if (kind === 'party' && Number(n)) met.add(Number(n))
    else if (heroine) women.add(heroine)
  }
  for (const id of women) { const party = (await library.person(id).catch(() => undefined))?.party; if (party !== undefined) met.add(party) }
  return met
}

/** Every talk that's open, the ones nobody's heard first. Only the parties you know are read. */
export async function openChats(library: Library, story: StoryState | undefined): Promise<Chat[]> {
  if (!story?.played.length) return []
  const found: Chat[] = []
  for (const n of [...await partiesMet(library, story)].sort((a, b) => a - b)) {
    for (const { id, kind } of await library.list(`party/${n}/chat`).catch(() => [])) {
      if (kind !== 'scene') continue
      const scene: Scene | undefined = (await library.find(id, 'scene').catch(() => undefined))?.data
      if (!scene?.opens) continue
      const done = await Promise.all(scene.opens.after.map((piece) => isDone(library, story, piece)))
      if (done.every(Boolean)) found.push({ id, title: scene.title, cast: scene.cast, ...(scene.opens.at && { at: scene.opens.at }), fresh: !hasPlayed(story, id) })
    }
  }
  return found.sort((a, b) => Number(b.fresh) - Number(a.fresh) || a.id.localeCompare(b.id, 'en', { numeric: true }))
}
