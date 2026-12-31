/// <reference types="node" />
// Plays a built game the way a person does, from the title with a new save, with real presses at a phone's size. It says by which
// minute each promise of the first ten minutes was kept (uma-platform's docs/ecosystem/roadmap.md, "The bar for launch"), and
// that everything's still there once the app has been closed. After the minutes it also looks at Life's own screens that every
// game shares, for the atlas and Uma Design: the messages, her road, and a festival when the run meets one.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expectedPack, lastSave, verifyOpening } from './opening.js'
import { openGame, sleep, type GamePage } from './chrome.js'

/** What a new save has to reach, and by which minute. */
export const BARS = [
  { id: 'scene', by: 2, what: 'a scene with a face, a place and a choice that’s answered' },
  { id: 'fight', by: 5, what: 'a fight won that could have been lost' },
  { id: 'her', by: 8, what: 'a Heroine met, and her page seen' },
  { id: 'calendar', by: 20, what: 'the calendar open, and something to do with her today' },
] as const
export type BarId = (typeof BARS)[number]['id']
/**
 * A robot plays in seconds, so the minutes are a person's: every word once, at a slow reader's pace, and a moment for each press.
 * Where the game itself takes longer than that, such as a long animation, it's the game's time that counts.
 */
export const PACE = { wordsAMinute: 200, press: 1, think: 3 } as const

export interface PlayPage extends GamePage {
  /** Waits for something at a selector, and presses it. */
  touch(selector: string): Promise<void>
  /** How long a person would have been playing. */
  minutes(): number
  /** It's on one of the atlas's routes now. With `path`, that screen has to say the same once the app's been closed and opened: for a fight, the screen that shows what it left behind. */
  at(route: string, path?: string): Promise<void>
  /** What the route is for was done, from start to finish. */
  did(route: string): void
  /** How many of what it should cover are there: Heroines, places, foes. */
  count(route: string, have: number): void
}
export type Fight = (page: PlayPage, how: 'well' | 'badly') => Promise<'won' | 'lost'>

export interface PlayOptions {
  /** Only the empty game template starts directly on part one. */
  startsAt?: 'first-day' | 'opening-1'
  /** The built game: `apps/web/dist`. */
  dist: string
  /** A folder of packs, as `content/packs` is. Without one the game plays its invented scene. */
  packs?: string | undefined
  /** Plays the fight that's open, to its end and out of it: to win, or so badly that it's lost. */
  fight?: Fight
  /** Goes to the first fight from the day, when no scene opens it. */
  toFight?: (page: PlayPage) => Promise<void>
  /** This game's own screens, from the day, before the app is closed. */
  more?: (page: PlayPage) => Promise<void>
  /** A bar that can't be met yet, and the packet that will: `{ fight: 'uma-farm#278' }`. Once it's met, it can't stay here. */
  notYet?: Partial<Record<BarId, string>>
  /** `'minutes'` stops once the promises are kept or missed. Nothing's closed, and there's no second game. */
  only?: 'minutes' | undefined
  /** Writes `run.json` and a picture of each screen here, for the atlas. */
  record?: string | undefined
  /** Told every press and its minute, to see where the time goes. */
  tell?: ((line: string) => void) | undefined
  chrome?: string | undefined
  /** Draws in 3D: see `OpenOptions`. */
  threeD?: boolean | undefined
}
export interface PlayedRoute { id: string; minute: number; path?: string; did: boolean; /** Said the same after the app was closed. Missing when nothing looked. */ kept?: boolean; have?: number; controls: number; words: number; pictures: number; /** How much of the screen is a picture, 0 to 100. */ painted: number }
export interface PlayedBar { id: BarId; by: number; minute?: number; notYet?: string }
export interface Played { verifiedPack?: string; minutes: number; words: number; bars: PlayedBar[]; routes: PlayedRoute[]; faults: string[] }

