import { expect, test } from 'vitest'
import { currentArt, parseAlbum, parseCanonCatalog, parseExpressionRecipe } from './character-art.module'

test('accepts only verifiable media inside the requested universe, group, and category', () => {
  const folder = 'uma-cyberpunk/gen/base-art'
  const item = { actorId: 'fern-guide', name: 'Fern Guide', title: 'Pilot', bytes: 4, width: 2, height: 2,
    sha256: 'a'.repeat(64), path: folder + '/images/pilot.' + 'a'.repeat(16) + '.png' }
  const album = (asset: unknown) => ({ schemaVersion: 1, kind: 'uma-art-catalog', assets: [asset] })
  expect(parseAlbum(album(item), folder)[0]).toMatchObject({ actorId: 'fern-guide', file: item.path })
  expect(() => parseAlbum(album({ ...item, path: item.path.replace('/gen/', '/hsr/') }), folder)).toThrow()
  expect(() => parseAlbum(album({ ...item, sha256: 'b'.repeat(64) }), folder)).toThrow()
  expect(() => parseAlbum(album({ ...item, path: item.path.replace('/images/', '/images/../owner-private/') }), folder)).toThrow()
})

test('keeps each expression pinned to the approved pieces and their placement', () => {
  const folder = 'uma-cyberpunk/gen/expressions'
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

test('shows a picture once while a copy is still in a retired role folder (UC60)', () => {
  const art = { actorId: 'fern-guide', title: 'Pilot', sha256: 'a'.repeat(64) }
  const inGroup = { ...art, url: '/gen/' }, inRole = { ...art, url: '/human/' }, other = { ...art, title: 'Spring', url: '/human/' }
  expect(currentArt([[inGroup], [inRole, other]])).toEqual([inGroup, other])
})

test('reads canon art by soul and rejects cross-album or legacy storage paths', () => {
  const ids = Array.from({ length: 40 }, (_, i) => 'soul-0a001234-1111-4222-8333-' + i.toString(16).padStart(12, '0'))
  const pack = {
    rosterRevision: 2, placementRevision: 1,
    souls: ids.map((id, i) => ({ id, displayName: 'Invented ' + i })),
    placements: ids.map((soulId, i) => ({ soulId, group: 'group-1', tier: 1 + Math.floor(i / 10), slot: 1 + i % 10 })),
  }
  const actorId = ids[0]!, sha256 = 'a'.repeat(64)
  const asset = { actorId, name: 'Invented 0', title: 'Spring', bytes: 23, width: 12, height: 11, sha256,
    path: ['uma-farm', 'group-1', actorId, 'base-art', sha256 + '.png'].join('/') }
  const input = { schemaVersion: 1, kind: 'canon-art-catalog', world: 'uma-farm', group: 'group-1', category: 'base-art',
    rosterRevision: 2, placementRevision: 1, assets: [asset] }
  const read = (value: unknown) => parseCanonCatalog(value, 'uma-farm', 'group-1', 'base-art', pack)
  expect(read(input)[0]?.source).toBe(asset.path)
  expect(() => read({ ...input, assets: [{ ...asset, path: asset.path.replace(actorId, ids[1]!) }] })).toThrow()
  expect(() => read({ ...input, assets: [{ ...asset, path: asset.path.replace('group-1', 'gen') }] })).toThrow()
})
