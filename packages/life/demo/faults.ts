// Finds what's wrong with a screen's layout, and plays days to pass every screen: words cut off or covered, buttons on top of each
// other, too small to tap or past the edge. From the console: `faults()` for this screen, or `await week('largest', 7)` to live a
// week at a text size and hear about every screen on the way. `pages()` opens the ones a day doesn't. For looking, never for tests.
declare global { interface Window { live(days?: number): Promise<string[]>; nap(ms: number): Promise<void>; tap(what: RegExp): Promise<string>; begin(her: RegExp): Promise<unknown>; read(): Promise<string> } }

const TAP = 43.5
const said = (el: Element) => (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 44) || el.className.toString().slice(0, 30)
const meets = (a: DOMRect, b: DOMRect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))

export function faults(): string[] {
  const page = document.querySelector('.ue-root')
  if (!page) return []
  // What's open over the page is all there is, while it's open.
  const root = page.querySelector('[role=dialog], .ue-sheet') ?? page, edge = page.getBoundingClientRect(), out = new Set<string>()
  /** Everything under it is the screen: a tap anywhere goes on. */
  const whole = (el: Element) => { const r = el.getBoundingClientRect(); return el.matches('button') && r.width * r.height > 0.6 * edge.width * edge.height }
  const shown = (el: Element) => { for (let e: Element | null = el; e && e !== root.parentElement; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05 || e.hasAttribute('inert')) return false; const r = e.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2) return false } return el.getClientRects().length > 0 }
  /** Whether there's anything there to see. A thumb's room round a small face covers nothing. */
  const paints = (el: Element) => { const s = getComputedStyle(el); return !el.matches('button') || s.backgroundImage !== 'none' || !/, 0\)$|^transparent$/.test(s.backgroundColor) }
  /** What of it can be seen: a list that scrolls cuts it off, and that's no fault. */
  const inside = (el: Element): { box: DOMRect; scrolls: boolean } => {
    let { left, top, right, bottom } = el.getBoundingClientRect(), scrolls = false
    for (let e = el.parentElement; e && e !== root; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (!/auto|scroll/.test(s.overflowX + s.overflowY) || (e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1)) continue
      const r = e.getBoundingClientRect(); scrolls = true
      // A little in from its edge, for one that's pinned up at a slant.
      left = Math.max(left, r.left + 3); top = Math.max(top, r.top + 3); right = Math.min(right, r.right - 3); bottom = Math.min(bottom, r.bottom - 3)
    }
    return { box: new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top)), scrolls }
  }
  const buttons = [...root.querySelectorAll('button, a[href], input, select')].filter((el) => shown(el) && !whole(el)).map((el) => ({ el, ...inside(el) })).filter(({ box }) => box.width > 1 && box.height > 1)
  for (const { el, box, scrolls } of buttons) {
    const r = el.getBoundingClientRect()
    if (!scrolls && (r.width < TAP || r.height < TAP) && !(el instanceof HTMLInputElement)) out.add(`small: ${said(el)} (${Math.round(r.width)}×${Math.round(r.height)})`)
    if (!scrolls && (box.left < edge.left - 1.5 || box.top < edge.top - 1.5 || box.right > edge.right + 1.5 || box.bottom > edge.bottom + 1.5)) out.add(`past the edge: ${said(el)}`)
  }
  buttons.forEach((a, i) => { for (const b of buttons.slice(i + 1)) if (!a.el.contains(b.el) && !b.el.contains(a.el) && meets(a.box, b.box) > 0.1 * Math.min(a.box.width * a.box.height, b.box.width * b.box.height)) out.add(`on top of each other: ${said(a.el)} + ${said(b.el)}`) })
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!, words = node.textContent!.trim()
    if (!words || el.closest('[aria-hidden=true], svg, .ue-probe') || !shown(el)) continue
    for (let e: Element | null = el; e && e !== root; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (/auto|scroll/.test(s.overflowX + s.overflowY) || s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) break
      if (/hidden|clip/.test(s.overflowX + s.overflowY)) {
        const range = document.createRange(); range.selectNodeContents(node)
        const t = range.getBoundingClientRect(), r = e.getBoundingClientRect()
        if (t.bottom > r.bottom + 2 || t.top < r.top - 2 || t.right > r.right + 2 || t.left < r.left - 2) { out.add(`cut off: “${words.slice(0, 44)}”`); break }
      }
    }
    // Nothing can be found at a point it lets every tap through at.
    if (getComputedStyle(el).pointerEvents === 'none') continue
    const range = document.createRange(); range.selectNodeContents(node)
    const lines = [...range.getClientRects()], { box } = inside(el)
    for (const r of lines) {
      const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2
      if (r.width < 2 || x < box.left || x > box.right || y < box.top || y > box.bottom) continue
      if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom) { out.add(`past the edge: “${words.slice(0, 44)}”`); break }
      const top = document.elementFromPoint(x, y)
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !whole(top.closest('button') ?? top) && paints(top)) { out.add(`covered: “${words.slice(0, 44)}” by ${said(top)}`); break }
    }
  }
  return [...out]
}

