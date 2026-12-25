// The canon viewer: reads the canon's Markdown from /canon/ and renders it with the docs' own renderer, in the page.
// Routes are #/<page>/<heading>; the README is #/.
import { render, escHtml, slug } from '/render.mjs'

const $ = (s) => document.querySelector(s)
const docs = new Map()
let manifest = { pages: [] }
let current = null

const url = (name) => (name === 'README' ? '/canon/README.md' : `/canon/pages/${name}.md`)
const label = (name) => (name === 'README' ? 'Start here' : manifest.pages.find((p) => p.name === name)?.label ?? name)
const when = (ms) => new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

async function text(name) {
  if (!docs.has(name)) {
    const res = await fetch(url(name), { cache: 'no-store' })
    if (!res.ok) throw new Error(`${label(name)} isn't in the canon`)
    docs.set(name, await res.text())
  }
  return docs.get(name)
}

async function loadManifest() {
  manifest = await (await fetch('/canon/manifest.json', { cache: 'no-store' })).json()
  document.title = 'Uma canon'
  $('#pages').innerHTML = [['README', 'Start here', 'What Uma is and how the work fits together'], ...manifest.pages.map((p) => [p.name, p.label, p.about])]
    .map(([n, l, a]) => `<a href="#/${n === 'README' ? '' : n}" data-page="${n}" title="${escHtml(a)}">${escHtml(l)}</a>`).join('')
}

function route() {
  const [name, anchor] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/')
  return { name: name || 'README', anchor: anchor || '' }
}

/** A link inside the canon becomes a route; one leaving it opens in a new tab. */
function fixLinks(root, name) {
  for (const a of root.querySelectorAll('a[href]')) {
    const h = a.getAttribute('href')
    const own = h.match(/^(?:pages\/)?([\w-]+)\.(?:md|html)(?:#(.*))?$/)
    if (own) a.setAttribute('href', `#/${own[1] === 'README' ? '' : own[1]}${own[2] ? '/' + own[2] : ''}`)
    else if (h.startsWith('#')) a.setAttribute('href', `#/${name === 'README' ? 'README' : name}/${h.slice(1)}`)
    else if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener' }
  }
}

async function show({ keepScroll = false } = {}) {
  const { name, anchor } = route()
  const y = window.scrollY
  let md
  try { md = await text(name) } catch (e) { $('#doc').innerHTML = `<h1>Not found</h1><p>${escHtml(e.message)}.</p>`; $('#toc').innerHTML = ''; return }
  const { html, toc } = render(md)
  const page = manifest.pages.find((p) => p.name === name)
  const updated = page?.updated ?? manifest.updated
  $('#doc').innerHTML = `${html}<footer>Source: the canon, ${manifest.source === 'local' ? 'local folder' : manifest.source} · last changed ${when(updated)}</footer>`
  fixLinks($('#doc'), name)
  $('#toc').innerHTML = toc.length ? `<div class="tt">On this page</div>` + toc.map(([id, t]) =>
    `<a href="#/${name === 'README' ? 'README' : name}/${id}" data-id="${id}">${escHtml(t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'))}</a>`).join('') : ''
  for (const a of document.querySelectorAll('#pages a')) a.classList.toggle('on', a.dataset.page === name)
  document.title = `${label(name)} · Uma canon`
  if (name !== current) { current = name; if (!anchor) window.scrollTo(0, 0) }
  if (keepScroll) window.scrollTo(0, y)
  else if (anchor) requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView())
  watchSections()
}

let observer
function watchSections() {
  observer?.disconnect()
  const marks = [...document.querySelectorAll('#doc h2[id]')]
  observer = new IntersectionObserver((seen) => {
    const top = seen.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
    if (!top) return
    for (const a of document.querySelectorAll('#toc a')) a.classList.toggle('on', a.dataset.id === top.target.id)
  }, { rootMargin: '-90px 0px -70% 0px' })
  for (const m of marks) observer.observe(m)
}

// Search: every page, by section, words in any order.
const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`|#>]/g, ' ').replace(/\s+/g, ' ').trim()
function sections(name, md) {
  const out = []
  let head = { id: '', title: label(name) }, buf = []
  const flush = () => { if (buf.length) out.push({ name, ...head, body: plain(buf.join(' ')) }); buf = [] }
  for (const line of md.split('\n')) {
    const m = line.match(/^#{1,3}\s+(.*)$/)
    if (m) { flush(); head = { id: slug(m[1]), title: plain(m[1]) } }
    else buf.push(line)
  }
  flush()
  return out
}

async function search(q) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1)
  if (!words.length) { $('#results').hidden = true; $('#pages').hidden = false; return }
  const names = ['README', ...manifest.pages.map((p) => p.name)]
  const all = (await Promise.all(names.map(async (n) => sections(n, await text(n))))).flat()
  const hits = all.filter((s) => words.every((w) => (s.title + ' ' + s.body).toLowerCase().includes(w)))
  const mark = (s) => words.reduce((t, w) => t.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'), escHtml(s))
  const snippet = (body) => { const i = body.toLowerCase().indexOf(words[0]); const from = Math.max(0, i - 50); return (from ? '…' : '') + body.slice(from, from + 150) + '…' }
  $('#results').innerHTML = `<div class="tt">${hits.length} ${hits.length === 1 ? 'section' : 'sections'}</div>` + hits.slice(0, 40).map((s) =>
    `<a href="#/${s.name === 'README' ? 'README' : s.name}/${s.id}"><b>${escHtml(label(s.name))}</b> › ${mark(s.title)}<span>${mark(snippet(s.body))}</span></a>`).join('')
  $('#results').hidden = false
  $('#pages').hidden = true
}

let pending
$('#q').addEventListener('input', (e) => { clearTimeout(pending); pending = setTimeout(() => search(e.target.value), 120) })
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.target.value = ''; search('') } })
document.addEventListener('keydown', (e) => { if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus() } })
window.addEventListener('hashchange', () => show())

// A page changed on disk: reload it, keep the reader's place, and say so.
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true }, 2500)
}
new EventSource('/canon/events').onmessage = async (e) => {
  const { name } = JSON.parse(e.data)
  docs.delete(name)
  await loadManifest()
  if (name === route().name) await show({ keepScroll: true })
  else for (const a of document.querySelectorAll('#pages a')) a.classList.toggle('on', a.dataset.page === route().name)
  if ($('#q').value) search($('#q').value)
  toast(`Updated: ${label(name)}`)
}

await loadManifest()
await show()
