
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { PORTRAIT_ROUTE, previewPortraits } from './preview-portraits.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const source = resolve(process.argv[2] ?? root)
const apiRoot = join(root, 'apps/api')
const webRoot = join(root, 'apps/web')
const rankerDir = join(source, 'content/authoring/ranker')
const baselinePath = join(rankerDir, 'plan.json')
const port = Number(process.env.RANKER_PREVIEW_PORT ?? '5205')
const stagedArt = join(root, 'content/ranker-preview/art')
const stagedMaster = join(root, 'content/ranker-preview/master/art')
const baseMasterDir = join(source, 'content/release')
const stagedRelease = join(root, 'content/ranker-preview/master/release')
const masterDir = existsSync(join(stagedRelease, 'manifest.json')) ? stagedRelease : baseMasterDir
const publishedArt = resolve(source, '../uma-art-authoring/content/published/art')
const artDir = process.env.RANKER_PREVIEW_ART_DIR ?? (existsSync(stagedArt) ? stagedArt : publishedArt)
const enemyArtDir = process.env.RANKER_PREVIEW_ENEMY_ART_DIR ?? resolve(source, '../uma-art-authoring/content/published/enemy-art')

for (const key of ['CONTENT_BUCKET', 'MASTER_BUCKET', 'QUEST_CONTENT_BUCKET']) delete process.env[key]
Object.assign(process.env, {
  AUTH_MODE: 'disabled',
  RANKER_DIR: rankerDir,
  RANKER_PREVIEW_QUEST_DIR: process.env.RANKER_PREVIEW_QUEST_DIR ?? join(root, 'content/ranker-preview/quest'),
  MASTER_DIR: masterDir,
  ART_DIR: artDir,
  ENEMY_ART_DIR: enemyArtDir,
})

const apiRequire = createRequire(join(apiRoot, 'package.json'))
const webRequire = createRequire(join(webRoot, 'package.json'))
const viteEntry = join(dirname(webRequire.resolve('vite/package.json')), 'dist/node/index.js')
const { NestFactory } = apiRequire('@nestjs/core')
apiRequire('reflect-metadata')
const { AppModule } = apiRequire('./dist/app.module.js')
const { createServer } = await import(pathToFileURL(viteEntry).href)

let web
const api = await NestFactory.create(AppModule, { logger: ['error', 'warn'] })
api.setGlobalPrefix('api')
const previewRoutes = (req, res, next) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname
  if (req.method === 'PUT' && ['/api/ranker/casts/quest', '/api/ranker/canon'].includes(path)) return next()
  const isRead = req.method === 'GET' || req.method === 'HEAD'
  // The legacy plan export rewrites the source file. Serve the saved snapshot through Vite below.
  if (!isRead || !['/api/ranker', '/api/art/universes', '/api/enemy-art/games', '/api/health'].includes(path) &&
      !['/api/ranker/content/assets/enemies/', '/api/master/files/', '/api/art/content/universes/', '/api/enemy-art/content/cyberpunk/images/']
        .some((prefix) => path.startsWith(prefix))) {
    res.statusCode = 404
    res.end()
    return
  }
  next()
}
api.use(previewRoutes)

