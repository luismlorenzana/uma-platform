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
    if (!next && document.querySelector('.ul-day, .ul-page, .ul-visit, .ul-evening, .ul-done, .ul-door, .ul-first, .ul-fair')) return `read, ${i} steps`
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
    for (let i = 0; i < 60 && !document.querySelector('.ul-day, .ue-scene, .ul-first, .ul-fair'); i++) await nap(100)
    if (document.querySelector('.ue-scene')) { log.push('morning scene'); await read(); await nap(700) }
    if (document.querySelector('.ul-fair')) {
      log.push(`— ${text('.ul-fair h2')}: ${await tap(/^Bring|^Go with/)}`)
      for (const n of [3, 6, 0, 4]) { document.querySelectorAll<HTMLButtonElement>('.ul-booths button')[n]?.click(); await nap(420); log.push(`  ${text('.ul-told-here')}`) }
      document.querySelector<HTMLButtonElement>('.ul-told-here > button')?.click(); await nap(700); log.push(`  ${text('.ul-said')}`)
      document.querySelector<HTMLButtonElement>('.ul-picks button')?.click(); await nap(500); document.querySelector<HTMLButtonElement>('.ul-said .ul-main')?.click(); await nap(1200)
      if (document.querySelector('.ue-scene')) { log.push(`  scene: ${await read(answer)}`); await nap(900) }
      log.push(`  night: ${text('.ul-done').slice(0, 260)}`); document.querySelector<HTMLButtonElement>('.ul-done')?.click(); await nap(2600); continue
    }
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
        // In a place, the day's page is folded under its ribbon.
        const folded = document.querySelector<HTMLButtonElement>('.ul-ribbon [aria-expanded=false]')
        if (folded) { folded.click(); await nap(300) }
        const thread = [...document.querySelectorAll<HTMLButtonElement>('.ul-today li button:not(:disabled):not([data-gone])')][v]
        if (thread) { thread.click(); await nap(500) }
        if (!document.querySelector('.ul-visit')) { document.querySelector<HTMLButtonElement>('.ul-person:not(:disabled)')?.click(); await nap(500) }
        // Or you walk up to her, which takes as long as it takes.
        const near = document.querySelector('.ul-visit') ? undefined : [...document.querySelectorAll<HTMLButtonElement>('[aria-label^="Talk to"]')].find((b) => getComputedStyle(b).visibility !== 'hidden')
        if (near) { near.click(); for (let i = 0; i < 60 && !document.querySelector('.ul-visit'); i++) await nap(100); await nap(400) }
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
Object.assign(window, { hold, frame, release })
