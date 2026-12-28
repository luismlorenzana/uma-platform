// The story viewer: every book, every Heroine, every chapter script with its branches, the golden stories and the
// owner's verdicts, read from the story's home. Run locally (tools/story-viewer/serve.mjs) it reads the folder; inside
// Uma Platform (/story) it reads the bucket through the API, with the owner's sign-in lent by the page that frames it.
import { escHtml, render } from '../render.mjs'

const HOSTED = location.pathname.startsWith('/story-viewer/')
const host = HOSTED ? window.parent?.umaStory : null
if (HOSTED && !host) { if (window.top === window) location.replace('/story' + location.hash); throw new Error('The story opens inside Uma Platform, at /story') }
const tellHost = () => host?.moved(location.hash)

const api = {
  manifest: HOSTED ? '/api/story/manifest' : '/story/manifest.json',
  file: (p) => (HOSTED ? '/api/story/file?path=' : '/story/file?path=') + encodeURIComponent(p),
  reviews: HOSTED ? '/api/story/reviews' : '/story/reviews',
}
async function request(url, init = {}) {
  const headers = { ...(HOSTED ? await host.headers() : {}), ...(init.headers ?? {}) }
  const res = await fetch(url, { cache: 'no-store', ...init, headers })
  if (!res.ok) throw new Error(`${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`)
  return res
}

const $ = (s) => document.querySelector(s)
const esc = (v) => escHtml(String(v ?? ''))
const GAMES = ['farm', 'quest', 'cyberpunk']
const GAME_NAME = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
const SOUL = /soul-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g
const size = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`)
const day = (ms) => new Date(ms).toISOString().slice(0, 10)
const toast = (text) => { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true }, 2600) }

let M = null            // the manifest
let byPath = new Map()  // path → row
let souls = new Map()   // soul id → { name, game, ... }
let labels = {}         // game → { number: name }
let reviews = { items: {} }
const cache = new Map()

async function load() {
  M = await (await request(api.manifest)).json()
  byPath = new Map(M.files.map((f) => [f.p, f]))
  souls = new Map()
  labels = {}
  for (const b of M.books) {
    labels[b.game] = b.labels ?? {}
    for (const h of b.heroines) if (!souls.has(h.id)) souls.set(h.id, { ...h, game: b.game })
  }
  reviews = await request(api.reviews).then((r) => r.json()).catch(() => ({ items: {} }))
  cache.clear()
}
async function text(path) {
  if (!cache.has(path)) cache.set(path, request(api.file(path)).then((r) => r.text()).catch((e) => { cache.delete(path); throw e }))
  return cache.get(path)
}

// --- names

const gameOf = (path) => path.match(/^(?:books|golden)\/(farm|quest|cyberpunk)\//)?.[1] ?? null
function nameOf(who, game, step) {
  if (who === undefined || who === null) return ''
  if (typeof who === 'number' || /^\d+$/.test(String(who))) return labels[game]?.[String(who)] ?? `#${who}`
  if (souls.has(who)) return souls.get(who).name
  if (who === 'you' || who === 'player' || who === 'captain') return 'You'
  if (step?.name) return step.name
  return String(who)
}
const soulLink = (id) => {
  const s = souls.get(id)
  return s ? `<a href="#/books/${s.game}/heroine/${id}">${esc(s.name)}</a>` : `<code>${esc(id)}</code>`
}
/** A line of story text: escaped, with {{soul-…}} and bare soul IDs shown as names. */
function prose(s) {
  return esc(s).replace(/\{\{(soul-[0-9a-f-]{36})\}\}/g, (_, id) => souls.get(id)?.name ?? id)
    .replace(SOUL, (id) => (souls.has(id) ? soulLink(id) : id))
}

// --- verdicts

