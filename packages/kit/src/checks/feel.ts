// Plays a built game in the Chrome that's on this machine, looks at every screen it passes at each phone size and text size, and
// says what breaks docs/ux.md.
import { drawn, openGame, PHONES, sleep, type GamePage } from './chrome.js'
import { contrastFaults, PAGE_RULES, pageFaults, wordsNow, type PageRules } from './page.js'

export const TEXT_SIZES = ['normal', 'largest'] as const
export interface FeelFault { screen: string; at: string; says: string }
export interface FeelPage extends GamePage {
  /** Checks the screen as it is, at every size. The name is for the report. */
  look(screen: string): Promise<void>
}
export type Walk = (page: FeelPage) => Promise<void>

/** The game sizes its own frame when it hears that the phone's size has changed, which is a moment after it has. A page without one is as it is. */
const FITS = (width: number) => `(async () => {
  const frame = document.querySelector('.ue-frame'), fits = () => innerWidth === ${width} && (!frame || Math.abs(frame.getBoundingClientRect().width - innerWidth) < 1)
  for (const from = performance.now(); !fits() && performance.now() - from < 3000;) await new Promise((r) => setTimeout(r, 30))
  for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r))
})()`

export interface FeelOptions {
  /** The built game: `apps/web/dist`. */
  dist: string
  walk?: Walk
  rules?: Partial<PageRules>
  /** What's allowed after all, each with why. */
  allow?: readonly { fault: RegExp; screen?: RegExp; why: string }[]
  chrome?: string
  /** Draws in 3D: see `OpenOptions`. */
  threeD?: boolean
}
/** Every fault on the way, and every screen that was looked at. */
export async function checkFeel({ dist, walk = opening, rules, allow = [], chrome, threeD }: FeelOptions): Promise<{ faults: FeelFault[]; screens: string[] }> {
  const game = await openGame({ dist, chrome, threeD, still: true }), all: PageRules = { ...PAGE_RULES, ...rules }
  const found: FeelFault[] = [], screens: string[] = []
  const page: FeelPage = {
    ...game.page,
    async look(screen) {
      screens.push(screen)
      const add = (at: string, says: string[]) => { for (const s of says) if (!allow.some((a) => a.fault.test(s) && (!a.screen || a.screen.test(screen)))) found.push({ screen, at, says: s }) }
      for (const phone of ['small', 'phone'] as const) for (const text of ['largest', 'normal'] as const) {
        await game.size(phone)
        await page.eval(`(() => { const f = document.querySelector('.ue-frame'); if (f) { if (${JSON.stringify(text)} === 'normal') delete f.dataset.size; else f.dataset.size = ${JSON.stringify(text)} } })()`)
        await sleep(160)
        await page.eval(FITS(PHONES[phone][0]))
        // Whatever comes in is in, so it's judged where it lands.
        await page.eval(`document.getAnimations().forEach((a) => { if (Number(a.effect?.getComputedTiming().endTime) < 9000) try { a.finish() } catch {} })`)
        const at = `${PHONES[phone].join('×')}, ${text} text`
        add(at, await page.eval<string[]>(`(${pageFaults.toString()})(${JSON.stringify(all)})`))
        if (phone !== 'phone') continue
        // Only a picture of the page as it still is can be judged. One that never holds still is judged as it goes.
        const now = `(${wordsNow.toString()})(${JSON.stringify(all.root)})`
        for (let i = 1; ; i++) {
          const { picture, was } = await drawn<string>(game, now)
          const [says, is] = await page.eval<[string[], string]>(`(async () => [await (${contrastFaults.toString()})(${JSON.stringify({ root: all.root, picture: `data:image/png;base64,${picture}` })}), ${now}])()`)
          if (is === was || i === 12) { add(at, says); break }
          await sleep(120)
        }
      }
      add('with less movement', await page.eval<string[]>(`[...new Set(document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).map((a) => 'still moving: ' + (a.effect?.target?.className?.toString?.() || a.animationName)))]`))
    },
  }
  try {
    await page.go('/')
    await walk(page)
    for (const words of game.trouble) found.push({ screen: 'the whole walk', at: 'anywhere', says: `broke: ${words}` })
  } finally { await game.close() }
  return { faults: found, screens }
}

/** The way everybody starts: the title, the settings, a new game, her first scene to its end, the day, and every page in the menu. */
export const opening: Walk = async (page) => {
  await page.until('.ue-title button'); await page.look('the title')
  await page.tap('Settings'); await page.until('.ue-settings-page, .ue-pick'); await page.look('settings')
  await page.go('/'); await page.until('.ue-title button')
  await page.tap(/^New game/); await page.until('input'); await page.look('your name')
  await page.type('Rook'); await page.tap(/^That[’']s me/)
  if (await page.until('.ue-scene', '.ue-cards button') === '.ue-cards button') { await page.look('who comes first'); await page.press('.ue-cards button'); await page.until('.ue-scene') }
  const seen = new Set<string>(), once = async (what: string, name: string) => { if (!seen.has(name) && await page.has(what)) { seen.add(name); await page.look(name) } }
  for (let i = 0; i < 900; i++) {
    await once('.ue-scene', 'her first scene'); await once('.ue-choices button', 'a choice'); await once('.ue-earned, .ul-tier', 'a new tier')
    if (!await page.press('.ue-choices button, .ue-earned, .ul-tier, .ue-tap')) { if (!await page.has('.ue-scene, .ue-wait')) break; await sleep(200) }
  }
  await page.go('/home'); await sleep(900); await page.look('the day')
  await page.go('/menu'); await page.until('.ue-root button'); await page.look('the menu')
  const places = await page.eval<string[]>(`[...document.querySelectorAll('.ue-root button')].map((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).filter((t) => t && !/^(?:Back|Close|Resume|Go on|Save|Title|Settings|Sign)/.test(t))`)
  for (const place of places) { await page.go('/menu'); await page.tap(place); await sleep(700); await page.look(place.toLowerCase()) }
}
export const sayFault = (f: FeelFault): string => `${f.screen} (${f.at}): ${f.says}`
