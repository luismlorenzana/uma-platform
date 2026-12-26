import { ContentTrouble, openLayer, openLibrary, readPointer, type Library, type ReadFile } from '../content.js'
import type { Game, Source } from '../ids.js'
import type { PackPins, PackRef } from '../pack.js'
import { databaseName } from './store.js'

/** Where read files are kept. The browser's Cache Storage, or nothing. */
export interface FileCache { match(key: string): Promise<Response | undefined>; put(key: string, response: Response): Promise<void> }

export interface Files {
  read: ReadFile
  /** A picture as something an `<img>` can open. The same file gives the same address. */
  picture(path: string): Promise<string>
}

const pinned = (path: string) => /\.[a-f0-9]{64}\.[a-z0-9]+$/.test(path)
const PICTURES = 120

/**
 * Reads content through the game's signed-in API. A file named by its hash is read once and kept; a pointer is asked for
 * every time, and the last one answers when the phone is offline.
 */
export function apiFiles({ base = '/api/content/', headers = async () => ({}), fetch: get = (...a) => globalThis.fetch(...a), cache }: {
  base?: string; headers?: () => Promise<Record<string, string>>; fetch?: typeof fetch; cache?: Promise<FileCache | null>
} = {}): Files {
  const reading = new Map<string, Promise<Response>>()
  const key = (path: string) => `https://uma-content.invalid/${path}`
  async function load(path: string): Promise<Response> {
    const kept = await cache?.catch(() => null) ?? null
    const old = await kept?.match(key(path)).catch(() => undefined)
    if (old && pinned(path)) return old
    let answer: Response
    try { answer = await get(base + path, { headers: await headers(), cache: pinned(path) ? 'default' : 'no-store' }) } catch {
      if (old) return old
      throw new ContentTrouble('You are offline, and this part of the story is not on this device yet.', 'offline')
    }
    if (answer.status === 404) throw new ContentTrouble(`${path} isn't here.`, 'missing')
    if (!answer.ok) {
      if (old) return old
      throw new ContentTrouble("The story can't be reached right now.", 'offline')
    }
    await kept?.put(key(path), answer.clone()).catch(() => undefined)
    return answer
  }
  const once = (path: string) => {
    let job = reading.get(path)
    if (!job) { job = load(path).finally(() => reading.delete(path)); reading.set(path, job) }
    return job.then((r) => r.clone())
  }
  const pictures = new Map<string, Promise<string>>()
  return {
    read: async (path) => new Uint8Array(await (await once(path)).arrayBuffer()),
    picture: (path) => {
      let url = pictures.get(path)
      if (!url) {
        url = once(path).then(async (r) => URL.createObjectURL(await r.blob()))
        url.catch(() => pictures.delete(path))
      } else pictures.delete(path)
      pictures.set(path, url) // Newest last, so the oldest goes first.
      if (pictures.size > PICTURES) {
        const [oldest, gone] = pictures.entries().next().value!
        pictures.delete(oldest)
        void gone.then((u) => URL.revokeObjectURL(u), () => undefined)
      }
      return url
    },
  }
}

export const deviceCache = (game: Game): Promise<FileCache | null> =>
  typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(databaseName(game)).catch(() => null)

export interface OpenedContent { library: Library; pins: PackPins; /** Nothing is published yet, so this is the invented pack. */ sample: boolean }

/** Both layers as they are now. With no stand-in published, the invented pack stands in for it. */
export async function openContent(game: Game, read: ReadFile, sample: { ref: PackRef; read: ReadFile }): Promise<OpenedContent> {
  const pointer = async (source: Source) => { try { return await readPointer(read, source) } catch { return undefined } }
  const layer = async (source: Source) => {
    const ref = await pointer(source)
    try { return ref && await openLayer(ref, read, game) } catch { return undefined } // The other layer still plays.
  }
  const [published, authored] = await Promise.all([layer('stand-in'), layer('authored')])
  const standIn = published ?? await openLayer(sample.ref, sample.read, game)
  const library = openLibrary(standIn, authored)
  await library.meet()
  return { library, pins: { standIn: standIn.ref, ...(authored && { authored: authored.ref }) }, sample: !published }
}
