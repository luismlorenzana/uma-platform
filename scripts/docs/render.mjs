// The docs' one page renderer: Markdown → a desktop HTML page with a sticky nav and an "On this page" column.
// Used by docs/canon/build.mjs (the story canon) and scripts/docs/build.mjs (the ecosystem docs).
// A small Markdown reader: headings, paragraphs, lists, tables, quotes, code fences and raw HTML blocks (a block that
// starts with "<" runs to the next blank line). A table column headed "Uma Farm", "Uma Quest" or "Uma Cyberpunk"
// takes that game's colour. Output holds no date, so a rebuild without an edit changes nothing (docs.test.mjs checks).

export const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[*`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const PILLAR = (t) => (/^(Uma )?Farm\b/.test(t) ? 'farm' : /^(Uma )?Quest\b/.test(t) ? 'quest' : /^(Uma )?Cyberpunk\b/.test(t) ? 'cyber' : '')

/** How relative links are written while a page renders: `pages` are the set's own names, `base` re-bases the rest. With
 * `repo` (a set two folders deep), a link to the repo's root goes to GitHub: the preview serves docs/ only. */
let links = { pages: null, base: '', repo: '' }
const href = (u) => {
  if (/^([a-z]+:|#|\/)/i.test(u)) return u
  const own = u.match(/^([\w-]+)\.md(#.*)?$/)
  if (own && (!links.pages || links.pages.has(own[1]))) return `${links.pages?.get(own[1]) ?? own[1]}.html${own[2] ?? ''}`
  if (links.repo && u.startsWith('../../')) {
    if (!u.startsWith('../../docs/')) return links.repo + u.slice('../../'.length)
    u = '../' + u.slice('../../docs/'.length)
  }
  // the canon's pages open in their built form from the other set
  return links.base + u.replace(/canon\/pages\/([\w-]+)\.md/, 'canon/site/$1.html').replace(/canon\/README\.md/, 'canon/site/index.html')
}

export function inline(s) {
  const keep = []
  const hold = (h) => { keep.push(h); return `\u0000${keep.length - 1}\u0000` }
  s = s.replace(/`([^`]+)`/g, (_, c) => hold(`<code>${escHtml(c)}</code>`))
  s = s.replace(/&(?![a-zA-Z#0-9]+;)/g, '&amp;')
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => hold(`<a href="${href(u)}">${t}</a>`))
  s = s.replace(/(https?:\/\/[^\s<|]*[^\s<|.,;:)])/g, (u) => hold(`<a href="${u}">${u}</a>`))
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
  for (let i = 0; i < 3 && s.includes('\u0000'); i++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => keep[+n])
  return s
}

const cells = (line) => {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  const out = []
  let cur = ''
  let tick = false
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue }
    if (ch === '`') tick = !tick
    if (ch === '|' && !tick) { out.push(cur.trim()); cur = '' } else cur += ch
  }
  out.push(cur.trim())
  return out
}

function table(buf) {
  const hasHead = buf.length > 1 && /^\|?\s*:?-{2,}/.test(buf[1].trim())
  const head = hasHead ? cells(buf[0]) : null
  const rows = (hasHead ? buf.slice(2) : buf).map(cells)
  const cls = (head ?? rows[0]).map((h, i) => (head ? PILLAR(h.replace(/[*]|<[^>]+>/g, '').trim()) : ''))
  const td = (c, i, tag) => {
    const plain = c.replace(/[*]/g, '').trim()
    const pill = tag === 'td' && /^Uma (Farm|Quest|Cyberpunk)$/.test(plain) ? `<span class="pill ${PILLAR(plain)}">${plain}</span>` : null
    return `<${tag}${cls[i] ? ` class="${cls[i]}"` : ''}>${pill ?? inline(c)}</${tag}>`
  }
  let h = '<div class="tw"><table>'
  if (head) h += `<thead><tr>${head.map((c, i) => td(c, i, 'th')).join('')}</tr></thead>`
  h += `<tbody>${rows.map((r) => `<tr>${r.map((c, i) => td(c, i, 'td')).join('')}</tr>`).join('')}</tbody></table></div>`
  return h
}

