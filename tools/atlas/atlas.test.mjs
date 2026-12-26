import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { dir, load, outputs, problems } from './build.mjs'
import { atlasServer } from './serve.mjs'

// An invented game, graded as a real one would be.
const screen = (id, name) => ({ id, name, ms: 900, controls: 4, offScreen: 0, offScreenSmall: 0, pages: 1, pictures: 1, stage: 0, trouble: [], leaks: [] })
const feature = (id, grade, more = {}) => ({ id, name: `The ${id}`, area: 'ui', grade, gap: 1, should: 'Work', now: 'Works', missing: 'Nothing', screens: ['title'], ...more })
const sample = (features = [feature('title', 3), feature('cast', 4, { count: '200 of 200' }), feature('sums', 1, { screens: [], test: 'sums.test.ts' })], gaps = []) => ({
  gaps: { gaps },
  games: { farm: { verdict: 'An invented game.', features, screens: { title: ['game', 'A clear title.'] }, minutes: [[2, true, 'It opens on a scene.']],
    run: { at: '2027-01-02T10:00Z', commit: 'abc1234', seconds: 12, load: { title: 1200 }, checks: [{ what: 'After closing the app, she is still here', ok: true }], failed: [], screens: [screen('title', 'Title')] } } },
})

test('every built page matches its registers and runs', () => {
  const lf = (s) => s.replace(/\r\n/g, '\n')
  const behind = [...outputs()].filter(([name, text]) => lf(readFileSync(join(dir, name), 'utf8')) !== lf(text)).map(([name]) => name)
  assert.deepEqual(behind, [], 'Run node tools/atlas/build.mjs')
})

test('every register holds its grades to their evidence', () => assert.deepEqual(problems(load()), []))

test('the grader refuses a grade without its evidence', () => {
  assert.deepEqual(problems(sample()), [])
  const bad = problems(sample([
    feature('a', 3, { screens: [] }), feature('b', 1, { screens: [] }), feature('c', 4), feature('d', 2, { screens: ['nowhere'] }), feature('e', 6), feature('f', 2, { area: 'weather' }), feature('f', 2),
  ], [{ title: 'A gap', features: ['z'] }])).join('\n')
  for (const what of [/a: grade 3 needs a screen/, /b: grade 1 needs a test/, /c: grade 4 needs a count/, /d: no run has reached "nowhere"/, /e: grade or gap/, /f: unknown area weather/, /f: two features share this id/, /"A gap" points at z/]) assert.match(bad, what)
  const unseen = sample()
  unseen.games.farm.screens = { hub: ['web', ''] }
  assert.match(problems(unseen).join('\n'), /"title" has no verdict[\s\S]*verdict on "hub", which no run reached/)
})

test('a graded game gets its page and its column, and an ungraded one gets neither', () => {
  const files = outputs(sample())
  assert.deepEqual([...files.keys()].sort(), ['README.md', 'farm.md', 'site/atlas.css', 'site/farm.html', 'site/index.html'])
  assert.match(files.get('README.md'), /\| Area \| Feature \| Uma Farm \|/)
  assert.match(files.get('README.md'), /\*\*Yes\.\*\* It opens on a scene\./)
  assert.match(files.get('farm.md'), /^# Uma Farm$/m)
  assert.match(files.get('site/farm.html'), /captures\/farm\/title\.webp/)
  assert.deepEqual([...outputs({ gaps: { gaps: [] }, games: {} }).keys()].sort(), ['README.md', 'site/atlas.css', 'site/index.html'])
})

test('the local server gives out pages and finished pictures, and nothing else', async () => {
  const box = mkdtempSync(join(tmpdir(), 'atlas-'))
  mkdirSync(join(box, 'farm/work/chrome'), { recursive: true })
  for (const file of ['farm/title.webp', 'farm/title.small.webp', 'farm/work/save.json', 'farm/work/x.webp']) writeFileSync(join(box, file), 'x')
  const server = atlasServer({ content: box }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const code = async (path) => (await fetch(`http://127.0.0.1:${server.address().port}${path}`)).status
  try {
    for (const path of ['/', '/index.html', '/atlas.css', '/captures/farm/title.webp', '/captures/farm/title.small.webp']) assert.equal(await code(path), 200, path)
    for (const path of ['/captures/farm/work/save.json', '/captures/farm/work/x.webp', '/captures/farm/..%2f..%2fx.webp', '/captures/', '/captures/valley/title.webp', '/captures/farm/none.webp']) assert.equal(await code(path), 404, path)
  } finally { server.close(); rmSync(box, { recursive: true, force: true }) }
})
