// The canon viewer, on this machine only: the viewer app, and the canon's Markdown read fresh from its folder.
//   node tools/canon-viewer/serve.mjs [--canon <folder>] [--port 4328]
// The canon folder is README.md, pages/*.md, games/<game>/*.md and proposals/*.md; nothing else is served from it. The viewer renders the
// Markdown in the browser, so the same app can later read the same routes from a bucket behind sign-in (see README.md).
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
const FOLDERS = ['pages', 'proposals', 'games']
const GAME_DIRS = ['farm', 'quest', 'cyberpunk']
const stat = (p) => statSync(p, { throwIfNoEntry: false })

const FIXED = {
  '/': [join(here, 'app', 'index.html'), 'text/html'],
  '/app/viewer.js': [join(here, 'app', 'viewer.js'), 'text/javascript'],
  '/app/viewer.css': [join(here, 'app', 'viewer.css'), 'text/css'],
  '/render.mjs': [join(repo, 'scripts', 'docs', 'render.mjs'), 'text/javascript'],
  '/canon.css': [join(repo, 'docs', 'canon', 'canon.css'), 'text/css'],
}

const firstHeading = (file) => (readFileSync(file, 'utf8').match(/^#\s+(.+)$/m)?.[1] ?? '').replace(/\s+·.*$/, '')
const mdNames = (dir) => (stat(dir)?.isDirectory() ? readdirSync(dir) : [])
  .filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).filter((n) => NAME.test(n))

/** The page list. The README's "The pages" section gives the order, the groups (its ### headings) and the labels; any
 * other page follows by name. Proposals (proposals/*.md) are drafts, not canon, so they're listed apart. */
export function manifest(root = canon) {
  const readmeFile = join(root, 'README.md')
  const readme = readFileSync(readmeFile, 'utf8').replace(/\r\n/g, '\n')
  const names = mdNames(join(root, 'pages'))
  const part = readme.split(/^## The pages\s*$/m)[1]?.split(/^## /m)[0] ?? readme
  const listed = []
  let group = ''
  for (const line of part.split('\n')) {
    const head = line.match(/^###\s+(.+?)\s*$/)
    if (head) { group = head[1]; continue }
    const m = line.match(/^\| \[([^\]]+)\]\(pages\/([\w-]+)\.md\) \| ([^|]*)\|/)
    if (m && names.includes(m[2]) && !listed.some((p) => p.name === m[2])) {
      listed.push({ name: m[2], label: m[1], about: m[3].trim(), group: group || 'Pages' })
    }
  }
  const rest = names.filter((n) => !listed.some((p) => p.name === n)).sort()
    .map((n) => ({ name: n, label: firstHeading(join(root, 'pages', n + '.md')) || n, about: '', group: 'More' }))
  const updated = (folder, n) => Math.round(stat(join(root, folder, n + '.md')).mtimeMs)
  const pages = [...listed, ...rest].map((p) => ({ ...p, updated: updated('pages', p.name) }))
  const proposals = mdNames(join(root, 'proposals')).sort().map((n) => ({
    name: n, label: firstHeading(join(root, 'proposals', n + '.md')) || n, about: '', group: 'Proposals', updated: updated('proposals', n),
  }))
  return {
    title: readme.match(/^#\s+(.+)$/m)?.[1] ?? 'Canon', source: 'local', updated: Math.round(stat(readmeFile).mtimeMs),
    groups: [...new Set(pages.map((p) => p.group))], pages, games: gamePages(root), proposals,
  }
}

/** Each game's own canon, games/<game>/: its index.md first, then the pages its table lists, in that order, then any
 * other page by name. */
function gamePages(root) {
  const out = {}
  for (const game of GAME_DIRS) {
    const dir = join(root, 'games', game)
    const names = mdNames(dir)
    if (!names.length) continue
    const index = names.includes('index') ? readFileSync(join(dir, 'index.md'), 'utf8').replace(/\r\n/g, '\n') : ''
    const listed = []
    for (const m of index.matchAll(/^\| \[([^\]]+)\]\(([\w-]+)\.md\) \| ([^|]*)\|/gm)) {
      if (names.includes(m[2]) && m[2] !== 'index' && !listed.some((p) => p.name === m[2])) listed.push({ name: m[2], label: m[1], about: m[3].trim() })
    }
    const rest = names.filter((n) => n !== 'index' && !listed.some((p) => p.name === n)).sort()
      .map((n) => ({ name: n, label: firstHeading(join(dir, n + '.md')) || n, about: '' }))
    const head = names.includes('index') ? [{ name: 'index', label: firstHeading(join(dir, 'index.md')) || game, about: '' }] : []
    out[game] = [...head, ...listed, ...rest].map((p) => ({ ...p, updated: Math.round(stat(join(dir, p.name + '.md')).mtimeMs) }))
  }
  return out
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
    const doc = path.match(/^\/canon\/(pages|proposals|games\/(?:farm|quest|cyberpunk))\/([^/]+)\.md$/)
    if (doc && NAME.test(doc[2]) && stat(join(canon, doc[1], doc[2] + '.md'))?.isFile()) {
      return send(200, 'text/markdown', createReadStream(join(canon, doc[1], doc[2] + '.md')))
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

/** A changed page tells every open viewer, once per burst of writes. Pages are named "world", proposals
 * "proposals/<name>", a game's own pages "games/farm/<name>", and the README "README". A new game folder changes the
 * page list, so it's "manifest". */
function watchCanon() {
  const timers = new Map()
  const later = (name) => { clearTimeout(timers.get(name)); timers.set(name, setTimeout(() => announce(name), 150)) }
  for (const folder of FOLDERS) {
    if (!stat(join(canon, folder))?.isDirectory()) continue
    watch(join(canon, folder), { recursive: folder === 'games' }, (_, file) => {
      const f = file?.replace(/\\/g, '/')
      if (!f) return
      if (folder === 'games' && !f.includes('/')) return later('manifest')
      if (f.endsWith('.md')) later((folder === 'pages' ? '' : folder + '/') + f.slice(0, -3))
    })
  }
  watch(canon, (_, file) => {
    if (file === 'README.md') later('README')
    if (FOLDERS.includes(file)) later('manifest')
  })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  viewerServer()
    .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken.` : e.message); process.exit(1) })
    .listen(port, '127.0.0.1', () => {
      watchCanon()
      console.log(`Canon viewer at http://127.0.0.1:${port}, reading ${canon}`)
    })
}