function list(buf) {
  const items = []
  for (const line of buf) {
    const m = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/)
    if (m) items.push({ ind: m[1].length, ord: /\d/.test(m[2]), text: m[3] })
    else items[items.length - 1].text += ' ' + line.trim()
  }
  let pos = 0
  const build = (ind) => {
    const ord = items[pos].ord
    let h = ord ? '<ol>' : '<ul>'
    while (pos < items.length && items[pos].ind >= ind) {
      if (items[pos].ind > ind) { h = h.replace(/<\/li>$/, '') + build(items[pos].ind) + '</li>'; continue }
      h += `<li>${inline(items[pos].text)}</li>`
      pos++
    }
    return h + (ord ? '</ol>' : '</ul>')
  }
  return build(items[0].ind)
}

const LIST = /^\s*([-*+]|\d+\.)\s/
const blank = (l) => !l.trim()
const blockStart = (l) => /^#{1,4}\s/.test(l) || LIST.test(l) || l.startsWith('|') || l.startsWith('>') || l.startsWith('```') || l.startsWith('<') || /^---+\s*$/.test(l)

export function render(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out = []
  const toc = []
  let i = 0
  while (i < lines.length) {
    const l = lines[i]
    let m
    if (blank(l)) { i++; continue }
    if (l.startsWith('```')) {
      const buf = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++])
      i++
      out.push(`<pre class="flow">${escHtml(buf.join('\n'))}</pre>`)
      continue
    }
    if (l.startsWith('<')) {
      const buf = []
      while (i < lines.length && !blank(lines[i])) buf.push(lines[i++])
      out.push(buf.join('\n'))
      continue
    }
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      const n = m[1].length
      const id = slug(m[2])
      if (n === 2) toc.push([id, m[2].replace(/[*`]/g, '')])
      out.push(`<h${n} id="${id}">${inline(m[2])}</h${n}>`)
      i++
      continue
    }
    if (/^---+\s*$/.test(l)) { out.push('<hr>'); i++; continue }
    if (l.startsWith('>')) {
      const buf = []
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''))
      out.push(`<blockquote>${render(buf.join('\n')).html}</blockquote>`)
      continue
    }
    if (l.startsWith('|')) {
      const buf = []
      while (i < lines.length && lines[i].startsWith('|')) buf.push(lines[i++])
      out.push(table(buf))
      continue
    }
    if (LIST.test(l)) {
      const buf = []
      while (i < lines.length && !blank(lines[i]) && (LIST.test(lines[i]) || /^\s+\S/.test(lines[i]))) buf.push(lines[i++])
      out.push(list(buf))
      continue
    }
    const buf = []
    while (i < lines.length && !blank(lines[i]) && (buf.length === 0 || !blockStart(lines[i]))) buf.push(lines[i++])
    out.push(`<p>${inline(buf.join(' '))}</p>`)
  }
  return { html: out.join('\n'), toc }
}

/** One page. nav: [file, label][]; pages: source name → output name for links inside the set; base: prefix for other
 * relative links (the site folder may sit deeper than its sources); repo: where links to the repo's root go. */
export function page({ name, label, md, nav, brand, sub, home, css, source, pages = null, base = '', repo = '', note = '' }) {
  links = { pages, base, repo }
  const { html, toc } = render(md)
  const h1 = (md.match(/^#\s+(.*)$/m) ?? [, label])[1]
  const bar = nav.map(([n, l]) => `<a href="${n}.html"${n === name ? ' class="on"' : ''}>${l}</a>`).join('')
  const side = toc.map(([id, t]) => `<a href="#${id}">${escHtml(t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'))}</a>`).join('')
  links = { pages: null, base: '', repo: '' }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(h1.replace(/[*`]/g, ''))} · ${brand}</title>
<link rel="stylesheet" href="${css}">
</head>
<body>
<header class="top"><div class="brand"><a href="${home}">${brand}</a><span class="sub">${sub}</span><span class="legend"><i class="farm">Uma Farm</i><i class="quest">Uma Quest</i><i class="cyber">Uma Cyberpunk</i></span></div><nav>${bar}</nav></header>
<div class="wrap"><aside class="toc"><div class="tt">On this page</div>${side}</aside>
<main>
${html}
<footer>Source: <code>${source}</code>${note ? ` · ${note}` : ''}</footer>
</main></div>
</body>
</html>
`
}
