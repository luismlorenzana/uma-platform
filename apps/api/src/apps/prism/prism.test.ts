import 'reflect-metadata'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isWhole, unlitRecord, type SharedRecord } from '@luismlorenzana/uma-engine'
import { AuthModule } from '@luismlorenzana/uma-server/auth'
import { Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { afterEach, describe, expect, it } from 'vitest'
import { corsFor } from '../../cors'
import { blobStore, type BlobStore } from '../../store/blob-store'
import { PrismModule, RecordKeeper } from './prism.module'

const made: string[] = [], close: (() => Promise<void>)[] = []
afterEach(async () => { for (const stop of close.splice(0)) await stop(); for (const dir of made.splice(0)) await rm(dir, { recursive: true, force: true }) })
async function folder() { const dir = await mkdtemp(join(tmpdir(), 'uma-record-')); made.push(dir); return dir }
const store = (dir: string) => blobStore({ dir, prefix: 'record/', allowUppercasePaths: true })
let day = 0
const keeper = (blobs: BlobStore) => new RecordKeeper(blobs, () => new Date(Date.UTC(2027, 0, ++day)))

describe('the record’s keeper', () => {
  it('is one record for an account, filled by three games, and whole only when all six sides are lit', async () => {
    const dir = await folder(), keep = keeper(store(dir)), seen: number[] = []
    expect(await keep.load('Rook-1')).toEqual(unlitRecord())
    for (const [game, said] of [['farm', { heart: 1 }], ['farm', { deed: 1 }], ['quest', { heart: 1, deed: 0.4 }], ['cyberpunk', { heart: 1, deed: 1 }]] as const) { await keep.report('Rook-1', game, said); seen.push(Number(isWhole(await keep.load('Rook-1')))) }
    expect(seen).toEqual([0, 0, 0, 0])
    expect(isWhole(await keep.report('Rook-1', 'quest', { deed: 1 }))).toBe(true)
    // Somebody else's is somebody else's.
    expect(await keep.load('Wren-2')).toEqual(unlitRecord())
    expect(await readdir(dir)).toEqual(['Rook-1.json'])
  })
  it('loses nothing when three games report at once', async () => {
    const dir = await folder(), keep = keeper(store(dir))
    await Promise.all([keep.report('Rook', 'farm', { heart: 0.5, deed: 1 }), keep.report('Rook', 'quest', { heart: 1 }), keep.report('Rook', 'cyberpunk', { deed: 0.25 })])
    const { farm, quest, cyberpunk } = (await keep.load('Rook')).sides
    expect([farm.heart.progress, farm.deed.progress, quest.heart.progress, cyberpunk.deed.progress]).toEqual([0.5, 1, 1, 0.25])
  })
  it('writes nothing for a report that says nothing new, and gives up on a file that never holds still', async () => {
    let writes = 0
    const dir = await folder(), real = store(dir), keep = keeper({ ...real, read: (p) => real.read(p), list: (p) => real.list(p), write: (...a) => { writes++; return real.write(...a) } })
    await keep.report('Rook', 'farm', { heart: 0.5 }); await keep.report('Rook', 'farm', { heart: 0.5 }); await keep.report('Rook', 'farm', { heart: 0.1, deed: 0 })
    expect(writes).toBe(1)
    await expect(keeper({ read: async () => null, list: async () => [], write: async () => null }).report('Rook', 'farm', { heart: 1 })).rejects.toMatchObject({ status: 409 })
  })
  it('refuses another game, a side that isn’t one, and an account that would leave the folder', async () => {
    const dir = await folder(), keep = keeper(store(dir))
    for (const [game, said] of [['racer', { heart: 1 }], ['farm', { soul: 1 }], ['farm', { heart: 2 }], ['farm', null]] as const) await expect(keep.report('Rook', game, said)).rejects.toMatchObject({ status: 400 })
    for (const uid of ['../story', 'a/b', '', '.hidden']) await expect(keep.load(uid)).rejects.toMatchObject({ status: 400 })
    expect(await readdir(dir)).toEqual([])
  })
})

describe('the route', () => {
  const FARM = 'https://uma-farm.web.app'
  async function api() {
    process.env.RECORD_DIR = await folder(); delete process.env.CONTENT_BUCKET
    const verifyIdToken = async (token: string) => { if (token !== 'good') throw new Error('no'); return { uid: 'Rook', email: 'owner@example.test', email_verified: true } }
    @Module({ imports: [AuthModule.forRoot({ mode: 'firebase', allowedEmail: 'owner@example.test', verifyIdToken } as never), PrismModule] })
    class TestModule {}
    const app = await NestFactory.create<NestExpressApplication>(TestModule, { logger: false })
    app.enableCors(corsFor(['https://uma-platform.web.app'])); app.setGlobalPrefix('api')
    await app.listen(0, '127.0.0.1'); close.push(() => app.close())
    const url = await app.getUrl()
    return (path: string, { origin = FARM, token = 'good', ...init }: RequestInit & { origin?: string; token?: string } = {}) =>
      fetch(`${url}${path}`, { ...init, headers: { origin, ...(token && { authorization: `Bearer ${token}` }), 'content-type': 'application/json' } })
  }
  it('is the owner’s only, and takes a game’s report', async () => {
    const ask = await api()
    expect((await ask('/api/prism', { token: '' })).status).toBe(401)
    expect((await ask('/api/prism/farm', { method: 'PUT', token: 'bad', body: '{"heart":1}' })).status).toBe(401)
    const reply = await ask('/api/prism/farm', { method: 'PUT', body: '{"heart":1}' })
    expect(reply.status).toBe(200); expect(reply.headers.get('cache-control')).toBe('no-store')
    expect(((await reply.json()) as SharedRecord).sides.farm.heart.progress).toBe(1)
    expect((await ask('/api/prism/farm', { method: 'PUT', body: '{"heart":7}' })).status).toBe(400)
    expect(JSON.parse(await readFile(join(process.env.RECORD_DIR!, 'Rook.json'), 'utf8'))).toMatchObject({ schema: 1, sides: { farm: { heart: { progress: 1 } } } })
  })
  it('answers the three games’ sites here and nowhere else', async () => {
    const ask = await api(), allowed = async (path: string, origin: string) => (await ask(path, { method: 'OPTIONS', origin })).headers.get('access-control-allow-origin')
    for (const origin of [FARM, 'https://uma-quest.web.app', 'https://uma-cyberpunk.web.app', 'https://uma-platform.web.app']) expect(await allowed('/api/prism/farm', origin)).toBe(origin)
    for (const origin of ['https://uma-farm.web.app.evil.test', 'https://evil-uma-farm.web.app', 'http://uma-farm.web.app', 'https://uma-rpg.web.app', 'https://uma-cyberpunk--staging-ab12.web.app']) expect(await allowed('/api/prism', origin), origin).toBeNull()
    for (const path of ['/api/story/manifest', '/api/prismatic', '/api/canon/file']) { expect(await allowed(path, FARM), path).toBeNull(); expect(await allowed(path, 'https://uma-platform.web.app')).toBe('https://uma-platform.web.app') }
  })
})
