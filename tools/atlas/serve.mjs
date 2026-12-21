// The atlas on this machine: the pages from docs/atlas/site, and the pictures from the git-ignored content/atlas.
//   node tools/atlas/serve.mjs [port]      http://127.0.0.1:4402
// It answers on this machine only. Of the local folder it serves finished pictures and nothing else: never a save,
// a browser profile or anything a run left in `work`.
import { createServer } from 'node:http'
import { createReadStream, realpathSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { docsServer } from '../../scripts/docs/serve.mjs'
import { CONTENT } from './lib/servers.mjs'

const PICTURE = /^\/captures\/(farm|quest|cyberpunk)\/([a-z0-9-]+(?:\.small)?\.webp)$/

export function atlasServer({ site = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/atlas/site'), content = CONTENT } = {}) {
  const pages = docsServer(site)
  return createServer((req, res) => {
    const path = req.url.split('?')[0]
    if (!path.startsWith('/captures/')) return pages.emit('request', req, res)
    const [, game, file] = PICTURE.exec(path) ?? []
    const picture = game && join(content, game, file)
    if (!picture || !statSync(picture, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404, { 'content-type': 'text/plain' }).end('No picture')
    res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'no-store' })
    createReadStream(picture).on('error', () => res.destroy()).pipe(res)
  })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const port = Number(process.argv[2] ?? 4402)
  atlasServer().on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken.` : e.message); process.exit(1) })
    .listen(port, '127.0.0.1', () => console.log(`The atlas is at http://127.0.0.1:${port}`))
}
