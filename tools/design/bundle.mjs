// Uma Design's bundle: the big definitions of the three games, side by side, built on this machine from the docs and the
// packets, and read by the Uma Platform app's /design page (docs/platform-app/README.md, "Uma Design"). Everything here is
// pure: tools/design/sync.mjs reads the files and the issues and hands them in, so the tests need no network.
//
// The pillars come from each game's review of its four pillars (`docs/pillars.md` in the game), or, for a game whose review
// is in the roadmap instead, from the roadmap's "What <Game>'s review found" table. Each packet of the milestone is placed
// under its pillar by its own `**Pillar:**` line, else by the review's packet table. The reference shelf is
// docs/ecosystem/place.md's research: its patterns, pitfalls, rules and each game's loop.

export const SCHEMA = 1

/** The canon's four pillars, in the canon's order (`pages/index.md` in uma-canon, "Four pillars"). */
export const PILLARS = [
  { id: 'bonds', title: 'Bonds' },
  { id: 'place', title: 'The place you run' },
  { id: 'fight', title: 'The fight' },
  { id: 'bigger', title: 'The bigger mode' },
]

/** The three games, in the roadmap's order, and the word each one's review is named by in the roadmap. */
export const GAMES = [
  { id: 'farm', title: 'Uma Farm', repo: 'luismlorenzana/uma-farm', word: 'Farm' },
  { id: 'quest', title: 'Uma Quest', repo: 'luismlorenzana/uma-quest', word: 'Quest' },
  { id: 'cyberpunk', title: 'Uma Cyberpunk', repo: 'luismlorenzana/uma-cyberpunk', word: 'Cyberpunk' },
]
export const PLATFORM_REPO = 'luismlorenzana/uma-platform'

const blobUrl = (repo, path, ref = 'main') => `https://github.com/${repo}/blob/${ref}/${path}`

// ── Markdown, as far as the docs need it ──────────────────────────────────────────────────────────────────────────

/** A page's sections in order: `{ level, title, lines }`; whatever comes before the first heading has level 0. */
export function sections(markdown) {
  const out = [{ level: 0, title: '', lines: [] }]
  let fence = false
  for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence
    const heading = !fence && /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) out.push({ level: heading[1].length, title: heading[2], lines: [] })
    else out.at(-1).lines.push(line)
  }
  return out
}

/** A table row's cells, split on the pipes that aren't escaped or inside code. */
export function cells(row) {
  const out = []
  let cell = '', code = false
  const text = row.trim().replace(/^\|/, '').replace(/\|$/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '\\' && text[i + 1] === '|') { cell += '|'; i++; continue }
    if (c === '`') code = !code
    if (c === '|' && !code) { out.push(cell.trim()); cell = ''; continue }
    cell += c
  }
  out.push(cell.trim())
  return out
}

/** Every table in some lines, each with the line it starts on: `{ at, header, rows }`. */
export function tables(lines) {
  const out = []
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) continue
    const table = { at: i, header: cells(lines[i]), rows: [] }
    let j = i + 2
    for (; j < lines.length && /^\s*\|/.test(lines[j]); j++) table.rows.push(cells(lines[j]))
    out.push(table)
    i = j - 1
  }
  return out
}

/** The items of the lists in some lines (numbered or bulleted), each item's wrapped lines joined. */
export function listItems(lines, { ordered } = {}) {
  const out = []
  const start = ordered === true ? /^\s{0,3}\d+\.\s+(.*)$/ : ordered === false ? /^\s{0,3}[-*]\s+(.*)$/ : /^\s{0,3}(?:\d+\.|[-*])\s+(.*)$/
  let open = false
  for (const line of lines) {
    const item = start.exec(line)
    if (item) { out.push(item[1].trim()); open = true }
    else if (open && /^\s{2,}\S/.test(line)) out[out.length - 1] += ` ${line.trim()}`
    else open = false
  }
  return out
}

/** Text with its Markdown taken out: what a heading or a cell says. */
export const plain = (text) => text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim()

/** Every relative link made absolute against the page it's on, so a cell still links once it leaves the repo. */
export function absolutize(text, pageUrl) {
  return text.replace(/\]\(([^)\s]+)\)/g, (whole, href) => {
    if (/^(https?:|mailto:)/i.test(href)) return whole
    try { return `](${new URL(href, pageUrl).href})` } catch { return whole }
  })
}

