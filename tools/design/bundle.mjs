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

// ── The mechanics ────────────────────────────────────────────────────────────────────────────────────────────────
// Each game's `pnpm design:export` writes its charts (the shape below), and Life's simulator (packages/life/scripts/
// design-series.ts) plays each game's bond half on its own tuning. Every number on the mechanics page comes from one or the other.

const CHART_KINDS = new Set(['bar', 'line'])
const PILLAR_IDS = new Set(PILLARS.map((p) => p.id))

/** One chart from a game's export, checked: a stable id, a pillar, a spec page, and one number (or null) for every x. */
export function checkChart(chart, where) {
  const fail = (why) => { throw new Error(`${where}: chart ${chart?.id ?? '(no id)'} ${why}`) }
  if (!chart || typeof chart.id !== 'string' || !/^[a-z]+(\.[a-z0-9-]+)+$/.test(chart.id)) fail('needs an id like "fight.winrate"')
  if (!PILLAR_IDS.has(chart.pillar)) fail(`has no pillar it belongs to (${PILLARS.map((p) => p.id).join(', ')})`)
  if (!CHART_KINDS.has(chart.kind)) fail('is neither a bar nor a line chart')
  if (typeof chart.title !== 'string' || !chart.title) fail('has no title')
  if (typeof chart.spec?.path !== 'string' || !/^docs\/[\w./-]+\.md$/.test(chart.spec.path)) fail('names no spec page under docs/')
  if (!Array.isArray(chart.x?.values) || !chart.x.values.length) fail('has no x values')
  if (!Array.isArray(chart.series) || !chart.series.length) fail('has no series')
  for (const series of chart.series) {
    if (!Array.isArray(series.values) || series.values.length !== chart.x.values.length) fail(`series ${series.id} doesn't have one value for every x`)
    if (series.values.some((v) => v !== null && !Number.isFinite(v))) fail(`series ${series.id} has a value that isn't a number`)
  }
  // A band to draw behind the marks: a low and a high for every x, or nothing there.
  if (chart.band !== undefined) {
    const { values } = chart.band ?? {}
    if (!Array.isArray(values) || values.length !== chart.x.values.length) fail("has a band that doesn't have one range for every x")
    if (values.some((r) => r !== null && !(Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) && r[0] <= r[1]))) fail('has a band with a range that isn\'t a low and a high')
  }
  return chart
}

/** A game's export as the bundle keeps it: its charts checked, each spec page a link to the game's docs on GitHub. */
export function readExport(exported, game, { ref = 'main', from = null } = {}) {
  if (!exported) return null
  if (exported.schema !== 1) throw new Error(`${game.repo}'s design export is schema ${exported.schema}; this builder reads 1`)
  if (exported.game !== game.id) throw new Error(`${game.repo}'s design export says it's ${exported.game}'s`)
  const ids = new Set()
  const charts = (exported.charts ?? []).map((chart) => {
    checkChart(chart, `${game.repo} design export`)
    if (ids.has(chart.id)) throw new Error(`${game.repo} design export: chart ${chart.id} twice`)
    ids.add(chart.id)
    return { ...chart, game: game.id, spec: { ...chart.spec, url: blobUrl(game.repo, chart.spec.path, ref) } }
  })
  return { builtAt: exported.builtAt ?? null, from, charts, stores: exported.stores ?? null,
    life: { tuning: exported.life?.tuning ?? null, spec: exported.life?.spec ? { ...exported.life.spec, url: blobUrl(game.repo, exported.life.spec.path, ref) } : null } }
}

const LIFE_SPEC = { path: 'docs/life/definition.md', url: blobUrl(PLATFORM_REPO, 'docs/life/definition.md') }
const BAR_WORDS = {
  talk: 'A talk', hand: 'A hand', eat: 'A meal', outing: 'An outing', introduce: 'An introduction', road: 'On the road', lands: 'A way that lands',
  supper: 'Supper', out: 'A night out', festival: 'A festival', birthday: 'Her birthday', notTonight: 'Not tonight',
}
const STEP_WORDS = { 'friend-1': 'Friend', 'friend-2': 'Friend 2', 'friend-3': 'Friend 3', trusted: 'Trusted', courtship: 'Courtship', 'true-love': 'True Love' }
const TIER_WORDS = { friend: 'Friend', trusted: 'Trusted', dating: 'Dating', 'true-love': 'True Love' }
const STYLE_WORDS = { devoted: 'a devoted player', social: 'a social player', quiet: 'a quiet player' }

