// What's wrong with a page as it stands, measured in a real browser: docs/ux.md's "Size and touch" and "Colour", and what's left of
// its "Words" once a game is running. Both functions are sent into the page as text, so each is whole by itself.

export interface PageRules {
  /** The least a thumb needs, in CSS pixels. */
  tap: number
  /** What holds the game's page. Everything's measured against it. */
  root: string
}
export const PAGE_RULES: PageRules = { tap: 44, root: '.ue-root' }

/** Layout, targets, labels and leftovers. One line for each thing wrong. */
export function pageFaults({ tap, root: where }: PageRules): string[] {
  const page = document.querySelector(where) ?? document.body, out = new Set<string>()
  // What's open over the page is all there is, while it's open.
  const root = page.querySelector('[role=dialog], .ue-sheet') ?? page, edge = page.getBoundingClientRect()
  const said = (el: Element) => (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 44) || `<${el.tagName.toLowerCase()} class="${el.className.toString().slice(0, 30)}">`
  const shown = (el: Element) => { for (let e: Element | null = el; e && e !== page.parentElement; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05 || e.hasAttribute('inert')) return false; const r = e.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2) return false } return el.getClientRects().length > 0 }
  /** Everything under it is the screen: a tap anywhere goes on. */
  const whole = (el: Element) => { const r = el.getBoundingClientRect(); return el.matches('button, a') && r.width * r.height > 0.6 * edge.width * edge.height }
  /** Whether there's anything there to see. A thumb's room round a small face covers nothing. */
  const paints = (el: Element) => { const s = getComputedStyle(el); return !el.matches('button, a') || s.backgroundImage !== 'none' || !/, 0\)$|^transparent$/.test(s.backgroundColor) }
  /** What of it can be seen. A list that scrolls cuts it off, and that's no fault. */
  const inside = (el: Element) => {
    let { left, top, right, bottom } = el.getBoundingClientRect(), scrolls = false
    for (let e = el.parentElement; e && e !== page; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (!/auto|scroll/.test(s.overflowX + s.overflowY) || (e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1)) continue
      const r = e.getBoundingClientRect(); scrolls = true
      left = Math.max(left, r.left + 3); top = Math.max(top, r.top + 3); right = Math.min(right, r.right - 3); bottom = Math.min(bottom, r.bottom - 3)
    }
    return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top), scrolls }
  }
  type Box = ReturnType<typeof inside>
  const meets = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  const CONTROL = 'button, a[href], input, select, textarea, [role=button], [role=tab], [role=switch], [role=slider]'
  const controls = [...root.querySelectorAll(CONTROL)].filter((el) => shown(el) && !whole(el)).map((el) => ({ el, box: inside(el) })).filter(({ box }) => box.width > 1 && box.height > 1)
  for (const { el, box } of controls) {
    // A tick box with a label is as big as the two of them.
    const label = el instanceof HTMLInputElement ? el.closest('label') ?? el.labels?.[0] : null, own = el.getBoundingClientRect(), more = label?.getBoundingClientRect()
    const r = { width: Math.max(own.width, more?.width ?? 0), height: Math.max(own.height, more?.height ?? 0) }
    if (!box.scrolls && (r.width < tap - 0.5 || r.height < tap - 0.5)) out.add(`too small for a thumb: ${said(el)} (${Math.round(r.width)}×${Math.round(r.height)})`)
    if (!box.scrolls && (box.left < edge.left - 1.5 || box.top < edge.top - 1.5 || box.right > edge.right + 1.5 || box.bottom > edge.bottom + 1.5)) out.add(`past the edge: ${said(el)}`)
    const name = el.getAttribute('aria-label') ?? (el.getAttribute('aria-labelledby') ? document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent : null) ?? label?.textContent ?? el.textContent ?? ''
    if (!/[\p{L}\p{N}]/u.test(name) && !el.querySelector('img[alt]:not([alt=""])') && !el.getAttribute('title') && !el.getAttribute('placeholder')) out.add(`has no name to read aloud: ${said(el)}`)
  }
  controls.forEach((a, i) => { for (const b of controls.slice(i + 1)) if (!a.el.contains(b.el) && !b.el.contains(a.el) && meets(a.box, b.box) > 0.1 * Math.min(a.box.width * a.box.height, b.box.width * b.box.height)) out.add(`on top of each other: ${said(a.el)} + ${said(b.el)}`) })
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!, words = node.textContent!.trim()
    if (!words || el.closest('[aria-hidden=true], svg, script, style, .ue-probe') || !shown(el)) continue
    const left = /\{\w+\}|\[object \w+\]|\bundefined\b|\bNaN\b/.exec(words)
    if (left) out.add(`a word that never got filled in: “${left[0]}” in “${words.slice(0, 60)}”`)
    const range = document.createRange(); range.selectNodeContents(node)
    const all = range.getBoundingClientRect()
    for (let e: Element | null = el; e && e !== page; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (/auto|scroll/.test(s.overflowX + s.overflowY) || s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) break
      if (!/hidden|clip/.test(s.overflowX + s.overflowY)) continue
      const r = e.getBoundingClientRect()
      if (all.bottom > r.bottom + 2 || all.top < r.top - 2 || all.right > r.right + 2 || all.left < r.left - 2) { out.add(`cut off: “${words.slice(0, 44)}”`); break }
    }
    // Nothing can be found at a point it lets every tap through at.
    if (getComputedStyle(el).pointerEvents === 'none') continue
    const box = inside(el)
    for (const r of range.getClientRects()) {
      const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2
      if (r.width < 2 || x < box.left || x > box.right || y < box.top || y > box.bottom) continue
      if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom) { out.add(`past the edge: “${words.slice(0, 44)}”`); break }
      const top = document.elementFromPoint(x, y)
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !whole(top.closest('button, a') ?? top) && paints(top)) { out.add(`covered: “${words.slice(0, 44)}” by ${said(top)}`); break }
    }
  }
  return [...out]
}