/** The words a person would read on this screen. A line that's still being typed counts whole. */
const WORDS = `(() => {
  const root = document.querySelector('.ue-root') ?? document.body, walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), lines = new Set(), out = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement, words = node.textContent.trim()
    if (!words || el.closest('.ue-hear, .ue-probe, script, style, svg, [hidden]')) continue
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue
    const line = el.closest('.ue-line')
    if (line) lines.add(line); else out.push(words)
  }
  return [...[...lines].map((l) => l.textContent.trim()), ...out]
})()`
const MEASURE = `(() => {
  const root = document.querySelector('.ue-root') ?? document.body, wide = 24, tall = 12
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight }
  const boxes = [...root.querySelectorAll('*')].filter((e) => e.matches('img, canvas, svg') || getComputedStyle(e).backgroundImage.includes('url(')).map((e) => e.getBoundingClientRect())
  let painted = 0
  for (let i = 0; i < wide * tall; i++) { const x = (i % wide + 0.5) * innerWidth / wide, y = (Math.floor(i / wide) + 0.5) * innerHeight / tall; if (boxes.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) painted++ }
  return { controls: [...root.querySelectorAll('button, a[href], input, select, textarea')].filter(seen).length, pictures: [...root.querySelectorAll('img, canvas')].filter(seen).length, painted: Math.round(100 * painted / (wide * tall)) }
})()`
/** Where a thumb could press it, once it has stopped moving and nothing's on top of it. */
const spot = (find: string) => `(async () => {
  const look = () => {
    const b = ${find}
    if (!b) return null
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const r = b.getBoundingClientRect()
    for (const [i, j] of [[0.5, 0.5], [0.5, 0.25], [0.25, 0.5], [0.75, 0.5], [0.5, 0.75], [0.1, 0.5], [0.9, 0.5]]) {
      const x = r.left + r.width * i, y = r.top + r.height * j, top = document.elementFromPoint(x, y)
      if (top && b.contains(top)) return { x, y }
    }
    return null
  }
  const first = look()
  if (!first) return null
  await new Promise((r) => setTimeout(r, 50))
  const then = look()
  return then && Math.abs(then.x - first.x) + Math.abs(then.y - first.y) < 1 ? then : null
})()`
const saying = (what: string | RegExp) => `[...document.querySelectorAll('button, a[href]')].find((b) => { const t = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim(); return !b.disabled && ${typeof what === 'string' ? `(t === ${JSON.stringify(what)} || t.startsWith(${JSON.stringify(what)}))` : `${what.toString()}.test(t)`} })`
/** It can be pressed, as far as the page says: a mark in a place is hidden while she's out of sight. */
const OPEN = `((b) => !b.disabled && getComputedStyle(b).visibility !== 'hidden')`
const at = (selector: string) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find(${OPEN})`
/** The same words a minute later: "just now" has gone by. */
const lasting = (words: readonly string[]) => words.map((w) => w.replace(/just now|a (?:moment|minute) ago|\d+ (?:seconds?|minutes?|min) ago/gi, '…')).join('\n')

/** What was on a screen and isn't, and what's there now. */
const changed = (was: string, now: string) => {
  const [a, b] = [was.split('\n'), now.split('\n')], few = (words: string[]) => words.slice(0, 4).map((w) => `“${w.slice(0, 60)}”`).join(', ') || 'nothing'
  return `${few(a.filter((w) => !b.includes(w)))} before, ${few(b.filter((w) => !a.includes(w)))} after`
}

/** Which promises were kept, and in time. One that isn't due yet can only wait until it's met. */
export function judge(met: ReadonlyMap<BarId, number>, notYet: Partial<Record<BarId, string>> = {}): { bars: PlayedBar[]; faults: string[] } {
  const faults: string[] = []
  const bars = BARS.map(({ id, by, what }): PlayedBar => {
    const minute = met.get(id), later = notYet[id]
    if (minute === undefined && !later) faults.push(`never came: ${what}, by minute ${by}`)
    if (minute !== undefined && minute > by) faults.push(`too late: ${what}, at minute ${minute} and not by ${by}`)
    if (minute !== undefined && later) faults.push(`${id} is met now, at minute ${minute}, so take it out of \`notYet\``)
    return { id, by, ...(minute !== undefined && { minute }), ...(minute === undefined && later && { notYet: later }) }
  })
  return { bars, faults }
}

