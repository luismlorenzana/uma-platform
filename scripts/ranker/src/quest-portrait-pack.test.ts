import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { buildQuestPortraitPack } from './quest-portrait-pack.js'

it('takes only the active, owner-approved neutral base from each group', async () => {
  const root = await mkdtemp(join(tmpdir(), 'quest-portrait-'))
  const put = async (file: string, value: unknown) => {
    const dest = join(root, file)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, Buffer.isBuffer(value) ? value : JSON.stringify(value))
  }
  const actors = [
    ['uma', '100'], ['gen', 'test-two'], ['hsr', 'test-three'], ['wuwa', 'test-four'], ['zzz', 'test-five'],
  ] as const
  const png = Buffer.from('89504e470d0a1a0a0000000d494844520000000100000001', 'hex')
  const sha256 = createHash('sha256').update(png).digest('hex')
  const approved = { outfit: 'quest-villager-base', image: 'neutral.png', sha256, width: 1, height: 1, approval: { by: 'owner', status: 'approved' } }
  const crop = vi.fn(async (_file: Uint8Array, _closeUp: true) => new Uint8Array([0, 1, 2]))
  await put('ranker/character-index.json', { kind: 'ranker-albums', schemaVersion: 1, actorLayout: 'stable-id', franchiseRevision: 7,
    officialBoards: actors.map(([id, identity]) => ({ id, members: [{ identity, folder: 'actors/' + identity }] })) })
  for (const [, identity] of actors) {
    const folder = 'actors/' + identity
    await put(`${folder}/character.json`, { id: identity })
    await put(`${folder}/active-study.json`, { activeVersion: 'v002' })
    await put(`${folder}/v001/manifest.json`, { fullBodyAssets: [approved] })
    const outfit = identity === 'test-five' ? 'quest-graduate' : 'quest-villager-base'
    await put(`${folder}/v002/manifest.json`, { fullBodyAssets: [{ ...approved, outfit }] })
    await put(`${folder}/v002/neutral.png`, png)
  }
  const result = await buildQuestPortraitPack(root, crop)
  expect(result.index.sourceRevision).toBe(7)
  expect(result.index.portraits.map(({ group }) => group)).toEqual(['uma', 'gen', 'hsr', 'wuwa'])
  expect(crop).toHaveBeenCalledTimes(4)
  expect(result.images.size).toBe(1)
  await put('actors/100/v002/manifest.json', { fullBodyAssets: [{ ...approved, image: 'owner-private/neutral.png' }] })
  await expect(buildQuestPortraitPack(root, crop)).rejects.toThrow(/Unexpected path/)
  await put('ranker/character-index.json', { kind: 'ranker-albums', schemaVersion: 1, actorLayout: 'stable-id', franchiseRevision: 8,
    officialBoards: [{ id: 'uma', members: [{ identity: '100', folder: 'enemies/cast/100' }] }] })
  await expect(buildQuestPortraitPack(root, crop)).rejects.toThrow(/Invalid or repeated identity/)
})
