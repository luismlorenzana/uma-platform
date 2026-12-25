// The canon viewer: reads the canon's Markdown and renders it with the docs' own renderer, in the page. On this machine
// serve.mjs answers /canon/… from the canon folder; in the Uma Platform app it is /canon-viewer/, framed by the /canon page.
// Routes: #/<page>/<heading>, #/games/<farm|quest|cyberpunk>/<page>/<heading> (a game's own canon),
// #/proposals/<name>/<heading> and #/game/<farm|quest|cyber> (one game's cut of the shared pages); the README is #/.
// Any route can carry a lens, ?lens=all|shared|farm|quest|cyber, which hides the other games' columns, rows, cards and
// sections. The lens reads the rendered page: a table column, card or heading that names one game is that game's.
// A game's own pages are all that game's, so the lens leaves them whole and says so.
import { render, escHtml } from '../render.mjs'

const $ = (s) => document.querySelector(s)

// Where the canon comes from. Here, /canon/… from the folder. In the Uma Platform app, /api/canon with the signed-in
// owner's token, which the framing page lends (window.parent.umaCanon); every move is told back to it, so its address
// follows the page. Opened on its own there, the viewer goes to the app's /canon page instead.
const HOSTED = location.pathname.startsWith('/canon-viewer/')
const host = HOSTED ? window.parent?.umaCanon : null
if (HOSTED && !host) {
  if (window.top === window) location.replace('/canon' + location.hash)
  throw new Error('The canon opens inside Uma Platform, at /canon')
}
async function get(file) {
  if (!HOSTED) return fetch('/canon/' + file, { cache: 'no-store' })
  const path = file === 'manifest.json' ? '/api/canon/manifest' : '/api/canon/file?path=' + encodeURIComponent(file)
  return fetch(path, { cache: 'no-store', headers: await host.headers() })
}
const tellHost = () => host?.moved(location.hash)
const GAMES = [
  { id: 'farm', dir: 'farm', label: 'Uma Farm', key: '1', words: /\b(Farm|Lanternwell)\b/ },
  { id: 'quest', dir: 'quest', label: 'Uma Quest', key: '2', words: /\b(Quest|Elarion|Crownwheel)\b/ },
  { id: 'cyber', dir: 'cyberpunk', label: 'Uma Cyberpunk', key: '3', words: /\b(Cyberpunk|Homestretch|Seraine)\b/ },
]
const LENSES = [{ id: 'all', label: 'All three', key: '0' }, { id: 'shared', label: 'Shared only', key: 's' }, ...GAMES]
const ROW = { Farm: 'farm', Quest: 'quest', Cyberpunk: 'cyber' }
const gameOf = (text) => { const hits = GAMES.filter((g) => g.words.test(text)); return hits.length === 1 ? hits[0].id : '' }
const rowGame = (tr) => ROW[tr.cells[0]?.textContent.trim().match(/^(?:Uma )?(Farm|Quest|Cyberpunk)\b/)?.[1]]
  ?? GAMES.find((g) => tr.querySelector(`.pill.${g.id}`))?.id ?? ''
const shows = (game, l) => !game || l === 'all' || game === l
const gameLabel = (id) => GAMES.find((g) => g.id === id)?.label ?? id

const docs = new Map()
const roots = new Map()
let manifest = { pages: [], games: {}, proposals: [], groups: [] }
let current = null
let lens = 'all'