/**
 * What her five's bar before the outing on `day` sits in (uma-life's `barBand`): nothing on the first outing, the ceiling in the
 * first week, then the band.
 */
const barBand = (bars, day) => (day > bars.weekAfter ? bars.week : day > bars.ceilingAfter ? [0, bars.ceiling] : null)

/**
 * Life's charts, the three games side by side (series by game): what time together fills, her road's pace, the day each tier
 * comes for a devoted and a social player, and her five's bar before each big outing. From Life's simulator's series, with the
 * one pace all three play inside (docs/ecosystem/pillars.md, B2) as a band behind each game's line, where it says something.
 */
export function lifeCharts(series) {
  if (!series?.games) return []
  const games = GAMES.filter((g) => series.games[g.id])
  const of = (g) => series.games[g.id]
  const bars = Object.keys(BAR_WORDS).filter((k) => games.some((g) => of(g).tuning?.bar?.[k] !== undefined))
  const steps = Object.keys(STEP_WORDS)
  const outings = Math.max(0, ...games.map((g) => of(g).bars?.length ?? 0))
  const by = (pick) => games.map((g) => ({ id: g.id, label: g.title, values: pick(of(g)) }))
  const { band } = series
  const banded = (values) => (band && values.some((r) => r) ? { band: { label: 'The band all three play in', values } } : {})
  const chart = (id, title, kind, label, x, y, values, note, ranges) => ({ id, pillar: 'bonds', title, kind, spec: { ...LIFE_SPEC, label }, x, y, series: by(values), ...(note && { note }), ...(ranges && banded(ranges)) })
  return [
    chart('life.fill', 'What time together fills her bar with', 'bar', 'The numbers in one place', { label: 'Time together', values: bars.map((k) => BAR_WORDS[k]) }, { label: 'Points' },
      (s) => bars.map((k) => s.tuning?.bar?.[k] ?? null), band && 'The band: a talk, a meal and a festival fill within a third of each other in all three games.', bars.map((k) => band?.fills?.[k] ?? null)),
    chart('life.pace', 'Her road: time together before each step', 'bar', 'Her road', { label: 'Step', values: steps.map((k) => STEP_WORDS[k]) }, { label: 'Times together, or dates for True Love' },
      (s) => steps.map((k) => { const p = s.tuning?.pace?.[k]; return p ? (p.together || p.dates || 0) : null })),
    ...['devoted', 'social'].map((style) => chart(`life.tiers.${style}`, `The day each tier comes, for ${STYLE_WORDS[style]}`, 'bar', 'Her road',
      { label: 'Tier', values: Object.values(TIER_WORDS) }, { label: 'Day' }, (s) => Object.keys(TIER_WORDS).map((t) => s.tiers?.[style]?.[t] ?? null),
      `The median of ${series.runs} simulated players over ${series.days} days.${band ? ' The band is the days each tier comes in all three games.' : ''}`, Object.keys(TIER_WORDS).map((t) => band?.tiers?.[style]?.[t] ?? null))),
    chart('life.bars', 'Her five’s bar before each big outing', 'line', 'Four lights', { label: 'Outing (every third day)', values: Array.from({ length: outings }, (_, i) => i + 1) }, { label: 'Bar' },
      (s) => Array.from({ length: outings }, (_, i) => s.bars?.[i] ?? null), `A devoted player, the median of ${series.runs} simulated players; each outing spends what that game's big outing costs.${band ? ` The band: never over ${band.bars.ceiling} after day ${band.bars.ceilingAfter}, and ${band.bars.week[0]} to ${band.bars.week[1]} once the first week is over.` : ''}`,
      Array.from({ length: outings }, (_, i) => (band?.bars ? barBand(band.bars, 3 * (i + 1)) : null))),
  ]
}

// ── Keeping what the page had ────────────────────────────────────────────────────────────────────────────────────
// A refresh never loses what the live page shows. A game's export or screens that this run doesn't have, or has only older,
// are kept from the bundle already in the bucket (`previous`), with the commit they came from; Life's charts likewise.

const stamp = (at) => (at ? Date.parse(at) : -Infinity)
/** Whether the earlier page's copy wins: it's there, and the fresh one is missing or older (by `at`). */
export const keeps = (fresh, old, at) => !!old && (!fresh || stamp(at(old)) > stamp(at(fresh)))

