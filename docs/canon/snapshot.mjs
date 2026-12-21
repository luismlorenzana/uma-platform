// One snapshot path for every book (UC40): node docs/canon/snapshot.mjs <farm|quest|cyberpunk|canon> <what> [--dry-run]
// Packs the book's text files (its BOOK.json map, or the canon) into <archives>/<date>-<what>.tgz and copies it to
// gs://uma-platform-authoring/authoring/<game>-story/<date>-<what>/ (the canon: authoring/story-canon/, a second copy
// beside git, UC59; it packs content/canon, the link to docs/canon).
// Never packs a picture, a cast pack, an archive or anything owner-private; gcloud is scoped, never the active account.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { storyContent } from './content.mjs'

const content = storyContent()
const [game, what] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const dry = process.argv.includes('--dry-run')
if (!['farm', 'quest', 'cyberpunk', 'canon'].includes(game) || !what || !/^[a-z0-9-]+$/.test(what)) {
  console.error('Usage: node docs/canon/snapshot.mjs <farm|quest|cyberpunk|canon> <what, lowercase-with-dashes> [--dry-run]')
  process.exit(2)
}

const SKIP_DIRS = new Set(['archives', 'archive', 'snapshots', 'packs', 'pack', 'tmp', 'node_modules', '.git', 'site',
  'owner-private', 'owner-only', 'private-variants', 'private-art-outbox', 'art-private'])
const SKIP_FILE = (name) => /\.(png|jpe?g|webp|gif|avif|bmp|psd|mp4|webm|zip|tgz|gz)$/i.test(name) || name.includes('.private.')

let paths, archives, prefix
if (game === 'canon') {
  paths = ['canon']
  archives = 'archives/canon/snapshots'
  prefix = 'story-canon'
} else {
  const map = JSON.parse(readFileSync(join(content, game, 'BOOK.json'), 'utf8'))
  paths = [map.book.now, map.calls, `${game}/README.md`, `${game}/BOOK.json`, `${game}/CANON.md`]
  archives = map.roles.archives[0]
  prefix = `${game}-story`
}

const files = []
const walk = (rel) => {
  const abs = join(content, rel)
  if (!existsSync(abs)) return
  const st = statSync(abs)
  if (st.isFile()) { if (!SKIP_FILE(rel)) files.push(rel.replace(/\\/g, '/')); return }
  for (const name of readdirSync(abs)) {
    if (SKIP_DIRS.has(name)) continue
    walk(join(rel, name))
  }
}
for (const p of [...new Set(paths)]) walk(p)
const unique = [...new Set(files)].sort()
const bytes = unique.reduce((n, f) => n + statSync(join(content, f)).size, 0)

const stamp = new Date().toISOString().slice(0, 10)
const name = `${stamp}-${what}`
const out = `${archives}/${name}.tgz`
const remote = `gs://uma-platform-authoring/authoring/${prefix}/${name}/${name}.tgz`
console.log(`${game}: ${unique.length} files, ${(bytes / 1e6).toFixed(1)} MB of text → ${out} → ${remote}`)
if (dry) process.exit(0)

mkdirSync(join(content, archives), { recursive: true })
const list = join(content, archives, `.${name}.list`)
writeFileSync(list, unique.join('\n') + '\n')
execFileSync('tar', ['-czf', out, '-T', relative(content, list).replace(/\\/g, '/')], { cwd: content, stdio: 'inherit' })
rmSync(list)
const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-platform-lm', PYTHONWARNINGS: 'ignore' }
const up = spawnSync('gcloud', ['storage', 'cp', out, remote], { cwd: content, env, stdio: 'inherit', shell: process.platform === 'win32' })
if (up.status !== 0) { console.error('Upload failed; the local snapshot is kept.'); process.exit(1) }
console.log(`snapshot ${out} (${(statSync(join(content, out)).size / 1e6).toFixed(2)} MB) uploaded to ${remote}`)
