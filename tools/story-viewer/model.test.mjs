// What the story's sync moves and shows, and how two machines' verdicts come together. Invented files only.
import { test } from 'node:test'
import childProcess from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { cpSync, readFileSync } from 'node:fs'
import { md5, run } from '../sync/sync.mjs'
import { STORY } from './sync.mjs'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { manifest, mergeReviews, parseReviews, storyAllowed, storyFiles, withVerdict } from './model.mjs'

test('only the story’s own text files move, never a private one', () => {
  for (const f of ['README.md', 'AUTHORING.md', 'AGENTS.md', 'reviews.json', 'books/farm/BOOK.json', 'books/quest/book/text/heroines/soul-00000000-0000-0000-0000-000000000001.json',
    'books/cyberpunk/book/kit/ne-check.mjs', 'books/farm/book/packets/NB2/work/run.log', 'golden/farm/1-opening.road', 'golden/quest/9-days.lines', 'golden/README.md',
    'reports/alignment.md', 'kit/check.mjs', 'packets/S406-01/README.md', 'CLAUDE.md', 'reports/status/index.html',
    'kit/a/b/c/d/file.ts', 'packets/a/b/c/d/file.json', 'reports/a/b/c/d/page.html']) assert.ok(storyAllowed(f), f)
  for (const f of ['manifest.json', '.story-sync.json', 'notes.md', 'kit/a/b/c/d/e/file.ts', 'packets/a/b/c/d/e/file.md', 'kit/secret.html', 'reports/a/b/c/d/e/page.html',
    'packets/.hidden/a.md', 'kit/a.private.b/file.ts', 'reports/index.private.html', 'reports/owner-only/test.html', 'books/other/BOOK.json', 'books/farm/owner-private/a.md',
    'books/farm/book/art-private/x.json', 'books/farm/a.private.json', 'books/farm/picture.png', 'books/farm/.hidden/a.md',
    'books/farm/node_modules/x/index.mjs', 'golden/farm/../x.md', 'reports/a b.md', 'books/farm/ranker-handoff/a.json']) assert.ok(!storyAllowed(f), f)
})

