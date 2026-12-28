import { expect, it, vi } from 'vitest'
import { pinnedKit, type LookAssets, type LookPackIndex } from './assets.js'

async function file(ext: string, body: string) {
  const data = new TextEncoder().encode(body).buffer
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  const sha256 = [...digest].map(n => n.toString(16).padStart(2, '0')).join('')
  return { data, info: { path: 'kit.' + sha256.slice(0, 16) + '.' + ext, sha256, bytes: data.byteLength } }
}

async function fixture() {
  const glb = await file('glb', 'synthetic bytes')
  const part = { role: 'wall', kind: '3d', footprint: { w: 1, d: 1 }, height: 3, bounds: [-1, 0, -0.2, 1, 3, 0.1],
    source: { kit: 'test-kit', file: 'Wall_Test.gltf', licence: 'CC0-1.0' } }
  const manifest = await file('json', JSON.stringify({
    formatVersion: 2, id: 'kit-pack-test', grid: 2, storey: 3.12, pixel: { texels: 64, levels: 24 }, pieces: { Wall_Test: part }, glb: glb.info,
  }))
  const index: LookPackIndex = { version: 1, kit: glb.info, kitPack: manifest.info, cast: {} }
  const read = vi.fn(async (path: string) => path === manifest.info.path ? manifest.data : glb.data)
  const assets: LookAssets = { index: async () => index, kit: read, sprite: async () => null }
  return { assets, index, read, glb, pin: { kit: glb.info.sha256, manifest: manifest.info.sha256 } }
}

it('checks the measured manifest before requesting geometry', async () => {
  const { assets, index, glb, read, pin } = await fixture()
  expect(await pinnedKit(assets, index, pin)).toEqual(glb.data)
  expect(read.mock.calls.map(call => call[0])).toEqual([index.kitPack!.path, index.kit.path])
})
it('rejects the wrong channel and old unpinned manifests before fetching', async () => {
  const { assets, index, read, pin } = await fixture()
  await expect(pinnedKit(assets, index, { ...pin, kit: '0'.repeat(64) })).rejects.toThrow('pinned')
  await expect(pinnedKit(assets, { version: 1, kit: index.kit, cast: {} }, pin)).rejects.toThrow('pinned')
  expect(read).not.toHaveBeenCalled()
})
it('catches truncated manifests and substituted bytes even at the right length', async () => {
  const { assets, index, glb, read, pin } = await fixture()
  read.mockResolvedValueOnce(new ArrayBuffer(3))
  await expect(pinnedKit(assets, index, pin)).rejects.toThrow('size')
  new Uint8Array(glb.data)[0] = 0
  await expect(pinnedKit(assets, index, pin)).rejects.toThrow('digest')
})