// ---- the reading order: Start here, the shared pages by group, then each game (its own pages, then its cut of the
// shared pages), then proposals
function items() {
  return [
    { key: 'README', label: 'Start here', about: 'What Uma is and how the work fits together', group: '', kind: 'readme' },
    ...manifest.pages.map((p) => ({ ...p, key: p.name, kind: 'page' })),
    ...GAMES.flatMap((g) => [
      ...(manifest.games?.[g.dir] ?? []).map((p) => ({ ...p, key: `games/${g.dir}/${p.name}`, label: p.name === 'index' ? 'Overview' : p.label, group: g.label, kind: 'own', game: g.id })),
      { key: 'game/' + g.id, label: 'From the shared pages', about: `Everything the shared pages say about ${g.label}`, group: g.label, kind: 'game', game: g.id },
    ]),
    ...manifest.proposals.map((p) => ({ ...p, key: 'proposals/' + p.name, kind: 'proposal' })),
  ]
}
const item = (key) => items().find((i) => i.key === key)
const label = (key) => { const i = item(key); return i ? (i.kind === 'own' || i.kind === 'game' ? `${i.group} · ${i.label}` : i.label) : key }
const file = (key) => (key === 'README' ? 'README.md' : /^(proposals|games)\//.test(key) ? `${key}.md` : `pages/${key}.md`)
const link = (key, anchor = '') => `#/${key === 'README' && !anchor ? '' : key}${anchor ? '/' + anchor : ''}`
const when = (ms) => new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

async function text(key) {
  if (!docs.has(key)) {
    const res = await get(file(key))
    if (!res.ok) throw new Error(`${label(key)} isn't in the canon`)
    docs.set(key, await res.text())
  }
  return docs.get(key)
}

/** A page rendered once, with every part that belongs to one game marked data-game. */
async function rootOf(key) {
  if (!roots.has(key)) {
    const root = document.createElement('div')
    root.innerHTML = render(await text(key)).html
    if (item(key)?.kind !== 'own') tag(root)
    roots.set(key, root)
  }
  return roots.get(key)
}

function tag(root) {
  // Sections: a heading that names one game makes everything under it that game's, until the next heading at its level.
  let h2 = '', h3 = ''
  for (const el of root.children) {
    const level = /^H([1-4])$/.exec(el.tagName)?.[1]
    if (level === '1') { h2 = ''; h3 = '' }
    else if (level === '2') { h2 = gameOf(el.textContent); h3 = '' }
    else if (level) h3 = gameOf(el.textContent)
    const game = h3 || h2
    if (game) el.dataset.game = game
  }
  // Tables: a column whose heading names one game is that game's; otherwise a row that starts with a game's name is.
  for (const tw of root.querySelectorAll('.tw')) {
    const table = tw.querySelector('table')
    const cols = [...(table.tHead?.rows[0]?.cells ?? [])].map((th) => gameOf(th.textContent))
    if (cols.some(Boolean)) {
      for (const tr of table.rows) [...tr.cells].forEach((c, i) => { if (cols[i]) c.dataset.game = cols[i] })
      if (cols.every((g, i) => g || i === 0)) tw.dataset.gamesOnly = ''
    } else {
      for (const tr of table.tBodies[0]?.rows ?? []) { const g = rowGame(tr); if (g) tr.dataset.game = g }
    }
  }
  for (const card of root.querySelectorAll('.pillar, .office')) {
    const g = GAMES.find((x) => card.classList.contains(x.id))
    if (g) card.dataset.game = g.id
  }
}

/** The text a reader sees under a lens. */
function seen(node, l) {
  if (node.nodeType === 3) return node.textContent
  if (node.nodeType !== 1) return ''
  if (!shows(node.dataset.game, l) || (l === 'shared' && 'gamesOnly' in node.dataset)) return ''
  return [...node.childNodes].map((n) => (n.nodeType === 1 && BLOCK.test(n.tagName) ? ` ${seen(n, l)} ` : seen(n, l))).join('')
}
const BLOCK = /^(UL|OL|LI|TABLE|THEAD|TBODY|TR|TD|TH|P|DIV|SECTION|BLOCKQUOTE|PRE|H[1-6])$/

// ---- the lens
function setLens(next, { push = true } = {}) {
  lens = LENSES.some((l) => l.id === next) ? next : 'all'
  localStorage.setItem('uma-canon-lens', lens)
  document.body.className = 'lens-' + lens
  for (const b of document.querySelectorAll('#lens button')) b.setAttribute('aria-pressed', String(b.dataset.lens === lens))
  if (push) keepLensInUrl()
  note()
  if ($('#q').value) search($('#q').value)
}

function keepLensInUrl() {
  const [path] = location.hash.split('?')
  history.replaceState(null, '', (path || '#/') + (lens === 'all' ? '' : '?lens=' + lens))
  tellHost()
}

function lensBar() {
  const help = (l) => (l.id === 'all' ? 'Every game side by side' : l.id === 'shared' ? 'Only what holds in every game' : `What holds everywhere, plus ${l.label}`) + ` (key ${l.key})`
  $('#lens').innerHTML = LENSES.map((l) => `<button type="button" data-lens="${l.id}" class="${l.id}" aria-pressed="false" title="${escHtml(help(l))}">${escHtml(l.label)}</button>`).join('')
  $('#lens').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setLens(b.dataset.lens) })
}

