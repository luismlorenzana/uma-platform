// Plays one game from its title at phone size and records every screen it reaches.
//   node tools/atlas/capture.mjs <farm|quest|cyberpunk> --walk <module.mjs> [--only <id>] [--until <id>] [--show]
// Pictures show private art, so they go to uma-platform/content/atlas/<game>/ on this machine and never to git.
// What it measured, in words and numbers, goes to docs/atlas/runs/<game>.json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { openChrome, sleep } from './lib/chrome.mjs'
import { CONTENT, GAMES, startGame, workFolder } from './lib/servers.mjs'

const [game, ...flags] = process.argv.slice(2)
const flag = (name) => flags.includes(name) ? flags[flags.indexOf(name) + 1] : undefined
const route = flag('--walk')
if (!Object.hasOwn(GAMES, game) || !route?.endsWith('.mjs')) {
  console.error('Usage: node tools/atlas/capture.mjs <farm|quest|cyberpunk> --walk <module.mjs>')
  process.exit(2)
}
const { walk } = await import(pathToFileURL(resolve(route)))
if (typeof walk !== 'function') throw new Error('The Atlas route module must export a walk function.')
const docs = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/atlas')
const from = Date.now(), pictures = join(CONTENT, game)
const work = workFolder(game, { fresh: true })
mkdirSync(pictures, { recursive: true })

// What a player would notice, measured in the page: how much is off the screen, how small the buttons are, words that leak.
const MEASURE = `(() => {
  const all = __atlas.list().filter((e) => !(e.tagName === 'INPUT' && e.closest('label')) && e.tagName !== 'LABEL')
  const box = all.map((e) => e.getBoundingClientRect()), H = innerHeight, W = innerWidth
  const off = all.filter((e, i) => { const x = box[i].left + box[i].width / 2, y = box[i].top + box[i].height / 2; return x < 0 || y < 0 || x > W || y > H }).length
  const longest = Math.max(1, ...[...document.querySelectorAll('*')].filter((e) => e.clientHeight > 120 && e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => e.scrollHeight / e.clientHeight))
  const text = document.body.innerText
  const leaks = [...new Set(text.match(/\\b(?:gi|hsr|ww|zzz|hi3|al|ak)[ -](?:char[ -])?\\d{3,}\\b|\\bhi3 [a-z]+ of [a-z]+|\\bundefined\\b|\\bNaN\\b|\\[object|\\b[a-z]+(?:-[a-z0-9]+){2,}\\b(?=\\n|$)/g) || [])].slice(0, 6)
  // Record that an internal identifier leaked without copying its source label into a tracked report.
  const diagnostics = leaks.map((value, index) => ['undefined', 'NaN', '[object'].includes(value) ? value : 'Internal identifier ' + (index + 1))
  const pics = [...document.images].filter((i) => i.getBoundingClientRect().width > 20)
  return { controls: all.length, offScreen: off, small: box.filter((r) => r.width < 40 || r.height < 40).length, pages: Math.round(longest * 10) / 10,
    selects: document.querySelectorAll('select').length, words: text.split(/\\s+/).length, pictures: pics.length, broken: pics.filter((i) => i.complete && !i.naturalWidth).length,
    stage: document.querySelectorAll('canvas').length, leaks: diagnostics } })()`

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(130))
const running = await startGame(game, { log: console.log })
const page = await openChrome({ port: GAMES[game].chrome, profile: join(work, 'chrome'), headless: !flags.includes('--show') })
const run = { game, at: new Date().toISOString().slice(0, 16) + 'Z', commit: '', load: {}, checks: [], screens: [], failed: [] }
class Enough extends Error {}
let lost = 0

/** Goes to a screen with `go`, then pictures and measures it. A screen that can't be reached is recorded, and the walk goes on. */
async function screen(id, name, go, note) {
  const began = Date.now()
  page.trouble.length = 0
  try {
    await go?.(page)
    await page.settle(6000, 200)
    const ms = Date.now() - began, skip = flag('--only') && flag('--only') !== id
    const seen = await page.eval(MEASURE)
    if (!skip) {
      await page.shot(join(pictures, `${id}.webp`))
      await page.resize('small'); await sleep(120)
      seen.offScreenSmall = (await page.eval(MEASURE)).offScreen
      await page.shot(join(pictures, `${id}.small.webp`))
      await page.resize('phone'); await sleep(60)
    }
    lost = 0
    run.screens.push({ id, name, ...(note && { note }), ms, ...seen, trouble: [...page.trouble] })
    console.log(`  ${id.padEnd(22)} ${String(ms).padStart(5)} ms${seen.leaks.length ? '  leaks: ' + seen.leaks.join(', ') : ''}${page.trouble.length ? '  trouble: ' + page.trouble.length : ''}`)
  } catch (error) {
    await page.shot(join(pictures, `${id}.failed.webp`)).catch(() => {})
    const where = (await page.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300)
    lost++
    run.failed.push({ id, name, why: error.message, trouble: [...page.trouble] })
    console.log(`! ${id.padEnd(22)} ${error.message}\n    on screen: ${where}`)
  }
  if (lost >= 4) throw new Error(`Lost: four screens in a row could not be reached, up to "${name}".`)
  if (flag('--until') === id) throw new Enough()
}

/** Something that must hold, such as "she is still dating you after a reload". */
async function check(what, test) {
  const ok = await Promise.resolve(test(page)).then(Boolean, () => false)
  run.checks.push({ what, ok })
  console.log(`  ${ok ? 'holds' : 'FAILS'}: ${what}`)
}

try {
  run.commit = (await import('node:child_process')).execSync(`git -C "${running.repo}" rev-parse --short HEAD`).toString().trim()
  run.load.title = await page.goto(running.url + GAMES[game].entry)
  await walk({ page, screen, check, run, url: running.url })
} catch (error) { if (!(error instanceof Enough)) { run.stopped = error.message; console.log(`! stopped: ${error.stack}`) } }
finally { await page.close(); await running.stop() }

run.seconds = Math.round((Date.now() - from) / 1000)
if (!flag('--only') && !flag('--until')) {
  mkdirSync(join(docs, 'runs'), { recursive: true })
  writeFileSync(join(docs, 'runs', `${game}.json`), JSON.stringify(run, null, 1) + '\n')
}
console.log(`${game}: ${run.screens.length} screens, ${run.failed.length} not reached, ${run.seconds} s`)
process.exit(run.stopped ? 1 : 0)
