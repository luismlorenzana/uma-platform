import { expect, test } from 'vitest'
import { parseAlbum, parseExpressionRecipe } from './character-art.module'

test('accepts only verifiable media inside the requested universe, role, and category', () => {
  const folder = 'uma-cyberpunk/human/base-art'
  const item = { actorId: 'fern-guide', name: 'Fern Guide', title: 'Pilot', bytes: 4, width: 2, height: 2,
    sha256: 'a'.repeat(64), path: folder + '/images/pilot.' + 'a'.repeat(16) + '.png' }
  const album = (asset: unknown) => ({ schemaVersion: 1, kind: 'uma-art-catalog', assets: [asset] })
  expect(parseAlbum(album(item), folder)[0]).toMatchObject({ actorId: 'fern-guide', file: item.path })
  expect(() => parseAlbum(album({ ...item, path: item.path.replace('/human/', '/devil/') }), folder)).toThrow()
  expect(() => parseAlbum(album({ ...item, sha256: 'b'.repeat(64) }), folder)).toThrow()
  expect(() => parseAlbum(album({ ...item, path: item.path.replace('/images/', '/images/../owner-private/') }), folder)).toThrow()
})

test('keeps each expression pinned to the approved pieces and their placement', () => {
  const folder = 'uma-cyberpunk/human/expressions'
  const piece = (id: string, hash: string, size: number) => ({
    id, character: 'fern-guide', actorId: 'fern-guide', name: 'Fern Guide', title: id,
    bytes: 20, width: size, height: size, sha256: hash.repeat(64), path: `${folder}/images/${id}.${hash.repeat(16)}.png`,
  })
  const base = { ...piece('pilot', 'a', 4), outfit: 'pilot' }
  const face = { ...piece('smile', 'b', 2), expression: 'smile' }
  const pose = { character: 'fern-guide', outfit: 'pilot', base: base.id }
  const neutral = { ...pose, expression: 'neutral', face: null, at: null, approvedSha256: null }
  const smile = { ...pose, expression: 'smile', face: face.id, at: { x: 2, y: 2 }, approvedSha256: 'c'.repeat(64), approvedHashKind: 'rgba' }
  const album = { schemaVersion: 1, kind: 'uma-art-catalog', assets: [base, face], recipe: {
    schemaVersion: 1, kind: 'universe-portraits', bases: [base], faces: [face], states: [neutral, smile],
  } }
  expect(parseExpressionRecipe(album, folder)?.states).toEqual([neutral, smile])
  expect(() => parseExpressionRecipe({ ...album, recipe: { ...album.recipe, states: [neutral, { ...smile, at: { x: 3, y: 2 } }] } }, folder)).toThrow()
  expect(() => parseExpressionRecipe({ ...album, assets: [base, { ...face, actorId: 'other-guide' }] }, folder)).toThrow()
})