/** What the lens is hiding on this page, said once at the top. */
function note() {
  const bar = $('#lensnote')
  if (!bar) return
  if (lens === 'all' || route().kind === 'game') { bar.hidden = true; return }
  const own = item(route().key)
  if (own?.kind === 'own') {
    if (own.game === lens) { bar.hidden = true; return }
    bar.className = 'lensnote ' + own.game
    bar.innerHTML = `<b>${escHtml(gameLabel(own.game))}'s own page.</b> Everything here is ${escHtml(gameLabel(own.game))}'s, so the lens leaves it whole. <button type="button">Read it as ${escHtml(gameLabel(own.game))}</button>`
    bar.hidden = false
    bar.querySelector('button').onclick = () => setLens(own.game)
    return
  }
  const hidden = (sel) => [...$('#doc').querySelectorAll(sel)].filter((el) => !shows(el.dataset.game, lens)).length
  const parts = [
    [hidden('thead th[data-game]'), 'column'], [hidden('tbody tr[data-game]'), 'row'],
    [hidden('.pillar[data-game], .office[data-game]'), 'card'], [hidden('h2[data-game], h3[data-game]'), 'section'],
    [lens === 'shared' ? $('#doc').querySelectorAll('.tw[data-games-only]').length : 0, 'table'],
  ].filter(([n]) => n).map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`)
  const who = lens === 'shared' ? 'Shared only' : `${gameLabel(lens)}, and what every game shares`
  const what = lens === 'shared' ? 'that belong to one game' : 'of the other games'
  bar.className = 'lensnote ' + lens
  bar.innerHTML = `<b>${escHtml(who)}.</b> ${parts.length ? `Hiding ${parts.join(', ')} ${what}.` : 'Nothing on this page is hidden.'} <button type="button">Show all three</button>`
  bar.hidden = false
  bar.querySelector('button').onclick = () => setLens('all')
}

// ---- navigation
async function loadManifest() {
  const res = await get('manifest.json')
  if (!res.ok) {
    $('#doc').innerHTML = `<h1>The canon isn't here</h1><p class="lede">${res.status === 404 ? 'Nothing has been published yet.' : `The canon answered ${res.status}.`}</p>`
    throw new Error(`manifest: ${res.status}`)
  }
  manifest = await res.json()
  const groups = []
  for (const i of items()) {
    const g = groups.find((x) => x.name === i.group) ?? groups[groups.push({ name: i.group, items: [] }) - 1]
    g.items.push(i)
  }
  $('#pages').innerHTML = groups.map((g) => {
    const game = GAMES.find((x) => x.label === g.name)?.id ?? ''
    return `<div class="grp${game ? ' ' + game : ''}"${game ? ` data-game-group="${game}"` : ''}>` +
      (g.name ? `<div class="group${g.name === 'Proposals' ? ' drafts' : ''}${game ? ' game ' + game : ''}">${escHtml(g.name)}</div>` : '') +
      g.items.map((i) => `<a href="${link(i.key)}" data-page="${escHtml(i.key)}" class="${i.kind} ${i.game ?? ''}" title="${escHtml(i.about ?? '')}">${escHtml(i.label)}</a>`).join('') + '</div>'
  }).join('')
  const owned = GAMES.filter((g) => manifest.games?.[g.dir]?.length).map((g) => g.label)
  const chips = ['All', ...manifest.groups, ...owned, ...(manifest.proposals.length ? ['Proposals'] : [])]
  if (!chips.includes(group)) group = 'All'
  $('#chips').innerHTML = chips.map((g) => `<button type="button" data-group="${escHtml(g)}" aria-pressed="${g === group}">${escHtml(g)}</button>`).join('')
}