const VERDICTS = [['liked', 'Liked'], ['rework', 'Rework'], ['question', 'Question']]
const badge = (path) => { const v = reviews.items?.[path]; return v?.status ? `<span class="badge ${v.status}">${esc(v.status)}</span>` : '' }
function verdictBar(path) {
  const v = reviews.items?.[path] ?? { status: null, note: '' }
  return `<form class="verdict" data-item="${esc(path)}"><span class="tt">Your verdict</span>${VERDICTS.map(([k, l]) =>
    `<button type="button" class="${k}" data-status="${k}" aria-pressed="${v.status === k}">${l}</button>`).join('')}
    <textarea name="note" placeholder="A note (optional)">${esc(v.note ?? '')}</textarea>
    <button type="submit" class="save">Save</button>${v.updatedAt ? `<span class="when">saved ${esc(v.updatedAt.slice(0, 16).replace('T', ' '))}</span>` : ''}</form>`
}
function wireVerdict(root) {
  const form = root.querySelector('form.verdict')
  if (!form) return
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-status]')
    if (!b) return
    const on = b.getAttribute('aria-pressed') === 'true'
    form.querySelectorAll('button[data-status]').forEach((x) => x.setAttribute('aria-pressed', 'false'))
    b.setAttribute('aria-pressed', String(!on))
  })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const status = form.querySelector('button[aria-pressed="true"]')?.dataset.status ?? null
    try {
      const res = await request(api.reviews, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ item: form.dataset.item, status, note: form.note.value }) })
      reviews = await res.json()
      toast(status || form.note.value.trim() ? 'Verdict saved' : 'Verdict cleared')
      show()
    } catch (err) { toast(`Not saved: ${err.message}`) }
  })
}

// --- rendering a file

/** Any JSON, readably: objects as key lists, short lists as chips, long ones numbered, deep parts folded. */
function jsonView(v, depth = 0) {
  if (v === null || v === undefined || v === '') return '<span class="nil">—</span>'
  if (typeof v === 'string') return v.length > 90 ? `<p style="margin:0">${prose(v)}</p>` : prose(v)
  if (typeof v !== 'object') return `<code>${esc(v)}</code>`
  if (Array.isArray(v)) {
    if (!v.length) return '<span class="nil">none</span>'
    if (v.every((x) => typeof x !== 'object' || x === null) && v.every((x) => String(x).length < 60)) return `<div class="chips">${v.map((x) => `<span>${prose(String(x))}</span>`).join('')}</div>`
    const list = `<ol class="items">${v.map((x) => `<li>${jsonView(x, depth + 1)}</li>`).join('')}</ol>`
    return depth >= 2 && v.length > 6 ? `<details class="more"><summary>${v.length} items</summary>${list}</details>` : list
  }
  const keys = Object.keys(v)
  if (!keys.length) return '<span class="nil">—</span>'
  const dl = `<dl class="kv">${keys.map((k) => `<dt>${esc(k)}</dt><dd>${jsonView(v[k], depth + 1)}</dd>`).join('')}</dl>`
  return depth >= 3 && keys.length > 4 ? `<details class="more"><summary>${keys.length} fields</summary>${dl}</details>` : dl
}