try {
  await readFile(baselinePath)
  const seedRelease = masterDir === baseMasterDir ? '' :
    JSON.parse(await readFile(join(baseMasterDir, 'manifest.json'), 'utf8')).version
  const worker = await readFile(new URL('./preview-portrait-worker.js', import.meta.url))
  await api.listen(0, '127.0.0.1')
  process.chdir(webRoot)
  web = await createServer({
    root: webRoot,
    define: {
      'import.meta.env.VITE_RANKER_PREVIEW': JSON.stringify('1'),
      'import.meta.env.VITE_RANKER_PREVIEW_SEED_RELEASE': JSON.stringify(seedRelease),
    },
    plugins: [{
      name: 'ranker-local-snapshot',
      configureServer(server) {
        server.middlewares.use('/api/ranker/preview/capture', async (req, res) => {
          if (req.method !== 'POST' || req.headers.origin !== `http://${req.headers.host}` ||
              !req.headers['content-type']?.startsWith('application/json')) {
            res.writeHead(403).end()
            return
          }
          try {
            const chunks = []
            let bytes = 0
            for await (const chunk of req) {
              bytes += chunk.length
              if (bytes > 2 * 1024 * 1024) throw new Error('Snapshot is too large')
              chunks.push(chunk)
            }
            const snapshot = JSON.parse(Buffer.concat(chunks).toString('utf8'))
            if (typeof snapshot.seedKey !== 'string' || !Array.isArray(snapshot.edits) || !Array.isArray(snapshot.batches) ||
                !snapshot.state?.slots || !snapshot.state?.excluded || !Array.isArray(snapshot.state?.links)) throw new Error('Invalid snapshot')
            const dir = join(root, 'content/ranker-preview/captures')
            const file = `canon-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
            await mkdir(dir, { recursive: true })
            await writeFile(join(dir, file), JSON.stringify(snapshot, null, 2), { flag: 'wx' })
            res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ file }))
          } catch {
            res.writeHead(400).end()
          }
        })
        server.middlewares.use(PORTRAIT_ROUTE, previewPortraits({
          cacheDir: join(root, 'content/ranker-preview/portraits/v1'),
          masterDirs: [join(masterDir, 'art'), stagedMaster],
          rankerDir, artDir, enemyArtDir,
        }))
        server.middlewares.use('/ranker/preview-portrait-worker.js', (req, res, next) => {
          if (req.method !== 'GET' || (req.url !== '' && req.url !== '/')) return next()
          res.setHeader('Content-Type', 'text/javascript; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache')
          res.end(worker)
        })
        server.middlewares.use('/api/master/files/art', async (req, res, next) => {
          const match = /^\/(outfit-faces|outfit-busts|outfit-portraits)\/([0-9]+\.[a-f0-9]{16}\.webp)$/.exec(req.url ?? '')
          if (!match || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
          try {
            const image = await readFile(join(stagedMaster, match[1], match[2]))
            res.setHeader('Content-Type', 'image/webp')
            res.setHeader('Content-Length', image.length)
            res.setHeader('Cache-Control', 'private, max-age=31536000, immutable')
            res.end(req.method === 'HEAD' ? undefined : image)
          } catch (error) {
            if (error.code === 'ENOENT') return next()
            next(error)
          }
        })
        server.middlewares.use('/api/ranker/preview/baseline', async (req, res) => {
          if (req.method !== 'GET' || (req.url !== '' && req.url !== '/')) {
            res.statusCode = 404
            res.end()
            return
          }
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          try {
            res.end((await readFile(baselinePath, 'utf8')).replace(/^\uFEFF/, ''))
          } catch {
            res.statusCode = 503
            res.end(JSON.stringify({ error: 'The local Ranker plan is unavailable.' }))
          }
        })
        // Quest’s approved looks are excluded from the main Character Art catalog. Read its local index for this review only.
        server.middlewares.use('/api/ranker/preview/quest-looks', async (req, res) => {
          if (req.method !== 'GET' || (req.url !== '' && req.url !== '/')) {
            res.statusCode = 404
            res.end()
            return
          }
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          try {
            res.end(JSON.stringify(await readQuestLooks()))
          } catch {
            res.statusCode = 503
            res.end(JSON.stringify({ error: 'The local Quest art index is unavailable.' }))
          }
        })
      },
    }],
    server: { host: '127.0.0.1', port, strictPort: true, proxy: { '/api': await api.getUrl() } },
  })
  await web.listen()
  console.log(`Uma Ranker preview  http://127.0.0.1:${port}/ranker/preview`)
} catch (error) {
  if (web) await web.close()
  await api.close()
  throw error
}

async function readQuestLooks() {
  const world = 'high-fantasy'
  const file = join(artDir, 'universes', world, 'index.json')
  if (!existsSync(file)) return { id: world, looks: [] }
  const index = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''))
  if (index.kind !== 'universe-art' || index.universe !== world || !Array.isArray(index.looks)) return { id: world, looks: [] }
  const looks = index.looks.flatMap((look) => {
    const { id, character, path, sha256, kind } = look ?? {}
    if (kind === 'splash' || typeof character !== 'string' || typeof id !== 'string' || typeof sha256 !== 'string' ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !/^[a-f0-9]{64}$/.test(sha256) || path !== `images/${id}.${sha256.slice(0, 16)}.png`) return []
      return [{ characterId: null, previewName: character, outfit: typeof look.outfit === 'string' ? look.outfit : null,
        path: `universes/${world}/${path}` }]
  })
  return { id: world, looks }
}

async function close() {
  await web.close()
  await api.close()
}
process.once('SIGINT', () => void close())
process.once('SIGTERM', () => void close())
