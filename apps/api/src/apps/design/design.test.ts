import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blobStore } from '../../store/blob-store'
import { DesignReader, SCREEN_FILE } from './design.module'

// Invented bundles only: the games' docs and packets are read at sync time, never kept in this repo.
async function folder(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), 'uma-design-test-'))
  for (const [path, text] of Object.entries(files)) { await mkdir(join(root, path, '..'), { recursive: true }); await writeFile(join(root, path), text) }
  return { root, reader: new DesignReader(blobStore({ dir: root, prefix: 'design/' })) }
}

const bundle = {
  schema: 1, builtAt: '2027-01-02T03:04:05.000Z', milestone: 'M9 · Invented',
  games: [{ id: 'farm', packets: [{ number: 1, state: 'closed' }, { number: 2, state: 'open' }] }, { id: 'quest', packets: [{ number: 3, state: 'closed' }] }],
  shared: [{ number: 4, state: 'open' }],
}

describe('the design reader', () => {
  it('serves the bundle and counts the packets done for the tile', async () => {
    const { root, reader } = await folder({ 'bundle.json': JSON.stringify(bundle) })
    try {
      expect((await reader.bundle()).builtAt).toBe(bundle.builtAt)
      expect(await reader.summary()).toEqual([{ label: 'packets done', value: '2 of 4' }, { label: 'built', value: '2027-01-02' }])
    } finally { await rm(root, { recursive: true, force: true }) }
  })
  it('says when nothing is synced, and refuses a bundle of another schema', async () => {
    const empty = await folder({})
    const newer = await folder({ 'bundle.json': JSON.stringify({ ...bundle, schema: 2 }) })
    try {
      await expect(empty.reader.bundle()).rejects.toMatchObject({ response: { error: 'Uma Design has not been synced yet' } })
      expect(await empty.reader.summary()).toEqual([{ label: 'design', value: 'not synced' }])
      await expect(newer.reader.bundle()).rejects.toMatchObject({ response: { error: 'The design bundle is schema 2; this app reads 1' } })
    } finally {
      await rm(empty.root, { recursive: true, force: true })
      await rm(newer.root, { recursive: true, force: true })
    }
  })
  it('serves a game’s screen by its hash name, and refuses anything else', async () => {
    const name = 'fight.0123456789abcdef.webp'
    const { root, reader } = await folder({ [`quest/screens/${name}`]: 'invented picture bytes', 'bundle.json': '{}' })
    try {
      expect(new TextDecoder().decode(await reader.screen('quest', name))).toBe('invented picture bytes')
      for (const [game, file] of [['quest', 'bundle.json'], ['quest', 'fight.webp'], ['quest', '../bundle.json'], ['other', name], ['quest', 'Fight.0123456789abcdef.webp']])
        await expect(reader.screen(game, file)).rejects.toMatchObject({ response: { error: 'Not a design screen' } })
      await expect(reader.screen('farm', name)).rejects.toMatchObject({ response: { error: 'No such screen' } })
      expect(SCREEN_FILE.test(name)).toBe(true)
    } finally { await rm(root, { recursive: true, force: true }) }
  })
})