/** A scene's steps as a script: narration, lines, the Captain's and the player's choices with their branches. */
function steps(list, game) {
  if (!Array.isArray(list)) return ''
  return list.map((s) => step(s, game)).join('')
}
function step(s, game) {
  if (!s || typeof s !== 'object') return `<p class="cue">${esc(JSON.stringify(s))}</p>`
  if (typeof s.narrate === 'string') return `<p class="narr">${prose(s.narrate)}</p>`
  if (s.line && typeof s.line === 'object') return say(nameOf(s.line.speaker, game), s.line.text, s.line.emote, s.line.speaker)
  if (s.thought && typeof s.thought === 'object') return `<p class="say thought"><b>${esc(nameOf(s.thought.speaker, game))}</b><span class="emote">thinks</span>${prose(s.thought.text ?? '')}</p>`
  if ('say' in s && typeof s.line === 'string') return say(nameOf(s.say, game, s), s.line, s.emote, s.say)
  if (s.emote && typeof s.emote === 'object') return `<p class="cue">${esc(nameOf(s.emote.actor, game))} <span class="emote">${esc(s.emote.emote)}</span></p>`
  if (Array.isArray(s.captain)) return branches('The Captain answers', s.captain, game)
  if (Array.isArray(s.choice)) return branches('You choose', s.choice, game)
  if ('when' in s) {
    return `<div class="cond"><div class="tt">If ${prose(String(s.when))}</div>${steps(s.then, game)}${s.else ? `<div class="tt">Otherwise</div>${steps(s.else, game)}` : ''}</div>`
  }
  if (typeof s.flag === 'string') return `<p class="cue">sets <code>${esc(s.flag)}</code></p>`
  if (typeof s.battle === 'string') return `<p class="cue">battle <code>${esc(s.battle)}</code></p>`
  if (s.battle && typeof s.battle === 'object') {
    const b = s.battle
    const who = (b.side ?? []).map((x) => esc(nameOf(x, game))).join(', ')
    const out = [`<p class="cue">battle: ${esc(b.kind ?? '')}${b.place ? ` at ${esc(b.place)}` : ''}${who ? `, ${who}` : ''}${b.foes?.length ? ` against ${b.foes.map(esc).join(', ')}` : ''}</p>`]
    for (const k of Object.keys(b)) if (Array.isArray(b[k]) && b[k].some((x) => x && typeof x === 'object')) out.push(`<div class="cond"><div class="tt">On ${esc(k)}</div>${steps(b[k], game)}</div>`)
    return out.join('')
  }
  if (s.charm && typeof s.charm === 'object') return `<p class="cue">${esc(nameOf(s.charm.who, game))}'s charm: ${esc(s.charm.good ?? '')}</p>`
  if (Array.isArray(s.bloom)) return `<p class="cue">Bloom: ${s.bloom.map((x) => esc(nameOf(x, game))).join(', ')}</p>`
  return `<pre class="raw">${esc(JSON.stringify(s, null, 1))}</pre>`
}
function say(name, line, emote, who) {
  const you = name === 'You'
  return `<p class="say${you ? ' you' : ''}"><b>${esc(name)}</b>${emote ? `<span class="emote">${esc(emote)}</span>` : ''}${prose(line ?? '')}</p>`
}
function branches(title, options, game) {
  return `<div class="branches"><div class="tt">${esc(title)}</div><ol>${options.map((o) => {
    const tags = [o.tone, o.rapport !== undefined ? `rapport ${o.rapport > 0 ? '+' : ''}${o.rapport}` : '', o.flag ? `sets ${o.flag}` : ''].filter(Boolean)
    return `<li><p class="opt">${prose(o.text ?? '')}${tags.length ? `<span class="tag">${esc(tags.join(' · '))}</span>` : ''}</p><div class="branch">${steps(o.then, game)}</div></li>`
  }).join('')}</ol></div>`
}
function script(doc, game) {
  const { scenes, ...meta } = doc
  return `${jsonView(meta)}${scenes.map((sc) => `<section class="scene"><h3>${esc(sc.beat ?? sc.id ?? 'Scene')}</h3>
    <div class="meta">${[sc.id && sc.beat ? sc.id : '', sc.place ? `at ${sc.place}` : '', sc.trigger ? `when ${Object.entries(sc.trigger).map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ')}` : '',
      Array.isArray(sc.cast) && sc.cast.length ? `with ${sc.cast.map((c) => nameOf(typeof c === 'object' ? c.heroine ?? c.outfit ?? c.who : c, game)).join(', ')}` : ''].filter(Boolean).map(esc).join(' · ')}</div>
    ${steps(sc.steps ?? sc.lines, game)}</section>`).join('')}`
}