/** The pillars a piece of text names, in the order it names them. */
export function pillarsIn(text) {
  const t = plain(text).toLowerCase()
  const found = [['place', /place you run/], ['bigger', /bigger mode/], ['fight', /\bfight\b/], ['bonds', /\bbonds?\b/]]
    .map(([id, pattern]) => [id, t.search(pattern)]).filter(([, at]) => at >= 0)
  return found.sort((a, b) => a[1] - b[1]).map(([id]) => id)
}

/** The one pillar a heading or a row names, or null when it names none or several. */
export function pillarOf(text) {
  const found = pillarsIn(text)
  return found.length === 1 ? found[0] : null
}

/** The issue numbers a piece of text links to in one repo. */
export function issuesIn(text, repo) {
  const pattern = new RegExp(`github\\.com/${repo.replace('/', '\\/')}/issues/(\\d+)`, 'g')
  return [...new Set([...text.matchAll(pattern)].map((m) => Number(m[1])))]
}

const DEPTH = /\b(deep|precise|thin)\b/i
/** How deep a pillar's docs go, from the review's word for it: deep, precise or thin. */
export const depthOf = (text) => DEPTH.exec(plain(text))?.[1].toLowerCase() ?? null

/** Which column of a review's table holds what, by its header's words. */
function columns(header) {
  const find = (pattern) => header.findIndex((h) => pattern.test(h))
  return { pillar: find(/pillar/i), canon: find(/canon/i), docs: find(/docs/i), plays: find(/plays/i), gaps: find(/gap/i) }
}

// ── A game's review ──────────────────────────────────────────────────────────────────────────────────────────────

const emptyCell = () => ({ canon: null, docs: '', depth: null, plays: '', gaps: '', ranked: [], alike: null, packets: [] })

/** The four cells from a review's summary table: the one whose header starts with the pillar and says what plays. */
function cellsFrom(table, pageUrl) {
  const col = columns(table.header), out = {}
  const at = (row, i) => (i >= 0 && row[i] !== undefined ? absolutize(row[i], pageUrl) : '')
  for (const row of table.rows) {
    const pillar = pillarOf(row[col.pillar] ?? '')
    if (!pillar || out[pillar]) continue
    out[pillar] = { ...emptyCell(), canon: col.canon >= 0 ? at(row, col.canon) : null, docs: at(row, col.docs), depth: depthOf(row[col.docs] ?? ''),
      plays: at(row, col.plays), gaps: at(row, col.gaps) }
  }
  return out
}
const isSummary = (table) => { const col = columns(table.header); return col.pillar === 0 && col.plays > 0 }

/** A game's own review page (`docs/pillars.md`): its summary, each pillar's ranked gaps, how it differs, its packets. */
export function readReview(markdown, { repo, path = 'docs/pillars.md', ref = 'main' }) {
  const pageUrl = blobUrl(repo, path, ref), parts = sections(markdown)
  const all = parts.flatMap((s) => tables(s.lines).map((t) => ({ ...t, section: s })))
  const summary = all.find(isSummary)
  if (!summary) throw new Error(`${repo} ${path}: no table of the four pillars (a "Pillar" column and a "What plays" column)`)
  const cellsByPillar = cellsFrom(summary, pageUrl)
  for (const s of parts.filter((p) => p.level === 2)) {
    const pillar = pillarOf(s.title), cell = pillar && cellsByPillar[pillar]
    if (!cell) continue
    const from = s.lines.findIndex((l) => /gaps,?\s+ranked/i.test(l))
    if (from >= 0) cell.ranked = listItems(s.lines.slice(from + 1), { ordered: true }).map((item) => absolutize(item, pageUrl))
  }
  const alike = all.find((t) => t.header.length >= 3 && /like/i.test(t.header[1] ?? ''))
  for (const row of alike?.rows ?? []) {
    const cell = cellsByPillar[pillarOf(row[0] ?? '')]
    if (cell) cell.alike = absolutize(`${row[1]}${row[2] ? ` — ${row[2]}` : ''}`, pageUrl)
  }
  const placed = {}
  for (const t of all.filter((t) => t.header.some((h) => /packet/i.test(h)) && t.header.some((h) => /pillar/i.test(h)))) {
    const packetCol = t.header.findIndex((h) => /packet/i.test(h)), pillarCol = t.header.findIndex((h) => /pillar/i.test(h))
    for (const row of t.rows) for (const n of issuesIn(row[packetCol] ?? '', repo)) placed[n] ??= pillarsIn(row[pillarCol] ?? '')
  }
  const title = plain(parts.find((p) => p.level === 1)?.title ?? 'The four pillars')
  const date = /\b(\d{1,2} [A-Z][a-z]+ \d{4})\b/.exec(markdown)?.[1] ?? null
  return { source: { title, url: pageUrl, date }, cells: cellsByPillar, placed }
}

