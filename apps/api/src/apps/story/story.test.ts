import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blobStore } from '../../store/blob-store'
import { isStoryFile, StoryReader } from './story.module'

// Invented files only: the story itself never enters this repo.
async function folder(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), 'uma-story-test-'))
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(root, path, '..'), { recursive: true })
    await writeFile(join(root, path), text)
  }
  return { root, reader: new StoryReader(blobStore({ dir: root, prefix: 'uma-story/', allowUppercasePaths: true }), () => new Date('2026-01-02T03:04:05Z')) }
}

describe('the story reader', () => {
  it('answers only the story’s own text files, never a private one (the same cases as model.test.mjs)', () => {
    for (const ok of ['README.md', 'reviews.json', 'books/farm/BOOK.json', 'books/quest/book/text/heroines/soul-00000000-0000-0000-0000-000000000001.json',
      'books/cyberpunk/book/kit/ne-check.mjs', 'books/farm/book/packets/NB2/work/run.log', 'golden/farm/1-opening.road', 'golden/quest/9-days.lines', 'golden/README.md', 'reports/alignment.md', 'kit/check.mjs', 'packets/S406-01/README.md', 'CLAUDE.md', 'reports/status/index.html',
    'kit/a/b/c/d/file.ts', 'packets/a/b/c/d/file.json', 'reports/a/b/c/d/page.html'])
      expect(isStoryFile(ok), ok).toBe(true)
    for (const no of ['manifest.json', '.story-sync.json', 'notes.md', 'kit/a/b/c/d/e/file.ts', 'packets/a/b/c/d/e/file.md', 'kit/secret.html', 'reports/a/b/c/d/e/page.html',
    'packets/.hidden/a.md', 'kit/a.private.b/file.ts', 'reports/index.private.html', 'reports/owner-only/test.html', 'books/other/BOOK.json', 'books/farm/owner-private/a.md', 'books/farm/book/art-private/x.json',
      'books/farm/a.private.json', 'books/farm/picture.png', 'books/farm/.hidden/a.md', 'books/farm/node_modules/x/index.mjs', 'golden/farm/../x.md', 'reports/a b.md',
      'books/farm/ranker-handoff/a.json', ['README.md']])
      expect(isStoryFile(no), String(no)).toBe(false)
  })
  it('reads the list and a file, and refuses anything else', async () => {
    const { root, reader } = await folder({
      'manifest.json': JSON.stringify({ books: [{ game: 'farm', files: 2, heroines: [] }, { game: 'quest', files: 1, heroines: [] }], files: [], published: '2026-01-02T03:04:05Z' }),
      'README.md': '# Invented\n', 'books/farm/BOOK.json': '{"title":"Invented"}', 'secret.txt': 'never served',
    })
    try {
      expect((await reader.manifest()).books).toHaveLength(2)
      expect(await reader.file('books/farm/BOOK.json')).toBe('{"title":"Invented"}')
      await expect(reader.file('secret.txt')).rejects.toMatchObject({ response: { error: 'Not a story file' } })
      await expect(reader.file('books/farm/missing.md')).rejects.toMatchObject({ response: { error: 'No such file' } })
      expect(await reader.summary()).toEqual([{ label: 'books', value: '2' }, { label: 'files', value: '3' }, { label: 'published', value: '2026-01-02' }])
    } finally { await rm(root, { recursive: true, force: true }) }
  })
  it('saves, changes and clears a verdict, and refuses a bad one', async () => {
    const { root, reader } = await folder({})
    try {
      expect(await reader.reviews()).toEqual({ schemaVersion: 1, items: {} })
      await reader.saveVerdict({ item: 'books/farm/BOOK.json', status: 'liked', note: 'yes' })
      expect(JSON.parse(await readFile(join(root, 'reviews.json'), 'utf8')).items['books/farm/BOOK.json']).toEqual({ status: 'liked', note: 'yes', updatedAt: '2026-01-02T03:04:05.000Z' })
      expect((await reader.saveVerdict({ item: 'books/farm/BOOK.json', status: null, note: '' })).items).toEqual({})
      await expect(reader.saveVerdict({ item: 'manifest.json', status: 'liked' })).rejects.toMatchObject({ response: { error: 'Not a story file' } })
      await expect(reader.saveVerdict({ item: 'books/farm/BOOK.json', status: 'great' })).rejects.toMatchObject({ response: { error: 'Not a verdict' } })
    } finally { await rm(root, { recursive: true, force: true }) }
  })
  it('says when nothing is published', async () => {
    const { root, reader } = await folder({})
    try {
      await expect(reader.manifest()).rejects.toMatchObject({ response: { error: 'The story has not been published yet' } })
      expect(await reader.summary()).toEqual([{ label: 'story', value: 'not published' }])
    } finally { await rm(root, { recursive: true, force: true }) }
  })
})
