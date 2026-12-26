import { sha256 } from '../content.js'
import type { Library } from '../content.js'
import { readSaveFile, saveFile } from '../file.js'
import { compareSaves, SaveTrouble, type Rules, type Synced } from '../game.js'
import type { HeroineId, PieceId } from '../ids.js'
import type { PackPins, Piece } from '../pack.js'
import type { Player } from '../player.js'
import { battleAnswer, lineKey, readScene, skipTo, type Reading } from '../read.js'
import { Refusal, type Command } from '../rules.js'
import type { CloudSave, Save } from '../save.js'
import { askStory, type Played, type StoryState } from '../story.js'
import { viewBond } from '../bar.js'
import type { BattleReport, BondView } from '../battle.js'
import { eligibleRewards } from '../scene.js'
import type { Cloud } from './cloud.js'
import type { SaveCopy, Store } from './store.js'

/** `newer`: another device plays a newer version of the game, so this one waits for its update before it saves online. */
export type CloudState = 'off' | 'saving' | 'saved' | 'offline' | 'ask' | 'newer'
export interface View {
  /** The device has been read. Until then there's nothing to show but the title's picture. */
  ready: boolean
  save?: Save
  /** Set when the save can't be opened. The game stops here and says why. */
  trouble?: SaveTrouble
  cloud: CloudState
  /** Two devices differ: the player picks one, and the other is kept. */
  ask?: { here: Save; there: Save }
  /** One line for the player, such as another tab having moved on. */
  note?: string
}
export type Reply = { ok: true } | { ok: false; reason: string; code: string }

export interface Session {
  view(): View
  subscribe(listener: () => void): () => void
  open(): Promise<void>
  begin(player: Player): Reply
  send(command: Command): Reply
  rename(player: Player): void
  /** Where Continue goes. */
  remember(where: string): void
  /** Resolves once everything so far is on the device. Every step is written there as it happens. */
  settled(): Promise<void>
  /** Looks at the online save, and takes it, sends this one, or asks. For the title screen, and when the game comes back. */
  sync(): Promise<void>
  /** The player is putting the game away, so what's here goes online now. */
  leave(): Promise<void>
  choose(which: 'here' | 'there'): Promise<void>
  copies(): Promise<SaveCopy[]>
  /** Her bond, as a battle may see it. */
  bond(heroine: HeroineId): BondView
  /** The words on a save's card. This one's, or another's. */
  tell(save?: Save): string
  restore(copy: SaveCopy): Promise<void>
  /** This game as a file, and a file as this game. The one it replaces is kept. */
  toFile(): { name: string; text: string } | undefined
  fromFile(text: string): Promise<Reply>
  dismiss(): void
  close(): void

  /** Starts a scene on the version there is now, and keeps its words until it ends. */
  play(scene: PieceId, heroine?: HeroineId): Promise<Reply>
  /** The scene being played, with the words it started with. Null when none is, or its words can't be found. */
  running(): Promise<RunningScene | null>
  /** The words of a scene as it was played. `same` is false when only a newer version could be found. */
  played(played: Played): Promise<{ piece: Piece<'scene'>; same: boolean } | null>
}
export interface RunningScene {
  piece: Piece<'scene'>
  /** Read it as it stands now. */
  reading(): Reading | null
  next(): Reply
  /** On to the first line that hasn't been read, or the next thing that needs the player. `everything` passes unread lines too. */
  skip(everything?: boolean): Reply
  /** Whether the next line's been read before, so there's something to skip. */
  maySkip(): boolean
  back(): Reply
  answer(option: string): Reply
  fought(report: BattleReport): Reply
}

