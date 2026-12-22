// The art queue: every slot a game needs, minus the pictures that exist. For the people who draw the real thing.
import { isFriend, suitsFriend } from './friends.js'
import { ART_KINDS, type ArtSlot, type Game, type Mood } from './ids.js'
import { needs, slotKind, type Artist, type Roster } from './slots.js'

/** A resolver's key as a slot again, or null for something that isn't one. A look may hold a slash (`date-1/night`). */
function slotOf(k: string): ArtSlot | null {
  const [kind, subject, ...rest] = k.split('/'), mood = rest.pop(), look = rest.join('/')
  if (!(ART_KINDS as readonly string[]).includes(kind ?? '') || !subject || mood === undefined || !look) return null
  return { kind: kind as ArtSlot['kind'], subject, ...(look === '-' ? {} : { look }), ...(mood === '-' ? {} : { mood: mood as Mood }) }
}
const key = (s: ArtSlot): string => [s.kind, s.subject, s.look ?? '-', s.mood ?? '-'].join('/')
export interface QueueRow { readonly key: string; readonly slot: ArtSlot; readonly artist: Artist; readonly width: number; readonly height: number; /** How often a player met this stand-in, when the engine counted. */ readonly seen: number }
/**
 * What is still a stand-in. `have` is the authored layer's keys (an art index's `files`), `seen` the engine's `wanted()`.
 * Most-met first, then in the order the game needs them.
 */
export function artQueue(game: Game, roster: Roster, have: Iterable<string> = [], seen: readonly { key: string; count: number }[] = []): { rows: QueueRow[]; done: number; total: number } {
  const done = new Set(have), counts = new Map(seen.map((s) => [s.key, s.count])), rows: QueueRow[] = []
  let total = 0, made = 0
  for (const n of needs(game, roster)) {
    const k = key(n.slot); total++
    if (done.has(k) || (n.slot.mood === 'neutral' && done.has(k.replace(/neutral$/, '-')))) { made++; continue }
    rows.push({ key: k, slot: n.slot, artist: n.artist, width: n.frame.width, height: n.frame.height, seen: counts.get(k) ?? 0 })
  }
  // What players met that the list didn't foresee is wanted most of all.
  const listed = new Set(rows.map((r) => r.key))
  for (const [k, count] of counts) { const slot = done.has(k) || listed.has(k) ? null : slotOf(k), friend = !!slot && (isFriend(slot.subject) || (roster.friendsOnly ?? []).includes(slot.subject)); if (slot && (!friend || suitsFriend(slot))) { const s = slotKind(slot.kind); rows.push({ key: k, slot, artist: s.artist, width: s.frame.width, height: s.frame.height, seen: count }); total++ } }
  return { rows: rows.sort((a, b) => b.seen - a.seen), done: made, total }
}
/** The queue as a page: what each artist still has to make, by kind, and the first few of each. */
export function queueMarkdown(game: Game, q: ReturnType<typeof artQueue>, first = 8): string {
  const out = [`# Still a stand-in · ${game}`, '', `${q.done} of ${q.total} pictures are real.`, '']
  for (const artist of ['character', 'code'] as const) {
    const mine = q.rows.filter((r) => r.artist === artist), kinds = [...new Set(mine.map((r) => r.slot.kind))]
    out.push(`## ${artist === 'character' ? 'Character art (uma-art-authoring)' : 'Drawn in code (uma-platform)'}`, '', '| Kind | Left | Size | Next up |', '|---|---|---|---|')
    for (const k of kinds) { const r = mine.filter((m) => m.slot.kind === k); out.push(`| ${slotKind(k).label} | ${r.length} | ${r[0]!.width} × ${r[0]!.height} | ${r.slice(0, first).map((m) => `\`${m.key}\``).join(', ')} |`) }
    out.push('')
  }
  return out.join('\n')
}
