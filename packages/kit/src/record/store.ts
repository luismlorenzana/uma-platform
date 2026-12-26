// The record the three games share, as one game keeps it: on the device, and with the Platform's API once somebody's signed in. What a
// game reports comes from its save, and a side only ever fills up (uma-engine's `record.ts`), so there's no queue to lose. A phone that
// was offline sends where it stands when it's back, and that says everything.
import { fillSides, joinRecords, readRecord, SIDES, unlitRecord, type Game, type SharedRecord, type SideReport } from '@luismlorenzana/uma-engine'

export const RECORD_URL = 'https://uma-platform.web.app/api/prism'
export interface RecordOptions {
  game: Game
  /** Whose it is. Each account on this device has its own. */
  owner: string
  /** The sign-in's headers. Empty when nobody's signed in, and then nothing's asked. */
  headers?: () => Promise<Record<string, string>>
  url?: string
  fetch?: typeof globalThis.fetch
  storage?: Pick<Storage, 'getItem' | 'setItem'> | undefined
  /** How long it waits for more before it sends, in milliseconds. */
  quiet?: number
}
/** `device`: only what this device knows. `shared`: the other two games' sides are in it too. */
export type RecordFrom = 'device' | 'shared'
export interface RecordView { record: SharedRecord; from: RecordFrom }
interface Kept { record: SharedRecord; sent: Required<SideReport> }

const own = () => { try { return globalThis.localStorage } catch { return undefined } }

export class RecordStore {
  private kept: Kept
  private view: RecordView
  private readonly heard = new Set<() => void>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private asking: Promise<void> | undefined
  private closed = false
  constructor(private readonly o: RecordOptions) {
    this.kept = this.read()
    this.view = { record: this.kept.record, from: 'device' }
  }
  private get key() { return `uma-${this.o.game}-record:${this.o.owner}` }
  private get storage() { return 'storage' in this.o ? this.o.storage : own() }
  private read(): Kept {
    try {
      const was = JSON.parse(this.storage?.getItem(this.key) ?? 'null') as Partial<Kept> | null
      return { record: readRecord(was?.record), sent: { heart: Number(was?.sent?.heart) || 0, deed: Number(was?.sent?.deed) || 0 } }
    } catch { return { record: unlitRecord(), sent: { heart: 0, deed: 0 } } }
  }
  private keep(next: Kept, from: RecordFrom) {
    const same = next.record === this.kept.record && from === this.view.from
    this.kept = next
    try { this.storage?.setItem(this.key, JSON.stringify(next)) } catch { /* A private window: the API still has it. */ }
    if (!same) { this.view = { record: next.record, from }; for (const tell of this.heard) tell() }
  }

  readonly subscribe = (tell: () => void) => { this.heard.add(tell); return () => { this.heard.delete(tell) } }
  readonly look = (): RecordView => this.view

  /** Where this game's two sides stand in the save that's open. */
  report(said: SideReport): void {
    const record = fillSides(this.kept.record, this.o.game, said, new Date().toISOString())
    if (record === this.kept.record) return
    this.keep({ ...this.kept, record }, this.view.from)
    clearTimeout(this.timer)
    this.timer = setTimeout(() => { void this.sync() }, this.o.quiet ?? 1500)
  }

  /** Sends what's new, and hears what the other games have lit. Offline or signed out it changes nothing, and the next one says it all. */
  sync(): Promise<void> {
    this.asking ??= this.ask().catch(() => undefined).finally(() => { this.asking = undefined })
    return this.asking
  }
  /** Whether this device knows more of this game's two sides than the API does. */
  private get news() { const mine = this.kept.record.sides[this.o.game]; return SIDES.some((side) => mine[side].progress > this.kept.sent[side]) }
  private async ask(): Promise<void> {
    const headers = await this.o.headers?.()
    if (!headers || !Object.keys(headers).length || this.closed) return
    const { game, url = RECORD_URL } = this.o, mine = this.kept.record.sides[game], said = this.news ? { heart: mine.heart.progress, deed: mine.deed.progress } : undefined
    const get = this.o.fetch ?? ((...a: Parameters<typeof fetch>) => globalThis.fetch(...a))
    const reply = await (said ? get(`${url}/${game}`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(said) }) : get(url, { headers }))
    if (!reply.ok || this.closed) return
    const theirs = readRecord(await reply.json()), has = theirs.sides[game]
    // What it has now is what's been sent, so a side it never got, or lost, goes again.
    this.keep({ record: joinRecords(this.kept.record, theirs), sent: { heart: Math.max(has.heart.progress, said?.heart ?? 0), deed: Math.max(has.deed.progress, said?.deed ?? 0) } }, 'shared')
    if (this.news) await this.ask()
  }
  /** Stops it asking and sending, when the account changes. What it was told is kept, and `open` starts it again. */
  close(): void { this.closed = true; clearTimeout(this.timer) }
  open(): void { this.closed = false }
}