/** A review that lives in the roadmap: the table after "What <Game>'s review found". */
export function readRoadmapReview(markdown, { word, path = 'docs/ecosystem/roadmap.md', ref = 'main' }) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n'), pageUrl = blobUrl(PLATFORM_REPO, path, ref)
  const at = lines.findIndex((l) => new RegExp(`What ${word}['’]s review found`, 'i').test(l))
  if (at < 0) return null
  const table = tables(lines.slice(at)).find(isSummary)
  if (!table) return null
  const date = /\((\d{1,2} [A-Z][a-z]+)\)/.exec(lines[at])?.[1] ?? null
  return { source: { title: `What ${word}'s review found (the roadmap)`, url: `${pageUrl}#the-pillars-m4`, date }, cells: cellsFrom(table, pageUrl), placed: {} }
}

// ── Packets ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** The pillars an issue says it's for, on its own `**Pillar:**` line. */
export function pillarsOfIssue(body) {
  const line = /\*\*Pillars?:\*\*\s*([^\n]*?)(?:\.\s|\.$|\n|$)/i.exec(body ?? '')
  return line ? pillarsIn(line[1]) : []
}

/** One issue as the bundle keeps it. `byTitle`: with no `**Pillar:**` line and no place in a review, its title decides. */
export function packet(issue, repo, placed = {}, { byTitle = false } = {}) {
  const own = pillarsOfIssue(issue.body)
  return {
    repo, number: issue.number, title: issue.title, state: String(issue.state).toLowerCase() === 'closed' ? 'closed' : 'open',
    url: issue.url ?? `https://github.com/${repo}/issues/${issue.number}`, closedAt: issue.closedAt || null,
    pillars: own.length ? own : (placed[issue.number] ?? (byTitle ? pillarsIn(issue.title) : [])),
  }
}

// ── The reference shelf ──────────────────────────────────────────────────────────────────────────────────────────

