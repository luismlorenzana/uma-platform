// A game's saves online: one record per account, in the game's own private bucket. A write names the record it was made
// from, and the bucket itself refuses it when that one has been replaced. The bucket's versioning keeps every older copy.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gunzip, gzip } from 'node:zlib'

export const GAMES = ['farm', 'quest', 'cyberpunk'] as const
export type Game = (typeof GAMES)[number]

/**
 * What a device reads and sends. `revision` is the record's mark: 0 when there's none yet, and otherwise whatever the
 * store says. A device never counts it, it only sends back the one it read.
 */
export interface CloudSave { revision: number; device: string; save: Record<string, unknown> | null }
export const NO_SAVE: CloudSave = { revision: 0, device: '', save: null }

export interface Saves {
  load(uid: string): Promise<CloudSave>
  /** The record as it's kept now, or null when `next.revision` isn't the one in the store. */
  put(uid: string, next: CloudSave): Promise<CloudSave | null>
}

/** The API reads at most 1 MB of JSON. The engine folds a save's journal well before that. */
export const SAVE_LIMIT = 960 * 1024

const whole = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** The outside of a save. Its inside and its format belong to the game, which checks both when it opens. Null when refused. */
export function readUpload(body: unknown, uid: string, game: Game): CloudSave | null {
  if (!plain(body) || !whole(body.revision) || typeof body.device !== 'string' || !/^[\w-]{1,64}$/.test(body.device)) return null
  const { save } = body
  if (!plain(save) || !whole(save.schema) || save.schema < 1 || save.game !== game || save.family !== `${game}-v1` || save.owner !== uid ||
    typeof save.id !== 'string' || !/^[\w-]{8,64}$/.test(save.id) || !whole(save.seq) || !plain(save.state) || !plain(save.checkpoint) || !Array.isArray(save.journal) ||
    Buffer.byteLength(JSON.stringify(save)) > SAVE_LIMIT) return null
  return { revision: body.revision, device: body.device, save }
}

/** An account's file name. Firebase ids are letters and digits; anything else never reaches a path. */
function fileOf(uid: string, ending: string): string {
  if (!/^[\w-]{1,128}$/.test(uid)) throw new Error("This account id can't name a save")
  return `${uid}${ending}`
}

/** A folder on this computer, for development. Writes wait their turn, and count their own revisions. */
export class FolderSaves implements Saves {
  private turn: Promise<unknown> = Promise.resolve()
  constructor(private readonly dir: string) {}

  private async read(uid: string): Promise<CloudSave> {
    try { return JSON.parse(await readFile(join(this.dir, fileOf(uid, '.json')), 'utf8')) as CloudSave } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return NO_SAVE
      throw error
    }
  }
  private wait<T>(work: () => Promise<T>): Promise<T> {
    const run = this.turn.then(work)
    this.turn = run.catch(() => undefined)
    return run
  }
  load(uid: string): Promise<CloudSave> { return this.wait(() => this.read(uid)) }
  put(uid: string, next: CloudSave): Promise<CloudSave | null> {
    return this.wait(async () => {
      if ((await this.read(uid)).revision !== next.revision) return null
      const stored = { ...next, revision: next.revision + 1 }, file = join(this.dir, fileOf(uid, '.json'))
      await mkdir(this.dir, { recursive: true })
      await writeFile(`${file}.tmp`, JSON.stringify(stored), { mode: 0o600 })
      await rename(`${file}.tmp`, file)
      return stored
    })
  }
}

interface SaveFile {
  getMetadata(): Promise<[{ generation?: string | number }]>
  download(): Promise<[Uint8Array]>
  save(data: Uint8Array, options: { resumable: boolean; contentType: string; preconditionOpts: { ifGenerationMatch: number } }): Promise<void>
  metadata: { generation?: string | number }
}
/** The part of Cloud Storage this uses, so tests can stand in for it. */
export interface SaveBucket { file(path: string, options?: { generation?: number }): SaveFile }

const zip = promisify(gzip), unzip = promisify(gunzip)
const code = (error: unknown) => (error as { code?: number }).code

/**
 * `saves/<channel>/<account>.json.gz` in the game's save bucket, so a build being tried out never touches the save of the
 * game people play. The revision is the object's own generation, so the check and the
 * write are one step in Cloud Storage: `ifGenerationMatch`, where 0 means there's no object yet.
 */
export class BucketSaves implements Saves {
  private bucket: Promise<SaveBucket> | undefined
  constructor(private readonly name: string, private readonly channel: string, private readonly connect?: () => Promise<SaveBucket>) {}

  private path(uid: string): string { return `saves/${this.channel}/${fileOf(uid, '.json.gz')}` }

  private open(): Promise<SaveBucket> {
    this.bucket ??= this.connect ? this.connect() : import('@google-cloud/storage').then(({ Storage }) => new Storage().bucket(this.name) as unknown as SaveBucket)
    this.bucket.catch(() => { this.bucket = undefined })
    return this.bucket
  }
  private mark(value: string | number | undefined): number {
    const generation = Number(value)
    if (!Number.isSafeInteger(generation) || generation <= 0) throw new Error(`Cloud Storage gave no usable generation: ${String(value)}`)
    return generation
  }
  async load(uid: string): Promise<CloudSave> {
    const path = this.path(uid), bucket = await this.open()
    let revision: number
    try { revision = this.mark((await bucket.file(path).getMetadata())[0].generation) } catch (error) {
      if (code(error) === 404) return NO_SAVE
      throw error
    }
    // That exact generation, so what's read is always what the revision names. If it's gone, that's an error, never an
    // empty save: the device keeps its own and asks again.
    const [bytes] = await bucket.file(path, { generation: revision }).download()
    const { device, save } = JSON.parse((await unzip(bytes)).toString('utf8')) as Omit<CloudSave, 'revision'>
    return { revision, device, save }
  }
  async put(uid: string, { revision, device, save }: CloudSave): Promise<CloudSave | null> {
    const path = this.path(uid), file = (await this.open()).file(path)
    try {
      await file.save(await zip(JSON.stringify({ device, save })), { resumable: false, contentType: 'application/gzip', preconditionOpts: { ifGenerationMatch: revision } })
      return { revision: this.mark(file.metadata.generation), device, save }
    } catch (error) {
      if (code(error) === 412) return null
      throw error
    }
  }
}
