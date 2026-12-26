/// <reference types="node" />
// The page check, in a real Chrome, on a page with one of each thing wrong and a page with nothing wrong. CI has a Chrome.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { findChrome } from './chrome.js'
import { checkFeel, sayFault } from './feel.js'

const page = (body: string, css = '') => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;font:16px/1.4 sans-serif}.ue-frame{position:fixed;inset:0;background:#fff;color:#111}.ue-root{position:absolute;inset:0;overflow:hidden}button{min-width:44px;min-height:44px;background:#ddd;color:#111;border:0}${css}</style><div class="ue-frame"><div class="ue-root">${body}</div></div>`
const made: string[] = []
afterAll(() => { for (const folder of made) rmSync(folder, { recursive: true, force: true }) })
async function look(html: string, more = {}) {
  const dist = mkdtempSync(join(tmpdir(), 'uma-feel-test-'))
  made.push(dist)
  writeFileSync(join(dist, 'index.html'), html)
  const { faults, screens } = await checkFeel({ dist, walk: async (p) => { await p.until('.ue-root'); await p.look('it') }, ...more })
  return { screens, says: [...new Set(faults.map((f) => f.says))].sort(), faults }
}

describe.skipIf(!findChrome() && !process.env.CI)('the page check', { timeout: 60_000 }, () => {
  it('has nothing to say about a page that’s right', async () => {
    const { says, screens } = await look(page(`<h1>Good morning</h1><p>Somebody’s left a hat.</p><button>Keep it</button><button aria-label="Close">×</button>
      <div style="position:absolute;top:150px;height:90px;width:200px;overflow:auto">${'<p>One more line of it</p>'.repeat(9)}</div><p style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden">For whoever can’t see it</p>`))
    expect(says).toEqual([])
    expect(screens).toEqual(['it'])
  })
  it('finds one of each thing wrong', async () => {
    const at = (x: number, y: number) => `position:absolute;left:${x}px;top:${y}px`
    const { says } = await look(page(`
      <button style="${at(10, 10)};min-height:0;height:20px">Tiny</button>
      <button style="${at(640, 10)};width:300px">Off the side</button>
      <button style="${at(10, 60)};width:90px">First</button><button style="${at(50, 60)};width:90px">Second</button>
      <button style="${at(200, 60)}"><i></i></button>
      <p style="${at(10, 130)};color:#999">Pale on white</p>
      <p style="${at(200, 130)}">Hello, {name}</p>
      <div style="${at(10, 200)};width:60px;height:20px;overflow:hidden;white-space:nowrap">Much too long for its box</div>
      <p style="${at(300, 200)}">Under something</p><div style="${at(290, 195)};width:200px;height:60px;background:#eee"></div>
      <i class="spins" style="${at(500, 200)};width:9px;height:9px"></i>`, '@keyframes turn{to{rotate:360deg}}.spins{animation:turn 1s linear infinite}'))
    for (const [what, words] of [['too small for a thumb', 'Tiny'], ['past the edge', 'Off the side'], ['on top of each other', 'First + Second'], ['has no name to read aloud', '<button'], ['hard to read', 'Pale on white'], ['never got filled in', '{name}'], ['cut off', 'Much too long'], ['covered', 'Under something'], ['still moving', 'spins']] as const) {
      expect(says.filter((s) => s.includes(what) && s.includes(words)), `${what}: ${words}\n${says.join('\n')}`).not.toEqual([])
    }
  })
  it('judges words by what’s painted behind them, and only finds what isn’t allowed', async () => {
    const dark = 'background:linear-gradient(#0a0a18,#141428);color:#f4f0ff', html = page(`<div style="position:absolute;inset:0;${dark}"><p>White on a dark picture</p></div>`)
    expect((await look(html)).says).toEqual([])
    const pale = page(`<div style="position:absolute;inset:0;background:linear-gradient(#e8e4f0,#d8d4e8);color:#f4f0ff"><p>White on a pale picture</p></div>`)
    const { faults } = await look(pale)
    expect(faults.map(sayFault)[0]).toMatch(/^it \(844×390, \w+ text\): hard to read: “White on a pale picture” \(1\.\d to 1, needs 4\.5\)$/)
    expect((await look(pale, { allow: [{ fault: /^hard to read/, why: 'A test' }] })).says).toEqual([])
  })
  it('says what broke, when a page never comes', async () => {
    await expect(look(`<!doctype html><script>throw new Error('No settings')</script>`)).rejects.toThrow('No settings')
  })
})
