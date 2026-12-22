// The new edition's saves, the same in all three games (P261): one document per account, written only over the revision it
// was made from. A family of its own: the live games' collections and files are never named here.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

export interface CloudSave { revision: number; device: string; save: Record<string, unknown> | null }
export const EMPTY: CloudSave = { revision: 0, device: '', save: null }

export interface NextSaves {
  load(uid: string): Promise<CloudSave>
  /** The new revision, or null when `next.revision` isn't the stored one. */
  put(uid: string, next: CloudSave): Promise<CloudSave | null>
}

const GAMES = ['farm', 'quest', 'cyberpunk'] as const
export type NextGame = (typeof GAMES)[number]
/** The APIs read at most 1 MB of JSON; the engine folds a save's journal well before that. */
export const SAVE_LIMIT = 960 * 1024

const whole = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** The outside of a save. Its inside belongs to the game's rules, which check it when it opens. Null when refused. */
export function readUpload(body: unknown, uid: string, game: NextGame): CloudSave | null {
  if (!plain(body) || !whole(body.revision) || body.revision >= Number.MAX_SAFE_INTEGER || typeof body.device !== 'string' || !/^[\w-]{1,64}$/.test(body.device)) return null
  const { save } = body
  if (!plain(save) || save.schema !== 1 || save.game !== game || save.family !== `${game}-next` || save.owner !== uid ||
    typeof save.id !== 'string' || !/^[\w-]{8,64}$/.test(save.id) || !whole(save.seq) || !plain(save.state) || !plain(save.checkpoint) || !Array.isArray(save.journal) ||
    Buffer.byteLength(JSON.stringify(save)) > SAVE_LIMIT) return null
  return { revision: body.revision, device: body.device, save }
}

/** One JSON file, for local development. Writes wait their turn. */
export class LocalNextSaves implements NextSaves {
  private turn: Promise<unknown> = Promise.resolve()
  constructor(private readonly file: string) {}

  private async rows(): Promise<Record<string, CloudSave>> {
    try { return JSON.parse(await readFile(this.file, 'utf8')) as Record<string, CloudSave> } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}
      throw error
    }
  }
  private wait<T>(work: () => Promise<T>): Promise<T> {
    const run = this.turn.then(work)
    this.turn = run.catch(() => undefined)
    return run
  }
  load(uid: string): Promise<CloudSave> {
    return this.wait(async () => { const rows = await this.rows(); return Object.hasOwn(rows, uid) ? rows[uid]! : EMPTY })
  }
  put(uid: string, next: CloudSave): Promise<CloudSave | null> {
    return this.wait(async () => {
      const rows = await this.rows()
      if ((Object.hasOwn(rows, uid) ? rows[uid]! : EMPTY).revision !== next.revision) return null
      const stored = { ...next, revision: next.revision + 1 }
      await mkdir(dirname(this.file), { recursive: true })
      await writeFile(`${this.file}.tmp`, JSON.stringify({ ...rows, [uid]: stored }))
      await rename(`${this.file}.tmp`, this.file)
      return stored
    })
  }
}

interface Doc { revision: number; device: string; id: string; save: Uint8Array }
interface Ref { get(): Promise<{ data(): unknown }> }
interface Transaction { get(ref: Ref): Promise<{ data(): unknown }>; set(ref: Ref, data: unknown): unknown }
/** The part of Firestore this uses, so tests can stand in for it. */
export interface Documents { collection(name: string): { doc(id: string): Ref }; runTransaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> }

/**
 * `nextSaves/{uid}`, checked and written in one transaction. The save is gzipped JSON: Firestore refuses a list inside a
 * list and anything over 1 MB. A playthrough that another one replaces is kept once in `nextSaveCopies/{uid}-{its id}`.
 */
export class FirestoreNextSaves implements NextSaves {
  constructor(private readonly open: () => Promise<Documents> | Documents) {}

  private read(data: unknown): CloudSave {
    const row = data as Doc | undefined
    return row ? { revision: row.revision, device: row.device, save: JSON.parse(gunzipSync(row.save).toString('utf8')) as Record<string, unknown> } : EMPTY
  }
  async load(uid: string): Promise<CloudSave> {
    return this.read((await (await this.open()).collection('nextSaves').doc(uid).get()).data())
  }
  async put(uid: string, next: CloudSave): Promise<CloudSave | null> {
    const db = await this.open()
    const ref = db.collection('nextSaves').doc(uid)
    return db.runTransaction(async (tx) => {
      const now = (await tx.get(ref)).data() as Doc | undefined
      if ((now?.revision ?? 0) !== next.revision) return null
      const id = String(next.save!.id)
      if (now && now.id !== id) tx.set(db.collection('nextSaveCopies').doc(`${uid}-${now.id}`), now)
      const doc: Doc = { revision: next.revision + 1, device: next.device, id, save: gzipSync(JSON.stringify(next.save)) }
      tx.set(ref, doc)
      return { ...next, revision: doc.revision }
    })
  }
}