const FACE = '.ue-figure:not([data-out]) img, .ue-figure:not([data-out]) canvas, .ue-figure:not([data-out]) svg'
/** A place you walk. A scene's background says where it is too, and there's nothing in it to wait for or walk to. */
const PLACE = '[data-place]:not(.ue-back)'
/** Something's still on its way: a screen, or a place that isn't drawn yet. */
export const ARRIVING = `.ue-wait, ${PLACE}:not([data-ready])`
/** The way to whoever the first days point at, the first of these that's there. */
const FIND = ['.ul-turn', '.ue-earned', '.ul-tier', '.ul-done', '.ul-door', '.ul-after', '.ul-stay', '.ul-visit button:not(.ul-back)', '.ul-person[data-wants]', '.ul-person[data-new]', '[data-place] [aria-label^="Talk to"]', '.ul-today li button', '.ul-ribbon [aria-expanded=false]', '.ul-set-out', '.ul-evening .ul-main', '.ul-early', '.ul-ticket', '.ul-main']
/** The way on through Life's days, the first of these that's there: whatever is open is finished before the day goes on. */
const ONWARD = ['.ul-turn', '.ue-earned', '.ul-tier', '.ue-choices button', '.ue-tap', '.ul-done', '.ul-door', '.ul-after', '.ul-stay', '.ul-evening .ul-main', '.ul-ticket', '.ul-main', '.ul-visit button:not(.ul-back)', '.ul-booths button', '.ue-root button:not(.ul-back, .ue-menu-button, .ul-quiet)']

