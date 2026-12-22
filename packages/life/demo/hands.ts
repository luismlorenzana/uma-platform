// Plays the demo from the browser's console: await tap(/Go on/), await read(). For looking at screens, never for tests.
const nap = (ms: number) => new Promise((r) => { setTimeout(r, ms) })
const labelled = (b: Element) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim().replaceAll('’', '\'')
async function tap(what: RegExp) {
  for (let i = 0; i < 40; i++) {
    const b = [...document.querySelectorAll('button')].find((x) => !x.disabled && what.test(labelled(x)))
    if (b) { const said = labelled(b); b.click(); await nap(250); return said.slice(0, 60) }
    await nap(80)
  }
  return `No button says ${what}: ${[...document.querySelectorAll('button')].map((b) => labelled(b).slice(0, 30)).join(' | ')}`
}
/** Reads a scene to its end. `pick` chooses an answer by its words; otherwise the first. */
async function read(pick?: RegExp) {
  for (let i = 0; i < 40 && !document.querySelector('.ue-scene'); i++) await nap(80)
  for (let i = 0; i < 600; i++) {
    const answers = [...document.querySelectorAll<HTMLButtonElement>('.ue-choices button')], next = answers.find((b) => pick?.test(labelled(b))) ?? answers[0] ?? document.querySelector<HTMLButtonElement>('.ue-tap, .ue-earned, .ul-tier')
    if (!next && document.querySelector('.ul-day, .ul-page, .ul-visit, .ul-evening, .ul-done, .ul-door, .ul-first')) return `read, ${i} steps`
    next?.click()
    await nap(answers.length ? 380 : 15)
  }
  return 'still reading'
}
/** Starts a new game as Ren, with whoever you name. */
async function begin(her: RegExp) {
  const input = document.querySelector('input')
  if (input) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Ren'); input.dispatchEvent(new Event('input', { bubbles: true })); await nap(200) }
  return [await tap(/That's me/), await tap(her), await read()]
}
const has = (what: RegExp) => [...document.querySelectorAll('button')].some((b) => !b.disabled && what.test(labelled(b)))
const text = (where: string) => document.querySelector(where)?.textContent?.trim() ?? ''
/** Does the best thing on offer with whoever's in front of you, and says what came of it. */
async function call(): Promise<string> {
  const who = text('.ul-plate b')
  const pick = ['.ul-also .ul-road', '.ul-also .ul-give', '.ul-ways button'].map((q) => document.querySelector<HTMLButtonElement>(q)).find(Boolean), did = pick ? labelled(pick).slice(0, 48) : ''
  pick?.click(); await nap(700)
  const after = text('.ul-after')
  if (after) { document.querySelector<HTMLButtonElement>('.ul-after')!.click(); await nap(500) }
  const scene = document.querySelector('.ue-scene') ? await read() : ''
  await nap(500)
  if (document.querySelector('.ul-page')) { await tap(/Back to the day|Find her/); await nap(400) }
  return `  ${who}: ${did}${after ? ` → ${after.slice(0, 260)}` : ''}${scene && ' [scene]'}`
}
/** Lives a day the way somebody would who likes whoever's got something for them, and says what happened. */
async function live(days = 1, answer?: RegExp) {
  const log: string[] = []
  for (let d = 0; d < days; d++) {
    for (let i = 0; i < 60 && !document.querySelector('.ul-day, .ue-scene, .ul-first'); i++) await nap(100)
    if (document.querySelector('.ue-scene')) { log.push('morning scene'); await read(); await nap(700) }
    if (document.querySelector('.ul-first')) {
      log.push(`— ${text('.ul-first')}`); await tap(/^Answer$/); await read(); await nap(700)
      log.push(`  her page: ${text('.ul-sheet').slice(0, 200)}`); await tap(/tomorrow\?$/); await tap(/Back to the evening/); await nap(900)
      log.push(`  night: ${text('.ul-done')}`); document.querySelector<HTMLButtonElement>('.ul-done')?.click(); await nap(2600); continue
    }
    const over = [...document.querySelectorAll('.ul-today, .ul-beside, .ul-calls, .ul-hull:not([data-far])')].filter((x) => { const b = x.getBoundingClientRect(); return b.bottom > innerHeight + 1 || b.right > innerWidth + 1 }).map((x) => x.className)
    log.push(`— ${text('.ul-ribbon')} | ${[...document.querySelectorAll('.ul-today li, .ul-town p[data-news], .ul-where small')].map((x) => x.textContent).join(' · ')} | post ${text('.ul-tools i') || 0}${over.length ? ` | OFF SCREEN: ${over}` : ''}`)
    if (document.querySelector('.ul-set-out')) {
      log.push(`  road: ${text('.ul-beside > div, .ul-beside > p')} → ${text('.ul-town[aria-pressed=true] b')}`)
      await tap(/^Set out$/); await nap(600)
      if (document.querySelector('.ul-visit')) log.push(await call())
    }
    for (let part = 0; part < 2; part++) {
      for (let v = 0; v < 2; v++) {
        const thread = [...document.querySelectorAll<HTMLButtonElement>('.ul-today li button:not(:disabled):not([data-gone])')][v]
        if (thread) { thread.click(); await nap(500) }
        if (!document.querySelector('.ul-visit')) { document.querySelector<HTMLButtonElement>('.ul-person:not(:disabled)')?.click(); await nap(500) }
        if (document.querySelector('.ul-visit')) log.push(await call())
      }
      await tap(/^On to /); await nap(part ? 1900 : 1700)
    }
    const planned = ['.ul-card[data-on] .ul-main', '.ul-card .ul-main', '.ul-early'].map((q) => document.querySelector<HTMLButtonElement>(q)).find(Boolean)
    log.push(`  evening: ${text('.ul-evening h2')} ${text('.ul-owes')} → ${planned ? labelled(planned) : 'nothing'}`)
    planned?.click(); await nap(900)
    for (let i = 0; i < 6 && !document.querySelector('.ul-done, .ul-door'); i++) {
      if (document.querySelector('.ue-scene')) { log.push(`  scene: ${await read(answer)}`); await nap(700) }
      else if (has(/Watch it instead/)) { log.push(`  play: ${text('.ul-open b')}`); await tap(/Watch it instead/); await nap(500) }
      else await nap(500)
    }
    await nap(1900)
    log.push(`  night: ${(text('.ul-done') || text('.ul-door')).slice(0, 260)}`)
    document.querySelector<HTMLButtonElement>('.ul-done, .ul-door')?.click(); await nap(2600)
  }
  return log
}
Object.assign(window, { nap, tap, read, begin, live, seen: () => document.body.innerText.replace(/\n+/g, ' / ').slice(0, 900) })
// Looking at a moment frame by frame, even in a window nobody's looking at: `await hold(() => tap(/On to/), 400)`, then
// `frame(900)`, and `release()`.
const clock = window.setTimeout
/** Does something, then stops every animation at `ms`, and keeps timed screens from moving on. */
async function hold(what: () => unknown, ms: number) {
  window.setTimeout = ((f: () => void, t = 0, ...a: unknown[]) => clock(f, t > 250 && t < 3000 ? t + 20_000 : t, ...a)) as typeof window.setTimeout
  await what(); await new Promise((r) => { clock(r, 140) })
  return frame(ms)
}
const frame = (ms: number) => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ms } return all.length }
const release = () => { window.setTimeout = clock; document.getAnimations().forEach((a) => { try { a.finish() } catch { a.play() } }) }
/** Whether it hides what's behind it. A button's empty corner doesn't. */
const paints = (e: Element) => { const css = getComputedStyle(e); return /^(IMG|svg|path|rect|circle)$/i.test(e.tagName) || css.backgroundImage !== 'none' || !/rgba\(.*, 0\)|transparent/.test(css.backgroundColor) || (!!e.textContent?.trim() && !e.children.length) }
/** Every word you can't read: off the screen, cut by its own box, under something else, or wrapped where it shouldn't be. */
function slips(): string[] {
  const out = new Set<string>(), root = document.querySelector('.ue-root')!, walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const ONE_LINE = '.ul-acts button, .ul-acts span, .ul-calls > small, .ul-tools button, .ul-corner > button, .ul-ticket small, .ul-ticket b, .ul-tabs button, .ul-ribbon b, .ul-ribbon span, .ul-where, .ul-where small, .ul-town > b, .ul-room > small, .ul-signs span, .ul-skips button, .ul-tram button'
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent!.trim(), el = node.parentElement!
    if (!text || el.closest('svg, .ue-hear, [hidden]') || getComputedStyle(el).visibility === 'hidden') continue
    const range = document.createRange(); range.selectNodeContents(node)
    const lines = [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 4), say = (what: string) => out.add(`${what}: "${text.slice(0, 44)}" (${el.closest('[class]')?.className})`)
    if (new Set(lines.map((r) => Math.round(r.top / 6))).size > 1 && el.closest(ONE_LINE)) say('wraps')
    let scrolls = false
    for (let up: HTMLElement | null = el; up && up !== document.body; up = up.parentElement) {
      const css = getComputedStyle(up)
      if (/auto|scroll/.test(css.overflowX + css.overflowY)) {
        // A long list may scroll. Her page's first tab is meant to be read at a glance.
        if (up.closest('.ul-page') && document.querySelector('.ul-tabs [aria-selected="true"], .ul-tabs [aria-pressed="true"]')?.textContent === 'Her' && up.scrollHeight > up.clientHeight + 4) out.add(`her page needs a scroll, by ${up.scrollHeight - up.clientHeight}px`)
        scrolls = true; break
      }
      if (css.overflowX === 'visible' && css.overflowY === 'visible' && css.clipPath === 'none' && (css.webkitMaskImage ?? 'none') === 'none') continue
      const box = up.getBoundingClientRect()
      if (lines.some((r) => r.left < box.left - 2 || r.right > box.right + 2 || r.top < box.top - 3 || r.bottom > box.bottom + 3)) { say(`cut by ${up.className}`); break }
    }
    if (scrolls || getComputedStyle(el).pointerEvents === 'none') continue
    for (const r of lines) {
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) { say('off the screen'); break }
      const over = [0.28, 0.5, 0.74].flatMap((at) => [r.left + 3, r.left + r.width / 4, r.left + r.width / 2, r.left + (r.width * 3) / 4, r.right - 3].map((x) => document.elementFromPoint(x, r.top + r.height * at))).find((e) => e && !el.contains(e) && !e.contains(el) && paints(e))
      if (over) { say(`under ${over.className || over.tagName}`); break }
    }
  }
  return [...out]
}
/** Her page, by name. */
async function page(name: string) {
  await tap(/^Everyone$/); await nap(300)
  const input = document.querySelector<HTMLInputElement>('.ul-find input')!
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, name); input.dispatchEvent(new Event('input', { bubbles: true })); await nap(300)
  await tap(new RegExp(`^${name}`)); await nap(900); release()
}
/** Every one of Life's screens in turn, and what can't be read on each. */
async function tour(): Promise<Record<string, string[]>> {
  const found: Record<string, string[]> = {}, look = async (where: string) => { await nap(1000); release(); await nap(60); const s = slips(); if (s.length) found[where] = s }
  const back = async () => { await tap(/Back to the day|Back to the evening|Find her/); await nap(300) }
  await look('morning')
  const names = [...document.querySelectorAll('.ul-person[aria-label*=","]')].map((b) => b.getAttribute('aria-label')!.split(',')[0]!)
  for (const [button, where] of [[/^(Calendar|Crownwheel|Watch bill)/, 'calendar'], [/^(Phone|Notes|Channel)/, 'messages'], [/^Everyone/, 'everyone']] as const) if (has(button)) { await tap(button); await look(where); await back() }
  if (has(/^Desk/)) { await tap(/^Desk/); await look('desk'); document.querySelector<HTMLButtonElement>('.ul-form .ul-main')!.click(); await look('desk, done'); await tap(/Out you go|Back/); await nap(300) }
  await page('Hanne'); await look('her page'); for (const t of [/^Road$/, /^Ties$/]) { await tap(t); await look(`her page, ${t.source}`) } await tap(/^Her$/)
  if (has(/tonight\?/i)) { await tap(/tonight\?/i); await look('her page, booked') } await back()
  if (has(/^Set out/)) { await tap(/^Set out/); await look('on the road'); if (document.querySelector('.ul-visit')) { document.querySelector<HTMLButtonElement>('.ul-ways button')!.click(); await look('on the road, after'); document.querySelector<HTMLButtonElement>('.ul-after')?.click(); await nap(500); if (document.querySelector('.ue-scene')) await read() } await look('in town') }
  if (!document.querySelector('.ul-visit')) { document.querySelector<HTMLButtonElement>('.ul-person:not(:disabled)')?.click(); await nap(400) }
  if (document.querySelector('.ul-visit')) { await look('a visit'); document.querySelector<HTMLButtonElement>('.ul-ways button')!.click(); await look('a visit, after'); document.querySelector<HTMLButtonElement>('.ul-after')?.click(); await nap(500); if (document.querySelector('.ue-scene')) await read(); await nap(500); if (document.querySelector('.ul-page')) await back() }
  await tap(/^On to /); await nap(1700); await look('afternoon'); await tap(/^On to /); await nap(1700); await look('evening')
  await tap(/An early night/); await look('night')
  return { ...found, seen: [names.join(', ')] }
}
Object.assign(window, { tour, page, hold, frame, release, slips })
