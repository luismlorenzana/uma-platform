import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { AREAS, dir, GAMES, load, outputs } from './build.mjs'
import { atlasServer } from './serve.mjs'

const data = load()

test('every built page matches its registers and runs', () => {
  const lf = (s) => s.replace(/\r\n/g, '\n')
  const behind = [...outputs()].filter(([name, text]) => lf(readFileSync(join(dir, name), 'utf8')) !== lf(text)).map(([name]) => name)
  assert.deepEqual(behind, [], 'Run node tools/atlas/build.mjs')
})

for (const g of GAMES) {
  const { features, screens, run } = data.games[g]
  test(`${g}: a grade needs its evidence`, () => {
    const walked = new Set(run.screens.map((s) => s.id))
    assert.equal(new Set(features.map((f) => f.id)).size, features.length, 'two features share an id')
    for (const f of features) {
      assert.ok(AREAS[f.area], `${f.id}: unknown area ${f.area}`)
      assert.ok(Number.isInteger(f.grade) && f.grade >= 0 && f.grade <= 5 && f.gap >= 0 && f.gap <= 3, `${f.id}: grade or gap`)
      for (const id of f.screens) assert.ok(walked.has(id), `${f.id}: no run has reached "${id}"`)
      if (f.grade === 1) assert.ok(f.test || f.screens.length, `${f.id}: grade 1 needs a test that passes`)
      if (f.grade >= 2) assert.ok(f.screens.length, `${f.id}: grade ${f.grade} needs a screen`)
      if (f.grade >= 4) assert.ok(f.count, `${f.id}: grade ${f.grade} needs a count`)
    }
  })
  test(`${g}: every screen walked has a verdict, and nothing else does`, () =>
    assert.deepEqual(Object.keys(screens).sort(), run.screens.map((s) => s.id).sort()))
}

test('every ranked gap points at features that exist', () => {
  const known = new Set(GAMES.flatMap((g) => data.games[g].features.map((f) => f.id)))
  for (const gap of data.gaps.gaps) for (const id of gap.features) assert.ok(known.has(id), `${gap.title}: ${id}`)
})

test('the local server gives out pages and finished pictures, and nothing else', async () => {
  const box = mkdtempSync(join(tmpdir(), 'atlas-'))
  mkdirSync(join(box, 'farm/work/chrome'), { recursive: true })
  for (const file of ['farm/title.webp', 'farm/title.small.webp', 'farm/work/save.json', 'farm/work/x.webp']) writeFileSync(join(box, file), 'x')
  const server = atlasServer({ content: box }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const code = async (path) => (await fetch(`http://127.0.0.1:${server.address().port}${path}`)).status
  try {
    for (const path of ['/', '/farm.html', '/atlas.css', '/captures/farm/title.webp', '/captures/farm/title.small.webp']) assert.equal(await code(path), 200, path)
    for (const path of ['/captures/farm/work/save.json', '/captures/farm/work/x.webp', '/captures/farm/..%2f..%2fx.webp', '/captures/', '/captures/valley/title.webp', '/captures/farm/none.webp']) assert.equal(await code(path), 404, path)
  } finally { server.close(); rmSync(box, { recursive: true, force: true }) }
})