export async function checkPlaythrough({ dist, packs, startsAt, fight, toFight, more, notYet = {}, only, record, tell, chrome, threeD }: PlayOptions): Promise<Played> {
  const expected = packs ? expectedPack(packs) : undefined
  let verifiedPack: string | undefined
  const game = await openGame({ dist, packs, chrome, threeD }), { page: raw } = game, began = new Date()
  const faults: string[] = [], routes = new Map<string, PlayedRoute>(), met = new Map<BarId, number>(), read = new Set<string>()
  let seconds = 0, words = 0, last = Date.now(), counting = true, thinking = false
  if (record) { rmSync(record, { recursive: true, force: true }); mkdirSync(record, { recursive: true }) }

  /** A person reads what's new, and then their thumb moves. */
  const live = async (moment: number = thinking ? PACE.think : PACE.press) => {
    if (!counting) return
    const fresh = [...new Set(await raw.eval<string[]>(WORDS))].filter((t) => !read.has(t)), n = fresh.join(' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
    for (const t of fresh) read.add(t)
    words += n
    seconds += Math.max((Date.now() - last) / 1000, (n / PACE.wordsAMinute) * 60 + moment)
    last = Date.now()
  }
  const minutes = () => Math.round((seconds / 60) * 10) / 10
  const bar = (id: BarId) => { if (!met.has(id)) met.set(id, minutes()) }
  /** You've met: the card that says so has been and gone. */
  let together = false
  /** The minutes are over, and nobody's counting: the screens that are only there to be seen are looked at now. */
  let late = false
  /** Presses it once a thumb can. With `patience` it gives up after so long and says false, and without it the playthrough stops there. */
  const press = async (what: string, find: string, patience?: number): Promise<boolean> => {
    // A festival comes on its own day, so it's kept wherever the run meets one, the game's own steps too.
    if (late && !routes.has('festival') && await raw.has('.ul-fair').catch(() => false)) await page.at('festival')
    let there: { x: number; y: number } | null = null
    for (const from = Date.now(); !there; await sleep(40)) {
      there = await raw.eval<{ x: number; y: number } | null>(spot(find)).catch(() => null)
      if (!there && patience && Date.now() - from > patience) return false
      if (!there && Date.now() - from > (game.trouble.length ? 4000 : 12_000)) {
        const under = await raw.eval<boolean>(`!!${find}`).catch(() => false), screen = (await raw.eval<string[]>(WORDS).catch(() => [])).join(' · ').slice(0, 240)
        throw new Error(`${what} ${under ? 'is there, but a thumb can’t reach it' : 'never came'}, at minute ${minutes()}. On the screen: ${screen || 'nothing'}${game.trouble.length ? `. It broke: ${game.trouble.slice(0, 3).join(' | ')}` : ''}`)
      }
    }
    // A line that's still typing is read as it comes. The press that finishes it isn't one a reader makes.
    await live(await raw.eval<boolean>(`(${find})?.getAttribute('aria-label') === 'Show the whole line'`) ? 0 : undefined)
    tell?.(`${minutes().toFixed(1).padStart(5)}  ${what}`)
    await game.touch(there.x, there.y)
    await sleep(90)
    return true
  }
  const page: PlayPage = {
    ...raw, minutes,
    async tap(what) { await press(`A button that says ${String(what)}`, saying(what)) },
    async touch(selector) { await press(selector, at(selector)) },
    async press(selector) { const there = await raw.eval<boolean>(`!!${at(selector)}`); if (there) await press(selector, at(selector)); return there },
    async at(route, path) {
      const known = routes.get(route)
      if (known) { if (path !== undefined) known.path ??= path; return }
      await sleep(350)
      const saw = await raw.eval<Pick<PlayedRoute, 'controls' | 'pictures' | 'painted'>>(MEASURE), says = await raw.eval<string[]>(WORDS)
      routes.set(route, { id: route, minute: minutes(), ...(path !== undefined && { path }), did: false, ...saw, words: says.join(' ').split(/\s+/).filter(Boolean).length })
      if (record) writeFileSync(join(record, `${route}.webp`), Buffer.from(await game.shot('webp'), 'base64'))
    },
    did(route) { const r = routes.get(route); if (!r) throw new Error(`"${route}" was done before anybody was there`); r.did = true },
    count(route, have) { const r = routes.get(route); if (!r) throw new Error(`"${route}" was counted before anybody was there`); r.have = have },
  }

  /** A fight that a scene or the day opened, to its end. */
  const fought = async (how: 'well' | 'badly') => {
    if (!fight) throw new Error('A fight opened, and nobody here knows how to play it: give the playthrough a `fight`.')
    thinking = true
    if (expected && !verifiedPack) {
      const save = await uncounted(() => lastSave(raw))
      verifiedPack = verifyOpening(save.opening, expected, startsAt)
    }
    const end = await fight(page, how).finally(() => { thinking = false })
    if (end !== (how === 'well' ? 'won' : 'lost')) faults.push(how === 'well' ? 'the first fight was lost, played well' : 'the first fight can’t be lost: it was won, played badly')
    return end
  }
  const start = async (name: string) => {
    await page.tap(/^New game/)
    if (await raw.has('.ue-sheet')) await page.tap('Start again')
    await raw.until('input'); await page.at('new-game')
    await page.type(name); await page.tap(/^That[’']s me/); page.did('new-game')
    if (await raw.until('.ue-scene', '.ue-cards button') === '.ue-cards button') { await page.touch('.ue-cards button'); await raw.until('.ue-scene') }
  }
  /** Her first scene to its end, through whatever it opens. Says false when it stopped at a fight that was lost. */
  const scene = async (how: 'well' | 'badly', stop?: (line: number) => boolean) => {
    let face = false, place = false, asked = false
    for (let i = 0; i < 900; i++) {
      if (await raw.has('.ue-fight')) { await page.at('fight'); if (await fought(how) === 'lost') return false; page.did('fight'); bar('fight'); continue }
      if (await raw.has('.ue-scene')) {
        face ||= await raw.has(FACE); place ||= await raw.has('.ue-back .ue-place')
        if (stop?.(await raw.eval<number>(`Number(document.querySelector('[data-at]')?.dataset.at ?? 0)`))) return true
        if (await raw.has('.ue-choices button')) { thinking = true; await page.touch('.ue-choices button').finally(() => { thinking = false }); await sleep(300); asked = true; continue }
        // The line after the answer: the choice did something.
        if (asked && face && place) { await live(0); bar('scene') }
        if (await raw.has('.ue-tap')) { await page.touch('.ue-tap'); continue }
      } else if (await raw.has('.ue-earned, .ul-tier')) { await page.touch('.ue-earned, .ul-tier'); together = true; continue } else if (!await raw.has('.ue-wait')) return true
      await sleep(120)
    }
    throw new Error('Her first scene never ended')
  }
  /** Everything a path says, once it has stopped arriving. A place you walk names its doors once it's drawn, and that can take a while. */
  const says = async (path: string) => {
    await raw.go(path)
    let now = '', same = 0
    for (let i = 0; i < 200; i++) {
      await sleep(150)
      const arriving = await raw.has(ARRIVING), next = lasting(await raw.eval<string[]>(WORDS))
      same = next && next === now && !arriving ? same + 1 : 0
      if (same >= (await raw.has(PLACE) ? 3 : 1)) return next
      now = next
      if (i >= 40 && !arriving) return now
    }
    return now
  }
  const uncounted = async <T,>(work: () => Promise<T>): Promise<T> => { counting = false; try { return await work() } finally { counting = true; last = Date.now() } }

  const day = () => lastSave(raw).then(save => save.day).catch(() => 0)
  /** Presses the first of these that's there. Says false when none is, and while a place is still being built: you'd wait and walk. */
  const onward = async (ways: readonly string[]) => {
    const next = await raw.eval<string | null>(`document.querySelector(${JSON.stringify(ARRIVING)}) ? null : ${JSON.stringify(ways)}.find((s) => [...document.querySelectorAll(s)].some(${OPEN})) ?? null`)
    if (!next) { await sleep(120); return false }
    // You may be walking up to her, and there. What was the way on a moment ago is under her visit now, so it's asked again.
    if (!await press(next, at(next), 700)) return false
    for (let j = 0; j < 30 && next === '.ul-turn' && await raw.has('.ul-turn'); j++) await sleep(80)
    return true
  }
  /** Goes on through the first days, to whoever they point at, until something's true. Three days is long enough to wait for anybody. */
  const goOn = async (there: () => Promise<boolean>) => {
    for (let i = 0; i < 240; i++) {
      if (await there()) return true
      if (await raw.has('.ue-scene')) { await scene('well'); continue }
      if (await day() > 3) return false
      await onward(FIND)
    }
    return false
  }
  const herPage = () => raw.has('.ul-page h1')
  /**
   * Back on the day, and whatever it has with her: a line that names her, or the day's own way on when she's already coming along. Once
   * she's been seen today, it's the evening that's left, and her page is where that's asked.
   */
  const withHerToday = async (her: string) => {
    const name = JSON.stringify(her.toLowerCase()), says = `document.querySelector('.ue-root').innerText.toLowerCase().includes(${name})`
    const offer = `(() => { const all = [...document.querySelectorAll('.ue-root button')].filter((b) => (${OPEN})(b) && !b.matches('.ue-menu-button, .ul-done, .ul-door, .ul-ticket, .ul-early')); return all.find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').toLowerCase().includes(${name})) ?? (${says} ? all.find((b) => b.matches('.ul-main, [data-main]')) : undefined) })()`
    await sleep(400)
    // She may be in a place that isn't drawn yet.
    for (let i = 0; i < 150 && await raw.has(ARRIVING); i++) await sleep(100)
    const words = async () => (await raw.eval<string[]>(WORDS)).join(), was = await words()
    if (await raw.eval<boolean>(`!!${offer}`)) {
      await press('Something to do with her today', offer)
      // In a place you walk, she may be a few seconds away.
      for (let i = 0; i < 70; i++) { if (await words() !== was && await raw.eval<boolean>(`${says} && !document.querySelector('.ue-wait')`)) return true; await sleep(100) }
      await raw.go('/home'); await raw.until('.ue-menu-button')
    }
    await page.touch('.ue-menu-button'); await page.tap('Everyone'); await page.tap(/lately\?$/); await page.touch('.ul-port[data-known]'); await raw.until('.ul-page h1')
    // The first button asks for tonight when she's free, and only goes back to the day when she isn't.
    if (await raw.has('.ul-acts .ul-pinned')) return true
    await page.touch('.ul-acts .ul-main'); await sleep(200)
    return raw.has('.ul-acts .ul-pinned')
  }
  /**
   * The day goes on, and so does tomorrow, to the evening that was promised and the morning after it. The app's closed in the middle of
   * that evening, and it's still that evening when it opens.
   */
  const promisedEvening = async (her: string, on: number) => {
    const withHer = async () => (await raw.eval<string>(`(() => { const e = document.querySelector('.ul-evening'); return [e?.innerText, ...[...e?.querySelectorAll('[aria-label], [alt]') ?? []].map((x) => x.getAttribute('aria-label') ?? x.getAttribute('alt'))].join(' ') })()`)).toLowerCase().includes(her.toLowerCase())
    let promised: boolean | undefined, seen = ''
    await raw.go('/home')
    for (let i = 0; i < 240; i++) {
      const now = await day()
      if (now > on) { page.did('day'); if (routes.has('evening')) page.did('evening'); break }
      if (await raw.has('.ul-evening')) {
        await page.at('evening')
        if (now === on && promised === undefined) {
          promised = await withHer()
          if (!promised) seen = (await raw.eval<string[]>(WORDS)).join(' · ').slice(0, 240)
          await raw.go('/'); await page.tap(/^Continue/); await raw.until('.ul-evening')
          routes.get('evening')!.kept = await withHer() === promised
          if (!routes.get('evening')!.kept) faults.push('closed in the middle of an evening, it opened on another')
        }
      }
      await onward(ONWARD)
    }
    if (!promised) faults.push(promised === false ? `the evening she was promised came, and she wasn’t in it. On the screen: ${seen}` : 'the evening that was promised never came')
  }

  let promisedOn = 0
  try {
    await raw.go('/'); await raw.until('.ue-title button')
    last = Date.now()
    await page.at('title')
    await start('Rook'); page.did('title')
    await page.at('scene')
    await scene('well'); page.did('scene')
    // Her page opens by itself the moment you know anybody, which is how you learn there is one.
    const known = await goOn(herPage)
    let her: string | undefined
    if (known) {
      her = await raw.eval<string>(`document.querySelector('.ul-page h1').textContent.trim()`)
      await page.at('her', await raw.eval<string>('location.pathname')); await live(0); bar('her')
      await page.touch('.ul-tabs button:nth-child(2)'); page.did('her')
      await page.tap(/^Close$/)
    }
    // Her own chapters come before the two of you meet. She's the one to go and find.
    if (!await goOn(async () => together && !await raw.has('.ue-scene, .ue-earned, .ul-tier, .ue-wait'))) { her = undefined; faults.push('nobody could be met in the first three days') }
    // Now her page has something for the two of you, so it opens once more.
    if (her && !await herPage()) await sleep(700)
    if (await herPage()) await page.tap(/^Close$/)

    await raw.go('/home'); await raw.until('.ue-menu-button')
    await page.at('day', '/home')
    if (toFight && !met.has('fight')) {
      await toFight(page); await page.at('fight')
      if (await fought('well') === 'won') { page.did('fight'); bar('fight') }
      await raw.go('/home'); await raw.until('.ue-menu-button')
    }
    await page.touch('.ue-menu-button'); await raw.until('.ue-menu nav button'); await page.at('menu', '/menu')
    const places = await raw.eval<string[]>(`[...document.querySelectorAll('.ue-menu nav button b')].map((b) => b.textContent.trim())`)
    await page.tap(places[1] ?? 'Calendar'); page.did('menu')
    await raw.until('.ul-week'); await page.at('calendar', '/life/calendar')
    if (her) {
      // A day that turns to face you, or a week to pin a face on.
      if (await raw.has('.ul-turner')) { await page.touch('.ul-turner:not([data-back])'); await page.touch('.ul-tray button') }
      else { await page.touch('.ul-tray button'); await page.touch('.ul-note[data-day]:not([data-now])') }
      await raw.until('.ul-slot[data-pinned]', '.ul-tray button[aria-pressed=true]'); page.did('calendar'); promisedOn = await day() + 1
      // The calendar has to be gone first: her name's on the day that was just promised, and a press there takes it back.
      await page.touch('.ul-back'); await raw.until('.ue-root:not(:has(.ul-week)) .ue-menu-button')
      // Met on the day's last hour, it's tomorrow that has something for the two of you.
      for (let i = 0; i < 2 && !met.has('calendar'); i++) {
        if (await withHerToday(her)) { await live(0); bar('calendar'); break }
        const today = await day()
        await raw.go('/home'); await raw.until('.ue-menu-button')
        for (let j = 0; j < 60 && await day() === today; j++) await onward(ONWARD)
      }
    }

    // Now the rest, with nobody counting: each place in the menu opens and does what it's for.
    if (only !== 'minutes') await uncounted(async () => {
      late = true
      if (places.includes('Everyone')) {
        await raw.go('/menu'); await page.tap('Everyone'); await raw.until('.ul-book'); await page.at('album', '/life/book')
        page.count('album', await raw.eval<number>(`(document.querySelector('.ul-find')?.innerText.match(/\\d+/g) ?? []).reduce((sum, n) => sum + Number(n), 0)`))
        if (her) { await page.tap(/lately\?$/); await page.touch('.ul-port[data-known]'); await raw.until('.ul-page h1'); page.did('album') }
      }
      await raw.go('/menu'); await page.tap('Journal'); await raw.until('.ue-journal button'); await page.at('journal', '/journal'); await page.touch('.ue-journal button'); await raw.until('.ue-scene[data-mode=replay]'); page.did('journal')
      if (places.includes('The light')) { await raw.go('/menu'); await page.tap('The light'); await raw.until('[data-side]'); await page.at('light', '/light'); page.did('light') }
      await raw.go('/settings'); await raw.until('.ue-settings-page [aria-pressed=false]'); await page.at('settings', '/settings'); await page.touch('.ue-settings-page [aria-pressed=false]'); page.did('settings')
      if (her) {
        await promisedEvening(her, promisedOn)
        // The morning after: what came while you were out, and her road so far on her page.
        await raw.go('/life/messages'); await raw.until('.ul-mail'); await page.at('messages', '/life/messages')
        if (await raw.has('.ul-mail li[data-kind]')) page.did('messages')
        await raw.go(routes.get('her')!.path!); await raw.until('.ul-page h1')
        await press('Her road', `[...document.querySelectorAll('.ul-tabs button')].find((b) => b.textContent.trim() === 'Road')`)
        await raw.until('.ul-road-list'); await page.at('road')
        if (await raw.has('.ul-road-list li')) page.did('road')
      }
      await more?.(page)

      // The app is closed. Everything that was there has to be there when it opens.
      const paths = [...routes.values()].filter((r) => r.path !== undefined), before = new Map<string, string>()
      for (const r of paths) before.set(r.id, await says(r.path!))
      await raw.go('/'); await page.tap(/^Continue/); routes.get('title')!.kept = true
      for (const r of paths) {
        const was = before.get(r.id)!, now = await says(r.path!)
        r.kept = now === was
        if (!r.kept) faults.push(`${r.id} says something else after the app is closed and opened. On the screen: ${changed(was, now)}`)
      }
      // Your name's at the top of the menu.
      routes.get('new-game')!.kept = !!routes.get('menu')?.kept

      // A second game: closed in the middle of a scene, it opens on the same line. And a fight played badly is lost.
      await raw.go('/'); await raw.until('.ue-title button')
      await start('Wren')
      let left = 0
      await scene('well', (line) => { left = line; return line >= 3 })
      await raw.go('/'); await page.tap(/^Continue/); await raw.until('.ue-scene')
      const back = await raw.eval<number>(`Number(document.querySelector('[data-at]')?.dataset.at ?? -1)`), opening = routes.get('scene')!
      opening.kept = back === left
      if (!opening.kept) faults.push(`closed on line ${left} of a scene, it opened on line ${back}`)
      if (met.has('fight')) {
        const whole = await scene('badly')
        if (whole && toFight) { await raw.go('/home'); await toFight(page); await fought('badly') } else if (whole) faults.push('the first fight can’t be lost: it was won, played badly')
      }
    })
  } catch (error) { faults.push(error instanceof Error ? error.message : String(error)) } finally {
    for (const words of game.trouble) faults.push(`broke: ${words}`)
    await game.close()
  }

  if (expected && !verifiedPack) faults.push('No verified opening at the first fight')
  const judged = judge(met, notYet), played: Played = { ...(verifiedPack && { verifiedPack }), minutes: minutes(), words, bars: judged.bars, routes: [...routes.values()], faults: [...new Set([...faults, ...judged.faults])] }
  if (record) writeFileSync(join(record, 'run.json'), `${JSON.stringify({ schema: 1, at: `${began.toISOString().slice(0, 16)}Z`, ...played }, null, 1)}\n`)
  return played
}

/** One line for each bar, and one for each thing wrong. */
export const sayPlayed = ({ verifiedPack, bars, minutes, words, routes, faults }: Played): string[] => [
  ...(verifiedPack ? ['Pack: verified ' + verifiedPack] : []),
  ...bars.map((b) => `  by minute ${String(b.by).padStart(2)}  ${b.minute !== undefined ? `minute ${b.minute}` : b.notYet ? `not yet: ${b.notYet}` : 'never'}  ${BARS.find(({ id }) => id === b.id)!.what}`),
  ...faults.map((f) => `  ✗ ${f}`),
  `Play: ${routes.length} screens, ${words} words, ${minutes} minutes for a person, ${faults.length} faults`,
]
