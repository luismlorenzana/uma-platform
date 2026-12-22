import { expect, test } from 'vitest'
import { parseAlbum, parseCanonCatalog, parseCanonRoster } from './character-art.module'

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

test('loads the neutral roster without migration or Ranker plan fields', () => {
  const groups = Array.from({ length: 5 }, (_, index) => ({ id: 'group-' + (index + 1) }))
  const ids = Array.from({ length: 200 }, (_, index) => 'soul-0a001234-1111-4222-8333-' + index.toString(16).padStart(12, '0'))
  const souls = ids.map((id, index) => ({ id, displayName: 'Invented ' + index }))
  const placements = ids.map((soulId, index) => ({
    soulId, group: groups[Math.floor(index / 40)]!.id, tier: 1 + Math.floor(index % 40 / 10), slot: 1 + index % 10,
  }))
  const pack = { schemaVersion: 1, rosterRevision: 2, placementRevision: 1, groups, souls, placements }
  expect(parseCanonRoster(pack)).toBe(pack)
  expect(() => parseCanonRoster({ ...pack, groups: [{ id: 'old-board' }, ...groups.slice(1)] })).toThrow()
  expect(() => parseCanonRoster({ ...pack, placements: [] })).toThrow()
  expect(() => parseCanonRoster({ ...pack, placements: [placements[1], ...placements.slice(1)] })).toThrow()
})
