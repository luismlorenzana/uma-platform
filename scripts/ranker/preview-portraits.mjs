
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// The local preview uses the same image processor already installed by the asset pipeline.
const sharp = createRequire(new URL('../assets/package.json', import.meta.url))('sharp')
export const PORTRAIT_ROUTE = '/api/ranker/preview/portrait/v1'
const MAX_PIXELS = 384
const MAX_HOT_IMAGES = 400

export function previewPortraits({ cacheDir, masterDirs, rankerDir, artDir, enemyArtDir }) {
  const sources = [
    [/^\/api\/master\/files\/art\/((?:outfit-faces|outfit-busts|outfit-portraits|character-faces)\/[a-z0-9-]+\.[a-f0-9]{16}\.webp)$/, masterDirs],
    [/^\/api\/ranker\/content\/(assets\/enemies\/[a-z0-9-]+\.[a-f0-9]{8}\.webp)$/, [rankerDir]],
    [/^\/api\/art\/content\/(universes\/[a-z0-9-]+\/(?:images\/[a-z0-9-]+\.[a-f0-9]{16}\.png|profiles\/[a-z0-9-]+\.[a-f0-9]{16}\.webp))$/, [artDir]],
    [/^\/api\/enemy-art\/content\/(cyberpunk\/images\/[a-z0-9-]+\.[a-f0-9]{16}\.png)$/, [enemyArtDir]],
  ]
  const pending = new Map()
  const hot = new Map()
  const jobs = []
  let running = 0

  const readIfPresent = async (file) => {
    try { return await readFile(file) }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }

  function runNext() {
    if (running >= 4 || jobs.length === 0) return
    const job = jobs.shift()
    running++
    void job().finally(() => { running--; runNext() })
  }

  async function render(closeUp, files) {
    let raw
    for (const file of files) {
      raw = await readIfPresent(file)
      if (raw) break
    }
    if (!raw) return undefined
    const image = sharp(raw)
    if (closeUp) {
      const { width, height } = await image.metadata()
      if (!width || !height) return undefined
      const square = Math.min(width, height)
      const side = Math.max(1, Math.floor(square / 2.7))
      image.extract({
        left: Math.floor((width - side) / 2),
        top: Math.floor((square - side) * 0.08),
        width: side, height: side,
      })
    }
    return image.resize(MAX_PIXELS, MAX_PIXELS, { fit: 'cover', withoutEnlargement: true })
      .webp({ quality: 94, alphaQuality: 100 }).toBuffer()
  }

  async function store(file, bytes) {
    const temp = join(cacheDir, `.${randomUUID()}.tmp`)
    try {
      await mkdir(cacheDir, { recursive: true })
      await writeFile(temp, bytes)
      await rename(temp, file)
    } catch {
      // A read-only cache still allows the preview to serve a generated portrait.
    } finally {
      await unlink(temp).catch(() => undefined)
    }
  }

  function get(key, files, closeUp) {
    const hit = hot.get(key)
    if (hit) {
      hot.delete(key)
      hot.set(key, hit)
      return Promise.resolve({ bytes: hit, cache: 'memory' })
    }
    const inFlight = pending.get(key)
    if (inFlight) return inFlight
    const load = (async () => {
      const file = join(cacheDir, `${key}.webp`)
      const stored = await readIfPresent(file)
      const bytes = stored ?? await new Promise((resolve, reject) => {
        jobs.push(async () => {
          try {
            const image = await render(closeUp, files)
            if (image) await store(file, image)
            resolve(image)
          } catch (error) { reject(error) }
        })
        runNext()
      })
      if (bytes) {
        hot.set(key, bytes)
        if (hot.size > MAX_HOT_IMAGES) hot.delete(hot.keys().next().value)
      }
      return { bytes, cache: stored ? 'disk' : 'generated' }
    })().finally(() => pending.delete(key))
    pending.set(key, load)
    return load
  }

  return async (req, res, next) => {
    const route = /^\/(face|square)(\/api\/[a-z0-9/.\-]+)$/.exec(req.url ?? '')
    if (!route || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
    const [, kind, source] = route
    let files
    for (const [pattern, roots] of sources) {
      const path = pattern.exec(source)?.[1]
      if (path) { files = roots.map((root) => join(root, path)); break }
    }
    if (!files) { res.statusCode = 404; res.end(); return }
    try {
      const key = createHash('sha256').update(route[0]).digest('hex')
      const { bytes, cache } = await get(key, files, kind === 'face')
      if (!bytes) { res.statusCode = 404; res.end(); return }
      res.setHeader('Content-Type', 'image/webp')
      res.setHeader('Content-Length', bytes.length)
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable')
      res.setHeader('X-Ranker-Portrait-Cache', cache)
      res.end(req.method === 'HEAD' ? undefined : bytes)
    } catch (error) {
      next(error)
    }
  }
}