/** The golden stories' plain-text format: pieces, directives, dialogue, choices and their replies. */
function road(src) {
  return `<div class="road">${src.replace(/\r\n/g, '\n').split('\n').map((line) => {
    const indent = /^ {2,}/.test(line) ? ' in' : ''
    const t = line.trim()
    if (!t) return ''
    if (/^#\s/.test(t)) { const [id, title] = t.slice(2).split('|').map((x) => x.trim()); return `<h3 class="piece">${esc(title ?? id)} <code>${esc(id)}</code></h3>` }
    if (t.startsWith('//')) return `<p class="note${indent}">${esc(t.slice(2).trim())}</p>`
    if (t.startsWith('@')) return `<div class="${indent.trim()}"><span class="dir">${esc(t)}</span></div>`
    if (t.startsWith('? ')) return `<p class="ask${indent}">${esc(t.slice(2))}</p>`
    if (t.startsWith('- ')) { const [k, v] = t.slice(2).split('|').map((x) => x.trim()); return `<p class="opt${indent}">${esc(v ?? k)}${v ? ` <span class="tag">${esc(k)}</span>` : ''}</p>` }
    const m = t.match(/^([a-z][\w-]*)(?:\s*\[([^\]]+)\])?:\s(.*)$/i)
    if (m) return `<p class="say${indent}"><b>${esc(m[1])}</b>${m[2] ? `<span class="emote">${esc(m[2])}</span>` : ''}${prose(m[3])}</p>`
    return `<p class="narr${indent}">${prose(t)}</p>`
  }).join('')}</div>`
}