/** Where every word on the page is and how it's drawn, to tell whether anything has moved on since. */
export function wordsNow(where: string): string {
  const page = document.querySelector(where) ?? document.body, walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT), all: string[] = [`${innerWidth}×${innerHeight}`]
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!, words = node.textContent!.trim()
    if (!words) continue
    let clear = 1
    for (let e: Element | null = el; e && e !== page.parentElement; e = e.parentElement) clear *= Number(getComputedStyle(e).opacity)
    const r = el.getBoundingClientRect()
    all.push([words, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), getComputedStyle(el).color, clear.toFixed(1)].join(' '))
  }
  return all.join('\n')
}

/**
 * Words that are hard to read against what's really behind them, from a picture of the page: 4.5 to 1, or 3 to 1 for big ones. It
 * looks at the pixels, so a word over a painting is judged by the painting.
 */
export async function contrastFaults({ picture, root: where }: { picture: string; root: string }): Promise<string[]> {
  const page = document.querySelector(where) ?? document.body, root = page.querySelector('[role=dialog], .ue-sheet') ?? page, out = new Set<string>()
  const image = new Image()
  image.src = picture
  await image.decode()
  const canvas = document.createElement('canvas'), k = image.width / innerWidth
  canvas.width = image.width; canvas.height = image.height
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.drawImage(image, 0, 0)
  const light = (r: number, gr: number, b: number) => { const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(gr) + 0.0722 * f(b) }
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  // Whatever way a colour's written, the canvas knows what it is.
  const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const colour = (css: string) => { dot.clearRect(0, 0, 1, 1); dot.fillStyle = css; dot.fillRect(0, 0, 1, 1); const [r, gr, b, a] = dot.getImageData(0, 0, 1, 1).data; return { r: r!, g: gr!, b: b!, a: a! / 255 } }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!, words = node.textContent!.trim()
    if (!/[\p{L}\p{N}]/u.test(words) || el.closest('[aria-hidden=true], svg, script, style, .ue-probe, :disabled, [aria-disabled=true]')) continue
    const s = getComputedStyle(el)
    let clear = 1, seen = true
    for (let e: Element | null = el; e && e !== page.parentElement; e = e.parentElement) { const c = getComputedStyle(e), r = e.getBoundingClientRect(); clear *= Number(c.opacity); if (c.visibility === 'hidden' || r.width <= 2 || r.height <= 2) seen = false }
    // Something on its way in or out isn't there to be read yet.
    if (!seen || clear < 0.25) continue
    const range = document.createRange(); range.selectNodeContents(node)
    const line = [...range.getClientRects()].find((r) => r.width > 4 && r.height > 6 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && el.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)))
    if (!line) continue
    const { data } = g.getImageData(Math.round(line.left * k), Math.round(line.top * k), Math.max(1, Math.round(line.width * k)), Math.max(1, Math.round(line.height * k)))
    const ink = colour(s.color), inkLight = light(ink.r, ink.g, ink.b)
    // The letters take up less than half of their line, so what's behind them is the middle of what differs from them.
    const behind: { l: number; r: number; g: number; b: number }[] = []
    for (let i = 0; i < data.length; i += 4 * 3) behind.push({ l: light(data[i]!, data[i + 1]!, data[i + 2]!), r: data[i]!, g: data[i + 1]!, b: data[i + 2]! })
    behind.sort((a, b) => Math.abs(b.l - inkLight) - Math.abs(a.l - inkLight))
    const back = behind[Math.floor(behind.length * 0.35)]!, part = clear * ink.a
    const drawn = light(ink.r * part + back.r * (1 - part), ink.g * part + back.g * (1 - part), ink.b * part + back.b * (1 - part)), is = ratio(drawn, back.l)
    const size = parseFloat(s.fontSize), big = size >= 24 || (size >= 18.6 && Number(s.fontWeight) >= 700), needs = big ? 3 : 4.5
    if (is < needs - 0.05) out.add(`hard to read: “${words.replace(/\s+/g, ' ').slice(0, 44)}” (${is.toFixed(1)} to 1, needs ${needs})`)
  }
  return [...out]
}
