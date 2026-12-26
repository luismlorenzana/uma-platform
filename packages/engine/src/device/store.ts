import { Dexie, type Table } from 'dexie'
import type { Game } from '../ids.js'
import type { Piece } from '../pack.js'
import type { Save } from '../save.js'
import { SaveTrouble, type Synced } from '../game.js'

interface SaveRow { owner: string; save: Save; synced?: Synced }
/** A save that was put aside: by a new game, an update, a choice between two devices, a file, or signing in. */
export interface SaveCopy { id: string; owner: string; why: 'new-game' | 'update' | 'other-device' | 'file' | 'signed-in'; at: number; save: Save }
interface PieceRow { hash: string; piece: Piece }
interface NoteRow { key: string; value: unknown }

/** Whose game it is while nobody has signed in. It stays on the device, and becomes the account's when somebody does. */
export const GUEST = 'guest'

/** What a game's own storage on this device is called: its database, its file cache and its channel between tabs. */
export const databaseName = (game: Game): string => `uma-${game}-v1`

export class GameDatabase extends Dexie {
  declare saves: Table<SaveRow, string>
  declare copies: Table<SaveCopy, string>
  declare pieces: Table<PieceRow, string>
  /** This device's own things: its id, how fast lines appear. Never part of a save. */
  declare notes: Table<NoteRow, string>
  constructor(game: Game, name = databaseName(game)) {
    super(name)
    this.version(1).stores({ saves: 'owner', copies: 'id, owner', pieces: 'hash', notes: 'key' })
  }
}

/** How long a device has to open its database before the game says it can't. */
export const OPEN_WITHIN = 8000
/**
 * Opens the database. A browser can freeze a page for its back button, and one that's frozen while it's still making the database keeps
 * every later page waiting on it for good. A frozen page is thrown away when something is said on a channel it listens to, so each page
 * listens while it opens, and says so before it does.
 */
export async function openDatabase(db: GameDatabase, within = OPEN_WITHIN): Promise<void> {
  const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(`${db.name}:opening`)
  let late: ReturnType<typeof setTimeout> | undefined
  if (channel) { channel.onmessage = () => {}; channel.postMessage('opening') }
  try {
    await Promise.race([db.open(), new Promise<never>((_, no) => { late = setTimeout(() => no(new Error(`${db.name} didn’t open in ${within / 1000} seconds`)), within) })])
  } finally { clearTimeout(late); channel?.close() }
}

export interface Store {
  load(): Promise<{ save: Save; synced?: Synced } | undefined>
  /** Writes only over the save it was made from. Another tab's newer one wins, and this throws `stale`. */
  write(from: Pick<Save, 'id' | 'seq'> | undefined, save: Save, options?: { synced?: Synced; keep?: SaveCopy['why'] }): Promise<void>
  agree(synced: Synced): Promise<void>
  /**
   * What was played before signing in becomes this account's. When the account already has a game on this device, that one
   * stays, and the other is put aside. Says which of the two happened, if either.
   */
  bring(guest: string): Promise<'moved' | 'kept' | undefined>
  copies(): Promise<SaveCopy[]>
  keepCopy(save: Save, why: SaveCopy['why']): Promise<void>
  /** The words of a scene being played or already played, by hash. */
  piece(hash: string): Promise<Piece | undefined>
  keepPiece(hash: string, piece: Piece): Promise<void>
}

/** Copies kept per owner. The oldest go first. */
export const COPY_LIMIT = 10

export function openStore(db: GameDatabase, owner: string, now: () => number = Date.now): Store {
  const copyOf = (save: Save, why: SaveCopy['why']): SaveCopy => ({ id: `${save.id}:${save.seq}`, owner, why, at: now(), save })
  async function keep(copy: SaveCopy) {
    await db.copies.put(copy)
    const all = (await db.copies.where('owner').equals(owner).toArray()).sort((a, b) => b.at - a.at)
    await db.copies.bulkDelete(all.slice(COPY_LIMIT).map((c) => c.id))
  }
  return {
    load: async () => {
      const row = await db.saves.get(owner)
      return row && { save: row.save, ...(row.synced && { synced: row.synced }) }
    },
    write: (from, save, { synced, keep: why } = {}) => db.transaction('rw', db.saves, db.copies, async () => {
      const row = await db.saves.get(owner)
      if (row ? row.save.id !== from?.id || row.save.seq !== from.seq : !!from) throw new SaveTrouble('This game moved on somewhere else.', 'stale')
      if (row && why) await keep(copyOf(row.save, why))
      const agreed = synced ?? row?.synced
      await db.saves.put({ owner, save, ...(agreed && { synced: agreed }) })
    }),
    agree: (synced) => db.transaction('rw', db.saves, async () => {
      const row = await db.saves.get(owner)
      if (row) await db.saves.put({ ...row, synced })
    }),
    bring: (guest) => db.transaction('rw', db.saves, db.copies, async () => {
      if (guest === owner) return undefined
      const theirs = await db.saves.get(guest)
      for (const c of await db.copies.where('owner').equals(guest).toArray()) await db.copies.put({ ...c, owner, save: { ...c.save, owner } })
      if (!theirs) return undefined
      const save = { ...theirs.save, owner }, mine = await db.saves.get(owner)
      if (mine) await keep(copyOf(save, 'signed-in'))
      else await db.saves.put({ owner, save })
      await db.saves.delete(guest)
      return mine ? 'kept' : 'moved'
    }),
    copies: async () => (await db.copies.where('owner').equals(owner).toArray()).sort((a, b) => b.at - a.at),
    keepCopy: (save, why) => db.transaction('rw', db.copies, () => keep(copyOf(save, why))),
    piece: async (hash) => (await db.pieces.get(hash))?.piece,
    keepPiece: async (hash, piece) => { await db.pieces.put({ hash, piece }) },
  }
}

/** A name for this device, made once. The server keeps it beside the save, never anything about the phone. */
export const deviceId = (db: GameDatabase): Promise<string> => db.transaction('rw', db.notes, async () => {
  const row = await db.notes.get('device')
  if (typeof row?.value === 'string') return row.value
  const value = crypto.randomUUID()
  await db.notes.put({ key: 'device', value })
  return value
})
