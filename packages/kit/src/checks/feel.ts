/// <reference types="node" />
// Plays a built game in the Chrome that's on this machine, looks at every screen it passes at each phone size and text size, and
// says what breaks docs/ux.md. No dependency: Node 22 speaks to Chrome over its own WebSocket.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { contrastFaults, PAGE_RULES, pageFaults, type PageRules } from './page.js'

/** A phone held sideways, and the smallest one there is. */
export const PHONES = { phone: [844, 390], small: [667, 375] } as const
export const TEXT_SIZES = ['normal', 'largest'] as const
export interface FeelFault { screen: string; at: string; says: string }
export interface FeelPage {
  /** Presses the first button that says this, and waits for it to come. */
  tap(what: string | RegExp): Promise<void>
  /** Presses whatever's at a selector, when there's something. */
  press(selector: string): Promise<boolean>
  type(words: string): Promise<void>
  /** Waits for one of these to be there, and says which. */
  until(...selectors: string[]): Promise<string>
  has(selector: string): Promise<boolean>
  go(path: string): Promise<void>
  /** Checks the screen as it is, at every size. The name is for the report. */
  look(screen: string): Promise<void>
  eval<T>(script: string): Promise<T>
}
export type Walk = (page: FeelPage) => Promise<void>

const PLACES = [
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ...['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].flatMap((v) => (process.env[v] ? [join(process.env[v]!, 'Google/Chrome/Application/chrome.exe')] : [])),
]
/** The Chrome on this machine, or the one `CHROME` names. */
export const findChrome = (): string | undefined => process.env.CHROME ?? PLACES.find((path) => existsSync(path))

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' }
/** The build, as it's hosted: any page that isn't a file is the game's own. There's no API, so it plays its invented pack. */
async function serve(dist: string): Promise<{ url: string; stop: () => void }> {
  const root = resolve(dist)
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname), file = resolve(root, `.${path}`)
    if (path.startsWith('/api/')) { response.writeHead(404, { 'content-type': 'application/json' }).end('{}'); return }
    const inside = file.startsWith(root + sep) && extname(file) && existsSync(file) ? file : join(root, 'index.html')
    readFile(inside).then((bytes) => { response.writeHead(200, { 'content-type': TYPES[extname(inside)] ?? 'application/octet-stream' }).end(bytes) }, () => { response.writeHead(500).end() })
  })
  await new Promise<void>((ready) => { server.listen(0, '127.0.0.1', ready) })
  const address = server.address()
  return { url: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`, stop: () => { server.closeAllConnections(); server.close() } }
}
const sleep = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms) })

type Reply = { result?: { value?: unknown; description?: string }; exceptionDetails?: { text: string; exception?: { description?: string } }; data?: string }
interface Chrome { send(method: string, params?: object): Promise<Reply>; close(): Promise<void>; trouble: string[] }
async function open(chrome: string): Promise<Chrome> {
  const profile = mkdtempSync(join(tmpdir(), 'uma-feel-'))
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-sync', '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    ...(process.env.CI ? ['--no-sandbox'] : []), '--window-size=900,520', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const kill = () => { child.kill() }
  process.once('exit', kill)
  // It says where it listens, so no two runs ever share a port.
  const where = await new Promise<string>((ok, no) => {
    let said = ''
    const late = setTimeout(() => { no(new Error(`Chrome didn't start: ${said.slice(0, 400)}`)) }, 30_000)
    child.stderr!.on('data', (bytes: Buffer) => { said += bytes.toString(); const at = /ws:\/\/127\.0\.0\.1:(\d+)\//.exec(said)?.[1]; if (at) { clearTimeout(late); ok(at) } })
    child.once('exit', () => { clearTimeout(late); no(new Error(`Chrome stopped: ${said.slice(0, 400)}`)) })
  })
  const pages = await (await fetch(`http://127.0.0.1:${where}/json/list`)).json() as { type: string; webSocketDebuggerUrl: string }[], socket = new WebSocket(pages.find((p) => p.type === 'page')!.webSocketDebuggerUrl)
  await new Promise<void>((ok, no) => { socket.onopen = () => ok(); socket.onerror = () => no(new Error('Chrome isn’t answering')) })
  const waiting = new Map<number, { ok: (r: Reply) => void; no: (e: Error) => void }>(), trouble: string[] = []
  let n = 0
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(String(data)) as { id?: number; method?: string; error?: { message: string }; result?: Reply; params?: { type?: string; args?: { value?: unknown; description?: string }[]; exceptionDetails?: { text: string; exception?: { description?: string } } } }
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w?.no(new Error(m.error.message)); else w?.ok(m.result ?? {}) }
    else if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') trouble.push((m.params.args ?? []).map((a) => String(a.value ?? a.description ?? '')).join(' ').slice(0, 300))
    else if (m.method === 'Runtime.exceptionThrown') trouble.push((m.params?.exceptionDetails?.exception?.description ?? m.params?.exceptionDetails?.text ?? '').slice(0, 300))
  }
  const send = (method: string, params: object = {}) => new Promise<Reply>((ok, no) => { waiting.set(++n, { ok, no }); socket.send(JSON.stringify({ id: n, method, params })) })
  await Promise.all([send('Page.enable'), send('Runtime.enable')])
  return {
    send, trouble,
    async close() {
      const gone = new Promise<void>((done) => { if (child.exitCode !== null || child.signalCode !== null) done(); else child.once('exit', () => done()) })
      // Asked, it closes its helpers too. Killed, they go on writing to its folder for a moment.
      void send('Browser.close').catch(() => undefined)
      await Promise.race([gone, sleep(4000)])
      kill(); await gone
      process.off('exit', kill); socket.close()
      // It's in the system's temporary folder, so one that won't go is no reason to fail a check.
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }) } catch { /* the system clears it */ }
    },
  }
}