test('the file list walks the folder and reads titles, kinds and souls', () => {
  const dir = mkdtempSync(join(tmpdir(), 'story-model-test-'))
  const put = (f, text) => { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), text) }
  try {
    const soul = 'soul-00000000-0000-0000-0000-00000000000a'
    put('README.md', '# Invented story home\n')
    put('books/farm/BOOK.json', JSON.stringify({ title: 'Invented Farm', session: 'S', updated: '2026-01-01' }))
    put('books/farm/book/registers/heroines.json', JSON.stringify({ heroines: [{ soulId: soul, name: 'Ada', group: 'g', tier: 't', leader: true, team: 1, city: 'c' }] }))
    put('books/farm/book/text/chapters/c1.json', JSON.stringify({ id: 'c1', title: 'One', kind: 'arrive', leads: [soul], scenes: [] }))
    put('books/farm/owner-private/secret.md', '# never')
    put('golden/farm/1-opening.road', '# opening | A title\n')
    const m = manifest(dir)
    assert.equal(m.title, 'Invented story home')
    assert.deepEqual(m.files.map((f) => f.p), storyFiles(dir))
    assert.ok(!m.files.some((f) => f.p.includes('owner-private')))
    const c1 = m.files.find((f) => f.p.endsWith('c1.json'))
    assert.equal(c1.t, 'One'); assert.equal(c1.k, 'arrive'); assert.deepEqual(c1.h, [soul])
    const farm = m.books.find((b) => b.game === 'farm')
    assert.equal(farm.title, 'Invented Farm'); assert.equal(farm.golden, 1); assert.deepEqual(farm.heroines.map((h) => h.name), ['Ada'])
    assert.equal(m.files.find((f) => f.p.endsWith('.road')).t, 'opening')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('verdicts merge item by item: each side’s own change wins, both changed goes to the newer', () => {
  const v = (status, at) => ({ status, note: '', updatedAt: at })
  const base = JSON.stringify({ items: { a: v('liked', '1'), b: v('liked', '1'), c: v('liked', '1'), d: v('liked', '1') } })
  const local = JSON.stringify({ items: { a: v('rework', '2'), b: v('liked', '1'), d: v('question', '5'), e: v('liked', '3') } })
  const remote = JSON.stringify({ items: { a: v('liked', '1'), b: v('question', '2'), c: v('liked', '1'), d: v('rework', '4') } })
  const merged = parseReviews(mergeReviews(base, local, remote)).items
  assert.deepEqual(merged, { a: v('rework', '2'), b: v('question', '2'), d: v('question', '5'), e: v('liked', '3') })
  assert.deepEqual(parseReviews(mergeReviews(null, '', remote)).items, parseReviews(remote).items)
})

test('a verdict is set, changed and cleared on a story file only', () => {
  let r = parseReviews(null)
  r = withVerdict(r, { item: 'books/farm/BOOK.json', status: 'liked', note: 'ok' }, 't1')
  assert.deepEqual(r.items['books/farm/BOOK.json'], { status: 'liked', note: 'ok', updatedAt: 't1' })
  r = withVerdict(r, { item: 'books/farm/BOOK.json', status: null, note: '' }, 't2')
  assert.deepEqual(r.items, {})
  assert.throws(() => withVerdict(r, { item: 'manifest.json', status: 'liked' }, 't'))
  assert.throws(() => withVerdict(r, { item: 'books/farm/BOOK.json', status: 'great' }, 't'))
})

test('a push and pull carry the shared files and an HTML report through the same manifest', (t) => {
  const home = mkdtempSync(join(tmpdir(), 'lane-transfer-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const source = join(home, 'source'), target = join(home, 'target'), remote = join(home, 'mirror')
  const examples = ['README.md', 'kit/check.mjs', 'packets/S406-01/README.md', 'CLAUDE.md', 'reports/status/index.html']
  for (const file of examples) {
    mkdirSync(join(source, file, '..'), { recursive: true })
    writeFileSync(join(source, file), file.endsWith('.html') ? '<h1>Ready</h1>' : 'Example')
  }
  // Exercise the real sync in both directions. Only replace the cloud transport.
  const prefix = STORY.bucket.split('/').slice(3).join('/') + '/'
  let interrupted = false
  const transport = t.mock.method(childProcess, 'spawnSync', (_, args) => {
    assert.ok(args.includes('list') || args.includes('rsync'))
    if (args.includes('list')) {
      assert.ok(args.includes('--raw'))
      assert.ok(args.includes('--format=json(name,generation,timeDeleted,md5Hash)'))
      const list = storyFiles(remote).map(file => ({ name: prefix + file, md5Hash: md5(join(remote, file)) }))
      list.push({ name: prefix + 'AGENTS.md', timeDeleted: '2025-03-10', md5Hash: 'retired' })
      list.push({ name: prefix + 'README.md', timeDeleted: '2025-03-11', md5Hash: 'previous' })
      return { status: 0, stdout: JSON.stringify(list) }
    }
    if (interrupted) return { status: 0, stdout: '' }
    assert.ok(args.includes(STORY.bucket))
    const dest = args[args.indexOf(STORY.bucket) + 1].replace(/^"|"$/g, '')
    for (const file of storyFiles(remote)) {
      mkdirSync(join(dest, file, '..'), { recursive: true })
      cpSync(join(remote, file), join(dest, file))
    }
    return { status: 0, stdout: '' }
  })
  syncBuiltinESMExports()
  try {
    run(STORY, ['push', '--story', source, '--to', remote])
    const files = JSON.parse(readFileSync(join(remote, 'manifest.json'), 'utf8')).files
    assert.deepEqual(files.map(file => file.p).sort(), [...examples].sort())
    interrupted = true
    assert.throws(() => run(STORY, ['pull', '--story', target]), /State not saved/)
    assert.deepEqual(storyFiles(target), [])
    assert.equal(existsSync(join(target, STORY.state)), false)
    interrupted = false
    run(STORY, ['pull', '--story', target])
    for (const file of examples) assert.deepEqual(readFileSync(join(target, file)), readFileSync(join(source, file)))
  } finally {
    transport.mock.restore()
    syncBuiltinESMExports()
  }
})
