// Puts a game's packs where its API serves them: `release/<channel>/` in that game's private bucket. Files are named by their
// hash and never overwritten, and the pointer goes last, so a game that reads halfway through still has the pack before.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { ContentTrouble, openLayer, parsePointer, pointerPath, type Game, type PackRef, type Source } from '@luismlorenzana/uma-engine'
import { gcloudCommand } from '../../sync/sync.mjs'
import { build, type Built, type Sources } from './compile.ts'

export const CHANNELS = ['dev', 'prod'] as const
export type Channel = (typeof CHANNELS)[number]
export const releaseFolder = (game: Game, channel: Channel) => `gs://uma-${game}-content/release/${channel}/`

/** The bucket, as far as a release needs it. */
export interface Store {
  /** A file, or nothing when it isn't there. */
  read(path: string): Promise<Uint8Array | undefined>
  /** Writes files that are named by their hash. One that's there already is left alone. */
  add(files: ReadonlyMap<string, Uint8Array>): Promise<void>
  /** Moves a pointer. */
  point(path: string, bytes: Uint8Array): Promise<void>
}

/** Google Cloud Storage, through this machine's gcloud. Scoped here, so the machine's own account and project never change. */
export function bucket(game: Game, channel: Channel): Store {
  const at = releaseFolder(game, channel), env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-rpg', PYTHONWARNINGS: 'ignore' }
  const gcloud = (...args: string[]) => {
    const { file, args: with_, shell } = gcloudCommand(args)
    const run = spawnSync(file, with_, { env, shell, maxBuffer: 256 * 1024 * 1024 })
    return { ok: run.status === 0, out: new Uint8Array(run.stdout ?? []), says: `${run.stderr ?? ''}`.trim() }
  }
  const must = (run: ReturnType<typeof gcloud>) => { if (!run.ok) throw new Error(`gcloud: ${run.says || 'failed'}`) }
  const inFolder = <T>(files: ReadonlyMap<string, Uint8Array>, use: (folder: string) => T): T => {
    const folder = mkdtempSync(join(tmpdir(), 'pack-'))
    try {
      for (const [path, bytes] of files) { mkdirSync(dirname(join(folder, path)), { recursive: true }); writeFileSync(join(folder, path), bytes) }
      return use(folder)
    } finally { rmSync(folder, { recursive: true, force: true }) }
  }
  return {
    read: async (path) => {
      const run = gcloud('storage', 'cat', at + path)
      if (run.ok) return run.out
      if (/matched no objects|not found|404/i.test(run.says) && !/bucket/i.test(run.says)) return undefined
      throw new Error(`gcloud: ${run.says}`)
    },
    add: async (files) => inFolder(files, (folder) => {
      for (const kind of new Set([...files.keys()].map((path) => path.split('/')[0]!))) must(gcloud('storage', 'cp', '--recursive', '--no-clobber', '--cache-control=private, max-age=31536000, immutable', join(folder, kind), at))
    }),
    point: async (path, bytes) => inFolder(new Map([[path, bytes]]), (folder) => must(gcloud('storage', 'cp', '--cache-control=no-store', join(folder, path), at + path))),
  }
}

const SOURCES = [['standIn', 'stand-in'], ['authored', 'authored']] as const satisfies readonly (readonly [string, Source])[]
export type Live = Partial<Record<'standIn' | 'authored', PackRef>>

export async function live(store: Store): Promise<Live> {
  const refs = await Promise.all(SOURCES.map(async ([key, source]) => { const bytes = await store.read(pointerPath(source)); return bytes ? [[key, parsePointer(JSON.parse(new TextDecoder().decode(bytes))).pack]] : [] }))
  return Object.fromEntries(refs.flat())
}

/** Reads a whole release back, checking every file against its hash. */
export async function readBack(store: Store, game: Game, ref: PackRef): Promise<{ parts: number; bytes: number }> {
  const read = async (path: string) => { const bytes = await store.read(path); if (!bytes) throw new ContentTrouble(`${path} isn't there`, 'missing'); return bytes }
  const layer = await openLayer(ref, read, game), names = Object.keys(layer.pack.parts)
  for (const name of names) await layer.part(name)
  return { parts: names.length, bytes: names.reduce((sum, name) => sum + layer.pack.parts[name]!.bytes, 0) }
}

export interface Outcome { source: Source; ref: PackRef; done: 'released' | 'already there' }
/** Sends what's new, reads it back, and only then moves the pointer. */
async function send(store: Store, game: Game, packs: Partial<Record<'standIn' | 'authored', Built>>, now: Live): Promise<Outcome[]> {
  const out: Outcome[] = []
  for (const [key, source] of SOURCES) {
    const pack = packs[key]
    if (!pack) { if (now[key]) throw new Error(`The ${source} layer is live and this build has none. Taking a layer away isn't something a release does.`); continue }
    if (now[key]?.release === pack.ref.release) { out.push({ source, ref: now[key], done: 'already there' }); continue }
    const pointer = pointerPath(source)
    await store.add(new Map([...pack.files].filter(([path]) => path !== pointer)))
    await readBack(store, game, pack.ref)
    await store.point(pointer, pack.files.get(pointer)!)
    out.push({ source, ref: pack.ref, done: 'released' })
  }
  return out
}

export async function release(sources: Sources, store: Store): Promise<Outcome[]> {
  const now = await live(store)
  return send(store, sources.game, await build(sources, now), now)
}

/** Production gets what dev has, file for file, and never a build of its own. `expected` is the release that was looked at. */
export async function promote(game: Game, dev: Store, prod: Store, expected: string): Promise<Outcome[]> {
  const from = await live(dev), now = await live(prod)
  if (!from.standIn) throw new Error(`${game} has nothing on dev`)
  if (from.standIn.release !== expected) throw new Error(`dev is on ${from.standIn.release} now, not ${expected}. Look at that one first.`)
  const packs: Partial<Record<'standIn' | 'authored', Built>> = {}
  for (const [key, source] of SOURCES) {
    const ref = from[key]
    if (!ref) continue
    const files = new Map<string, Uint8Array>(), read = async (path: string) => { const bytes = await dev.read(path); if (!bytes) throw new ContentTrouble(`${path} isn't on dev`, 'missing'); files.set(path, bytes); return bytes }
    const layer = await openLayer(ref, read, game)
    for (const { path } of Object.values(layer.pack.parts)) await read(path)
    await read(pointerPath(source))
    packs[key] = { ref, files }
  }
  return send(prod, game, packs, now)
}
