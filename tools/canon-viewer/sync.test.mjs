// The canon sync's one rule: a file changed on one side since the last sync moves that way; changed on both, it waits.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gcloudCommand, liveHashes, verifyTransfer } from '../sync/sync.mjs'
import { canonFiles, plan } from './sync.mjs'

test('each file goes the way it changed', () => {
  const base = { 'a.md': '1', 'b.md': '1', 'c.md': '1', 'd.md': '1', 'gone-here.md': '1', 'gone-there.md': '1' }
  const local = { 'a.md': '1', 'b.md': '2', 'c.md': '1', 'd.md': '2', 'gone-there.md': '1', 'new-here.md': '1' }
  const remote = { 'a.md': '1', 'b.md': '1', 'c.md': '2', 'd.md': '3', 'gone-here.md': '1', 'new-there.md': '1' }
  assert.deepEqual(plan(local, remote, base), {
    same: ['a.md'], up: ['b.md', 'gone-here.md', 'new-here.md'], down: ['c.md', 'gone-there.md', 'new-there.md'], both: ['d.md'],
  })
})

test('a first sync: an empty folder takes everything, an empty bucket gets everything, a mismatch waits', () => {
  assert.deepEqual(plan({}, { 'a.md': '1' }, {}).down, ['a.md'])
  assert.deepEqual(plan({ 'a.md': '1' }, {}, {}).up, ['a.md'])
  assert.deepEqual(plan({ 'a.md': '1', 'b.md': '1' }, { 'a.md': '1', 'b.md': '2' }, {}), { same: ['a.md'], up: [], down: [], both: ['b.md'] })
})

test('gcloud runs directly with its arguments untouched, and through the shell with quoted arguments on Windows', () => {
  const args = ['storage', 'objects', 'list', '--format=json(name,md5_hash)', 'a folder']
  assert.deepEqual(gcloudCommand(args, 'darwin'), { file: 'gcloud', args, shell: false })
  assert.deepEqual(gcloudCommand(args, 'linux'), { file: 'gcloud', args, shell: false })
  assert.deepEqual(gcloudCommand(args, 'win32'), { file: 'gcloud', args: [...args.slice(0, 4), '"a folder"'], shell: true })
})

test('only the canon’s own files move', () => {
  const dir = mkdtempSync(join(tmpdir(), 'canon-sync-test-'))
  try {
    for (const f of ['README.md', 'notes.md', 'pages/one.md', 'pages/Two.md', 'pages/x.txt', 'proposals/p.md', 'games/farm/hub.md',
      'games/other/hub.md', 'games/farm/deep/x.md', '.claude/launch.md', 'site/index.md', 'registers/cast.json', 'registers/notes.md',
      'registers/deep/x.json', 'pages/data.json']) {
      mkdirSync(join(dir, f, '..'), { recursive: true })
      writeFileSync(join(dir, f), 'invented')
    }
    assert.deepEqual(canonFiles(dir), ['README.md', 'games/farm/hub.md', 'pages/one.md', 'proposals/p.md', 'registers/cast.json'])
    for (const f of canonFiles(dir)) assert.ok(canonFiles.allowed(f), f)
    for (const f of ['manifest.json', 'notes.md', 'pages/Two.md', 'games/other/hub.md', '.canon-sync.json', 'registers/notes.md',
      'pages/data.json']) assert.ok(!canonFiles.allowed(f), f)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

const sample = { bucket: 'gs://demo/library', allowed: (key) => key.endsWith('.md') || key.endsWith('.json') }

test('object history cannot resurrect a file or shadow a live checksum, in either order', () => {
  const rows = [
    { name: 'library/retired.md', generation: '1', timeDeleted: '2026-01-02', md5Hash: 'old' },
    { name: 'library/edited.md', generation: '2', timeDeleted: '2026-01-03', md5Hash: 'first' },
    { name: 'library/edited.md', generation: '3', md5Hash: 'current' },
    { name: 'library/new.md', generation: '4', md5Hash: 'new' },
    { name: 'library/manifest.json' }, { name: 'library/excluded.bin' }, { name: 'another/file.md' },
  ]
  for (const order of [rows, rows.toReversed()]) {
    const remote = liveHashes(order, sample)
    assert.deepEqual(Object.keys(remote).sort(), ['edited.md', 'new.md'])
    const local = { 'edited.md': 'current' }
    assert.deepEqual(plan(local, remote, local), { up: [], down: ['new.md'], both: [], same: ['edited.md'] })
    assert.deepEqual(plan(local, remote, { ...local, 'retired.md': 'old' }).down, ['new.md'])
  }
})

test('an invalid live listing aborts before it can imply deletion', () => {
  const row = { name: 'library/a.md', md5Hash: 'first' }
  assert.throws(() => liveHashes([{ name: row.name }], sample), /Missing checksum/)
  assert.throws(() => liveHashes([row, { ...row, md5Hash: 'second' }], sample), /Duplicate live/)
})

test('verify a whole transfer before copying or recording it, including deleted paths', () => {
  const expected = { 'new.md': 'updated' }
  const scope = ['new.md', 'removed.md']
  for (const staged of [{}, { 'new.md': 'stale' }, { ...expected, 'removed.md': 'still live' }]) {
    assert.throws(() => verifyTransfer(expected, staged, scope), /State not saved/)
  }
  assert.doesNotThrow(() => verifyTransfer(expected, expected, scope))
})
