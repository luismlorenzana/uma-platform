import { createHash } from 'node:crypto'
import { artKey, ART_FRAMES } from '@luismlorenzana/uma-engine'
import sharp from 'sharp'
import { expect, it } from 'vitest'
import type { Pictures } from '../src/pictures.ts'
import { placeApproved } from '../src/protected.ts'

it('uses a verified lead for title, never another speaker for an opening, and keeps an explicit selection', async () => {
  const bytes = await sharp({ create: { width: 60, height: 80, channels: 4, background: '#556677' } }).webp().toBuffer()
  const source = { path: 'one', width: 60, height: 80, bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'), from: 'a'.repeat(64) }
  const portrait = artKey({ kind: 'portrait', subject: 'lead', look: 'spring' })
  const pictures: Pictures = { index: { schema: 1, game: 'farm', source: 'authored', files: { [portrait]: source } }, files: new Map([['one', bytes]]) }
  const title = 'splash/title/-/-', opening = 'splash/lead/opening-2/-', other = 'splash/other/opening-2/-'
  const keys = [title, opening, other, 'portrait/lead/wedding/-', 'splash/lead/festival/-']
  expect(await placeApproved(pictures, keys, 'lead')).toBe(3)
  const all = pictures.index.files
  expect(all[title]).toMatchObject({ ...ART_FRAMES.splash, from: source.from })
  expect(all[title]).toBe(all[opening])
  expect(all[other]).toBeUndefined()
  expect(all['portrait/lead/wedding/-']).toBe(source)
  expect(all['splash/lead/festival/-']).toBeUndefined()
  expect(await placeApproved(pictures, keys, 'lead')).toBe(0)
  expect(pictures.files.size).toBe(2)
})
