/// <reference types="node" />
// The Chrome that's on this machine, playing a built game. No dependency: Node 22 speaks to it over its own WebSocket.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'

/** A phone held sideways, and the smallest one there is. */
export const PHONES = { phone: [844, 390], small: [667, 375] } as const
export interface GamePage {
  /** Presses the first button that says this, and waits for it to come. */
  tap(what: string | RegExp): Promise<void>
  /** Presses whatever's at a selector, when there's something. */
  press(selector: string): Promise<boolean>
  type(words: string): Promise<void>
  /** Waits for one of these to be there, and says which. */
  until(...selectors: string[]): Promise<string>
  has(selector: string): Promise<boolean>
  go(path: string): Promise<void>
  eval<T>(script: string): Promise<T>
}

const PLACES = [
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ...['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].flatMap((v) => (process.env[v] ? [join(process.env[v]!, 'Google/Chrome/Application/chrome.exe')] : [])),
]
/** The Chrome on this machine, or the one `CHROME` names. `CHROME_FLAGS` starts it with more: `--disable-gpu` draws as GitHub does. */
export const findChrome = (): string | undefined => process.env.CHROME ?? PLACES.find((path) => existsSync(path))

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' }
/** The build, as it's hosted: any page that isn't a file is the game's own. There's no API, only its released packs when it's given some. */
async function serve(dist: string, packs?: string): Promise<{ url: string; stop: () => void }> {
  const root = resolve(dist)
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname), file = resolve(root, `.${path}`)
    const released = packs && path.startsWith('/api/content/') && resolve(packs, `.${path.slice(12)}`)
    if (released && released.startsWith(resolve(packs) + sep) && existsSync(released)) { readFile(released).then((bytes) => { response.writeHead(200, { 'content-type': TYPES[extname(released)] ?? 'application/octet-stream' }).end(bytes) }, () => { response.writeHead(500).end() }); return }
    if (path.startsWith('/api/')) { response.writeHead(404, { 'content-type': 'application/json' }).end('{}'); return }
    const inside = file.startsWith(root + sep) && extname(file) && existsSync(file) ? file : join(root, 'index.html')
    readFile(inside).then((bytes) => { response.writeHead(200, { 'content-type': TYPES[extname(inside)] ?? 'application/octet-stream' }).end(bytes) }, () => { response.writeHead(500).end() })
  })
  await new Promise<void>((ready) => { server.listen(0, '127.0.0.1', ready) })
  const address = server.address()
  return { url: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`, stop: () => { server.closeAllConnections(); server.close() } }
}
export const sleep = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms) })

type Reply = { result?: { value?: unknown; description?: string }; exceptionDetails?: { text: string; exception?: { description?: string } }; data?: string }
interface Chrome { send(method: string, params?: object): Promise<Reply>; close(): Promise<void>; trouble: string[] }
async function open(chrome: string, threeD: boolean): Promise<Chrome> {
  const profile = mkdtempSync(join(tmpdir(), 'uma-feel-'))
  // With no graphics card Chrome draws 3D in software, and only when it's told it may.
  const child = spawn(chrome, ['--headless=new', threeD ? '--enable-unsafe-swiftshader' : '--disable-3d-apis', ...(process.env.CHROME_FLAGS?.split(' ').filter(Boolean) ?? []), '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-sync', '--disable-extensions', '--mute-audio', '--hide-scrollbars',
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

export interface OpenGame {
  page: GamePage
  /** What broke in the page so far. */
  trouble: string[]
  size(at: keyof typeof PHONES): Promise<unknown>
  /** The screen as it is, as base64. */
  shot(format?: 'png' | 'webp'): Promise<string>
  /** Presses at a point, as a thumb does: whatever's on top gets it. */
  touch(x: number, y: number): Promise<void>
  close(): Promise<void>
}
let marks = 0
/**
 * A picture of the page as it is now, as a PNG, with what `about` said of the page in that same moment. On a slow machine Chrome can hand
 * over a picture from before the last change, so a dot goes in the top left corner, over everything and in a colour of its own, and no
 * picture counts until it's there. That corner is the same place however far a page that's too wide has been zoomed out.
 */
export async function drawn<T>({ page, shot }: Pick<OpenGame, 'page' | 'shot'>, about: string, ms = 20_000): Promise<{ picture: string; was: T }> {
  const n = ++marks, colour = [(n * 97) % 256, (n * 57 + 31) % 256, 255 - ((n * 41) % 256)]
  const was = await page.eval<T>(`(() => { const dot = document.createElement('i'); dot.id = 'uma-drawn'; dot.popover = 'manual'; dot.style.cssText = 'all:initial;position:fixed;inset:0 auto auto 0;width:2px;height:2px;background:rgb(${colour.join()});pointer-events:none'; document.documentElement.append(dot); dot.showPopover(); return (${about}) })()`)
  try {
    for (const from = Date.now(); ; await sleep(50)) {
      const picture = await shot()
      const corner = await page.eval<number[]>(`(async () => { const image = new Image(); image.src = 'data:image/png;base64,${picture}'; await image.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(image, -1, -1); return [...g.getImageData(0, 0, 1, 1).data] })()`)
      if (colour.every((c, i) => Math.abs(c - corner[i]!) < 4)) return { picture, was }
      if (Date.now() - from > ms) throw new Error(`The page wasn't drawn again in ${ms / 1000} seconds, so there's no picture to judge`)
    }
  } finally { await page.eval(`document.getElementById('uma-drawn')?.remove()`).catch(() => undefined) }
}

export interface OpenOptions {
  dist: string
  packs?: string | undefined
  chrome?: string | undefined
  /** Asks the game for less movement. */
  still?: boolean | undefined
  /**
   * Draws in 3D. Left out, it does on your own machine, and in CI only with a `chrome` you've set up yourself. GitHub's machines have no graphics card, and in software a fight or a
   * walk moves a frame at a time, for longer than a check waits. There the game is seen as a phone without 3D has it, all of it but the
   * drawing. A check of the drawing itself says `true`, and so does a game that can't be played without it.
   */
  threeD?: boolean | undefined
}
/** Opens a built game at a phone's size. */
export async function openGame({ dist, packs, chrome: own, still = false, threeD = !process.env.CI || !!own }: OpenOptions): Promise<OpenGame> {
  const chrome = own ?? findChrome()
  if (!chrome) throw new Error('There’s no Chrome here. Install it, or say where it is with CHROME.')
  const site = await serve(dist, packs), browser = await open(chrome, threeD).catch((error: unknown) => { site.stop(); throw error }), { send } = browser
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
  const page: GamePage = {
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
  }
  await size('phone')
  await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  if (still) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  return {
    page, trouble: browser.trouble, size,
    shot: async (format = 'png') => (await send('Page.captureScreenshot', { format, ...(format === 'webp' && { quality: 80 }) })).data ?? '',
    async touch(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }) },
    async close() { await browser.close(); site.stop() },
  }
}