export type Size = 'normal' | 'large' | 'largest'
const found = new Map<string, Set<string>>(), passed = new Set<string>()
/** Looks at every screen as it goes by, at this text size, until it's told to stop. */
export function watch(size: Size = 'normal'): () => Record<string, string[]> {
  found.clear(); passed.clear()
  let going = true
  const look = () => {
    const frame = document.querySelector<HTMLElement>('.ue-frame')
    if (!frame) return
    if (size === 'normal') delete frame.dataset.size
    else frame.dataset.size = size
    for (const a of document.getAnimations()) if (Number(a.effect?.getComputedTiming().endTime) < 9000) try { a.finish() } catch { /* it never ends */ }
    const screen = [...document.querySelectorAll('.ue-root section, .ue-root > div > button[class^=ul-], .ue-root [role=dialog]')].map((s) => s.className.toString().split(' ').filter((c) => /^u[el]-/.test(c)).join('.')).filter(Boolean).slice(0, 2).join(' > ') || location.pathname
    passed.add(screen)
    for (const fault of faults()) (found.get(screen) ?? found.set(screen, new Set()).get(screen)!).add(fault)
  }
  const again = () => { if (!going) return; look(); setTimeout(again, 220) }
  again()
  return () => { going = false; return { ...Object.fromEntries([...found].map(([screen, all]) => [screen, [...all].slice(0, 14)])), '(passed)': [...passed].sort() } }
}
const open = async (path: string) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); await window.nap(900) }
/** The pages a day doesn't pass: the calendar, everyone, the album, her page and each of its tabs, messages and the desk. */
export async function pages(): Promise<void> {
  const her = 'hanne'
  for (let i = 0; i < 40 && !document.querySelector('.ue-scene, .ul-day, .ul-fair, .ul-evening'); i++) await window.nap(150)
  if (document.querySelector('.ue-scene')) await window.read()
  await window.nap(900)
  for (const path of ['/life/calendar', '/life/book', '/life/messages', '/life/desk', `/life/her/${her}`, '/journal', '/settings']) {
    await open(path)
    for (const more of document.querySelectorAll<HTMLButtonElement>('[role=tab], .ul-book header button')) { more.click(); await window.nap(500) }
  }
  await open('/home')
}
/** A clock of its own, `speed` times as fast. A window nobody's looking at has its timers slowed to one a second, and a worker's aren't. */
export function quick(speed = 2): void {
  const worker = new Worker(URL.createObjectURL(new Blob(['onmessage=(e)=>setTimeout(()=>postMessage(e.data[0]),e.data[1])']))), waiting = new Map<number, () => void>()
  let n = 1e6
  worker.onmessage = (e: MessageEvent<number>) => { const go = waiting.get(e.data); waiting.delete(e.data); go?.() }
  const slow = window.clearTimeout
  window.setTimeout = ((f: () => void, ms = 0, ...rest: unknown[]) => { waiting.set(++n, () => (f as (...a: unknown[]) => void)(...rest)); worker.postMessage([n, ms / speed]); return n }) as typeof window.setTimeout
  window.clearTimeout = ((id?: number) => { if (id !== undefined && !waiting.delete(id)) slow(id) }) as typeof window.clearTimeout
}
/** Lives so many days at a text size, then opens the other pages, and says what was wrong on the way. */
export async function week(size: Size = 'normal', days = 7): Promise<Record<string, string[]>> {
  const stop = watch(size)
  const log = await window.live(days)
  await pages()
  return { ...stop(), '(days)': [`${log.filter((l) => l.startsWith('—')).length} lived`] }
}
/** A new game in the demo, from an empty device to the first day, meeting Hanne. */
export async function fresh(): Promise<void> {
  const on = async (what: string) => { for (let i = 0; i < 80 && !document.querySelector(what); i++) await window.nap(200) }
  await on('.ue-title button'); await window.nap(600); await window.tap(/^New game/); await window.nap(500)
  if (document.querySelector('.ue-sheet')) await window.tap(/^Start again/)
  await on('input'); await window.begin(/Hanne/); await on('.ul-day, .ul-fair, .ul-first, .ul-evening')
}
Object.assign(window, { faults, watch, pages, week, quick, fresh })
