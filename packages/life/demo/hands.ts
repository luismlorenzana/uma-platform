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
Object.assign(window, { nap, tap, read, begin, seen: () => document.body.innerText.replace(/\n+/g, ' / ').slice(0, 900) })