export interface SessionOptions {
  rules: Rules
  store: Store
  owner: string
  /** Who the game belonged to before anyone signed in. Its save becomes the account's. */
  guest?: string
  /** Names this device to the server, so a choice between two can say which is which. */
  device: string
  library: Library
  pins: PackPins
  cloud?: Cloud
  now?: () => number
  /** Tells this game's other tabs, and hears them. */
  channel?: Pick<BroadcastChannel, 'postMessage' | 'close'> & { onmessage: ((e: MessageEvent) => void) | null }
  newId?: () => string
  /** How long the game must be quiet before a change goes online, in ms. */
  quiet?: number
  /** In the middle of a scene it goes online at most this often, in ms. A scene that ends goes at once. */
  reading?: number
}

const ok: Reply = { ok: true }
/** The games' APIs read 1 MB of JSON. A save sheds its journal well before that. */
const HEAVY = 600_000
export const pieceHash = (piece: Piece): Promise<string> => sha256(new TextEncoder().encode(JSON.stringify(piece)))

export function createSession(o: SessionOptions): Session {
  const { rules, store, owner, library, cloud, channel } = o
  const now = o.now ?? Date.now
  const newId = o.newId ?? (() => crypto.randomUUID())
  let view: View = { ready: false, cloud: cloud ? 'saving' : 'off' }
  let synced: Synced | undefined
  /** What the device holds. A write names it, so another tab's save is never written over. */
  let written: Pick<Save, 'id' | 'seq'> | undefined
  let keep: SaveCopy['why'] | undefined
  let writing: Promise<void> | undefined
  let unsaved = false
  let syncing: Promise<void> | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let closed = false
  const listeners = new Set<() => void>()
  const words = new Map<string, Piece>()

  function show(change: Partial<View>) {
    view = { ...view, ...change }
    for (const l of [...listeners]) l()
  }
  const without = (...keys: ('ask' | 'note' | 'trouble')[]) => { const next = { ...view }; for (const k of keys) delete next[k]; view = next }

  function fail(error: unknown): Reply {
    if (error instanceof Refusal) return { ok: false, reason: error.message, code: error.code }
    throw error
  }

  /** The newest state goes to the device; whatever came between is in its journal. */
  function write(): Promise<void> {
    unsaved = true
    writing ??= (async () => {
      try {
        while (unsaved && view.save && !closed) {
          unsaved = false
          const save = view.save
          const why = keep
          keep = undefined
          try {
            await store.write(written, save, why && { keep: why })
            written = { id: save.id, seq: save.seq }
            channel?.postMessage(written)
          } catch (error) {
            if (error instanceof SaveTrouble && error.kind === 'stale') { await reload('This game moved on in another tab, so it was opened again from there.'); return }
            show({ note: "This device couldn't save just now. It will try again with your next step." })
            keep = why
            return
          }
        }
      } finally { writing = undefined }
      later()
    })()
    return writing
  }

  async function reload(note?: string) {
    const row = await store.load()
    unsaved = false
    synced = row?.synced
    written = row && { id: row.save.id, seq: row.save.seq }
    if (!row) { const { save: _, ...rest } = view; view = rest; show({ ready: true, ...(note && { note }) }); return }
    adopt(row.save, note)
  }

  /** Opens a stored save with today's rules, keeping the old one if they changed it. */
  function adopt(save: Save, note?: string) {
    without('trouble')
    try {
      const opened = rules.open(save)
      show({ ready: true, save: opened.save, ...(note && { note }) })
      if (opened.changed) { keep = 'update'; void write() }
    } catch (error) {
      if (!(error instanceof SaveTrouble)) throw error
      const { save: _, ...rest } = view
      view = rest
      show({ ready: true, trouble: error })
    }
  }

  function change(save: Save): Reply {
    without('note')
    show({ save: { ...save, device: o.device } })
    void write()
    return ok
  }

  /** Every line read is a change, and every send is a copy the bucket keeps. So a scene goes online now and then, and when it ends. */
  function later() {
    if (!cloud || closed) return
    const reading = !!storyOf()?.run
    if (reading && timer !== undefined) return
    clearTimeout(timer)
    timer = setTimeout(() => { timer = undefined; void sync('send') }, reading ? o.reading ?? 60_000 : o.quiet ?? 1500)
  }

  async function agree(save: Save, revision: number) {
    synced = { revision, id: save.id, seq: save.seq }
    await store.agree(synced)
  }

  async function take(there: Save, revision: number, why?: SaveCopy['why']) {
    await store.write(written, there, { synced: { revision, id: there.id, seq: there.seq }, ...(why && { keep: why }) })
    synced = { revision, id: there.id, seq: there.seq }
    written = { id: there.id, seq: there.seq }
    channel?.postMessage(written)
    adopt(there)
  }

  function sync(how: 'look' | 'send' = 'look'): Promise<void> {
    if (!cloud || closed || view.ask || view.trouble || !view.ready) return Promise.resolve()
    syncing ??= (async () => {
      // What's online was seen before, so there's no need to ask for it: the server refuses a send that has fallen behind.
      let direct = how === 'send'
      const put = (local: Save, revision: number) => {
        show({ cloud: 'saving' })
        return cloud.put({ revision, device: o.device, save: JSON.stringify(local).length > HEAVY ? rules.compact(local) : local })
      }
      try {
        for (let tries = 0; tries < 4 && !closed; tries++) {
          await writing
          const local = view.save
          if (direct && local && synced) {
            if (synced.id === local.id && synced.seq === local.seq) { show({ cloud: 'saved' }); return }
            const answer = await put(local, synced.revision)
            if (!answer) { direct = false; continue }
            await agree(local, answer.revision)
            if (view.save === local) { show({ cloud: 'saved' }); return }
            continue
          }
          const online: CloudSave = await cloud.get()
          if (view.save !== local) continue // It moved while we asked.
          const step = compareSaves(local, synced, online, o.device)
          if (step === 'same') { if (local) await agree(local, online.revision); show({ cloud: 'saved' }); return }
          if (step === 'ask') { show({ cloud: 'ask', ask: { here: local!, there: online.save! } }); return }
          if (step === 'take') { await take(online.save!, online.revision); show({ cloud: 'saved' }); return }
          const answer = await put(local!, online.revision)
          if (!answer) continue
          await agree(local!, answer.revision)
          if (view.save === local) { show({ cloud: 'saved' }); return }
        }
        later()
      } catch (error) {
        if (error instanceof SaveTrouble && error.kind === 'stale') await reload()
        else show({ cloud: error instanceof SaveTrouble && error.kind === 'newer' ? 'newer' : 'offline' })
      } finally { syncing = undefined }
    })()
    return syncing
  }

  const storyOf = (save = view.save) => save?.state.story as StoryState | undefined
  const send = (command: Command): Reply => {
    if (!view.save || view.ask) return { ok: false, reason: 'No game is open.', code: 'closed' }
    try { return change(rules.send(view.save, command, now())) } catch (error) { return fail(error) }
  }

  if (channel) channel.onmessage = ({ data }) => {
    const there = data as { id?: string; seq?: number } | null
    if (there && !unsaved && !writing && (there.id !== view.save?.id || there.seq !== view.save?.seq)) void reload()
  }

  async function wordsOf(run: Pick<Played, 'scene' | 'piece' | 'pack'>): Promise<{ piece: Piece<'scene'>; same: boolean } | null> {
    const kept = words.get(run.piece) ?? await store.piece(run.piece)
    if (kept?.kind === 'scene') { words.set(run.piece, kept); return { piece: kept as Piece<'scene'>, same: true } }
    // Another device started it. If the version is still published, its words come from there.
    const found = await library.find(run.scene, 'scene').catch(() => undefined)
    if (!found) return null
    for (const piece of await library.versions(run.scene)) {
      if (piece.kind === 'scene' && await pieceHash(piece) === run.piece) {
        await store.keepPiece(run.piece, piece)
        return { piece: piece as Piece<'scene'>, same: true }
      }
    }
    return { piece: found, same: false }
  }

  return {
    view: () => view,
    subscribe: (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    open: async () => {
      const brought = o.guest === undefined ? undefined : await store.bring(o.guest)
      await reload(brought === 'kept' ? 'The game you played before signing in is kept under Saves.' : undefined)
      await sync()
    },
    begin: (player) => {
      if (written) keep = 'new-game'
      without('trouble')
      return change(rules.begin({ owner, player, packs: o.pins, id: newId(), seed: Math.floor(Math.random() * 2 ** 31), at: now() }))
    },
    send,
    rename: (player) => { if (view.save) change(rules.rename(view.save, player, now())) },
    remember: (where) => {
      if (!view.save || view.save.where === where) return
      show({ save: { ...view.save, where, packs: o.pins, device: o.device } })
      void write()
    },
    settled: async () => { while (writing) await writing },
    sync: () => sync(),
    leave: async () => {
      while (writing) await writing
      clearTimeout(timer)
      timer = undefined
      await syncing
      await sync('send')
    },
    choose: async (which) => {
      const ask = view.ask
      if (!ask || !cloud) return
      const online = await cloud.get()
      if (!online.save) return
      without('ask')
      if (which === 'there') { await take(online.save, online.revision, 'other-device'); show({ cloud: 'saved' }); return }
      await store.keepCopy(online.save, 'other-device')
      // We've seen what's online and it isn't ours, so the next sync sends ours over it.
      synced = { revision: online.revision, id: online.save.id, seq: -1 }
      await store.agree(synced)
      show({ cloud: 'saving' })
      await sync()
    },
    bond: (heroine) => (view.save ? rules.bond(view.save, heroine) : viewBond(heroine, { tier: null, bar: 0 })),
    copies: () => store.copies(),
    tell: (save = view.save) => { try { return save ? rules.tell(save) : '' } catch { return '' } },
    restore: async (copy) => { keep = 'new-game'; adopt(copy.save); await write() },
    toFile: () => view.save && saveFile(view.save),
    fromFile: async (text) => {
      let save: Save
      try { save = rules.open(readSaveFile(text, rules.game, owner)).save } catch (error) {
        if (error instanceof SaveTrouble) return { ok: false, reason: error.message, code: error.kind }
        throw error
      }
      without('ask', 'trouble')
      keep = written && 'file'
      const said = change(save)
      while (writing) await writing
      return said
    },
    dismiss: () => { without('note'); show({}) },
    close: () => { closed = true; clearTimeout(timer); channel?.close(); listeners.clear() },

    play: async (scene, heroine) => {
      const piece = await library.find(scene, 'scene')
      if (!piece) return { ok: false, reason: "This scene isn't written yet.", code: 'missing' }
      const hash = await pieceHash(piece)
      const pack = library.layers.find((l) => l.source === piece.source)!.ref
      words.set(hash, piece)
      await store.keepPiece(hash, piece)
      return send({ type: 'story/start', scene, ...((heroine ?? piece.heroine) && { heroine: heroine ?? piece.heroine }), source: piece.source, pack, piece: hash } as Command)
    },
    running: async () => {
      const run = storyOf()?.run
      if (!run) return null
      let found = await wordsOf(run)
      if (found && !found.same) {
        // Its words are gone everywhere. It starts again on the version there is; nothing earned is in an open scene.
        send({ type: 'story/leave' })
        const hash = await pieceHash(found.piece)
        await store.keepPiece(hash, found.piece)
        send({ type: 'story/start', scene: run.scene, ...(run.heroine && { heroine: run.heroine }), source: found.piece.source,
          pack: library.layers.find((l) => l.source === found!.piece.source)!.ref, piece: hash } as Command)
        show({ note: 'This scene was rewritten, so it starts again from the top.' })
        found = { piece: found.piece, same: true }
      }
      if (!found) return null
      const { piece } = found
      // Every line of this scene that's been on screen before: in the times it was played, and the time it was put down.
      const read = new Set<string>(), before = storyOf(), earlier = [...(before?.played.filter((p) => p.scene === piece.id) ?? []).map((p) => ({ ...p, most: Infinity })), ...(before?.left?.[piece.id] ? [{ ...before.left[piece.id]!, scene: piece.id, asked: {} as Record<string, string> }] : [])]
      for (const time of earlier) {
        const kept = await wordsOf(time).catch(() => null)
        if (kept?.same) readScene(kept.piece.data, time.answers, time.heroine, (q) => time.asked[q]).beats.forEach((beat, i) => { const line = lineKey(beat); if (line !== undefined && i <= time.most) read.add(line) })
      }
      const now_ = () => { const r = storyOf()?.run; return r && r.scene === piece.id ? r : undefined }
      const reading = () => { const r = now_(); return r ? readScene(piece.data, r.answers, r.heroine, askStory(storyOf(), r.heroine)) : null }
      /** Apply portrayal eligibility to rewards from an opened scene. */
      const gives = ({ earned }: Reading, heroine?: HeroineId) => (heroine && library.restrictsCourtship(heroine) ? eligibleRewards(earned) : earned)
      const gone: Reply = { ok: false, reason: 'This scene has ended.', code: 'closed' }
      const move = (to: (r: Reading, at: number) => number): Reply => {
        const r = reading(), run = now_()
        if (!r || !run) return gone
        const beat = r.beats[run.at]
        if (beat && ((beat.kind === 'choice' && !beat.picked) || (beat.kind === 'battle' && !beat.outcome))) return { ok: false, reason: 'She is waiting for your answer.', code: 'waiting' }
        const at = to(r, run.at)
        if (at < r.beats.length) return send({ type: 'story/go', at } as Command)
        return r.whole ? send({ type: 'story/finish', earned: gives(r, run.heroine), asked: r.asked, ...(r.note && { note: r.note }) } as Command) : gone
      }
      /** What's been read, with everything up to the furthest this time. */
      const known = (r: Reading) => { const { at = 0, most = at } = now_() ?? {}; return new Set([...read, ...r.beats.slice(0, most + 1).flatMap((beat) => lineKey(beat) ?? [])]) }
      const give = (choice: string, option: string): Reply => {
        const run = now_()!
        const after = readScene(piece.data, { ...run.answers, [choice]: option }, run.heroine, askStory(storyOf(), run.heroine))
        const last = run.at + 1 >= after.beats.length
        const said = send({ type: 'story/answer', choice, option, at: last ? run.at : run.at + 1 } as Command)
        // Nothing follows this answer, so it ends the scene.
        return said.ok && last && after.whole ? send({ type: 'story/finish', earned: gives(after, run.heroine), asked: after.asked, ...(after.note && { note: after.note }) } as Command) : said
      }
      return {
        piece, reading,
        next: () => move((_, at) => at + 1),
        skip: (everything = false) => move((r, at) => { const to = skipTo(r, at, everything ? undefined : known(r)); return to === at ? at + 1 : to }),
        maySkip: () => { const r = reading(), run = now_(), next = r && run && r.beats[run.at + 1], line = next && lineKey(next); return !!r && !!line && known(r).has(line) },
        back: () => { const run = now_(); return run && run.at > 0 ? send({ type: 'story/go', at: run.at - 1 } as Command) : gone },
        answer: (option) => {
          const run = now_(), beat = run && reading()?.beats[run.at]
          if (beat?.kind !== 'choice' || beat.picked || !beat.options.some((x) => x.id === option)) return { ok: false, reason: 'That is not one of the answers.', code: 'answer' }
          return give(beat.id, option)
        },
        fought: (report) => {
          const run = now_(), beat = run && reading()?.beats[run.at]
          if (beat?.kind !== 'battle' || beat.outcome || beat.encounter !== report.encounter) return gone
          return give(battleAnswer(beat.encounter), report.won ? 'won' : 'lost')
        },
      }
    },
    played: (row) => wordsOf(row),
  }
}
