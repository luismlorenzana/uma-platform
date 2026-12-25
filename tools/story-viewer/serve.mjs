// The story viewer, on this machine only: the viewer app, and the story's files read fresh from its home folder.
//   node tools/story-viewer/serve.mjs [--story <folder>] [--port 4329]
// The folder is ../uma-story beside this repo (or UMA_STORY); only story files (model.mjs) are served from it, never an
// owner-private one. Verdicts left in the viewer are written to the folder's reviews.json; push them with sync.mjs.
// The same app reads the same files from the bucket inside Uma Platform, at /story (see README.md).
import { createReadStream, existsSync, readFileSync, realpathSync, renameSync, statSync, watch, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { manifest, parseReviews, storyAllowed, withVerdict } from './model.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../..')
const arg = (key, fallback) => { const i = process.argv.indexOf(key); return i > 0 ? process.argv[i + 1] : fallback }
const story = resolve(arg('--story', process.env.UMA_STORY ?? join(repo, '..', 'uma-story')))
const port = Number(arg('--port', process.env.PORT ?? 4329))

const FIXED = {
  '/': [join(here, 'app', 'index.html'), 'text/html'],
  '/app/viewer.js': [join(here, 'app', 'viewer.js'), 'text/javascript'],
  '/app/viewer.css': [join(here, 'app', 'viewer.css'), 'text/css'],
  '/render.mjs': [join(repo, 'scripts', 'docs', 'render.mjs'), 'text/javascript'],
  '/canon.css': [join(repo, 'docs', 'canon', 'canon.css'), 'text/css'],
}
const TYPES = { md: 'text/markdown', json: 'application/json' }
const clients = new Set()
let listed = null
const list = () => (listed ??= manifest(story))
const reviewsFile = join(story, 'reviews.json')
const readReviews = () => parseReviews(existsSync(reviewsFile) ? readFileSync(reviewsFile, 'utf8') : null)

export function viewerServer() {
  return createServer((req, res) => {
    const send = (code, type, body) => {
      res.writeHead(code, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
      if (typeof body === 'string' || req.method === 'HEAD') return res.end(req.method === 'HEAD' ? undefined : body)
      body.on('error', () => res.destroy()).pipe(res)
    }
    if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return send(403, 'text/plain', 'Use the loopback address')
    const url = new URL(req.url, `http://${req.headers.host}`)
    const path = url.pathname
    if (path === '/story/reviews' && req.method === 'PUT') {
      let body = ''
      req.on('data', (c) => { body += c; if (body.length > 64_000) req.destroy() })
      return req.on('end', () => {
        try {
          const next = withVerdict(readReviews(), JSON.parse(body), new Date().toISOString())
          writeFileSync(reviewsFile + '.tmp', JSON.stringify(next, null, 2) + '\n')
          renameSync(reviewsFile + '.tmp', reviewsFile)
          send(200, 'application/json', JSON.stringify(next))
        } catch (e) { send(400, 'application/json', JSON.stringify({ error: e.message })) }
      })
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Read only')
    if (FIXED[path]) return send(200, FIXED[path][1], createReadStream(FIXED[path][0]))
    if (path === '/story/manifest.json') return send(200, 'application/json', JSON.stringify(list()))
    if (path === '/story/reviews') return send(200, 'application/json', JSON.stringify(readReviews()))
    if (path === '/story/file') {
      const p = url.searchParams.get('path') ?? ''
      if (!storyAllowed(p) || !statSync(join(story, p), { throwIfNoEntry: false })?.isFile()) return send(404, 'text/plain', 'Not a story file')
      return send(200, TYPES[p.split('.').pop()] ?? 'text/plain', createReadStream(join(story, p)))
    }
    if (path === '/story/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' })
      res.write(': connected\n\n')
      clients.add(res)
      return req.on('close', () => clients.delete(res))
    }
    send(404, 'text/plain', 'Not found')
  })
}

/** A changed file tells every open viewer, once per burst of writes: its path, or "manifest" when the list changed. */
function watchStory() {
  const timers = new Map()
  const announce = (name) => { for (const c of clients) c.write(`data: ${name}\n\n`) }
  const later = (name) => { clearTimeout(timers.get(name)); timers.set(name, setTimeout(() => announce(name), 200)) }
  watch(story, { recursive: true }, (_, file) => {
    const f = file?.replace(/\\/g, '/')
    if (!f || !storyAllowed(f)) return
    listed = null
    later(f)
    later('manifest')
  })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  if (!existsSync(join(story, 'README.md'))) { console.error(`No story at ${story}. Pull it first: node tools/story-viewer/sync.mjs pull`); process.exit(1) }
  viewerServer()
    .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken.` : e.message); process.exit(1) })
    .listen(port, '127.0.0.1', () => {
      watchStory()
      console.log(`Story viewer at http://127.0.0.1:${port}, reading ${story}`)
    })
}