export interface FeelOptions {
  /** The built game: `apps/web/dist`. */
  dist: string
  walk?: Walk
  rules?: Partial<PageRules>
  /** What's allowed after all, each with why. */
  allow?: readonly { fault: RegExp; screen?: RegExp; why: string }[]
  chrome?: string
}
/** Every fault on the way, and every screen that was looked at. */
export async function checkFeel({ dist, walk = opening, rules, allow = [], chrome = findChrome() }: FeelOptions): Promise<{ faults: FeelFault[]; screens: string[] }> {
  if (!chrome) throw new Error('There’s no Chrome here. Install it, or say where it is with CHROME.')
  const site = await serve(dist), browser = await open(chrome).catch((error: unknown) => { site.stop(); throw error }), { send } = browser, all: PageRules = { ...PAGE_RULES, ...rules }
  const found: FeelFault[] = [], screens: string[] = []
  const run = async <T,>(script: string): Promise<T> => {
    const r = await send('Runtime.evaluate', { expression: script, awaitPromise: true, returnByValue: true, userGesture: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result?.value as T
  }
  const size = (at: keyof typeof PHONES) => send('Emulation.setDeviceMetricsOverride', { width: PHONES[at][0], height: PHONES[at][1], deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } })
  const wait = async <T,>(what: string, script: string, ms = 12_000): Promise<T> => {
    const from = Date.now()
    // Once it's broken, it isn't coming.
    for (; Date.now() - from < (browser.trouble.length ? Math.min(ms, 4000) : ms); await sleep(60)) { const is = await run<T | null>(script).catch(() => null); if (is) return is }
    throw new Error(`${what} never came. On the screen: ${(await run<string>('document.body.innerText').catch(() => '')).replace(/\s+/g, ' ').slice(0, 200) || 'nothing'}${browser.trouble.length ? `. It broke: ${browser.trouble.slice(0, 3).join(' | ')}` : ''}`)
  }
  const page: FeelPage = {
    eval: run,
    async tap(what) {
      const says = typeof what === 'string' ? `(t) => t === ${JSON.stringify(what)} || t.startsWith(${JSON.stringify(what)})` : `(t) => ${what.toString()}.test(t)`
      await wait(`A button that says ${String(what)}`, `(() => { const b = [...document.querySelectorAll('button, a[href]')].find((b) => !b.disabled && (${says})((b.getAttribute('aria-label') ?? b.textContent ?? '').trim())); b?.click(); return !!b })()`)
      await sleep(120)
    },
    press: (selector) => run<boolean>(`(() => { const b = document.querySelector(${JSON.stringify(selector)}); b?.click(); return !!b })()`).then(async (was) => { await sleep(60); return was }),
    async type(words) { await wait('Somewhere to write', `(() => { const i = document.querySelector('input, textarea'); i?.focus(); return !!i })()`); await send('Input.insertText', { text: words }) },
    until: (...selectors) => wait(selectors.join(' or '), `${JSON.stringify(selectors)}.find((s) => document.querySelector(s)) ?? null`),
    has: (selector) => run(`!!document.querySelector(${JSON.stringify(selector)})`),
    async go(path) { await send('Page.navigate', { url: site.url + path }); await wait('The page', `document.readyState === 'complete' && !!document.querySelector('.ue-root')`, 25_000) },
    async look(screen) {
      screens.push(screen)
      const add = (at: string, says: string[]) => { for (const s of says) if (!allow.some((a) => a.fault.test(s) && (!a.screen || a.screen.test(screen)))) found.push({ screen, at, says: s }) }
      for (const phone of ['small', 'phone'] as const) for (const text of ['largest', 'normal'] as const) {
        await size(phone)
        await run(`(() => { const f = document.querySelector('.ue-frame'); if (f) { if (${JSON.stringify(text)} === 'normal') delete f.dataset.size; else f.dataset.size = ${JSON.stringify(text)} } })()`)
        await sleep(160)
        // Whatever comes in is in, so it's judged where it lands.
        await run(`document.getAnimations().forEach((a) => { if (Number(a.effect?.getComputedTiming().endTime) < 9000) try { a.finish() } catch {} })`)
        const at = `${PHONES[phone].join('×')}, ${text} text`
        add(at, await run<string[]>(`(${pageFaults.toString()})(${JSON.stringify(all)})`))
        if (phone !== 'phone') continue
        const { data } = await send('Page.captureScreenshot', { format: 'png' })
        add(at, await run<string[]>(`(${contrastFaults.toString()})(${JSON.stringify({ root: all.root, picture: `data:image/png;base64,${data}` })})`))
      }
      add('with less movement', await run<string[]>(`[...new Set(document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).map((a) => 'still moving: ' + (a.effect?.target?.className?.toString?.() || a.animationName)))]`))
    },
  }
  try {
    await size('phone')
    await send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await page.go('/')
    await walk(page)
    for (const words of browser.trouble) found.push({ screen: 'the whole walk', at: 'anywhere', says: `broke: ${words}` })
  } finally { await browser.close(); site.stop() }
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
