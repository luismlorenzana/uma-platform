import 'reflect-metadata'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Module, type INestApplication } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthModule } from '../auth/index.js'
import { FirestoreNextSaves, LocalNextSaves, NextModule, readUpload, SAVE_LIMIT, type Documents, type NextSaves } from './index.js'

const save = (change: object = {}) => ({ schema: 1, game: 'farm', family: 'farm-next', owner: 'u1', id: 'save-0001', seq: 3, state: { day: 1 }, checkpoint: { seq: 0, state: {} }, journal: [[1, [2]]], ...change })
const upload = (revision: number, change: object = {}) => ({ revision, device: 'phone-1', save: save(change) })

/** Enough of Firestore to keep documents and run one transaction at a time. */
function documents() {
  const rows = new Map<string, unknown>()
  const ref = (key: string) => ({ key, get: async () => ({ data: () => rows.get(key) }) })
  const db = {
    collection: (name: string) => ({ doc: (id: string) => ref(`${name}/${id}`) }),
    runTransaction: async (work: (tx: unknown) => Promise<unknown>) => work({ get: (r: { get(): unknown }) => r.get(), set: (r: { key: string }, data: unknown) => rows.set(r.key, data) }),
  } as unknown as Documents
  return { db, rows }
}

describe('what a save upload must be', () => {
  it("takes this account's own, and nobody else's", () => {
    expect(readUpload(upload(0), 'u1', 'farm')).toEqual(upload(0))
    for (const bad of [null, [], {}, { ...upload(0), revision: -1 }, { ...upload(0), device: '../x' }, { revision: 0, device: 'a', save: null }, upload(0, { owner: 'u2' }), upload(0, { game: 'quest' }),
      upload(0, { family: 'farm' }), upload(0, { id: 'x' }), upload(0, { state: [] }), upload(0, { journal: {} }), upload(0, { state: { big: 'x'.repeat(SAVE_LIMIT) } })]) expect(readUpload(bad, 'u1', 'farm')).toBeNull()
  })
})

describe.each([
  ['a local file', async (): Promise<NextSaves> => new LocalNextSaves(join(await mkdtemp(join(tmpdir(), 'uma-next-')), 'deep', 'save.json.next'))],
  ['Firestore', async (): Promise<NextSaves> => { const { db } = documents(); return new FirestoreNextSaves(() => db) }],
])('saves in %s', (_, make) => {
  it('starts empty, goes up by one, and refuses an old revision', async () => {
    const store = await make()
    expect(await store.load('u1')).toEqual({ revision: 0, device: '', save: null })
    expect(await store.put('u1', upload(0))).toMatchObject({ revision: 1 })
    expect(await store.put('u1', upload(0))).toBeNull()
    expect(await store.put('u1', upload(1, { seq: 9 }))).toMatchObject({ revision: 2 })
    expect(await store.load('u1')).toEqual({ ...upload(2, { seq: 9 }) })
    expect(await store.load('u2')).toMatchObject({ revision: 0 })
  })
})

it('lets only one of two writes at once win, on a local file', async () => {
  const file = join(await mkdtemp(join(tmpdir(), 'uma-next-')), 'save.next')
  const store = new LocalNextSaves(file)
  const both = await Promise.all([store.put('u1', upload(0, { seq: 1 })), store.put('u1', upload(0, { seq: 2 }))])
  expect(both.filter(Boolean)).toHaveLength(1)
  expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ u1: { revision: 1, save: { seq: 1 } } })
})

it('keeps a playthrough that another one replaces, in Firestore', async () => {
  const { db, rows } = documents()
  const store = new FirestoreNextSaves(() => db)
  await store.put('u1', upload(0))
  await store.put('u1', upload(1, { id: 'save-0002' }))
  expect([...rows.keys()].sort()).toEqual(['nextSaveCopies/u1-save-0001', 'nextSaves/u1'])
})

describe('the routes', () => {
  let app: INestApplication | undefined
  afterEach(async () => { await app?.close(); app = undefined })
  async function serve() {
    const hash = 'a'.repeat(64)
    const files: Record<string, string> = { 'stand-in.json': '{"schema":1}', [`files/person.${hash}.json`]: '{}', [`packs/s1.${hash}.json`]: '{}', 'secret.json': '{}' }
    @Module({ imports: [
      AuthModule.forRoot({ mode: 'enabled', allowedEmail: 'owner@example.test', verifyIdToken: async (token) => ({ uid: 'u1', email: token }) }),
      NextModule.forRoot({ game: 'farm', content: { source: { read: async (p) => (p in files ? new TextEncoder().encode(files[p]) : null) } }, saves: { store: new LocalNextSaves(join(await mkdtemp(join(tmpdir(), 'uma-next-')), 's')) } }),
    ] })
    class TestModule {}
    app = await NestFactory.create(TestModule, { logger: false })
    await app.listen(0, '127.0.0.1')
    const base = await app.getUrl()
    return { hash, go: (path: string, init: RequestInit = {}, token: string | null = 'owner@example.test') =>
      fetch(base + path, { ...init, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(init.body ? { 'content-type': 'application/json' } : {}) } }) }
  }
  it('keep a save by revision, for the owner only', async () => {
    const { go } = await serve()
    const put = (body: unknown) => go('/next/save', { method: 'PUT', body: JSON.stringify(body) })
    expect(await (await go('/next/save')).json()).toEqual({ revision: 0, device: '', save: null })
    expect(await (await put(upload(0))).json()).toMatchObject({ revision: 1 })
    expect((await put(upload(0))).status).toBe(409)
    expect((await put(upload(1, { owner: 'someone' }))).status).toBe(400)
    expect((await go('/next/save', {}, null)).status).toBe(401)
    expect((await go('/next/save', {}, 'stranger@example.test')).status).toBe(403)
    expect((await go('/next/save')).headers.get('cache-control')).toBe('no-store')
  })
  it('serve pointers, manifests and hash-named files, and nothing else', async () => {
    const { go, hash } = await serve()
    expect((await go('/next/content/stand-in.json')).headers.get('cache-control')).toBe('private, no-cache')
    expect((await go(`/next/content/files/person.${hash}.json`)).headers.get('cache-control')).toContain('immutable')
    expect((await go(`/next/content/packs/s1.${hash}.json`)).status).toBe(200)
    for (const path of ['authored.json', 'secret.json', 'files/person.json']) expect((await go(`/next/content/${path}`)).status, path).toBe(404)
    expect((await go('/next/content/stand-in.json', {}, null)).status).toBe(401)
  })
})
