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
    const answers = [...document.querySelectorAll<HTMLButtonElement>('.ue-choices button')], next = answers.find((b) => pick?.test(labelled(b))) ?? answers[0] ?? document.querySelector<HTMLButtonElement>('.ue-tap, .ue-earned')
    if (!next && !document.querySelector('.ue-scene')) return `read, ${i} steps`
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
/** Lives a day the way somebody would who likes whoever's got something for them, and says what happened. */
async function live(days = 1, answer?: RegExp) {
  const log: string[] = []
  for (let d = 0; d < days; d++) {
    for (let i = 0; i < 60 && !document.querySelector('.ul-day, .ue-scene'); i++) await nap(100)
    if (document.querySelector('.ue-scene')) { log.push(`morning scene: ${text('.ue-title, .ue-plate')}`); await read(); await nap(700) }
    log.push(`— ${text('.ul-ribbon')} | ${[...document.querySelectorAll('.ul-today li')].map((x) => x.textContent).join(' · ')}`)
    for (let part = 0; part < 2; part++) {
      for (let v = 0; v < 2; v++) {
        const people = [...document.querySelectorAll<HTMLButtonElement>('.ul-person:not(:disabled)')]
        const thread = [...document.querySelectorAll<HTMLButtonElement>('.ul-today li button:not(:disabled):not([data-gone])')][v]
        if (thread) { thread.click(); await nap(500) }
        if (!document.querySelector('.ul-visit')) { const about = [...document.querySelectorAll<HTMLButtonElement>('.ul-person:not(:disabled)')]; if (!about.length && !people.length) continue; about[0]?.click(); await nap(500) }
        if (!document.querySelector('.ul-visit')) continue
        const who = text('.ul-plate b')
        const pick = ['.ul-also .ul-road', '.ul-also .ul-give', '.ul-ways button'].map((q) => document.querySelector<HTMLButtonElement>(q)).find(Boolean)
        const did = pick ? labelled(pick).slice(0, 48) : ''
        pick?.click(); await nap(700)
        const after = text('.ul-after')
        if (after) { document.querySelector<HTMLButtonElement>('.ul-after')!.click(); await nap(500) }
        const scene = document.querySelector('.ue-scene') ? await read() : ''
        await nap(500)
        if (document.querySelector('.ul-page')) { await tap(/Back to the day|Find her/); await nap(400) }
        log.push(`  ${who}: ${did}${after ? ` → ${after.slice(0, 150)}` : ''}${scene && ' [scene]'}`)
      }
      await tap(/^On to /); await nap(part ? 1900 : 1700)
    }
    const planned = ['.ul-card[data-on] .ul-main', '.ul-card .ul-main', '.ul-early'].map((q) => document.querySelector<HTMLButtonElement>(q)).find(Boolean)
    log.push(`  evening: ${text('.ul-evening h2')} → ${planned ? labelled(planned) : 'nothing'}`)
    planned?.click(); await nap(900)
    for (let i = 0; i < 6 && !document.querySelector('.ul-done, .ul-door'); i++) {
      if (document.querySelector('.ue-scene')) { log.push(`  scene: ${await read(answer)}`); await nap(700) }
      else if (has(/Watch it instead/)) { log.push(`  play: ${text('.ul-open b')}`); await tap(/^(?!Watch).*Go on|Watch it instead/); await nap(300); if (has(/Watch it instead/)) await tap(/Watch it instead/); await nap(500) }
      else await nap(500)
    }
    await nap(2400)
    log.push(`  night: ${(text('.ul-done') || text('.ul-door')).slice(0, 230)}`)
    document.querySelector<HTMLButtonElement>('.ul-done, .ul-door')?.click(); await nap(2600)
  }
  return log
}
Object.assign(window, { nap, tap, read, begin, live, seen: () => document.body.innerText.replace(/\n+/g, ' / ').slice(0, 900) })
