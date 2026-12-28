// What Uma Story is made of, for the sync, the local viewer and the API alike. The story's home is a folder,
// ../uma-story beside this repo (not git), and its copy in the cloud, gs://uma-platform-content/uma-story/:
//   README.md               what the home is and how to use it
//   AUTHORING.md, AGENTS.md the story lane's plan, and the rules for ChatGPT and every agent
//   reviews.json            the owner's verdicts, one per file: { schemaVersion: 1, items: { <path>: { status, note, updatedAt } } }
//   books/<game>/           each game's book: BOOK.json, README.md, CANON.md, book/… and canon/ (the readers' exports)
//   golden/<game>/          each game's golden default story, the one a Heroine plays until her own is written
//   reports/                reviews of the books, such as the alignment report
// Text and sandboxed HTML reports only. Owner-private folders and *.private.* files never move, and never show.
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { walk } from '../sync/sync.mjs'

export const GAMES = ['farm', 'quest', 'cyberpunk']
export const TITLES = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
const SEGMENT = '[A-Za-z0-9][A-Za-z0-9._-]{0,119}'
const TEXT = '(md|json|mjs|ts|txt|log|env|road|lines)'
/** A story file's path: one of the home's own files (its README, the lane's plan, the agents' rules, the verdicts), a text file inside a game's book, a game's golden story, the golden
 * stories' shared pages (golden/README.md), the lane's kit and packets, or the reports. */
export const STORY_FILE = new RegExp(`^(README\\.md|AUTHORING\\.md|AGENTS\\.md|CLAUDE\\.md|reviews\\.json|golden/${SEGMENT}\\.${TEXT}|(books|golden)/(farm|quest|cyberpunk)/(${SEGMENT}/){0,12}${SEGMENT}\\.${TEXT}|(kit|packets)/(${SEGMENT}/){0,4}${SEGMENT}\\.${TEXT}|reports/(${SEGMENT}/){0,4}${SEGMENT}\\.(${TEXT}|html))$`)
/** Never moved and never shown, wherever they are (uma-story-authoring's AGENTS.md). */
export const PRIVATE = new Set(['owner-private', 'owner-only', 'private-variants', 'private-art-outbox', 'art-private', 'ranker-handoff', 'node_modules'])

export function storyAllowed(path) {
  if (typeof path !== 'string' || path.length > 300 || !STORY_FILE.test(path)) return false
  const parts = path.split('/')
  return !parts.some((p) => PRIVATE.has(p) || p.startsWith('.')) && !parts.some((part) => part.includes('.private.'))
}
export const storyFiles = (dir) => walk(dir, storyAllowed)

const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null } }
const SOUL = /^soul-[0-9a-f-]{36}$/

/** The souls a story file is about: who it's for, who leads it, who's in its cast. */
function soulsOf(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []
  const out = new Set()
  const add = (v) => { if (typeof v === 'string' && SOUL.test(v)) out.add(v) }
  add(value.soulId); add(value.header?.soulId)
  for (const v of Array.isArray(value.leads) ? value.leads : []) add(v)
  for (const v of Array.isArray(value.cast) ? value.cast : []) add(typeof v === 'string' ? v : v?.heroine)
  for (const s of Array.isArray(value.scenes) ? value.scenes : []) for (const v of Array.isArray(s?.cast) ? s.cast : []) add(typeof v === 'string' ? v : v?.heroine)
  return [...out]
}

/** A file's line in the list: its title, its kind and its souls, read from the file itself. */
function describe(root, path) {
  const file = join(root, path)
  const { size, mtimeMs } = statSync(file)
  const row = { p: path, b: size, m: Math.round(mtimeMs) }
  if (path.endsWith('.json') && size < 4_000_000 && path !== 'reviews.json') {
    const v = readJson(file)
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const title = v.title ?? v.name ?? v.header?.name ?? v.id ?? v.key
      if (typeof title === 'string' && title) row.t = title.slice(0, 120)
      const kind = v.kind ?? v.layer
      if (typeof kind === 'string') row.k = kind
      const souls = soulsOf(v)
      if (souls.length) row.h = souls.slice(0, 40)
    }
  } else if (path.endsWith('.md') || path.endsWith('.road')) {
    const head = readFileSync(file, 'utf8').match(/^#\s+(.+)$/m)?.[1]
    if (head) row.t = head.replace(/\s*\|.*$/, '').slice(0, 120)
  }
  return row
}

