// Uma Design's sync, on invented folders only: how a game's passes are played and how their pictures are kept.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hasWeek, keepPictures, PLAY_ARGS, PLAY_ENV, WEEK_ARGS } from './sync.mjs'

test('each game is played as its CI plays it: the Farm on paper, with the fight’s pictures, then the week’s own pass', () => {
  assert.deepEqual(PLAY_ENV, { farm: { CI: '1' } })
  assert.deepEqual(PLAY_ARGS, ['--fight'])
  assert.deepEqual(WEEK_ARGS, ['--week'])
})

test('the week’s pass joins the run’s pictures, and the run’s own picture of a route stays', () => {
  const root = mkdtempSync(join(tmpdir(), 'uma-design-sync-'))
  try {
    const run = join(root, 'screens'), week = join(root, 'screens-week')
    mkdirSync(run); mkdirSync(week)
    writeFileSync(join(run, 'run.json'), '{"from":"the run"}')
    writeFileSync(join(run, 'title.webp'), 'the run’s title')
    writeFileSync(join(week, 'run.json'), '{"from":"the week"}')
    writeFileSync(join(week, 'title.webp'), 'the week’s title')
    writeFileSync(join(week, 'festival.webp'), 'a festival')
    writeFileSync(join(week, 'date-dusk.webp'), 'a date at dusk')
    writeFileSync(join(week, 'Notes.txt'), 'not a picture')
    assert.deepEqual(keepPictures(week, run), ['date-dusk', 'festival'])
    assert.equal(readFileSync(join(run, 'title.webp'), 'utf8'), 'the run’s title')
    assert.equal(readFileSync(join(run, 'festival.webp'), 'utf8'), 'a festival')
    assert.equal(readFileSync(join(run, 'run.json'), 'utf8'), '{"from":"the run"}')
    assert.deepEqual(keepPictures(week, run), [])
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('only a game whose playthrough reads --week gets the week’s pass', () => {
  const root = mkdtempSync(join(tmpdir(), 'uma-design-sync-'))
  try {
    const game = (name, script) => { const dir = join(root, name), scripts = join(dir, 'apps', 'web', 'scripts'); mkdirSync(scripts, { recursive: true }); if (script !== null) writeFileSync(join(scripts, 'check-play.mjs'), script); return dir }
    assert.equal(hasWeek(game('quest', "if (process.argv.includes('--week')) await week()")), true)
    assert.equal(hasWeek(game('farm', "await week() // the week, inside the run")), false)
    assert.equal(hasWeek(game('none', null)), false)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
