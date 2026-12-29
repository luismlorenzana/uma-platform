import { createHash } from 'node:crypto'
import { artKey, artResolver, indexLayer } from '@luismlorenzana/uma-engine'
import sharp from 'sharp'
import { expect, it } from 'vitest'
import { EMOTES, emotes } from '../src/expressions.ts'
import { makePictures } from '../src/pictures.ts'
import { soul } from './homes.ts'

const world = 'uma-farm', group = 'group-1', actorId = soul(1)
const base = { rosterRevision: 'r', placementRevision: 'p', assets: [{ actorId }] }
async function fixture(world: string = 'uma-farm') {
  const library = new Map<string, Uint8Array>()
  const assets = await Promise.all(EMOTES.map(async (_, i) => {
    const bytes = await sharp({ create: { width: 256, height: 256, channels: 4, background: { r: i * 20, g: 24, b: 72, alpha: 1 } } }).png().toBuffer()
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const path = [world, group, actorId, 'expressions', sha256 + '.png'].join('/')
    library.set(path, bytes)
    return { actorId, sha256, path, bytes: bytes.length, width: 256, height: 256 }
  }))
  const moods = Object.fromEntries(EMOTES.map((m, i) => [m, assets[i]!.sha256]))
  const board = { ...base, schemaVersion: 1, kind: 'canon-art-catalog', world, group, category: 'expressions',
    assets: assets.reverse(), faceEmotes: { schemaVersion: 1, sets: { [actorId]: moods } } }
  return { board, moods, library }
}

it.each([
  ['farm', 'uma-farm'],
  ['quest', 'uma-quest'],
  ['cyberpunk', 'uma-cyberpunk'],
] as const)('%s makes one protected page in mood order and a separate small neutral for lists', async (game, world) => {
  const { board, library } = await fixture(world)
  const { files, index } = await makePictures(game, emotes(board, world, group, base), async path => library.get(path))
  expect(files.size).toBe(2)
  const resolver = artResolver([indexLayer({ ...index, release: 'test' }, p => p)])
  const page = resolver.resolve({ kind: 'expression', subject: actorId, mood: 'neutral' })
  expect(page.small?.url).not.toBe(page.url)
  expect(page.signed).toBe(true)
  const pixels = await sharp(files.get(page.url)!).ensureAlpha().raw().toBuffer()
  for (const [i, mood] of EMOTES.entries()) {
    const slot = { kind: 'expression', subject: actorId, mood } as const
    const art = resolver.resolve(slot)
    expect(art.url).toBe(page.url)
    expect(art.key).toBe(artKey(slot))
    const { x, y, size } = art.tile!
    expect(size).toBe(256)
    expect(Math.abs(pixels[(y * art.width + x) * 4]! - i * 20)).toBeLessThan(6)
  }
})

it('rejects stale placement, missing or foreign selections and changes to the selected bytes', async () => {
  const { board, moods } = await fixture()
  const read = () => emotes(board, world, group, base)
  expect(() => emotes({ ...board, placementRevision: 'old' }, world, group, base)).toThrow()
  expect(() => emotes(board, world, group, { ...base, assets: [] })).toThrow()
  await expect(makePictures('farm', read(), async () => new Uint8Array(20))).rejects.toThrow(/approved/)
  moods.happy = 'a'.repeat(64)
  expect(read).toThrow()
  delete moods.happy
  expect(read).toThrow()
  expect(emotes({ ...board, assets: [], faceEmotes: { schemaVersion: 1, sets: {} } }, world, group, base)).toEqual([])
})
