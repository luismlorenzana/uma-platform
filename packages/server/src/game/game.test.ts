// A game's API end to end, on a stand-in for Cloud Storage: who gets in, what a save may replace, and what's served.
import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { INestApplication } from '@nestjs/common'
import { afterEach, describe, expect, it } from 'vitest'
import { BucketSaves, FolderSaves, GAMES, gameApiSettings, NO_SAVE, readUpload, SAVE_LIMIT, serveGame, type Game, type SaveBucket, type Saves } from './index.js'

const save = (change: object = {}) => ({ schema: 1, game: 'farm', family: 'farm-v1', owner: 'u1', id: 'save-0001', seq: 3, state: { day: 1 }, checkpoint: { seq: 0, state: {} }, journal: [[1, [2]]], ...change })
const upload = (revision: number, change: object = {}) => ({ revision, device: 'phone-1', save: save(change) })
const folder = () => mkdtemp(join(tmpdir(), 'uma-game-'))
const failed = (code: number) => Object.assign(new Error(`answered ${code}`), { code })

/** A versioned bucket: every write is a new generation, and one that names another generation than the live one is a 412. */
function cloud() {
  let clock = 1_766_700_000_000_000
  const versions = new Map<string, { generation: number; bytes: Uint8Array }[]>()
  const bucket: SaveBucket = {
    file(path, options) {
      const all = () => versions.get(path) ?? [], live = () => all().at(-1)
      const file = {
        metadata: {} as { generation?: number },
        getMetadata: async (): Promise<[{ generation: string }]> => { const now = live(); if (!now) throw failed(404); return [{ generation: String(now.generation) }] },
        download: async (): Promise<[Uint8Array]> => {
          const found = options?.generation ? all().find((v) => v.generation === options.generation) : live()
          if (!found) throw failed(404)
          return [found.bytes]
        },
        save: async (bytes: Uint8Array, { preconditionOpts }: { preconditionOpts: { ifGenerationMatch: number } }) => {
          if ((live()?.generation ?? 0) !== preconditionOpts.ifGenerationMatch) throw failed(412)
          file.metadata = { generation: ++clock }
          versions.set(path, [...all(), { generation: clock, bytes }])
        },
      }
      return file
    },
  }
  return { bucket, versions }
}

describe('what a save upload must be', () => {
  it("takes this account's own, and nobody else's", () => {
    expect(readUpload(upload(0), 'u1', 'farm')).toEqual(upload(0))
    // A newer format is the game's business: the API doesn't have to change with it.
    expect(readUpload(upload(0, { schema: 2 }), 'u1', 'farm')).toEqual(upload(0, { schema: 2 }))
    for (const bad of [null, [], {}, { ...upload(0), revision: -1 }, { ...upload(0), revision: '1' }, { ...upload(0), device: '../x' }, { revision: 0, device: 'a', save: null },
      upload(0, { schema: 0 }), upload(0, { schema: '1' }), upload(0, { owner: 'u2' }), upload(0, { game: 'quest' }), upload(0, { family: 'farm-next' }), upload(0, { id: 'x' }), upload(0, { state: [] }), upload(0, { journal: {} }),
      upload(0, { state: { big: 'x'.repeat(SAVE_LIMIT) } })]) expect(readUpload(bad, 'u1', 'farm')).toBeNull()
  })
})

describe.each([
  ['a folder', async (): Promise<Saves> => new FolderSaves(join(await folder(), 'deep', 'saves'))],
  ['a bucket', async (): Promise<Saves> => { const { bucket } = cloud(); return new BucketSaves('b', 'dev', async () => bucket) }],
])('saves in %s', (_, make) => {
  it('start empty, take the next write, and refuse a stale one', async () => {
    const saves = await make()
    expect(await saves.load('u1')).toEqual(NO_SAVE)
    const first = (await saves.put('u1', upload(0)))!
    expect(first.revision).toBeGreaterThan(0)
    expect(await saves.put('u1', upload(0, { seq: 99 }))).toBeNull()
    const second = (await saves.put('u1', upload(first.revision, { seq: 9 })))!
    expect(await saves.put('u1', upload(first.revision, { seq: 99 }))).toBeNull()
    expect(await saves.load('u1')).toEqual({ ...upload(second.revision, { seq: 9 }) })
    expect(await saves.load('u2')).toEqual(NO_SAVE)
  })
  it('let only one of two writes at once win', async () => {
    const saves = await make()
    const both = await Promise.all([saves.put('u1', upload(0, { seq: 1 })), saves.put('u1', upload(0, { seq: 2 }))])
    expect(both.filter(Boolean)).toHaveLength(1)
    expect((await saves.load('u1')).save).toEqual(both.find(Boolean)!.save)
  })
  it('never let an account id reach outside', async () => {
    const saves = await make()
    for (const uid of ['../u1', 'a/b', '', 'x'.repeat(129)]) await expect(saves.load(uid)).rejects.toThrow('account id')
  })
})

