// A small driver for the installed Google Chrome over its DevTools protocol. No dependency: Node 22 has WebSocket.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export const SIZES = { phone: [844, 390], small: [667, 375] }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Runs in the page. Finds what a player could press: visible, enabled or not, by its text or label.
const PAGE = `(() => {
  const seen = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el)
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[inert],[aria-hidden=true]') }
  const words = (el) => (el.getAttribute('aria-label') || el.innerText || el.value || el.title || el.alt || '').replace(/\\s+/g, ' ').trim()
  const CONTROL = 'button,a[href],[role=button],[role=tab],[role=link],[role=menuitem],[role=option],[role=radio],[role=checkbox],[role=switch],input,select,textarea,summary,label'
  const list = () => [...document.querySelectorAll(CONTROL)].filter(seen)
  const top = (el) => { const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2
    const hit = document.elementFromPoint(x, y); return { x, y, hit: !!hit && (el.contains(hit) || hit.contains(el)) } }
  window.__atlas = { words, list, top,
    find(text, n = 0) { const want = text.toLowerCase(), all = list(), t = (e) => words(e).toLowerCase()
      const hits = [all.filter((e) => t(e) === want), all.filter((e) => t(e).startsWith(want)), all.filter((e) => t(e).includes(want))].find((g) => g.length) || []
      return hits.filter((e) => !e.disabled)[n] || hits[n] },
  }
})()`

export async function openChrome({ port, profile, size = 'phone', headless = true }) {
  // A Chrome left on this port has an older save in it: joining it would record the wrong game.
  if (await fetch(`http://127.0.0.1:${port}/json/version`).then(() => true, () => false)) throw new Error(`Another Chrome is already on port ${port}. Close it first.`)
  mkdirSync(profile, { recursive: true })
  const child = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-sync', '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--enable-unsafe-swiftshader',
    ...(headless ? ['--headless=new'] : []), '--window-size=900,520', 'about:blank'], { stdio: 'ignore' })
  process.once('exit', () => child.kill())
  let info
  for (let i = 0; i < 100 && !info; i++) { try { info = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json() } catch { await sleep(100) } }
  const target = info?.find((t) => t.type === 'page')
  if (!target) { child.kill(); throw new Error('Chrome did not start.') }
  return attach(target.webSocketDebuggerUrl, { size, close: () => new Promise((done) => { if (child.exitCode != null) return done(); child.once('exit', done); child.kill(); setTimeout(() => { child.kill('SIGKILL'); done() }, 3000).unref() }) })
}

/** Joins a Chrome that is already running on this port. */
export async function joinChrome(port, options = {}) {
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  return attach(pages.find((t) => t.type === 'page').webSocketDebuggerUrl, { size: null, close: () => {}, ...options })
}

