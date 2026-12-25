// The canon viewer, on this machine only: the viewer app, and the canon's Markdown read fresh from its folder.
//   node tools/canon-viewer/serve.mjs [--canon <folder>] [--port 4328]
// The canon folder is README.md plus pages/*.md, nothing else is served from it. The viewer renders the Markdown in the
// browser, so the same app can later read the same three routes from a bucket behind sign-in (see README.md).
import { createReadStream, readFileSync, readdirSync, realpathSync, statSync, watch } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../..')
const arg = (key, fallback) => { const i = process.argv.indexOf(key); return i > 0 ? process.argv[i + 1] : fallback }
const canon = resolve(arg('--canon', process.env.UMA_CANON ?? join(repo, '..', 'uma-canon')))
const port = Number(arg('--port', process.env.PORT ?? 4328))
const NAME = /^[a-z0-9][a-z0-9-]*$/
const stat = (p) => statSync(p, { throwIfNoEntry: false })

const FIXED = {
  '/': [join(here, 'app', 'index.html'), 'text/html'],
  '/app/viewer.js': [join(here, 'app', 'viewer.js'), 'text/javascript'],
  '/app/viewer.css': [join(here, 'app', 'viewer.css'), 'text/css'],
  '/render.mjs': [join(repo, 'scripts', 'docs', 'render.mjs'), 'text/javascript'],
  '/canon.css': [join(repo, 'docs', 'canon', 'canon.css'), 'text/css'],
}

const firstHeading = (file) => (readFileSync(file, 'utf8').match(/^#\s+(.+)$/m)?.[1] ?? '').replace(/\s+·.*$/, '')

/** The page list: the README's "The pages" table gives the order and labels; any other page follows by name. */
export function manifest(root = canon) {
  const readmeFile = join(root, 'README.md')
  const readme = readFileSync(readmeFile, 'utf8')
  const names = readdirSync(join(root, 'pages')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).filter((n) => NAME.test(n))
  const listed = [...readme.matchAll(/^\| \[([^\]]+)\]\(pages\/([\w-]+)\.md\) \| ([^|]*)\|/gm)]
    .map((m) => ({ name: m[2], label: m[1], about: m[3].trim() })).filter((p) => names.includes(p.name))
  const rest = names.filter((n) => !listed.some((p) => p.name === n)).sort()
    .map((n) => ({ name: n, label: firstHeading(join(root, 'pages', n + '.md')) || n, about: '' }))
  const pages = [...listed, ...rest].map((p) => ({ ...p, updated: Math.round(stat(join(root, 'pages', p.name + '.md')).mtimeMs) }))
  return { title: readme.match(/^#\s+(.+)$/m)?.[1] ?? 'Canon', source: 'local', updated: Math.round(stat(readmeFile).mtimeMs), pages }
}

const clients = new Set()
function announce(name) {
  for (const res of clients) res.write(`data: ${JSON.stringify({ name })}\n\n`)
}

export function viewerServer() {
  if (!stat(join(canon, 'README.md'))?.isFile() || !stat(join(canon, 'pages'))?.isDirectory()) {
    throw new Error(`No canon at ${canon}: it needs README.md and a pages folder`)
  }
  return createServer((req, res) => {
    const send = (code, type, body) => {
      res.writeHead(code, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' })
      if (typeof body === 'string' || req.method === 'HEAD') return res.end(req.method === 'HEAD' ? undefined : body)
      body.on('error', () => res.destroy()).pipe(res)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Read only')
    const path = req.url.split('?')[0]
    if (FIXED[path]) return send(200, FIXED[path][1], createReadStream(FIXED[path][0]))
    if (path === '/canon/manifest.json') return send(200, 'application/json', JSON.stringify(manifest()))
    if (path === '/canon/README.md') return send(200, 'text/markdown', createReadStream(join(canon, 'README.md')))
    const page = path.match(/^\/canon\/pages\/([^/]+)\.md$/)
    if (page && NAME.test(page[1]) && stat(join(canon, 'pages', page[1] + '.md'))?.isFile()) {
      return send(200, 'text/markdown', createReadStream(join(canon, 'pages', page[1] + '.md')))
    }
    if (path === '/canon/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' })
      res.write(': connected\n\n')
      clients.add(res)
      return req.on('close', () => clients.delete(res))
    }
    send(404, 'text/plain', 'Not found')
  })
}

/** A changed page tells every open viewer, once per burst of writes. */
function watchCanon() {
  const timers = new Map()
  const later = (name) => { clearTimeout(timers.get(name)); timers.set(name, setTimeout(() => announce(name), 150)) }
  watch(join(canon, 'pages'), (_, file) => { if (file?.endsWith('.md')) later(file.slice(0, -3)) })
  watch(canon, (_, file) => { if (file === 'README.md') later('README') })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  viewerServer()
    .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken.` : e.message); process.exit(1) })
    .listen(port, '127.0.0.1', () => {
      watchCanon()
      console.log(`Canon viewer at http://127.0.0.1:${port}, reading ${canon}`)
    })
}