describe('saves in a bucket', () => {
  it('are apart for each channel', async () => {
    const { bucket } = cloud(), dev = new BucketSaves('b', 'dev', async () => bucket), prod = new BucketSaves('b', 'prod', async () => bucket)
    await prod.put('u1', upload(0, { seq: 70 }))
    await dev.put('u1', upload(0, { seq: 1 }))
    expect((await prod.load('u1')).save).toMatchObject({ seq: 70 })
  })
  it('keep one object an account, zipped, and every older copy of it', async () => {
    const { bucket, versions } = cloud(), saves = new BucketSaves('b', 'dev', async () => bucket)
    const first = (await saves.put('u1', upload(0)))!
    await saves.put('u1', upload(first.revision, { id: 'save-0002' }))
    expect([...versions.keys()]).toEqual(['saves/dev/u1.json.gz'])
    expect(versions.get('saves/dev/u1.json.gz')).toHaveLength(2)
    expect([...versions.get('saves/dev/u1.json.gz')![0]!.bytes.slice(0, 2)]).toEqual([0x1f, 0x8b])
  })
  it('are never read as empty when the cloud fails', async () => {
    const { bucket } = cloud()
    await new BucketSaves('b', 'dev', async () => bucket).put('u1', upload(0))
    const gone: SaveBucket = { file: (path, options) => ({ ...bucket.file(path), download: async () => { throw failed(options ? 404 : 500) } }) }
    await expect(new BucketSaves('b', 'dev', async () => gone).load('u1')).rejects.toThrow('404')
    let tries = 0
    const flaky = new BucketSaves('b', 'dev', async () => { if (!tries++) throw new Error('no network'); return bucket })
    await expect(flaky.load('u1')).rejects.toThrow('no network')
    expect((await flaky.load('u1')).revision).toBeGreaterThan(0)
  })
})

describe('the settings', () => {
  const online = { K_SERVICE: 'farm-api', GAME: 'farm', ALLOWED_EMAIL: 'owner@example.test', CONTENT_BUCKET: 'c', SAVE_BUCKET: 's', CHANNEL: 'dev', PORT: '8080', BUILD_ID: 'abc' }
  it('come from the environment, with folders when there are no buckets', () => {
    expect(gameApiSettings(online, '/repo')).toEqual({ game: 'farm', port: 8080, build: 'abc', auth: { mode: 'enabled', allowedEmail: 'owner@example.test' }, content: { bucket: 'c', channel: 'dev' }, saves: { bucket: 's', channel: 'dev' } })
    expect(gameApiSettings({ GAME: 'quest', AUTH_MODE: 'disabled', CONTENT_DIR: 'packs', SAVE_DIR: 'saves' }, '/repo')).toMatchObject({ game: 'quest', port: 8091, auth: { mode: 'disabled' }, content: { dir: resolve('/repo', 'packs') }, saves: { dir: resolve('/repo', 'saves') } })
  })
  it('stop a deploy that would be open, homeless or nameless', () => {
    for (const [change, words] of [
      [{ GAME: 'chess' }, 'GAME'], [{ GAME: undefined }, 'GAME'], [{ CHANNEL: undefined }, 'CHANNEL'], [{ CHANNEL: 'live' }, 'CHANNEL'], [{ AUTH_MODE: 'disabled' }, 'never runs on Cloud Run'],
      [{ ALLOWED_EMAIL: ' ' }, 'ALLOWED_EMAIL is missing'], [{ SAVE_BUCKET: undefined }, 'SAVE_BUCKET is missing'], [{ CONTENT_BUCKET: '' }, 'CONTENT_BUCKET is missing'],
      [{ K_SERVICE: undefined, AUTH_MODE: 'disabled' }, 'local folders only'], [{ PORT: 'x' }, 'PORT'],
    ] as const) expect(() => gameApiSettings({ ...online, ...change }, '/repo'), JSON.stringify(change)).toThrow(words)
  })
})

