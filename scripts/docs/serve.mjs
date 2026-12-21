// Serves a folder of built pages on this machine only, for the "docs" and "story-canon" launch configurations.
//   node scripts/docs/serve.mjs <folder> <port>
// Node, because every machine here has it; the Mac has no `python`. Files are read fresh, so a rebuild shows on reload.
import { createReadStream, readdirSync, realpathSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.md': 'text/plain', '.txt': 'text/plain', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const stat = (p) => statSync(p, { throwIfNoEntry: false })

/** The folder as an HTTP server; the caller listens. */
export function docsServer(folder) {
  const root = resolve(folder)
  if (!stat(root)?.isDirectory()) throw new Error(`No such folder: ${root}`)
  return createServer((req, res) => {
    const send = (code, type, body, more) => {
      res.writeHead(code, { 'content-type': type.startsWith('image/') ? type : `${type}; charset=utf-8`, 'cache-control': 'no-store', ...more })
      if (typeof body === 'string' || req.method === 'HEAD') return res.end(req.method === 'HEAD' ? undefined : body)
      body.on('error', () => res.destroy()).pipe(res)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Read only', { allow: 'GET, HEAD' })
    const [url, query] = req.url.split('?')
    let path
    try { path = decodeURIComponent(url) } catch { return send(400, 'text/plain', 'Bad address') }
    const file = resolve(join(root, path))
    if (path.includes('\0') || (file !== root && !file.startsWith(root + sep))) return send(404, 'text/plain', 'Not found')
    const found = stat(file)
    if (found?.isDirectory()) {
      // A folder needs its closing slash, or its pages' relative links miss. One leading slash: "//x" is another host.
      if (!path.endsWith('/')) return send(301, 'text/plain', '', { location: '/' + url.replace(/^\/+/, '') + '/' + (query ? '?' + query : '') })
      const index = join(file, 'index.html')
      if (stat(index)?.isFile()) return send(200, 'text/html', createReadStream(index))
      const rows = readdirSync(file, { withFileTypes: true }).filter((e) => !e.name.startsWith('.'))
        .map((e) => e.name + (e.isDirectory() ? '/' : '')).sort((a, b) => a.localeCompare(b))
      return send(200, 'text/html', `<!doctype html><meta charset="utf-8"><title>${esc(path)}</title><h1>${esc(path)}</h1><ul>${
        rows.map((n) => `<li><a href="./${esc(encodeURIComponent(n).replace(/%2F$/, '/'))}">${esc(n)}</a></li>`).join('')}</ul>`)
    }
    if (!found?.isFile()) return send(404, 'text/plain', 'Not found')
    send(200, TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', createReadStream(file))
  })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [folder, port] = process.argv.slice(2)
  if (!folder || !Number(port)) { console.error('node scripts/docs/serve.mjs <folder> <port>'); process.exit(2) }
  docsServer(folder)
    .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken.` : e.message); process.exit(1) })
    .listen(Number(port), '127.0.0.1', () => console.log(`${folder} at http://127.0.0.1:${port}`))
}
