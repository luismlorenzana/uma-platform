// The canon's one copy in the cloud: gs://uma-platform-content/canon/, which the Uma Platform app's /canon page reads.
//   node tools/canon-viewer/sync.mjs status            what differs between this folder and the bucket
//   node tools/canon-viewer/sync.mjs push [--dry-run]  send this folder's changes, and the page list (manifest.json)
//   node tools/canon-viewer/sync.mjs pull [--dry-run]  bring the bucket's changes into this folder (made if missing)
//   node tools/canon-viewer/sync.mjs push --to <folder> write what push would send into a local folder instead
// Options: --canon <folder> (default: UMA_CANON, else ../uma-canon beside this repo), --force.
// Only the canon's own files move: README.md, pages/*.md, games/<farm|quest|cyberpunk>/*.md, proposals/*.md and the
// registers tools read (registers/*.json).
// How a sync decides which way each file goes is in tools/sync/sync.mjs.
import { existsSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { run } from '../sync/sync.mjs'
import { manifest } from './serve.mjs'

export { plan } from '../sync/sync.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const NAME = /^[a-z0-9][a-z0-9-]*$/
const GAME_DIRS = ['farm', 'quest', 'cyberpunk']

/** The canon's own files under a folder, as paths with forward slashes. */
export function canonFiles(dir) {
  const of = (sub, ext) => {
    const abs = join(dir, sub)
    return existsSync(abs) && statSync(abs).isDirectory()
      ? readdirSync(abs).filter((f) => f.endsWith(ext) && NAME.test(f.slice(0, -ext.length))).map((f) => `${sub}/${f}`)
      : []
  }
  return [
    ...(existsSync(join(dir, 'README.md')) ? ['README.md'] : []),
    ...of('pages', '.md'), ...of('proposals', '.md'), ...GAME_DIRS.flatMap((g) => of(`games/${g}`, '.md')), ...of('registers', '.json'),
  ].sort()
}
canonFiles.allowed = (f) => f === 'README.md' || /^(pages|proposals|games\/(farm|quest|cyberpunk))\/[a-z0-9][a-z0-9-]*\.md$/.test(f) ||
  /^registers\/[a-z0-9][a-z0-9-]*\.json$/.test(f)

export const CANON = {
  name: 'canon', command: 'tools/canon-viewer/sync.mjs', readme: 'tools/canon-viewer/README.md',
  bucket: 'gs://uma-platform-content/canon', state: '.canon-sync.json',
  folder: join(here, '..', '..', '..', 'uma-canon'), flag: '--canon', env: 'UMA_CANON',
  files: canonFiles, allowed: canonFiles.allowed, manifest, needs: 'README.md', reads: "The Uma Platform app's /canon page",
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) run(CANON)