async function attach(address, { size, close }) {
  const ws = new WebSocket(address)
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('No DevTools connection.')) })
  let id = 0
  const waiting = new Map(), requests = new Map()
  // Everything that went wrong since the last read: console errors, exceptions, failed requests.
  const trouble = [], pending = new Set()
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w?.no(new Error(m.error.message)) : w?.ok(m.result) }
    const p = m.params
    if (m.method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'assert')) trouble.push({ kind: 'console', text: p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 400) })
    if (m.method === 'Runtime.exceptionThrown') trouble.push({ kind: 'exception', text: (p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).slice(0, 400) })
    if (m.method === 'Network.requestWillBeSent') { requests.set(p.requestId, p.request.url); pending.add(p.requestId) }
    if (m.method === 'Network.responseReceived' && p.response.status >= 400) trouble.push({ kind: 'request', text: `${p.response.status} ${new URL(p.response.url).pathname}` })
    if (m.method === 'Network.loadingFinished') pending.delete(p.requestId)
    if (m.method === 'Network.loadingFailed') { pending.delete(p.requestId); if (!p.canceled) trouble.push({ kind: 'request', text: `${p.errorText} ${requests.get(p.requestId) ?? ''}` }) }
    if (m.method === 'Page.javascriptDialogOpening') { trouble.push({ kind: 'dialog', text: p.message }); void send('Page.handleJavaScriptDialog', { accept: true }) }
  }
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })) })
  await Promise.all(['Page', 'Runtime', 'Network'].map((d) => send(`${d}.enable`)))
  await send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE })

  const page = {
    send, trouble,
    async resize(name) {
      const [width, height] = SIZES[name]
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } })
      await send('Emulation.setTouchEmulationEnabled', { enabled: true })
    },
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
      return r.result.value
    },
    /** Waits until the network and the page's text have both been still for a moment. */
    async settle(ms = 10_000, still = 350) {
      const began = Date.now(), end = began + ms
      let last = '', since = began
      while (Date.now() < end) {
        const now = await page.eval('document.readyState + document.body?.innerText.length + "|" + document.images.length + [...document.images].filter(i => !i.complete).length').catch(() => '')
        // a request that hangs doesn't hold the page up for more than a few seconds
        if (now !== last || (pending.size && Date.now() - began < 4000)) { last = now; since = Date.now() }
        if (Date.now() - since >= still) return true
        await sleep(80)
      }
      pending.clear()
      return false
    },
    async goto(url) { const from = Date.now(); await send('Page.navigate', { url }); await page.settle(25_000); return Date.now() - from },
    async reload() { const from = Date.now(); await send('Page.reload'); await page.settle(25_000); return Date.now() - from },
    text: () => page.eval('document.body.innerText.replace(/\\n{2,}/g, "\\n")'),
    controls: () => page.eval(`${PAGE}; __atlas.list().map((e) => { const t = __atlas.top(e), r = e.getBoundingClientRect(); return { text: __atlas.words(e).slice(0, 90), tag: e.tagName.toLowerCase(), off: !!e.disabled || e.getAttribute('aria-disabled') === 'true', w: Math.round(r.width), h: Math.round(r.height), hit: t.hit } })`),
    /** Presses a control by its words, as a finger would: scrolled into view, at its centre. */
    async click(text, n = 0, { force = false, wait = 3000 } = {}) {
      await page.until(text, wait)
      const at = await page.eval(`${PAGE}; (() => { const e = __atlas.find(${JSON.stringify(text)}, ${n}); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); return { ...__atlas.top(e), off: !!e.disabled, text: __atlas.words(e) } })()`)
      if (!at) throw new Error(`Nothing to press says "${text}".`)
      if (at.off) throw new Error(`"${at.text}" is switched off.`)
      if (!at.hit && !force) throw new Error(`"${at.text}" is covered by something else.`)
      await page.tap(at.x, at.y)
      return at.text
    },
    /** Presses the first of these it finds, again and again, until none is left or `max` is reached. `~` is the last control
     *  on screen (a choice). `while` keeps it inside a scene: it stops when that control has gone. */
    async auto(words, { max = 40, inside } = {}) {
      const said = []
      for (let same = 0, last = ''; said.length < max && same < 3;) {
        const open = (await page.controls()).filter((c) => !c.off)
        if (inside && !open.some((c) => c.text === inside)) break
        const next = words.map((w) => w === '~' ? open.at(-1) : open.find((c) => w.endsWith('*') ? c.text.startsWith(w.slice(0, -1)) : c.text === w)).find(Boolean)
        if (!next) break
        await page.click(next.text, 0, { force: true, wait: 300 }).catch(() => {})
        await page.settle(2500, 90)
        const now = next.text + await page.eval('document.body.innerText.length + document.body.innerText.slice(-400)')
        same = now === last ? same + 1 : 0; last = now // three presses that change nothing: stop
        said.push(next.text)
      }
      return said
    },
    /** Waits for a control that says this, switched on. Returns whether it came. */
    async until(text, ms = 6000) {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) {
        if (await page.eval(`${PAGE}; (() => { const e = __atlas.find(${JSON.stringify(text)}); return !!e && !e.disabled })()`).catch(() => false)) return true
      }
      return false
    },
    async has(text) { return (await page.controls()).some((c) => !c.off && c.text.toLowerCase().includes(text.toLowerCase())) },
    async tap(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
      await sleep(60)
    },
    async type(label, value) {
      for (let i = 0; i < 60 && !(await page.eval('!!document.querySelector("input,textarea")')); i++) await sleep(100)
      const ok = await page.eval(`${PAGE}; (() => { const all = [...document.querySelectorAll('input,textarea')].filter((e) => e.offsetParent); const want = ${JSON.stringify(label)}.toLowerCase()
        const e = all.find((e) => ((e.labels?.[0]?.innerText || '') + (e.getAttribute('aria-label') || '') + (e.placeholder || '') + (e.name || '')).toLowerCase().includes(want)); if (!e) return false; e.focus(); e.select?.(); return true })()`)
      if (!ok) throw new Error(`No field says "${label}".`)
      await send('Input.insertText', { text: value })
    },
    key: async (key) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: { Enter: 13, Escape: 27, Tab: 9, ' ': 32 }[key] ?? 0 }) },
    async shot(file, { quality = 72 } = {}) {
      const { data } = await send('Page.captureScreenshot', { format: 'webp', quality })
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, Buffer.from(data, 'base64'))
    },
    async close() { ws.close(); await close() },
  }
  if (size) await page.resize(size)
  return page
}
export { sleep }
