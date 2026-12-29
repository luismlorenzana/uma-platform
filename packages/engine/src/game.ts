import { viewBond } from './bar.js'
import type { BondView } from './battle.js'
import { isGame, type Game, type HeroineId } from './ids.js'
import type { PackPins } from './pack.js'
import { parsePlayer, type Player } from './player.js'
import { Refusal, type Command, type GameEvent, type Module, type World } from './rules.js'
import { saveFamily, type CloudSave, type Entry, type Save, type State } from './save.js'

/** The rolls a rule makes: the same seed always gives the same ones. */
export function randomFrom(seed: string | number): () => number {
  let h = 1779033703
  for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19) }
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export class SaveTrouble extends Error {
  constructor(message: string, readonly kind: 'newer' | 'damaged' | 'elsewhere' | 'stale') {
    super(message)
    this.name = 'SaveTrouble'
  }
}

/** One format of a save to the next. It only knows those two. */
export type FormatStep = (row: Record<string, unknown>) => Record<string, unknown>
/** `FORMATS[0]` takes a save from format 1 to 2, and so on. Add a step here when `Save` itself changes, never when a slice does. */
const FORMATS: readonly FormatStep[] = []

/** A stored save in today's format, one step at a time. */
export function inFormat(row: Record<string, unknown>, steps: readonly FormatStep[] = FORMATS): Record<string, unknown> {
  const from = row.schema
  if (typeof from !== 'number' || !Number.isSafeInteger(from) || from < 1) throw new SaveTrouble("This save can't be read.", 'damaged')
  if (from > steps.length + 1) throw new SaveTrouble(NEWER, 'newer')
  return steps.slice(from - 1).reduce((now, step, i) => ({ ...step(now), schema: from + i + 1 }), row)
}
const NEWER = 'This save was made by a newer version of the game. Update to open it.'

/** Entries kept before the oldest are folded into the checkpoint. */
export const JOURNAL_LIMIT = 200

export interface Rules {
  game: Game
  modules: readonly Module[]
  begin(input: { owner: string; player: Player; packs: PackPins; id: string; seed: number; at: number }): Save
  /** The save after a command. Throws a {@link Refusal} and changes nothing when it can't apply. */
  send(save: Save, command: Command, at: number): Save
  /** The save as this build's rules read it. `changed` means it was upgraded: keep the old one first. */
  open(save: Save): { save: Save; changed: boolean }
  rename(save: Save, player: Player, at: number): Save
  /** The same save with its journal folded away, when it's grown too big to send. */
  compact(save: Save): Save
  /** The state its journal gives, from its checkpoint. Always the same as `save.state`. */
  replay(save: Save): State
  /** The words on a save's card. */
  tell(save: Save): string
  /** Her bond in this save, as a battle may see it. */
  bond(save: Save, heroine: HeroineId): BondView
}

