import { expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { DATE_LOOKS, artObjectKey } from '@uma-platform/art-library'
import { artKey } from '@luismlorenzana/uma-engine'
import { makePictures, selectedShelf, readShelf } from '../src/pictures.ts'

const game = 'uma-farm'
const sample = { game, section: 'date', slot: DATE_LOOKS[0], subject: 'demo-1' } as const
const picture = async (form: 'base' | 'splash', width: number, height: number) => {
  const data = await sharp({ create: { width, height, channels: 3, background: '#ac76b2' } }).png().toBuffer()
  const sha = createHash('sha256').update(data).digest('hex')
  return { data, entry: { objectKey: artObjectKey({ ...sample, form }, sha, 'png'), width, height, bytes: data.length }, sha }
}

it('reads the activated board and preserves wide date splashes with exact source pairing', async () => {
  const base = await picture('base', 900, 1200)
  const scene = await picture('splash', 1280, 720)
  const splash = { ...scene.entry, baseSha256: base.sha }
  const profileCrop = { baseSha256: base.sha, left: 90, top: 60, size: 180 }
  const catalog = { version: 2, game, entries: [{ ...base.entry, profileCrop }, splash] }
  const files = new Map([
    ['v2/' + game + '/index.json', Buffer.from(JSON.stringify(catalog))],
    [base.entry.objectKey.slice('character-art/'.length), base.data],
    [splash.objectKey.slice('character-art/'.length), scene.data],
  ])
  const read = async (key: string) => files.get(key)
  const shelf = await readShelf('farm', read)
  expect(shelf.approved).toHaveLength(2)
  expect(shelf.approved[0]?.profile).toEqual(profileCrop)
  const select = (profile: unknown) => selectedShelf('farm', { ...catalog, entries: [{ ...base.entry, profileCrop: profile }] })
  expect(() => select({ ...profileCrop, baseSha256: scene.sha })).toThrow(/profile/)
  expect(() => select({ ...profileCrop, left: 899 })).toThrow(/profile/)
  expect(() => selectedShelf('farm', { ...catalog, entries: [base.entry, { ...splash, profileCrop: { ...profileCrop, baseSha256: scene.sha } }] })).toThrow(/profile/)
  const packed = await makePictures('farm', shelf.approved, read)
  expect(Object.values(packed.index.files).find(f => f.from === base.sha)?.profile).toEqual({ x: 0.1, y: 0.05, size: 0.2 })
  const key = artKey({ kind: 'splash', subject: sample.subject, look: sample.slot })
  expect(packed.index.files[key]).toMatchObject({ from: scene.sha, width: 1280, height: 720 })
  expect(() => selectedShelf('farm', { ...catalog, entries: [splash] })).toThrow()
  expect(() => selectedShelf('farm', { ...catalog, entries: [base.entry, { ...splash, baseSha256: 'd'.repeat(64) }] })).toThrow()
  expect(() => selectedShelf('farm', { ...catalog, entries: [base.entry, base.entry] })).toThrow()
  expect(() => selectedShelf('quest', catalog)).toThrow()
})
