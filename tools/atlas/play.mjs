// Keeps one game and its Chrome open so it can be played by hand from the terminal, one line at a time.
//   node tools/atlas/play.mjs open <game> [--fresh]      start it and stay up (run in the background)
//   node tools/atlas/play.mjs <game> <action> …          act on it: look | see <name> | press "Text" [n] | type Label Value
//                                                        go /path | back | reload | wait ms | js "code" | trouble
// Several actions can go in one call, separated by `+`.
import { join } from 'node:path'
import { joinChrome, openChrome, sleep } from './lib/chrome.mjs'
import { GAMES, startGame, workFolder } from './lib/servers.mjs'

const [first, game, ...rest] = process.argv.slice(2)
if (first === 'open') {
  const work = workFolder(game, { fresh: rest.includes('--fresh') })
  const running = await startGame(game, { log: console.log })
  const page = await openChrome({ port: GAMES[game].chrome, profile: join(work, 'chrome') })
  await page.goto(running.url + GAMES[game].entry)
  console.log(`${game} is open at ${running.url}`)
  const stop = async () => { await page.close(); await running.stop(); process.exit(0) }
  process.on('SIGTERM', stop).on('SIGINT', stop)
} else {
  const at = GAMES[first], page = await joinChrome(at.chrome)
  const out = process.env.ATLAS_SHOTS ?? join(workFolder(first), 'hand')
  const look = async () => {
    const [url, text, controls] = [await page.eval('location.pathname + location.search'), await page.text(), await page.controls()]
    console.log(`@ ${url}\n${text.split('\n').join(' | ').slice(0, 1500)}`)
    console.log('-- ' + controls.map((c) => `${c.off ? '(off)' : ''}${c.hit ? '' : '(below)'}[${c.text.slice(0, 60)}]`).slice(0, 60).join(' '))
  }
  const steps = [[]]
  for (const word of [game, ...rest].filter((w) => w !== undefined)) word === '+' ? steps.push([]) : steps.at(-1).push(word)
  for (const [action, a, b, c4] of steps) {
    try {
      if (action === 'look') await look()
      else if (action === 'see') { await page.shot(join(out, `${a}.webp`)); console.log(join(out, `${a}.webp`)) }
      else if (action === 'press') { const said = await page.click(a, Number(b ?? 0)); await page.settle(8000); console.log(`pressed "${said}"`) }
      else if (action === 'run') { // presses the same button until it goes away: reads a scene through
        const until = Date.now() + 45_000; let n = 0
        while (n < Number(b ?? 60) && Date.now() < until && (await page.controls()).some((c) => !c.off && c.text === a)) { await page.click(a, 0, { force: true }); await page.settle(3000, 120); n++ }
        console.log(`pressed "${a}" ${n} times`) }
      else if (action === 'auto') { // plays on by itself: `auto "Skip,Continue,Next" 40` presses the first of these it finds
        const want = a.split(','), until = Date.now() + 50_000, said = []
        while (said.length < Number(b ?? 60) && Date.now() < until) {
          const open = (await page.controls()).filter((c) => !c.off)
          if (c4 && !open.some((c) => c.text === c4)) break // only while this control is on screen
          const next = want.map((w) => open.find((c) => w === '~' ? open.at(-1).text === c.text : w.endsWith('*') ? c.text.startsWith(w.slice(0, -1)) : c.text === w)).find(Boolean)
          if (!next) break
          await page.click(next.text, 0, { force: true }).catch(() => {}); await page.settle(3000, 120); said.push(next.text.slice(0, 40))
        }
        console.log(`auto: ${said.length} presses · ${said.slice(-12).join(' > ')}`) }
      else if (action === 'type') { await page.type(a, b); await sleep(100) }
      else if (action === 'key') { await page.key(a); await page.settle(4000) }
      else if (action === 'tap') { await page.tap(Number(a), Number(b)); await page.settle(4000) }
      else if (action === 'go') console.log(`${await page.goto(`http://127.0.0.1:${at.web}${a}`)} ms`)
      else if (action === 'back') { await page.eval('history.back()'); await page.settle(5000) }
      else if (action === 'reload') console.log(`${await page.reload()} ms`)
      else if (action === 'wait') await sleep(Number(a))
      else if (action === 'size') await page.resize(a)
      else if (action === 'js') console.log(JSON.stringify(await page.eval(a), null, 1))
      else if (action === 'trouble') console.log(page.trouble)
      else throw new Error(`Unknown action ${action}`)
    } catch (error) { console.log(`!! ${action} ${a ?? ''}: ${error.message}`); break }
  }
  await page.close()
  process.exit(0)
}