/**
 * Each game's export that Life's simulator should play: the fresh one, or the earlier page's where it keeps that (both carry
 * `life.tuning`). The same choice readMechanics makes, so Life plays the tuning the page shows.
 */
export function exportsToPlay(exports = {}, previous = null) {
  return Object.fromEntries(GAMES.map((g) => {
    const old = previous?.mechanics?.games?.find((x) => x.id === g.id)?.export ?? null, fresh = exports[g.id] ?? null
    return [g.id, keeps(fresh, old, (e) => e.builtAt) ? old : fresh]
  }))
}

/** The mechanics page: each game's own charts from its export, and Life's charts across the three; what's missing is kept. */
export function readMechanics({ exports = {}, lifeSeries = null, ref = 'main', from = {}, previous = null } = {}) {
  return {
    games: GAMES.map((g) => {
      const fresh = readExport(exports[g.id] ?? null, g, { ref, from: from[g.id] ?? null })
      const old = previous?.games?.find((x) => x.id === g.id) ?? null
      const kept = keeps(fresh, old?.export, (e) => e.builtAt)
      return { id: g.id, export: kept ? { ...old.export, carried: true } : fresh,
        lifeShared: lifeSeries ? lifeSeries.games?.[g.id]?.shared ?? null : old?.lifeShared ?? null }
    }),
    life: lifeSeries ? { days: lifeSeries.days, runs: lifeSeries.runs, charts: lifeCharts(lifeSeries) } : previous?.life ? { ...previous.life, carried: true } : null,
  }
}

// ── The screens ──────────────────────────────────────────────────────────────────────────────────────────────────
// Each game's own phone playthrough (apps/web/scripts/check-play.mjs, the one its CI runs) keeps a picture of every route it
// reaches with `--record`, and run.json says when and how far. The atlas's routes (docs/atlas/routes.json) say what each one
// is for: the definition each screen sits beside. The pictures show Uma art, so they live in the app's bucket only.

/** Which pillar an atlas area serves; the big one is the bigger mode, every other battle route the fight. */
const AREA_PILLAR = { story: 'bonds', her: 'bonds', days: 'bonds', world: 'place', battle: 'fight' }
export const SCREEN_FILE = /^[a-z0-9-]+\.[0-9a-f]{16}\.webp$/

/**
 * The screens page: the atlas's routes with their definitions, and each game's pictures by route.
 *   atlas: docs/atlas/routes.json; runs: { [gameId]: { run: run.json, files: { [routeId]: '<route>.<16 hex>.webp' }, from } | null }
 *   previous: the screens of the page already in the bucket, whose pictures stay there: a game this run didn't record, or
 *   recorded earlier than that page did, keeps the page's.
 */
export function readScreens({ atlas, runs = {}, previous = null }) {
  if (!atlas?.routes) return null
  const routes = atlas.routes.map((r) => ({ id: r.id, area: r.area, name: r.name, should: r.should, pillar: r.id === 'siege' ? 'bigger' : AREA_PILLAR[r.area] ?? null }))
  const ids = new Set(routes.map((r) => r.id))
  const games = GAMES.map((g) => {
    const got = runs[g.id], old = previous?.games?.find((x) => x.id === g.id && x.at) ?? null
    if (keeps(got?.run ? got.run : null, old, (r) => r.at)) return { ...old, carried: true }
    if (!got?.run) return { id: g.id, at: null, from: null, routes: {} }
    const played = Object.fromEntries((got.run.routes ?? []).map((r) => [r.id, r]))
    const byRoute = {}, files = Object.entries(got.files ?? {}).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    for (const [name, file] of files) if (!SCREEN_FILE.test(file)) throw new Error(`${g.title}'s screen ${name} isn't a hash-named picture: ${file}`)
    for (const [route, file] of files) {
      if (!ids.has(route)) continue
      const p = played[route] ?? {}
      // More pictures of the same route, as a game's playthrough keeps them: `fight-turn-2`, `fight-won`, `fight-lost`.
      const extras = files.filter(([name]) => name.startsWith(`${route}-`)).map(([name, f]) => ({ file: f, label: name.slice(route.length + 1).replace(/-/g, ' ') }))
      byRoute[route] = { file, minute: typeof p.minute === 'number' ? p.minute : null, did: p.did === true, kept: p.kept ?? null, extras }
    }
    return { id: g.id, at: got.run.at ?? null, from: got.from ?? null, routes: byRoute }
  })
  return { areas: atlas.areas ?? {}, routes, games }
}

