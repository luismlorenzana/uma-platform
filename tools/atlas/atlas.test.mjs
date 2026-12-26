import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { before, built, dir, grade, load, outputs, problems } from './build.mjs'
import { counts } from './counts.mjs'
import { publicRun } from './run.mjs'
import { atlasServer } from './serve.mjs'

// An invented game's run, as `check-play.mjs` leaves one.
const route = (id, more = {}) => ({ id, minute: 1, did: true, kept: true, controls: 4, words: 20, pictures: 1, painted: 60, ...more })
const run = (more = {}) => ({
  schema: 1, at: '2027-01-02T10:00Z', packs: 'real', tests: {}, counts: { places: 2, openings: 200, roads: 0, standIns: { roads: 10 } }, minutes: 9, words: 900, faults: [],
  bars: [{ id: 'scene', by: 2, minute: 1.2 }, { id: 'fight', by: 5, notYet: 'luismlorenzana/uma-farm#278' }, { id: 'her', by: 8, minute: 9.1 }, { id: 'calendar', by: 20, minute: 12 }],
  routes: [route('title'), route('scene'), route('road'), route('album', { have: 200 })], ...more,
})
const atlas = (of = run(), more = {}) => { const { about, areas, canon, routes } = load(); return { about, areas, canon, routes, games: { farm: { run: of, ...more }, quest: {}, cyberpunk: {}, skeleton: {} } } }
const gradeOf = (id, of, more) => { const data = atlas(of, more); return grade(data, data.routes.find((r) => r.id === id), data.games.farm) }

test('every built page matches its routes and runs, and none is left over', () => {
  const lf = (s) => s.replace(/\r\n/g, '\n'), made = outputs()
  assert.deepEqual([...made].filter(([name, text]) => lf(readFileSync(join(dir, name), 'utf8')) !== lf(text)).map(([name]) => name), [], 'Run node tools/atlas/build.mjs')
  assert.deepEqual(built().filter((name) => !made.has(name)), [])
})

test('the routes, the runs and the owner’s yeses add up', () => assert.deepEqual(problems(load()), []))

test('a grade is what the run saw, and says what the next one needs', () => {
  assert.deepEqual(gradeOf('hub'), { grade: 0, next: 'Nothing yet' })
  assert.deepEqual(gradeOf('fight', run({ tests: { fight: { file: 'a.test.ts', passed: true } } })), { grade: 1, next: 'No screen reaches it yet' })
  assert.deepEqual(gradeOf('fight', run({ tests: { fight: { file: 'a.test.ts', passed: false } } })), { grade: 0, next: 'Its test fails' })
  assert.equal(gradeOf('title', run({ routes: [route('title', { did: false })] })).grade, 2)
  assert.match(gradeOf('title', run({ routes: [route('title', { kept: false })] })).next, /isn’t the same once the app has been closed/)
  assert.deepEqual(gradeOf('title', run({ routes: [route('title', { kept: undefined })] })), { grade: 2, next: 'Nothing looked at it again after the app was closed' })
  // Settings has nothing to count, so 3 is as far as a run can say. A road counts once it's hers.
  assert.deepEqual(gradeOf('title'), { grade: 3, next: 'The owner’s yes' })
  assert.deepEqual(gradeOf('road'), { grade: 3, next: '0 of 200 heroines, with a stand-in for 10' })
  assert.deepEqual(gradeOf('album', run({ routes: [route('album', { have: 1 })] })), { grade: 3, next: '1 of 200 heroines' })
  assert.deepEqual([gradeOf('scene').grade, gradeOf('album').grade], [4, 4])
  assert.deepEqual(gradeOf('album', run(), { owner: { album: '2027-02-01' } }), { grade: 5, next: '' })
})

test('what stands between a game and its launch is every bar it missed and every route under 3', () => {
  const left = before(atlas(), 'farm')
  assert.deepEqual(left.slice(0, 2).map(([, now, who]) => [now, who]), [['It never came', 'luismlorenzana/uma-farm#278'], ['It came at minute 9.1', undefined]])
  assert.ok(left.some(([what, now, who]) => what === 'The hub' && now === 'Nothing yet' && who === 'uma-farm#275'))
  assert.ok(!left.some(([what]) => what === 'The title'))
})

test('the atlas refuses a route nobody listed, a yes that’s too early, and a word off a screen', () => {
  assert.deepEqual(problems(atlas()), [])
  const bad = problems(atlas(run({ routes: [route('title'), route('valley')], faults: ['the hub never came. On the screen: a name'] }), { owner: { title: 'yes', hub: '2027-02-01' }, tests: { cellar: {} } })).join('\n')
  for (const what of [/no route "valley"/, /no route "cellar"/, /farm title: the owner's yes needs its day/, /farm hub: the owner's yes comes last/, /a fault quotes the screen/]) assert.match(bad, what)
})

