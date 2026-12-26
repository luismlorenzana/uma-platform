// What the story's sync moves and shows, and how two machines' verdicts come together. Invented files only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { manifest, mergeReviews, parseReviews, storyAllowed, storyFiles, withVerdict } from './model.mjs'

test('only the story’s own text files move, never a private one', () => {
  for (const f of ['README.md', 'AUTHORING.md', 'AGENTS.md', 'reviews.json', 'books/farm/BOOK.json', 'books/quest/book/text/heroines/soul-00000000-0000-0000-0000-000000000001.json',
    'books/cyberpunk/book/kit/ne-check.mjs', 'books/farm/book/packets/NB2/work/run.log', 'golden/farm/1-opening.road', 'golden/quest/9-days.lines', 'golden/README.md',
    'reports/alignment.md']) assert.ok(storyAllowed(f), f)
  for (const f of ['manifest.json', '.story-sync.json', 'notes.md', 'CLAUDE.md', 'books/other/BOOK.json', 'books/farm/owner-private/a.md',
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
