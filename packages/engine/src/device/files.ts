import { ContentTrouble, openLayer, openLibrary, readPointer, type Layer, type Library, type ReadFile } from '../content.js'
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
        url.catch(() => { if (pictures.get(path) === url) pictures.delete(path) })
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

/** The packs a game plays: which releases, by hash. */
export type PackChoice = Partial<PackPins>
export interface OpenedContent {
  library: Library
  pins: PackPins
  /** Nothing is published yet, so this is the invented pack. */
  sample: boolean
  /**
   * Brings the newest story onto the device, all of its words, for the next launch and for playing offline. True when it's
   * newer than what's open now. Nothing changes under a player who's reading.
   */
  keep: () => Promise<boolean>
}
/** Where a device remembers which packs to open next time. */
export interface PackMemory { get(): Promise<PackChoice | undefined>; put(packs: PackChoice): Promise<void> }

const same = (a?: PackRef, b?: PackRef) => a?.sha256 === b?.sha256

/**
 * Try kept, built and published releases in order. Only local checks pass a fixture for an unpublished game.
 */
export async function openContent(game: Game, read: ReadFile, sample: { ref: PackRef; read: ReadFile } | undefined, { memory, built }: { memory?: PackMemory; built?: PackChoice } = {}): Promise<OpenedContent> {
  // A pointer that can't be read says nothing. One that isn't there says there's no such layer.
  const pointer = async (source: Source) => { try { return { ref: await readPointer(read, source) } } catch { return undefined } }
  const open = async (ref: PackRef | undefined) => { try { return ref && await openLayer(ref, read, game) } catch { return undefined } } // The other layer still plays.
  const newest = async (): Promise<PackChoice> => { const [s, a] = await Promise.all([pointer('stand-in'), pointer('authored')]); return { ...(s?.ref && { standIn: s.ref }), ...(a?.ref && { authored: a.ref }) } }
  const both = (packs: PackChoice) => Promise.all([open(packs.standIn), open(packs.authored)])
  let published: Layer | undefined, authored: Layer | undefined
  for (const packs of [await memory?.get().catch(() => undefined), built]) {
    if (!packs?.standIn || published) continue
    const [s, a] = await both(packs)
    // Half of what was kept would be another story, so it's all of it or the next choice.
    if (s && (a || !packs.authored)) [published, authored] = [s, a]
  }
  if (!published) [published, authored] = await both(await newest())
  const standIn = published ?? (sample && await openLayer(sample.ref, sample.read, game))
  if (!standIn) throw new ReleaseMissing()
  const library = openLibrary(standIn, authored)
  await library.meet()
  const pins: PackPins = { standIn: standIn.ref, ...(authored && { authored: authored.ref }) }
  async function keep(): Promise<boolean> {
    const [s, a] = await Promise.all([pointer('stand-in'), pointer('authored')])
    if (!s?.ref || !a) return false // Offline, or nothing is published.
    const next: PackChoice = { standIn: s.ref, ...(a.ref && { authored: a.ref }) }
    // Every word first, one file at a time, so a pack is only ever chosen when all of it is here.
    for (const ref of [next.standIn, next.authored]) if (ref) {
      const layer = [published, authored].find((l) => same(l?.ref, ref)) ?? await openLayer(ref, read, game)
      for (const name of Object.keys(layer.pack.parts)) await read(layer.pack.parts[name]!.path)
    }
    await memory?.put(next)
    return !same(next.standIn, pins.standIn) || !same(next.authored, pins.authored)
  }
  return { library, pins, sample: !published, keep }
}

export class ReleaseMissing extends Error {
  constructor() { super('The released opening couldn’t load.') }
}