/** Each book's Heroines, from its register (books/<game>/book/registers/heroines.json): soul ID, name and place. */
function heroinesOf(root, game) {
  const register = readJson(join(root, 'books', game, 'book', 'registers', 'heroines.json'))
  return (Array.isArray(register?.heroines) ? register.heroines : []).filter((h) => SOUL.test(h?.soulId ?? '')).map((h) => ({
    id: h.soulId, name: String(h.name ?? h.soulId), group: h.group ?? null, tier: h.tier ?? null, leader: !!h.leader,
    team: h.team ?? h.party ?? null, place: h.city ?? h.kingdom ?? h.slot ?? null,
  }))
}

/** The names a book's scripts use for anyone but a Heroine, by number (Cyberpunk's casting.json labels). */
function labelsOf(root, game) {
  const labels = readJson(join(root, 'books', game, 'book', 'stories', 'casting.json'))?.labels
  return labels && typeof labels === 'object' && !Array.isArray(labels)
    ? Object.fromEntries(Object.entries(labels).filter(([k, v]) => /^\d{1,9}$/.test(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 80)]))
    : {}
}

/** The list the viewer is built from: the three books, their Heroines, and every file with its title. */
export function manifest(root) {
  const files = storyFiles(root).map((p) => describe(root, p))
  const readme = (() => { try { return readFileSync(join(root, 'README.md'), 'utf8') } catch { return '' } })()
  const books = GAMES.map((game) => {
    const book = readJson(join(root, 'books', game, 'BOOK.json')) ?? {}
    const mine = files.filter((f) => f.p.startsWith(`books/${game}/`))
    return {
      game, title: book.title ?? TITLES[game], session: book.session ?? null, updated: book.updated ?? null,
      files: mine.length, bytes: mine.reduce((n, f) => n + f.b, 0), heroines: heroinesOf(root, game), labels: labelsOf(root, game),
      golden: files.filter((f) => f.p.startsWith(`golden/${game}/`)).length,
    }
  })
  return {
    title: readme.match(/^#\s+(.+)$/m)?.[1] ?? 'Uma Story', source: 'local',
    updated: files.reduce((n, f) => Math.max(n, f.m), 0), books, files,
  }
}

// --- the owner's verdicts

export const VERDICTS = ['liked', 'rework', 'question']
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
export function parseReviews(text) {
  if (text === null || text === undefined || text === '') return { schemaVersion: 1, items: {} }
  const value = typeof text === 'string' ? JSON.parse(text) : text
  if (!isObject(value) || !isObject(value.items)) throw new Error('reviews.json is not a verdicts file')
  return { schemaVersion: 1, items: value.items }
}
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

/** Three-way, item by item: an item only one side changed takes that side's value, a removal included; changed on both,
 * the newer `updatedAt` wins, the bucket's on a tie. */
export function mergeReviews(base, local, remote) {
  const b = parseReviews(base), l = parseReviews(local), r = parseReviews(remote)
  const items = {}
  for (const id of [...new Set([...Object.keys(b.items), ...Object.keys(l.items), ...Object.keys(r.items)])].sort()) {
    const bi = b.items[id], li = l.items[id], ri = r.items[id]
    const pick = same(li, bi) ? ri : same(ri, bi) ? li : !li ? ri : !ri ? li : (li.updatedAt ?? '') > (ri.updatedAt ?? '') ? li : ri
    if (pick) items[id] = pick
  }
  return JSON.stringify({ schemaVersion: 1, items }, null, 2) + '\n'
}

/** One verdict set or cleared: `{ item, status, note }`, status one of VERDICTS or null with no note to clear it. */
export function withVerdict(reviews, input, now) {
  if (!isObject(input) || !storyAllowed(input.item) || input.item === 'reviews.json') throw new Error('Not a story file')
  const status = input.status ?? null
  if (status !== null && !VERDICTS.includes(status)) throw new Error('Not a verdict')
  const note = typeof input.note === 'string' ? input.note.slice(0, 4000) : ''
  const items = { ...reviews.items }
  if (status === null && !note.trim()) delete items[input.item]
  else items[input.item] = { status, note, updatedAt: now }
  return { schemaVersion: 1, items }
}
