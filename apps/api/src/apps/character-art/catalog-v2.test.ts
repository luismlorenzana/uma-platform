import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { artObjectKey, ART_UNIVERSES } from '@uma-platform/art-library'
import { ABSENT, DirectoryBlobStore } from '../../store/blob-store'
import { migrate, reconcile, selectedMedia, type Move } from './catalog-v2'

const game = ART_UNIVERSES[0].id
const data = Buffer.from('synthetic')
const sha = createHash('sha256').update(data).digest('hex')
const source = game + '/group-1/base-art/demo-1/' + sha + '.png'
const objectKey = artObjectKey({ game, section: 'seasonal', slot: 'spring', subject: 'demo-1', form: 'base' }, sha, 'png')

test('rehearses, resumes and activates verified content without exposing unselected objects', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'album-proof-'))
  try {
    const store = new DirectoryBlobStore(folder)
    const generation = (await store.write(source, data, ABSENT))!
    const profileCrop = { baseSha256: sha, left: 1, top: 0, size: 2 }
    const row: Move = { profileCrop, source, generation, objectKey, width: 4, height: 3, bytes: data.length }
    const path = objectKey.slice('character-art/'.length)
    const run = (mode: 'stage' | 'activate' | 'plan', entries = [row]) => migrate(store, game, entries, mode, ABSENT)
    expect((await run('plan')).missing).toBe(1)
    expect(await store.read(path)).toBeNull()
    await expect(run('activate')).rejects.toThrow()
    await expect(run('stage', [row, row])).rejects.toThrow()
    await expect(run('stage', [{ ...row, generation: 'stale' }])).rejects.toThrow()
    await expect(run('stage', [{ ...row, source: '../other' }])).rejects.toThrow()
    await expect(run('stage', [{ ...row, objectKey: objectKey.replaceAll('_base.', '_splash.') }])).rejects.toThrow()
    await expect(run('stage', [{ ...row, profileCrop: { ...profileCrop, baseSha256: '0'.repeat(64) } }])).rejects.toThrow(/profile/)
    await expect(run('stage', [{ ...row, profileCrop: { ...profileCrop, top: 2 } }])).rejects.toThrow(/profile/)
    await run('stage')
    expect((await run('stage')).missing).toBe(0)
    expect(await selectedMedia(store, path)).toBeNull()
    expect((await reconcile(store, game)).extra).toHaveLength(1)
    await expect(run('activate', [{ ...row, objectKey: objectKey.replaceAll('seasonal', 'date').replaceAll('spring', 'day-out') }])).rejects.toThrow()
    await run('activate')
    expect((await reconcile(store, game)).images[0]?.profileCrop).toEqual(profileCrop)
    expect((await run('activate')).unchanged).toBe(true)
    expect(Buffer.from((await selectedMedia(store, path))!)).toEqual(data)
    expect((await reconcile(store, game)).extra).toHaveLength(0)
    const current = (await store.read(path))!
    await store.write(path, Buffer.from('corrupted'), current.generation)
    expect(await selectedMedia(store, path)).toBeNull()
    await expect(run('stage')).rejects.toThrow()
    expect(await store.read(source)).toBeTruthy()
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
})