export function createRules(game: Game, list: readonly Module<any, any>[]): Rules { // eslint-disable-line @typescript-eslint/no-explicit-any -- each module types its own state and commands
  const modules = list as readonly Module[]
  const byId = new Map(modules.map((m) => [m.id, m]))
  if (byId.size !== modules.length) throw new Error('Two modules have the same id')
  const keeper = modules.find((m) => m.bond)
  const bondIn = (state: State, heroine: HeroineId): BondView => {
    const kept = keeper && state[keeper.id]
    return kept === undefined ? viewBond(heroine, { tier: null, bar: 0 }) : keeper!.bond!(kept, heroine)
  }
  const versions = () => Object.fromEntries(modules.map((m) => [m.id, m.version]))

  const worldOf = (save: Pick<Save, 'player' | 'seed'>, at: number, seq: number, state: () => State): World => ({
    game, player: save.player, at, seq,
    random: (label = '') => randomFrom(`${save.seed}:${seq}:${label}`),
    read: <T,>(id: string) => state()[id] as T | undefined,
    bond: (heroine) => bondIn(state(), heroine),
  })

  /** One command and everything it sets off, on a state that is never touched. */
  function step(save: Pick<Save, 'player' | 'seed'>, before: State, entry: Entry): State {
    const id = entry.command.type.split('/')[0]!
    const module = byId.get(id)
    if (!module) throw new Refusal('This game has no such thing to do.', 'unknown')
    let state = before
    const world = worldOf(save, entry.at, entry.seq, () => state)
    const { state: next, events = [] } = module.apply(state[id], entry.command, world)
    state = { ...state, [id]: next }
    for (const event of events as GameEvent[]) {
      for (const other of modules) if (other !== module && other.hear) state = { ...state, [other.id]: other.hear(state[other.id], event, world) }
    }
    return state
  }

  const play = (save: Save, state: State, journal: readonly Entry[]) => journal.reduce((s, entry) => step(save, s, entry), state)

  function fresh(save: Pick<Save, 'player' | 'seed'>, at: number, seq: number, state: State, only: readonly Module[]): State {
    let now = state
    for (const m of only) now = { ...now, [m.id]: m.start(worldOf(save, at, seq, () => now)) }
    return now
  }

  return {
    game, modules,
    begin({ owner, player, packs, id, seed, at }) {
      player = { name: player.name }
      const state = fresh({ player, seed }, at, 0, {}, modules)
      return { schema: 1, game, family: saveFamily(game), owner, id, seed, player, packs, rules: versions(), checkpoint: { seq: 0, state }, journal: [], seq: 0, state, savedAt: at }
    },
    send(save, command, at) {
      const seq = save.seq + 1
      const state = step(save, save.state, { seq, at, command })
      const last = save.journal.at(-1)
      const module = byId.get(command.type.split('/')[0]!)
      const joined = last && last.command.type.split('/')[0] === module?.id ? module?.squash?.(last.command, command) : null
      let journal = joined ? [...save.journal.slice(0, -1), { seq, at, command: joined }] : [...save.journal, { seq, at, command }]
      let { checkpoint } = save
      if (journal.length > JOURNAL_LIMIT) {
        const folded = journal.slice(0, JOURNAL_LIMIT / 2)
        checkpoint = { seq: folded.at(-1)!.seq, state: play(save, checkpoint.state, folded) }
        journal = journal.slice(JOURNAL_LIMIT / 2)
      }
      return { ...save, checkpoint, journal, seq, state, savedAt: at }
    },
    open(stored) {
      const current = inFormat(stored as unknown as Record<string, unknown>) as unknown as Save
      // Older profiles carried extra choices. Preserve the save and its journal, writing only the name next time.
      const save = Object.keys(current.player).length === 1 ? current : { ...current, player: { name: current.player.name } }
      const moved = save !== stored
      const newer = modules.some((m) => (save.rules[m.id] ?? 0) > m.version)
      if (newer) throw new SaveTrouble(NEWER, 'newer')
      const missing = modules.filter((m) => save.rules[m.id] === undefined)
      const older = modules.filter((m) => save.rules[m.id] !== undefined && save.rules[m.id]! < m.version)
      if (!missing.length && !older.length) return { save, changed: moved }
      let state = save.state
      for (const m of older) {
        if (!m.upgrade) throw new SaveTrouble(`"${m.id}" changed without saying how old saves follow.`, 'damaged')
        let slice = state[m.id]
        try { for (let from = save.rules[m.id]!; from < m.version; from++) slice = m.upgrade(slice, from) } catch (error) {
          console.error(`Upgrading "${m.id}":`, error)
          throw new SaveTrouble("This save couldn't be brought up to date. It's still here, just as it was.", 'damaged')
        }
        state = { ...state, [m.id]: slice }
      }
      state = fresh(save, save.savedAt, save.seq, state, missing)
      // Old commands belong to old rules, so the journal starts again from here.
      return { save: { ...save, rules: { ...save.rules, ...versions() }, checkpoint: { seq: save.seq, state }, journal: [], state }, changed: true }
    },
    rename: (save, player, at) => ({ ...save, player: { name: player.name }, seq: save.seq + 1, checkpoint: { seq: save.seq + 1, state: save.state }, journal: [], savedAt: at }),
    compact: (save) => ({ ...save, checkpoint: { seq: save.seq, state: save.state }, journal: [] }),
    replay: (save) => play(save, save.checkpoint.state, save.journal),
    bond: (save, heroine) => bondIn(save.state, heroine),
    tell: (save) => modules.map((m) => m.tell?.(save.state[m.id])).filter(Boolean).join(' · '),
  }
}

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const hex = /^[a-f0-9]{64}$/
const whole = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0