// ── Where each part came from ────────────────────────────────────────────────────────────────────────────────────
// A game's merged pull requests (`gh pr list --state merged --base main --json number,title,url,mergedAt,mergeCommit`) say
// its latest merge, and which one a checkout's commit is: the page names both, so a stale page reads as stale.

/** A merged pull request as the bundle keeps it. */
const mergeOf = (pr) => ({ number: pr.number, title: pr.title, url: pr.url, mergedAt: pr.mergedAt, commit: pr.mergeCommit?.oid ?? null })

/** A game's latest merge into main, from its merged pull requests; null when there's none. */
export function latestMerge(prs = []) {
  const merged = prs.filter((pr) => pr.mergedAt).sort((a, b) => stamp(b.mergedAt) - stamp(a.mergedAt))
  return merged.length ? mergeOf(merged[0]) : null
}

/** Where a game's export or playthrough came from: main at a commit, and the merge that made that commit, when it's one. */
export function origin(commit, prs = [], branch = 'main') {
  const pr = commit ? prs.find((p) => p.mergeCommit?.oid === commit) : null
  return { branch, commit: commit ?? null, merge: pr ? mergeOf(pr) : null }
}

// ── The bundle ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The whole bundle, from what sync.mjs read:
 *   reviews: { [gameId]: markdown of its docs/pillars.md, or null when it has none }
 *   roadmap, place: this repo's docs/ecosystem/roadmap.md and place.md
 *   issues: { [repo]: the milestone's issues, as `gh issue list --json number,title,state,body,closedAt,url` gives them }
 *   exports: { [gameId]: its `pnpm design:export` JSON, or null }; lifeSeries: Life's simulator's series; from: { [gameId]: where
 *   each export came from (origin) }
 *   atlas: docs/atlas/routes.json; runs: each game's recorded playthrough, its pictures' hash names and origin (readScreens)
 *   merges: { [gameId]: its merged pull requests } (latestMerge); previous: the bundle already in the bucket, whose mechanics
 *   and screens are kept where this build has none newer, so a refresh never drops what the page had
 */
export function buildBundle({ reviews = {}, roadmap = '', place = '', issues = {}, milestone, builtAt = new Date().toISOString(), ref = 'main', exports, lifeSeries, from, atlas, runs,
  merges = {}, previous = null }) {
  const before = previous?.schema === SCHEMA ? previous : null
  const games = GAMES.map((game) => {
    const review = reviews[game.id]
      ? readReview(reviews[game.id], { repo: game.repo, ref })
      : readRoadmapReview(roadmap, { word: game.word, ref })
    const cellsByPillar = Object.fromEntries(PILLARS.map((p) => [p.id, review?.cells[p.id] ?? emptyCell()]))
    const packets = (issues[game.repo] ?? []).map((issue) => packet(issue, game.repo, review?.placed)).sort((a, b) => a.number - b.number)
    for (const p of packets) for (const pillar of p.pillars) cellsByPillar[pillar].packets.push(p.number)
    return { id: game.id, title: game.title, repo: game.repo, review: review?.source ?? null, cells: cellsByPillar, packets, main: latestMerge(merges[game.id] ?? []) }
  })
  const shared = (issues[PLATFORM_REPO] ?? []).map((issue) => packet(issue, PLATFORM_REPO, {}, { byTitle: true })).sort((a, b) => a.number - b.number)
  const shelf = place ? readShelf(place, { ref }) : null
  const mechanics = exports || lifeSeries || before?.mechanics ? readMechanics({ exports, lifeSeries, ref, from, previous: before?.mechanics }) : null
  const screens = atlas ? readScreens({ atlas, runs, previous: before?.screens }) : null
  return { schema: SCHEMA, builtAt, milestone: milestone ?? null, pillars: PILLARS, games, shared, shelf, mechanics, screens }
}

/** Packets done and in all, across the three games and the shared packages: the tile's numbers. */
export function tally(bundle) {
  const all = [...bundle.games.flatMap((g) => g.packets), ...(bundle.shared ?? [])]
  return { done: all.filter((p) => p.state === 'closed').length, total: all.length }
}