function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?')
  const parts = decodeURIComponent(path).split('/').filter(Boolean)
  const asked = new URLSearchParams(query).get('lens')
  if (parts[0] === 'game') return { kind: 'game', key: 'game/' + parts[1], game: parts[1], anchor: parts[2] ?? '', asked }
  if (parts[0] === 'games') return { kind: 'own', key: `games/${parts[1]}/${parts[2] || 'index'}`, anchor: parts[3] ?? '', asked }
  if (parts[0] === 'proposals') return { kind: 'proposal', key: 'proposals/' + parts[1], anchor: parts[2] ?? '', asked }
  return { kind: 'page', key: parts[0] || 'README', anchor: parts[1] ?? '', asked }
}

/** A link inside the canon becomes a route; one leaving it opens in a new tab. Links are relative to the page's own
 * folder: README.md at the top, pages/, proposals/ and games/<game>/. */
function target(href, key) {
  const m = href.match(/^((?:\.\.\/)*)((?:[\w-]+\/)*)([\w-]+)\.(?:md|html)(?:#(.*))?$/)
  if (!m) return null
  const here = key === 'README' ? [] : key.startsWith('games/') ? key.split('/').slice(0, 2) : [key.startsWith('proposals/') ? 'proposals' : 'pages']
  const at = [...here]
  for (let n = m[1].length / 3; n > 0; n--) at.pop()
  at.push(...m[2].split('/').filter(Boolean))
  const dir = at.join('/'), name = m[3]
  const to = !dir && name === 'README' ? 'README' : dir === 'pages' || (!dir && name !== 'README') ? name : dir === 'proposals' ? 'proposals/' + name : /^games\/[\w-]+$/.test(dir) ? `${dir}/${name}` : null
  return to && { key: to, anchor: m[4] ?? '' }
}
function fixLinks(root, key) {
  for (const a of root.querySelectorAll('a[href]')) {
    const h = a.getAttribute('href')
    const own = target(h, key)
    if (own) a.setAttribute('href', link(own.key, own.anchor))
    else if (h.startsWith('#') && !h.startsWith('#/')) a.setAttribute('href', `#/${key}/${h.slice(1)}`)
    else if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener' }
  }
}

async function show({ keepScroll = false } = {}) {
  const r = route()
  if (r.asked && r.asked !== lens) setLens(r.asked, { push: false })
  else if (!r.asked && lens !== 'all') keepLensInUrl()
  const y = window.scrollY
  const it = item(r.key)
  let body
  try {
    if (r.kind === 'game') {
      if (!GAMES.some((g) => g.id === r.game)) throw new Error(`${r.game} isn't one of the three games`)
      body = await sheet(r.game)
    } else body = (await rootOf(r.key)).cloneNode(true)
  } catch (e) {
    $('#doc').innerHTML = `<h1>Not found</h1><p>${escHtml(e.message)}.</p>`; $('#toc').innerHTML = ''; return
  }
  const h1 = body.querySelector('h1')
  if (h1 && it?.group) {
    const crumb = document.createElement('div')
    crumb.className = 'crumb' + (it.game ? ' ' + it.game : '')
    crumb.innerHTML = escHtml(it.group) + (it.about && it.kind !== 'game' ? ` · <span>${escHtml(it.about)}</span>` : '')
    h1.before(crumb)
  }
  // A game's own page: the same page in the other games, since every game folder has the same page names
  if (r.kind === 'own' && h1) {
    const [, dir, name] = r.key.split('/')
    const others = GAMES.flatMap((g) => {
      const p = g.dir !== dir && manifest.games?.[g.dir]?.find((x) => x.name === name)
      return p ? [`<a class="${g.id}" href="${link(`games/${g.dir}/${name}`)}">${escHtml(g.label)} · ${escHtml(name === 'index' ? 'Overview' : p.label)}</a>`] : []
    })
    if (others.length) {
      const strip = document.createElement('nav')
      strip.className = 'others'
      strip.innerHTML = '<span>In the other games</span>' + others.join('')
      h1.after(strip)
    }
  }
  if (r.kind === 'proposal') {
    const banner = document.createElement('div')
    banner.className = 'draft'
    banner.innerHTML = '<b>A proposal, not canon.</b> Nothing here holds until the owner agrees it and the pages say it. Then the proposal goes.'
    ;(h1 ?? body.firstChild)?.after(banner)
  }
  const list = items()
  const at = list.findIndex((i) => i.key === r.key)
  const prev = list[at - 1], next = list[at + 1]
  $('#doc').replaceChildren(...body.childNodes)
  $('#doc').insertAdjacentHTML('afterbegin', '<div id="lensnote" hidden></div>')
  $('#doc').insertAdjacentHTML('beforeend', `<nav class="pager">${prev ? `<a href="${link(prev.key)}">← ${escHtml(prev.label)}</a>` : '<span></span>'}${next ? `<a href="${link(next.key)}">${escHtml(next.label)} →</a>` : ''}</nav>` +
    `<footer>${r.kind === 'game' ? 'Put together from the pages. To change it, change them.' : `Source: the canon, ${manifest.source === 'local' ? 'local folder' : manifest.source} · last changed ${when(it?.updated ?? manifest.updated)}`}</footer>`)
  fixLinks($('#doc'), r.key)
  const heads = [...$('#doc').querySelectorAll('h2[id]')]
  $('#toc').innerHTML = heads.length ? `<div class="tt">On this page</div>` + heads.map((h) =>
    `<a href="${link(r.key, h.id)}" data-id="${h.id}"${h.dataset.game ? ` data-game="${h.dataset.game}"` : ''}>${escHtml(h.textContent)}</a>`).join('') : ''
  for (const a of document.querySelectorAll('#pages a')) a.classList.toggle('on', a.dataset.page === r.key)
  document.title = `${label(r.key)} · Uma canon`
  note()
  if (r.key !== current) { current = r.key; if (!r.anchor) window.scrollTo(0, 0) }
  if (keepScroll) window.scrollTo(0, y)
  else if (r.anchor) requestAnimationFrame(() => document.getElementById(r.anchor)?.scrollIntoView())
  watchSections()
  tellHost()
}

// ---- one game's sheet: every part of every page that belongs to that game, in reading order
async function sheet(game) {
  const g = GAMES.find((x) => x.id === game)
  const out = document.createElement('div')
  const own = items().filter((x) => x.kind === 'own' && x.game === game)
  out.innerHTML = `<h1>${escHtml(g.label)} · from the shared pages</h1><p class="lede">Everything the shared pages say about ${escHtml(g.label)}, page by page: its column of every side-by-side table, its cards and its own sections. What holds in every game stays on the pages.</p>` +
    (own.length ? `<p class="lede">${escHtml(g.label)}'s own canon: ${own.map((x) => `<a href="${link(x.key)}">${escHtml(x.label)}</a>`).join(' · ')}.</p>` : '')
  let blocks = 0
  for (const i of items().filter((x) => x.kind === 'readme' || x.kind === 'page')) {
    const root = await rootOf(i.key)
    let title = i.label, id = '', h2 = '', picked = []
    const flush = () => {
      if (!picked.length) return
      const sec = document.createElement('section')
      sec.className = 'part'
      sec.innerHTML = `<h2 id="${escHtml(i.key.toLowerCase() + (id ? '-' + id : ''))}"><a class="from" href="${link(i.key, id)}">${escHtml(i.label)}</a>${title === i.label ? '' : ' · ' + escHtml(title)}</h2>`
      for (const el of picked) fixLinks(el, i.key) // a part's links are relative to the page it came from
      sec.append(...picked)
      out.append(sec)
      blocks++
      picked = []
    }
    for (const el of root.children) {
      if (el.tagName === 'H1') continue
      const owner = el.dataset.game ?? ''
      if (el.tagName === 'H2' || (el.tagName === 'H3' && !owner)) {
        flush()
        if (el.tagName === 'H2') h2 = el.textContent
        title = el.tagName === 'H2' ? h2 : `${h2} › ${el.textContent}`
        id = el.id
        continue
      }
      if (owner && owner !== game) continue
      if (owner === game) { picked.push(clean(el)); continue }
      if (el.classList.contains('tw')) { const t = narrow(el, game); if (t) picked.push(t) }
      else if (el.matches('.trio, .pillars')) {
        const cards = [...el.children].filter((c) => c.dataset.game === game).map(clean)
        if (cards.length) { const d = document.createElement('div'); d.className = 'cards'; d.append(...cards); picked.push(d) }
      }
    }
    flush()
  }
  if (!blocks) out.insertAdjacentHTML('beforeend', '<p>Nothing on the pages names this game yet.</p>')
  return out
}

const clean = (el) => {
  const c = el.cloneNode(true)
  for (const x of [c, ...c.querySelectorAll('[data-game], [data-games-only]')]) { delete x.dataset.game; delete x.dataset.gamesOnly }
  return c
}

/** A side-by-side table cut down to its row labels and one game's column, or to the rows that are that game's. */
function narrow(tw, game) {
  const table = tw.querySelector('table')
  const heads = [...(table.tHead?.rows[0]?.cells ?? [])]
  const col = heads.findIndex((th) => th.dataset.game === game)
  const body = [...(table.tBodies[0]?.rows ?? [])]
  const cell = (c, tag = 'td') => (c ? `<${tag}${c.className ? ` class="${c.className}"` : ''}>${c.innerHTML}</${tag}>` : '')
  let head, rows
  if (col >= 0) {
    const keep = heads[0].dataset.game ? [col] : [0, col]
    const kept = body.filter((tr) => tr.cells[col]?.textContent.trim())
    if (!kept.length) return null
    head = keep.map((n) => cell(heads[n], 'th')).join('')
    rows = kept.map((tr) => `<tr>${keep.map((n) => cell(tr.cells[n])).join('')}</tr>`)
  } else {
    const kept = body.filter((tr) => tr.dataset.game === game)
    if (!kept.length) return null
    head = heads.map((th) => cell(th, 'th')).join('')
    rows = kept.map((tr) => `<tr>${[...tr.cells].map((c) => cell(c)).join('')}</tr>`)
  }
  const out = document.createElement('div')
  out.className = 'tw'
  out.innerHTML = `<table>${head ? `<thead><tr>${head}</tr></thead>` : ''}<tbody>${rows.join('')}</tbody></table>`
  return out
}

let observer
function watchSections() {
  observer?.disconnect()
  const marks = [...document.querySelectorAll('#doc h2[id]')]
  observer = new IntersectionObserver((entries) => {
    const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
    if (!top) return
    for (const a of document.querySelectorAll('#toc a')) a.classList.toggle('on', a.dataset.id === top.target.id)
  }, { rootMargin: '-90px 0px -70% 0px' })
  for (const m of marks) observer.observe(m)
}

// ---- search: every page and proposal, by section, words in any order, through the lens, in the chosen group
let group = 'All'
async function sections(key) {
  const out = []
  const base = item(key)?.kind === 'own' ? item(key).game : ''
  let head = { id: '', title: label(key), game: base }, els = []
  const flush = () => { if (els.length) out.push({ key, ...head, els }); els = [] }
  for (const el of (await rootOf(key)).children) {
    if (/^H[1-3]$/.test(el.tagName)) { flush(); head = { id: el.tagName === 'H1' ? '' : el.id, title: el.textContent, game: el.dataset.game ?? base } }
    else els.push(el)
  }
  flush()
  return out
}

async function search(q) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1)
  if (!words.length) { $('#results').hidden = true; $('#chips').hidden = true; $('#pages').hidden = false; return }
  const keys = items().filter((i) => ['readme', 'page', 'own', 'proposal'].includes(i.kind) && (group === 'All' || i.group === group)).map((i) => i.key)
  const all = (await Promise.all(keys.map(sections))).flat().filter((s) => shows(s.game, lens))
  const hits = all.map((s) => ({ ...s, body: s.els.map((el) => seen(el, lens)).join(' ').replace(/\s+/g, ' ').trim() }))
    .filter((s) => words.every((w) => (s.title + ' ' + s.body).toLowerCase().includes(w)))
  const mark = (s) => words.reduce((t, w) => t.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'), escHtml(s))
  const snippet = (body) => { const i = body.toLowerCase().indexOf(words[0]); const from = Math.max(0, i - 50); return (from ? '…' : '') + body.slice(from, from + 150) + '…' }
  const where = lens === 'all' ? '' : ` · ${lens === 'shared' ? 'shared only' : gameLabel(lens)}`
  $('#results').innerHTML = `<div class="tt">${hits.length} ${hits.length === 1 ? 'section' : 'sections'}${escHtml(where)}</div>` + hits.slice(0, 40).map((s) =>
    `<a href="${link(s.key, s.id)}"><b>${escHtml(label(s.key))}</b> › ${mark(s.title)}<span>${mark(snippet(s.body))}</span></a>`).join('')
  $('#results').hidden = false
  $('#chips').hidden = false
  $('#pages').hidden = true
}

let pending
$('#q').addEventListener('input', (e) => { clearTimeout(pending); pending = setTimeout(() => search(e.target.value), 120) })
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; search('') } })
$('#chips').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return
  group = b.dataset.group
  for (const x of $('#chips').children) x.setAttribute('aria-pressed', String(x === b))
  search($('#q').value)
})
document.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === '/') { e.preventDefault(); $('#q').focus(); return }
  const l = LENSES.find((x) => x.key === e.key.toLowerCase())
  if (l) setLens(l.id)
})
window.addEventListener('hashchange', () => { document.documentElement.classList.remove('menu'); show() })

// ---- on a phone the pages and search fold away behind one button
$('.brand').insertAdjacentHTML('beforeend', '<button type="button" id="menu" aria-label="Pages and search">Pages</button>')
$('#menu').onclick = () => document.documentElement.classList.toggle('menu')
if (HOSTED) $('.brand').insertAdjacentHTML('afterbegin', '<a class="back" href="/" target="_top" aria-label="Back to Uma Platform">‹</a>')

// ---- a page changed on disk: reload it, keep the reader's place, and say so
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true }, 2500)
}
if (!HOSTED) new EventSource('/canon/events').onmessage = async (e) => {
  const { name } = JSON.parse(e.data)
  docs.delete(name); roots.delete(name)
  await loadManifest()
  const r = route()
  if (name === r.key || name === 'manifest' || r.kind === 'game') await show({ keepScroll: true })
  else for (const a of document.querySelectorAll('#pages a')) a.classList.toggle('on', a.dataset.page === r.key)
  if ($('#q').value) search($('#q').value)
  if (name !== 'manifest') toast(`Updated: ${label(name)}`)
}

lensBar()
setLens(route().asked ?? localStorage.getItem('uma-canon-lens') ?? 'all', { push: false })
await loadManifest()
await show()
