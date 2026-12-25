import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blobStore } from '../../store/blob-store'
import { CANON_FILE, CanonReader } from './canon.module'

// Invented files only: the canon itself never enters this repo.
async function folder(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), 'uma-canon-test-'))
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(root, path, '..'), { recursive: true })
    await writeFile(join(root, path), text)
  }
  return { root, reader: new CanonReader(blobStore({ dir: root, prefix: 'canon/', allowUppercasePaths: true })) }
}

describe('the canon reader', () => {
  it('answers only the canon’s own files', () => {
    for (const ok of ['README.md', 'pages/world.md', 'proposals/a-b.md', 'games/farm/hub.md', 'games/cyberpunk/index.md']) expect(CANON_FILE.test(ok)).toBe(true)
    for (const no of ['manifest.json', '.canon-sync.json', 'pages/../README.md', 'pages/World.md', 'games/other/hub.md', 'games/farm/x/hub.md', 'site/index.html', '/pages/world.md'])
      expect(CANON_FILE.test(no)).toBe(false)
  })
  it('reads the page list and a page, and refuses anything else', async () => {
    const { root, reader } = await folder({
      'manifest.json': JSON.stringify({ pages: [{ name: 'one' }, { name: 'two' }], games: { farm: [{ name: 'index' }] }, published: '2026-01-02T03:04:05Z' }),
      'README.md': '# Invented\n', 'pages/one.md': '# One\n', 'secret.txt': 'never served',
    })
    try {
      expect((await reader.manifest()).pages).toHaveLength(2)
      expect(await reader.file('README.md')).toBe('# Invented\n')
      expect(await reader.file('pages/one.md')).toBe('# One\n')
      await expect(reader.file('secret.txt')).rejects.toMatchObject({ response: { error: 'Not a canon page' } })
      await expect(reader.file(['pages/one.md'])).rejects.toMatchObject({ response: { error: 'Not a canon page' } })
      await expect(reader.file('pages/missing.md')).rejects.toMatchObject({ response: { error: 'No such page' } })
      expect(await reader.summary()).toEqual([{ label: 'shared pages', value: '2' }, { label: 'game pages', value: '1' }, { label: 'published', value: '2026-01-02' }])
    } finally { await rm(root, { recursive: true, force: true }) }
  })
  it('says when nothing is published', async () => {
    const { root, reader } = await folder({})
    try {
      await expect(reader.manifest()).rejects.toMatchObject({ response: { error: 'The canon has not been published yet' } })
      expect(await reader.summary()).toEqual([{ label: 'canon', value: 'not published' }])
    } finally { await rm(root, { recursive: true, force: true }) }
  })
})