test('a run that’s kept has ids and numbers, and nothing a screen said', () => {
  const kept = publicRun({ at: '2027-01-02T10:00Z', minutes: 1, words: 2, bars: [], routes: [{ ...route('her'), path: '/life/her/somebody' }], faults: ['.ul-week never came, at minute 3. On the screen: Rosalind · 200', 'broke: Error: Rosalind', 'A button that says /^New/ is there, but a thumb can’t reach it, at minute 0. It broke: Rosalind'] }, { packs: 'real' })
  assert.deepEqual(kept.faults, ['.ul-week never came, at minute 3', 'Something broke in the page', 'A button that says /^New/ is there, but a thumb can’t reach it, at minute 0'])
  assert.ok(!JSON.stringify(kept).match(/Rosalind|somebody/))
})

test('a game that was run gets its page and its column, and one that wasn’t gets neither', () => {
  const files = outputs(atlas())
  assert.deepEqual([...files.keys()].sort(), ['README.md', 'farm.md', 'site/atlas.css', 'site/farm.html', 'site/index.html'])
  assert.match(files.get('README.md'), /\| {2}\| Route \| Uma Farm \|/)
  assert.match(files.get('README.md'), /\| 8 \| A Heroine met, and her page seen \| \*\*Late:\*\* minute 9\.1 \|/)
  assert.match(files.get('README.md'), /Not run yet:\*\* Uma Quest, Uma Cyberpunk\./)
  assert.match(files.get('farm.md'), /\[uma-farm#275\]\(https:\/\/github\.com\/luismlorenzana\/uma-farm\/issues\/275\)/)
  assert.match(files.get('site/farm.html'), /captures\/farm\/title\.webp/)
  assert.deepEqual([...outputs({ ...atlas(), games: { farm: {}, quest: {}, cyberpunk: {}, skeleton: {} } }).keys()].sort(), ['README.md', 'site/atlas.css', 'site/index.html'])
})

test('a pack’s own text is counted, and its stand-ins apart', () => {
  const box = mkdtempSync(join(tmpdir(), 'atlas-pack-'))
  const put = (path, value) => { mkdirSync(dirname(join(box, path)), { recursive: true }); writeFileSync(join(box, path), JSON.stringify(value)) }
  const layer = (source, pieces) => { put(`${source}.json`, { schema: 1, pack: { release: source, sha256: 'x' } }); put(`packs/${source}.x.json`, { parts: { all: { path: `files/${source}.json` } } }); put(`files/${source}.json`, { schema: 1, pieces }) }
  const scenes = (who, names) => names.map((name) => ({ id: `heroine/${who}/${name}`, kind: 'scene', data: {} })), chapter = (id) => ({ id, kind: 'chapter', data: {} })
  try {
    layer('stand-in', [...['ann', 'bea', 'cat'].map((id) => ({ id: `person/${id}`, kind: 'person', data: { party: 1 } })), { id: 'person/guard', kind: 'person', data: {} }, { id: 'eligibility/stand-in', kind: 'eligibility', data: { approved: ['ann', 'bea'], shared: [] } },
      ...scenes('anyone', ['opening-1', 'opening-2', 'ending']), chapter('party/1/strike'), chapter('party/1/camp'), chapter('party/2/strike'), { id: 'place/yard', kind: 'place', data: {} }, { id: 'sheet/ann', kind: 'sheet', data: {} }])
    assert.deepEqual(counts(box), { places: 1, sheets: 1, openings: 0, roads: 0, endings: 0, chapters: 0, standIns: { openings: 3, roads: 0, endings: 2, chapters: 2 } })
    layer('authored', [...scenes('ann', ['opening-1', 'opening-2', 'ending']), ...scenes('bea', ['opening-1']), chapter('party/1/strike'), chapter('party/2/strike')])
    assert.deepEqual(counts(box), { places: 1, sheets: 1, openings: 1, roads: 0, endings: 1, chapters: 1, standIns: { openings: 2, roads: 0, endings: 1, chapters: 1 } })
    assert.throws(() => counts(join(box, 'nowhere')), /no packs/)
  } finally { rmSync(box, { recursive: true, force: true }) }
})

test('the local server gives out pages and pictures, and nothing else', async () => {
  const box = mkdtempSync(join(tmpdir(), 'atlas-'))
  mkdirSync(join(box, 'farm/more'), { recursive: true })
  for (const file of ['farm/title.webp', 'farm/run.json', 'farm/more/x.webp']) writeFileSync(join(box, file), 'x')
  const server = atlasServer({ content: box }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const code = async (path) => (await fetch(`http://127.0.0.1:${server.address().port}${path}`)).status
  try {
    for (const path of ['/', '/index.html', '/atlas.css', '/captures/farm/title.webp']) assert.equal(await code(path), 200, path)
    for (const path of ['/captures/farm/run.json', '/captures/farm/more/x.webp', '/captures/farm/..%2f..%2fx.webp', '/captures/', '/captures/valley/title.webp', '/captures/farm/none.webp']) assert.equal(await code(path), 404, path)
  } finally { server.close(); rmSync(box, { recursive: true, force: true }) }
})