/** A game a pattern was seen in, as the research names it, and a link to look it up: never a copy of its screens. */
export function seenIn(text) {
  const parts = []
  for (const piece of plain(text).split(/,\s*/)) {
    if (!piece) continue
    if (parts.length && /^[a-z]/.test(piece)) parts[parts.length - 1] += `, ${piece}`
    else parts.push(piece)
  }
  return parts.map((name) => {
    const look = name.split(/,\s*/)[0].replace(/['’]s\b.*$/, '').trim()
    return { name, url: `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(look)}` }
  })
}

/** The first block quote in some lines, its lines joined: a page's status line. */
const firstQuote = (lines) => {
  const from = lines.findIndex((l) => /^>/.test(l))
  if (from < 0) return ''
  const out = []
  for (const l of lines.slice(from)) { if (!/^>/.test(l)) break; out.push(l.replace(/^>\s?/, '')) }
  return out.join(' ')
}

const LOOP_GAME = [['farm', /^the farm\b/i], ['quest', /^quest\b/i], ['cyberpunk', /^cyberpunk\b/i]]

/** place.md as cards: the short answer, the patterns by kind, the pitfalls, the rules, each game's loop side by side. */
export function readShelf(markdown, { path = 'docs/ecosystem/place.md', ref = 'main' } = {}) {
  const pageUrl = blobUrl(PLATFORM_REPO, path, ref), parts = sections(markdown)
  const find = (pattern) => parts.find((s) => pattern.test(s.title))
  const rowsOf = (section) => (section ? tables(section.lines)[0]?.rows ?? [] : [])
  const fix = (text) => absolutize(text, pageUrl)
  const patterns = [['upkeep', /^upkeep$/i], ['gathering', /^gathering$/i], ['crosslink', /feed each other/i]].flatMap(([group, pattern]) =>
    rowsOf(find(pattern)).map((row) => ({ group, name: plain(row[0] ?? ''), what: fix(row[1] ?? ''), seenIn: seenIn(row[2] ?? '') })))
  const pitfalls = rowsOf(find(/what goes wrong/i)).map((row) => ({ name: plain(row[0] ?? ''), what: fix(row[1] ?? ''), seenIn: seenIn(row[2] ?? '') }))
  const loops = []
  const games = {}
  for (const s of parts.filter((p) => p.level === 3)) {
    const game = LOOP_GAME.find(([, pattern]) => pattern.test(s.title))?.[0]
    if (!game) continue
    games[game] = plain(s.title.split(/:\s*/).slice(1).join(': ')) || plain(s.title)
    for (const row of rowsOf(s)) {
      // "Gathering, the modern way" and "Gathering, planetary" are one aspect, each game's own way.
      const aspect = plain(row[0] ?? '').split(/,\s*/)[0]
      if (!aspect) continue
      let line = loops.find((l) => l.aspect === aspect)
      if (!line) loops.push(line = { aspect, games: {} })
      line.games[game] = fix(row[1] ?? '')
    }
  }
  const status = plain(firstQuote(parts.filter((p) => p.level < 2).flatMap((p) => p.lines)))
  return {
    source: { title: plain(parts.find((p) => p.level === 1)?.title ?? 'The place you run'), url: pageUrl, status },
    short: listItems(find(/short answer/i)?.lines ?? [], { ordered: false }).map(fix),
    patterns, pitfalls,
    rules: listItems(find(/rules for all/i)?.lines ?? [], { ordered: true }).map(fix),
    loops: { games, rows: loops },
    shared: rowsOf(find(/shared packages give/i)).map((row) => ({ name: plain(row[0] ?? ''), what: fix(row[1] ?? '') })),
  }
}

// ── The bundle ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The whole bundle, from what sync.mjs read:
 *   reviews: { [gameId]: markdown of its docs/pillars.md, or null when it has none }
 *   roadmap, place: this repo's docs/ecosystem/roadmap.md and place.md
 *   issues: { [repo]: the milestone's issues, as `gh issue list --json number,title,state,body,closedAt,url` gives them }
 */
export function buildBundle({ reviews = {}, roadmap = '', place = '', issues = {}, milestone, builtAt = new Date().toISOString(), ref = 'main' }) {
  const games = GAMES.map((game) => {
    const review = reviews[game.id]
      ? readReview(reviews[game.id], { repo: game.repo, ref })
      : readRoadmapReview(roadmap, { word: game.word, ref })
    const cellsByPillar = Object.fromEntries(PILLARS.map((p) => [p.id, review?.cells[p.id] ?? emptyCell()]))
    const packets = (issues[game.repo] ?? []).map((issue) => packet(issue, game.repo, review?.placed)).sort((a, b) => a.number - b.number)
    for (const p of packets) for (const pillar of p.pillars) cellsByPillar[pillar].packets.push(p.number)
    return { id: game.id, title: game.title, repo: game.repo, review: review?.source ?? null, cells: cellsByPillar, packets }
  })
  const shared = (issues[PLATFORM_REPO] ?? []).map((issue) => packet(issue, PLATFORM_REPO, {}, { byTitle: true })).sort((a, b) => a.number - b.number)
  const shelf = place ? readShelf(place, { ref }) : null
  return { schema: SCHEMA, builtAt, milestone: milestone ?? null, pillars: PILLARS, games, shared, shelf }
}

/** Packets done and in all, across the three games and the shared packages: the tile's numbers. */
export function tally(bundle) {
  const all = [...bundle.games.flatMap((g) => g.packets), ...(bundle.shared ?? [])]
  return { done: all.filter((p) => p.state === 'closed').length, total: all.length }
}