describe.each(GAMES)('the %s API', (game: Game) => {
  let app: INestApplication | undefined
  afterEach(async () => { await app?.close(); app = undefined })
  const hash = 'a'.repeat(64)
  const files: Record<string, string> = { 'stand-in.json': '{"schema":1}', [`files/person.${hash}.json`]: '{}', [`files/her.face.${hash}.webp`]: 'x', [`packs/s1.${hash}.json`]: '{}', 'secret.json': '{}' }
  async function serve() {
    const { bucket } = cloud()
    app = await serveGame({ GAME: game, ALLOWED_EMAIL: 'owner@example.test', PORT: '0', BUILD_ID: 'abc' }, {
      quiet: true, saves: new BucketSaves('b', 'dev', async () => bucket), content: { read: async (p) => (p in files ? new TextEncoder().encode(files[p]) : null) },
      verifyIdToken: async (token) => { if (token === 'forged') throw new Error('no'); return { uid: 'u1', email: token.replace(/^unverified:/, ''), verifiedGoogle: !token.startsWith('unverified:') } },
    })
    const base = (await app.getUrl()).replace('[::1]', '127.0.0.1').replace('0.0.0.0', '127.0.0.1')
    return (path: string, init: RequestInit = {}, token: string | null = 'owner@example.test') =>
      fetch(`${base}/api${path}`, { ...init, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(init.body ? { 'content-type': 'application/json' } : {}) } })
  }
  const mine = (revision: number, change: object = {}) => upload(revision, { game, family: `${game}-v1`, ...change })

  it('says it is well, to anyone', async () => {
    const go = await serve(), answer = await go('/health', {}, null)
    expect(await answer.json()).toEqual({ ok: true, game, build: 'abc' })
    expect(answer.headers.get('x-powered-by')).toBeNull()
  })
  it('checks the account before opening the game without reading a save', async () => {
    const go = await serve()
    const access = await go('/access')
    expect(access.status).toBe(200)
    expect(access.headers.get('cache-control')).toBe('no-store')
    expect(await access.json()).toEqual({ game, uid: 'u1' })
  })
  it('lets nobody but the owner read or write', async () => {
    const go = await serve()
    for (const path of ['/access', '/save', '/content/stand-in.json', `/content/packs/s1.${hash}.json`]) {
      expect((await go(path, {}, null)).status, path).toBe(401)
      expect((await go(path, {}, 'forged')).status, path).toBe(401)
      expect((await go(path, {}, 'unverified:' + 'owner@example.test')).status, path).toBe(403)
      expect((await go(path, {}, 'stranger@example.test')).status, path).toBe(403)
      expect((await go(path)).status, path).toBe(200)
    }
    expect((await go('/save', { method: 'PUT', body: JSON.stringify(mine(0)) }, 'stranger@example.test')).status).toBe(403)
    expect(await (await go('/save')).json()).toEqual(NO_SAVE)
  })
  it('keeps a save, and refuses a stale write without changing anything', async () => {
    const go = await serve(), put = (body: unknown) => go('/save', { method: 'PUT', body: JSON.stringify(body) })
    const first = await (await put(mine(0))).json() as { revision: number }
    expect((await put(mine(0, { seq: 50 }))).status).toBe(409)
    expect(await (await go('/save')).json()).toEqual(mine(first.revision))
    expect((await put(mine(first.revision, { seq: 4 }))).status).toBe(200)
    expect((await put(mine(first.revision, { seq: 50 }))).status).toBe(409)
    expect((await put(mine(0, { owner: 'someone' }))).status).toBe(400)
    expect((await put(mine(0, { game: GAMES.find((g) => g !== game) }))).status).toBe(400)
    expect((await go('/save')).headers.get('cache-control')).toBe('no-store')
  })
  it('serves what was released: files named by hash for good, the pointer fresh, and nothing else', async () => {
    const go = await serve()
    expect((await go('/content/stand-in.json')).headers.get('cache-control')).toBe('private, no-cache')
    for (const path of [`packs/s1.${hash}.json`, `files/person.${hash}.json`, `files/her.face.${hash}.webp`]) {
      const answer = await go(`/content/${path}`)
      expect(answer.status, path).toBe(200)
      expect(answer.headers.get('cache-control'), path).toBe('private, max-age=31536000, immutable')
    }
    for (const path of ['authored.json', `packs/s2.${hash}.json`, 'secret.json', 'packs/s1.json', 'art-private/x.png', '..%2Fstand-in.json']) expect((await go(`/content/${path}`)).status, path).toBe(404)
  })
})

it('keeps its files where it is told, on a computer', async () => {
  const cwd = await folder()
  const app = await serveGame({ GAME: 'farm', AUTH_MODE: 'disabled', PORT: '0', SAVE_DIR: 'saves', CONTENT_DIR: 'packs' }, { cwd, quiet: true })
  try {
    const base = (await app.getUrl()).replace('[::1]', '127.0.0.1').replace('0.0.0.0', '127.0.0.1')
    const answer = await fetch(`${base}/api/save`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(upload(0, { owner: 'local-dev' })) })
    expect(answer.status).toBe(200)
    expect(await readdir(join(cwd, 'saves'))).toEqual(['local-dev.json'])
    expect((await fetch(`${base}/api/content/stand-in.json`)).status).toBe(404)
  } finally { await app.close() }
})