/** Checks a save's outside. Its inside belongs to the modules. The server and every device use this same check. */
export function parseSave(value: unknown, game: Game, owner: string): Save {
  if (!plain(value)) throw new SaveTrouble("This save can't be read.", 'damaged')
  const row = inFormat(value) as Partial<Save>
  if (!isGame(row.game)) throw new SaveTrouble("This save can't be read.", 'damaged')
  if (row.game !== game || row.family !== saveFamily(game) || row.owner !== owner) throw new SaveTrouble('This save belongs to another account or another game.', 'elsewhere')
  const pins = row.packs as Partial<PackPins> | undefined
  const refs = [pins?.standIn, ...(pins?.authored ? [pins.authored] : [])]
  const entry = (e: Entry, i: number, all: readonly Entry[]) => plain(e) && whole(e.seq) && whole(e.at) && plain(e.command) && typeof (e.command as unknown as Command).type === 'string' &&
    e.seq > (i ? all[i - 1]!.seq : row.checkpoint!.seq)
  if (typeof row.id !== 'string' || !/^[\w-]{8,64}$/.test(row.id) || !whole(row.seed) || !whole(row.seq) || !whole(row.savedAt) || !parsePlayer(row.player) ||
    refs.some((r) => typeof r?.release !== 'string' || !hex.test(r.sha256 ?? '')) || !plain(row.rules) || !Object.values(row.rules).every(whole) ||
    !plain(row.checkpoint) || !whole(row.checkpoint.seq) || !plain(row.checkpoint.state) || !plain(row.state) ||
    !Array.isArray(row.journal) || !row.journal.every(entry) || (row.journal.at(-1)?.seq ?? row.checkpoint.seq) !== row.seq ||
    (row.device !== undefined && (typeof row.device !== 'string' || row.device.length > 64)) ||
    (row.where !== undefined && (typeof row.where !== 'string' || row.where.length > 300))) throw new SaveTrouble("This save can't be read.", 'damaged')
  return { ...row, player: parsePlayer(row.player)! } as Save
}

export function parseCloudSave(value: unknown, game: Game, owner: string): CloudSave {
  const row = value as Partial<CloudSave> | null
  if (!plain(row) || !whole(row.revision) || (row.revision === 0) !== (row.save === null)) throw new SaveTrouble("The online save can't be read.", 'damaged')
  return { revision: row.revision, device: typeof row.device === 'string' ? row.device.slice(0, 64) : '', save: row.save === null ? null : parseSave(row.save, game, owner) }
}

/** What this device last agreed with the server. */
export interface Synced { revision: number; id: string; seq: number }

export type SyncStep = 'same' | 'send' | 'take' | 'ask'

/**
 * What to do with two copies. Only one side moved: the newer one wins, quietly. Both moved: the player is asked, and
 * whichever they don't pick is kept.
 */
export function compareSaves(local: Save | undefined, synced: Synced | undefined, cloud: CloudSave, device?: string): SyncStep {
  if (!cloud.save) return local ? 'send' : 'same'
  if (!local) return 'take'
  if (cloud.save.id === local.id && cloud.save.seq === local.seq && JSON.stringify(cloud.save.state) === JSON.stringify(local.state)) return 'same'
  // Our own earlier save, whose answer never reached us.
  if (device && cloud.device === device && cloud.save.id === local.id && cloud.save.seq < local.seq) return 'send'
  const localMoved = !synced || synced.id !== local.id || synced.seq !== local.seq
  const cloudMoved = !synced || synced.revision !== cloud.revision
  if (!cloudMoved) return localMoved ? 'send' : 'same'
  return localMoved ? 'ask' : 'take'
}
