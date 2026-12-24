import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { artSourceLayoutKey, parseArtSourceLayout } from '@uma-platform/art-library'
import { GcloudStorageClient } from './gcloud-storage'

const normalPath = /^(?:images|bases|faces)\/[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.(?:png|webp)$/
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
interface ArtInput { path: string; sha256: string; bytes?: number }

export function publishedFarmArt(bucket: string) {
  const storage = new GcloudStorageClient(bucket, process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg')
  let token: Promise<string> | undefined
  async function read(path: string): Promise<Buffer | null> {
    const url = `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`
    const get = async (pending: Promise<string>) => {
      const auth = await pending
      if (!auth || /\s/.test(auth)) throw new Error('No Google Cloud access token')
      return fetch(url, { headers: { Authorization: `Bearer ${auth}` }, signal: AbortSignal.timeout(60_000) })
    }
    const attempt = token ??= storage.accessToken()
    let response = await get(attempt)
    if (response.status === 401) {
      await response.body?.cancel()
      if (token === attempt) token = undefined
      response = await get(token ??= storage.accessToken())
    }
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`Farm art read failed (HTTP ${response.status})`)
    return Buffer.from(await response.arrayBuffer())
  }
  let migrations: ReturnType<typeof loadLayout> | undefined
  async function loadLayout() {
    const bytes = await read(artSourceLayoutKey('uma-farm'))
    return bytes ? parseArtSourceLayout(JSON.parse(bytes.toString('utf8')), 'uma-farm') : null
  }
  function fromRoot(portraits: boolean): string {
    return 'art/universes/farm-life/' + (portraits ? 'portraits/' : '')
  }
  return {
    async index(portraits: boolean, mirror: string) {
      const bytes = await read(fromRoot(portraits) + 'index.json')
      if (!bytes) throw new Error('Published Farm art index is missing')
      await mkdir(mirror, { recursive: true })
      await writeFile(resolve(mirror, 'index.json'), bytes)
    },
    async mirror(portraits: boolean, mirror: string, entries: readonly ArtInput[]) {
      migrations ??= loadLayout()
      const layout = await migrations
      const root = fromRoot(portraits)
      for (let offset = 0; offset < entries.length; offset += 8) {
        await Promise.all(entries.slice(offset, offset + 8).map(async entry => {
          if (!normalPath.test(entry.path) || !/^[a-f0-9]{64}$/.test(entry.sha256) || entry.path.split('.')[1] !== entry.sha256.slice(0, 16)) {
            throw new Error('Invalid path or hash in the published Farm art index')
          }
          const file = resolve(mirror, entry.path)
          const matches = (bytes: Buffer) => (entry.bytes === undefined || bytes.byteLength === entry.bytes) && sha(bytes) === entry.sha256
          const current = await readFile(file).catch((error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT') return null
            throw error
          })
          if (current && matches(current)) return
          const oldPath = root + entry.path
          const move = layout?.from.get(oldPath)
          if (move && (move.sha256 !== entry.sha256 || (entry.bytes !== undefined && move.bytes !== entry.bytes))) {
            throw new Error('Farm art index and its source layout disagree')
          }
          const bytes = move ? await read(move.to) ?? await read(oldPath) ?? await read(move.to) : await read(oldPath)
          if (!bytes || !matches(bytes)) throw new Error(`Published Farm art failed its approved hash or size: ${entry.path}`)
          await mkdir(dirname(file), { recursive: true })
          const temporary = `${file}.${process.pid}.tmp`
          try {
            await writeFile(temporary, bytes)
            await rename(temporary, file)
          } finally { await unlink(temporary).catch(() => undefined) }
        }))
      }
    },
  }
}