/** Links inside a Markdown file point at other story files: show those in the viewer. */
function fixLinks(el, path) {
  const dir = path.split('/').slice(0, -1)
  for (const a of el.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href')
    if (/^(https?:|mailto:|#)/.test(href)) { if (/^https?:/.test(href)) a.target = '_blank'; continue }
    const parts = [...dir]
    for (const seg of href.split('#')[0].split('/')) { if (seg === '..') parts.pop(); else if (seg && seg !== '.') parts.push(seg) }
    // The shared renderer writes a sibling `name.md` link as `name.html`, for the docs sites: map it back.
    const written = parts.join('/'), to = !byPath.has(written) && written.endsWith('.html') && byPath.has(written.slice(0, -5) + '.md') ? written.slice(0, -5) + '.md' : written
    if (byPath.has(to)) a.href = `#/file/${to}`
    else if (M.files.some((f) => f.p.startsWith(to + '/'))) a.href = `#/dir/${to}`
  }
}

// --- pages

const crumbs = (path) => {
  const parts = path.split('/')
  const out = [`<a href="#/">Story</a>`]
  for (let i = 0; i < parts.length - 1; i++) {
    const at = parts.slice(0, i + 1).join('/')
    out.push(i === 1 && parts[0] === 'books' ? `<a href="#/books/${parts[1]}">${esc(GAME_NAME[parts[1]] ?? parts[1])}</a>` : `<a href="#/dir/${esc(at)}">${esc(parts[i])}</a>`)
  }
  return `<div class="crumb ${gameOf(path) ?? ''}">${out.join('<span class="sep">›</span>')}</div>`
}

function home() {
  const counted = Object.values(reviews.items ?? {})
  const n = (s) => counted.filter((v) => v.status === s).length
  return `<h1>${esc(M.title)}</h1>
  <p class="lede">Every book, every Heroine's story and every golden default story, from the story's home${HOSTED ? ' in the cloud' : ' on this machine'}. Last change ${day(M.updated)}.</p>
  <div class="books">${M.books.map((b) => `<a class="book ${b.game}" href="#/books/${b.game}"><b>${esc(b.title)}</b>
    <span>${b.heroines.length} Heroines · ${b.files.toLocaleString()} files · ${size(b.bytes)}</span><span>${b.golden ? `${b.golden} golden-story files` : 'no golden story yet'}${b.updated ? ` · book ${esc(b.updated)}` : ''}</span></a>`).join('')}</div>
  <h2>Your verdicts</h2>
  <p>${counted.length ? `${n('liked')} liked, ${n('rework')} to rework, ${n('question')} questions. <a href="#/verdicts">See them all</a>.` : 'None yet. Every file has a verdict bar at its top.'}</p>
  ${byPath.has('README.md') ? `<h2>About this home</h2><div id="readme"></div>` : ''}`
}

function book(game) {
  const b = M.books.find((x) => x.game === game)
  if (!b) return notFound()
  const top = folders(`books/${game}`)
  return `<div class="crumb ${game}"><a href="#/">Story</a></div><h1>${esc(b.title)}</h1>
  <div class="facts"><span><b>${b.heroines.length}</b> Heroines</span><span><b>${b.files.toLocaleString()}</b> files</span>${b.session ? `<span>session: ${esc(b.session)}</span>` : ''}${b.updated ? `<span>book ${esc(b.updated)}</span>` : ''}</div>
  <p><a href="#/books/${game}/heroines">Every Heroine</a> · <a href="#/golden/${game}">The golden story</a> · <a href="#/dir/books/${game}">Every file</a></p>
  ${listing(`books/${game}`, top, filesIn(`books/${game}`))}
  ${byPath.has(`books/${game}/README.md`) ? `<h2>The book's front page</h2><div id="readme"></div>` : ''}`
}

function heroines(game) {
  const b = M.books.find((x) => x.game === game)
  if (!b) return notFound()
  return `<div class="crumb ${game}"><a href="#/">Story</a><span class="sep">›</span><a href="#/books/${game}">${esc(b.title)}</a></div><h1>Every Heroine</h1>
  <input class="filter" placeholder="Filter by name, group or place" data-filter>
  <table class="list"><thead><tr><th>Name</th><th>Group</th><th>Tier</th><th>Team</th><th>Place</th></tr></thead><tbody>${b.heroines.map((h) =>
    `<tr><td><a href="#/books/${game}/heroine/${h.id}">${esc(h.name)}</a>${h.leader ? ' <span class="badge liked">leads</span>' : ''}</td><td>${esc(h.group ?? '')}</td><td>${esc(h.tier ?? '')}</td><td class="num">${esc(h.team ?? '')}</td><td>${esc(h.place ?? '')}</td></tr>`).join('')}</tbody></table>`
}

function heroine(game, id) {
  const h = souls.get(id) && M.books.find((b) => b.game === game)?.heroines.find((x) => x.id === id)
  if (!h) return notFound()
  const hers = M.files.filter((f) => f.p.startsWith(`books/${game}/`) && (f.h?.includes(id) || f.p.includes(id)))
  const own = hers.find((f) => f.p.endsWith(`/${id}.json`))
  const others = GAMES.filter((g) => g !== game && M.books.find((b) => b.game === g)?.heroines.some((x) => x.id === id))
  return `<div class="crumb ${game}"><a href="#/">Story</a><span class="sep">›</span><a href="#/books/${game}">${esc(GAME_NAME[game])}</a><span class="sep">›</span><a href="#/books/${game}/heroines">Heroines</a></div>
  <h1>${esc(h.name)}</h1>
  <div class="facts">${[['group', h.group], ['tier', h.tier], ['team', h.team], ['place', h.place]].filter(([, v]) => v !== null && v !== '').map(([k, v]) => `<span>${k}: <b>${esc(v)}</b></span>`).join('')}${h.leader ? '<span><b>leads her team</b></span>' : ''}<span><code>${esc(id)}</code></span></div>
  ${others.length ? `<p>Also in ${others.map((g) => `<a href="#/books/${g}/heroine/${id}">${esc(GAME_NAME[g])}</a>`).join(' and ')}.</p>` : ''}
  <h2>Her files <span class="badge question">${hers.length}</span></h2>
  ${hers.length ? fileTable(hers, true) : '<p class="empty">No file in this book names her yet: she plays the golden story.</p>'}
  ${own ? `<h2>${esc(own.p.split('/').slice(-2, -1)[0])}</h2>${verdictBar(own.p)}<div id="own" data-path="${esc(own.p)}"></div>` : ''}`
}

const filesIn = (dir) => M.files.filter((f) => f.p.startsWith(dir + '/') && !f.p.slice(dir.length + 1).includes('/'))
/** The folders right under a folder, with how many files each holds. */
function folders(dir) {
  const prefix = dir ? dir + '/' : ''
  const out = new Map()
  for (const f of M.files) {
    if (!f.p.startsWith(prefix)) continue
    const rest = f.p.slice(prefix.length)
    if (rest.includes('/')) { const k = rest.split('/')[0]; out.set(k, (out.get(k) ?? 0) + 1) }
  }
  return [...out].sort((a, b) => a[0].localeCompare(b[0]))
}
function fileTable(rows, withPath = false) {
  return `<table class="list"><thead><tr><th>File</th><th>Kind</th>${withPath ? '<th>Where</th>' : ''}<th>Size</th></tr></thead><tbody>${rows.map((f) =>
    `<tr data-row="${esc(`${f.t ?? ''} ${f.p} ${f.k ?? ''}`.toLowerCase())}"><td><a href="#/file/${esc(f.p)}">${esc(f.t ?? f.p.split('/').pop())}</a>${badge(f.p)}</td><td>${esc(f.k ?? '')}</td>${withPath ? `<td class="path">${esc(f.p.split('/').slice(2, -1).join('/'))}</td>` : ''}<td class="num">${size(f.b)}</td></tr>`).join('')}</tbody></table>`
}
function listing(dir, subs, files) {
  const many = subs.length + files.length > 12
  return `${many ? '<input class="filter" placeholder="Filter this folder" data-filter>' : ''}
  ${subs.length ? `<table class="list" style="margin-bottom:14px"><thead><tr><th>Folder</th><th>Files</th></tr></thead><tbody>${subs.map(([name, n]) =>
    `<tr class="dir" data-row="${esc(name.toLowerCase())}"><td><a href="#/dir/${esc(`${dir}/${name}`)}">${esc(name)}</a></td><td class="num">${n.toLocaleString()}</td></tr>`).join('')}</tbody></table>` : ''}
  ${files.length ? fileTable(files) : ''}`
}
function dir(path) {
  const subs = folders(path), files = filesIn(path)
  if (!subs.length && !files.length) return notFound()
  return `${crumbs(path + '/x')}<h1>${esc(path.split('/').pop())}</h1>${listing(path, subs, files)}`
}

function golden(game) {
  const rows = M.files.filter((f) => f.p.startsWith(`golden/${game}/`))
  return `<div class="crumb ${game}"><a href="#/">Story</a><span class="sep">›</span><a href="#/books/${game}">${esc(GAME_NAME[game])}</a></div>
  <h1>${esc(GAME_NAME[game])}'s golden story</h1>
  <p class="lede">The road any Heroine plays until her own story is written and wired: her introduction, the bond's tiers, the romance and life after her ending, with placeholders where her own details go.</p>
  ${M.files.some((f) => f.p === 'golden/README.md') ? '<p><a href="#/file/golden/README.md">How the golden stories work</a>, the beat sheet, and how a game plays them</p>' : ''}
  ${rows.length ? fileTable(rows) : '<p class="empty">Not written yet.</p>'}`
}

function verdicts() {
  const rows = Object.entries(reviews.items ?? {}).sort((a, b) => (b[1].updatedAt ?? '').localeCompare(a[1].updatedAt ?? ''))
  return `<div class="crumb"><a href="#/">Story</a></div><h1>Your verdicts</h1>
  ${rows.length ? `<table class="list"><thead><tr><th>File</th><th>Verdict</th><th>Note</th><th>When</th></tr></thead><tbody>${rows.map(([p, v]) =>
    `<tr><td><a href="#/file/${esc(p)}">${esc(byPath.get(p)?.t ?? p)}</a><div class="path" style="font-size:12px;color:var(--muted)">${esc(p)}</div></td><td>${v.status ? `<span class="badge ${esc(v.status)}">${esc(v.status)}</span>` : ''}</td><td>${prose(v.note ?? '')}</td><td class="num">${esc((v.updatedAt ?? '').slice(0, 10))}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">None yet.</p>'}`
}

const notFound = () => `<h1>Not here</h1><p>That page isn't in the story. <a href="#/">Back to the start</a>.</p>`

async function file(path) {
  const row = byPath.get(path)
  if (!row) return notFound()
  return `${crumbs(path)}<h1>${esc(row.t ?? path.split('/').pop())}</h1>
  <div class="facts"><span>${esc(path.split('/').pop())}</span>${row.k ? `<span>${esc(row.k)}</span>` : ''}<span>${size(row.b)}</span><span>changed ${day(row.m)}</span>${(row.h ?? []).slice(0, 8).map((id) => `<span>${soulLink(id)}</span>`).join('')}</div>
  ${path === 'reviews.json' ? '' : verdictBar(path)}
  <div class="tools"><button type="button" data-raw>Show the file as written</button></div>
  <div id="body" data-path="${esc(path)}"><p class="empty">Opening…</p></div>`
}
async function fillBody(el, path) {
  const game = gameOf(path)
  let src
  try { src = await text(path) } catch (e) { el.innerHTML = `<p class="empty">Couldn't open it: ${esc(e.message)}</p>`; return }
  el.className = `book-${game ?? 'none'}`
  el.dataset.raw = src
  if (path.startsWith('reports/') && path.endsWith('.html')) {
    const frame = document.createElement('iframe')
    frame.title = path
    frame.setAttribute('sandbox', '')
    frame.referrerPolicy = 'no-referrer'
    // Keep report markup out of the signed-in viewer. No scripts, forms or external resources.
    frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src data:">${src}`
    frame.style.cssText = 'width:100%;height:75vh;border:0;background:white'
    el.replaceChildren(frame)
    return
  }
  if (path.endsWith('.md')) { el.innerHTML = render(src).html; fixLinks(el, path); return }
  if (path.endsWith('.road') || path.endsWith('.lines')) { el.innerHTML = road(src); return }
  if (path.endsWith('.json')) {
    let doc
    try { doc = JSON.parse(src) } catch { el.innerHTML = `<pre class="raw">${esc(src)}</pre>`; return }
    el.innerHTML = doc && Array.isArray(doc.scenes) ? script(doc, game) : jsonView(doc)
    return
  }
  el.innerHTML = `<pre class="raw">${esc(src)}</pre>`
}

// --- contents and search

function nav(route) {
  const here = '#' + route
  const link = (href, label, count, cls = '') => `<a class="${cls}${here === href ? ' on' : ''}" href="${href}"><span>${esc(label)}</span>${count !== undefined ? `<i>${count}</i>` : ''}</a>`
  const parts = [link('#/', 'The story home'), link('#/verdicts', 'Your verdicts', Object.keys(reviews.items ?? {}).length)]
  for (const b of M.books) {
    parts.push(`<div class="group ${b.game}">${esc(b.title)}</div>`, link(`#/books/${b.game}`, 'The book', b.files.toLocaleString()),
      link(`#/books/${b.game}/heroines`, 'Heroines', b.heroines.length), link(`#/golden/${b.game}`, 'Golden story', b.golden))
    for (const [name, n] of folders(`books/${b.game}/book`)) parts.push(link(`#/dir/books/${b.game}/book/${name}`, name, n, 'sub '))
  }
  const shared = folders('').filter(([name]) => ['kit', 'packets', 'reports'].includes(name))
  if (shared.length) {
    parts.push('<div class="group">Story lane</div>')
    for (const [name, count] of shared) parts.push(link(`#/dir/${name}`, name, count))
    for (const file of filesIn('reports')) parts.push(link(`#/file/${file.p}`, file.t ?? file.p))
  }
  if (byPath.has('CLAUDE.md')) parts.push(link('#/file/CLAUDE.md', 'CLAUDE.md'))

  $('#nav').innerHTML = parts.join('')
}

function search(q) {
  const box = $('#results')
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) { box.hidden = true; $('#nav').hidden = false; return }
  const hit = (s) => words.every((w) => s.includes(w))
  const people = [...souls.values()].filter((h) => hit(h.name.toLowerCase())).slice(0, 12)
  const files = M.files.filter((f) => hit(`${f.t ?? ''} ${f.p} ${f.k ?? ''}`.toLowerCase())).slice(0, 60)
  const mark = (s) => words.reduce((out, w) => out.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>'), esc(s))
  box.innerHTML = `<div class="tt">${people.length + files.length ? 'Found' : 'Nothing found'}</div>${people.map((h) =>
    `<a href="#/books/${h.game}/heroine/${h.id}">${mark(h.name)}<span>${esc(GAME_NAME[h.game])} · Heroine</span></a>`).join('')}${files.map((f) =>
    `<a href="#/file/${esc(f.p)}">${mark(f.t ?? f.p.split('/').pop())}<span>${mark(f.p)}</span></a>`).join('')}`
  box.hidden = false
  $('#nav').hidden = true
}

// --- the router

async function show() {
  const route = decodeURIComponent(location.hash.slice(1) || '/')
  document.documentElement.classList.remove('menu')
  const r = route.split('/').filter(Boolean)
  let html
  if (!r.length) html = home()
  else if (r[0] === 'books' && r.length === 2) html = book(r[1])
  else if (r[0] === 'books' && r[2] === 'heroines') html = heroines(r[1])
  else if (r[0] === 'books' && r[2] === 'heroine') html = heroine(r[1], r[3])
  else if (r[0] === 'golden') html = golden(r[1])
  else if (r[0] === 'verdicts') html = verdicts()
  else if (r[0] === 'dir') html = dir(r.slice(1).join('/'))
  else if (r[0] === 'file') html = await file(r.slice(1).join('/'))
  else html = notFound()
  const doc = $('#doc')
  doc.innerHTML = html
  nav(route)
  const readme = doc.querySelector('#readme')
  if (readme) fillBody(readme, r[0] === 'books' ? `books/${r[1]}/README.md` : 'README.md')
  const body = doc.querySelector('#body') ?? doc.querySelector('#own')
  if (body) fillBody(body, body.dataset.path)
  doc.querySelector('[data-raw]')?.addEventListener('click', (e) => {
    const b = doc.querySelector('#body')
    const raw = b.querySelector('pre.raw.whole')
    if (raw) { fillBody(b, b.dataset.path); e.target.textContent = 'Show the file as written'; return }
    b.innerHTML = `<pre class="raw whole">${esc(b.dataset.raw ?? '')}</pre>`
    e.target.textContent = 'Show it readably'
  })
  doc.querySelector('[data-filter]')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim()
    for (const tr of doc.querySelectorAll('tr[data-row], tbody tr')) tr.hidden = q && !(tr.dataset.row ?? tr.textContent.toLowerCase()).includes(q)
  })
  wireVerdict(doc)
  document.title = `${doc.querySelector('h1')?.textContent ?? 'Uma Story'} · Uma Story`
  if (!sessionStorage.keepScroll) window.scrollTo(0, 0)
  tellHost()
}

async function start() {
  if (HOSTED) $('.brand').insertAdjacentHTML('afterbegin', '<a class="back" href="/" target="_top" aria-label="Back to Uma Platform">‹</a>')
  try { await load() } catch (e) {
    $('#doc').innerHTML = `<h1>The story isn't here</h1><p>${HOSTED ? 'The story hasn\'t been published yet, or your sign-in has lapsed.' : 'Start the viewer with the story folder beside uma-platform, or pull it first: <code>node tools/story-viewer/sync.mjs pull</code>.'}</p><p class="empty">${esc(e.message)}</p>`
    return
  }
  window.addEventListener('hashchange', show)
  $('#q').addEventListener('input', (e) => search(e.target.value))
  document.addEventListener('keydown', (e) => { if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') { e.preventDefault(); $('#q').focus() } })
  $('#results').addEventListener('click', (e) => { if (e.target.closest('a')) { $('#q').value = ''; search('') } })
  $('#menu').addEventListener('click', () => { const on = document.documentElement.classList.toggle('menu'); $('#menu').setAttribute('aria-expanded', String(on)) })
  await show()
  if (!HOSTED) {
    const events = new EventSource('/story/events')
    events.onmessage = async (e) => {
      const changed = e.data
      cache.delete(changed)
      if (changed === 'manifest' || changed === 'reviews.json') { await load(); sessionStorage.keepScroll = '1'; await show(); delete sessionStorage.keepScroll; return }
      const open = $('#doc #body')?.dataset.path ?? $('#doc #own')?.dataset.path
      if (open === changed) { fillBody($(open === $('#doc #body')?.dataset.path ? '#doc #body' : '#doc #own'), changed); toast('Updated from disk') }
    }
  }
}
start()
