// Turns an empty folder into a new game's repo, or brings the skeleton into one that has started:
//   node templates/game/apply.mjs <farm|quest|cyberpunk> [folder]      (the folder you're in, unless you name one)
// It never writes over a file that's there and differs: it lists those, and whoever runs it decides. A folder in UNITS that
// exists already is the game's own, and is left alone whole.
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { mergeSettings, placeRules } from '../../tools/claude-guard/install.mjs'

const here = dirname(fileURLToPath(import.meta.url)), platform = resolve(here, '..', '..')

/** All that differs between the three: names, ports, the colours behind the app's icon (its theme's night and accent), and the packet that brings its first fight to the phone. */
export const GAMES = {
  farm: { title: 'Uma Farm', scope: 'farm', web: 5194, api: 8101, night: '#1b1a2e', accent: '#f6b95b', fight: 'luismlorenzana/uma-farm#278' },
  quest: { title: 'Uma Quest', scope: 'quest', web: 5184, api: 8091, night: '#20140f', accent: '#e0ab4f', fight: 'luismlorenzana/uma-quest#84' },
  cyberpunk: { title: 'Uma Cyberpunk', scope: 'cyber', web: 5214, api: 8121, night: '#080d17', accent: '#3fdbe2', fight: 'luismlorenzana/uma-cyberpunk#223' },
}
const UNITS = ['packages/rules', 'docs']
const OURS = new Set(['apply.mjs', 'README.md'])

const walk = (dir) => readdirSync(dir).flatMap((name) => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : [path] })
/** `dot-gitignore` is `.gitignore` in a game: here it would act on this repo. `.tmpl` keeps a file from being read as this repo's own. */
const placeOf = (path) => path.split('/').map((part) => part.replace(/^dot-/, '.')).join('/').replace(/\.tmpl$/, '').replace('GAME-README', 'README')

export function filled(text, game) {
  const { title, scope, web, api, night, accent, fight } = GAMES[game]
  const words = { GAME: game, TITLE: title, SCOPE: scope, WEB_PORT: web, API_PORT: api, NIGHT: night, ACCENT: accent, FIGHT: fight }
  return text.replace(/__([A-Z_]+?)__/g, (raw, name) => (name in words ? String(words[name]) : raw))
}

/** Every file of a new game's repo, by its path in it. */
export function skeleton(game) {
  if (!Object.hasOwn(GAMES, game)) throw new Error(`The game is ${Object.keys(GAMES).join(', ')}, not "${game}"`)
  const files = new Map()
  for (const path of walk(here)) {
    const name = relative(here, path).split(sep).join('/')
    if (OURS.has(name) || name.includes('node_modules/')) continue
    files.set(placeOf(name), Buffer.from(filled(readFileSync(path, 'utf8'), game)))
  }
  // The read guard is tools/claude-guard's, the same copy in every Uma folder.
  const guard = (name) => readFileSync(join(platform, 'tools', 'claude-guard', name), 'utf8')
  files.set('.claude/hooks/guard.mjs', Buffer.from(guard('guard.mjs')))
  files.set('.claude/settings.json', Buffer.from(`${JSON.stringify(mergeSettings({}, JSON.parse(guard('settings.json'))), null, 2)}\n`))
  files.set('CLAUDE.md', Buffer.from(placeRules(files.get('CLAUDE.md').toString(), guard('rules.md'))))
  const { night, accent } = GAMES[game]
  for (const [name, size, inset] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['maskable-512', 512, 0.12], ['touch-180', 180, 0.04]]) files.set(`apps/web/public/icons/${name}.png`, icon(size, night, accent, inset))
  return files
}

export function apply(game, folder) {
  const said = { wrote: [], same: [], differs: [], kept: [] }
  const theirs = UNITS.filter((unit) => existsSync(join(folder, unit)))
  for (const [path, bytes] of [...skeleton(game)].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const to = join(folder, path), unit = theirs.find((u) => path.startsWith(`${u}/`))
    if (unit) { if (!said.kept.includes(unit)) said.kept.push(unit); continue }
    if (existsSync(to)) { said[readFileSync(to).equals(bytes) ? 'same' : 'differs'].push(path); continue }
    mkdirSync(dirname(to), { recursive: true })
    writeFileSync(to, bytes)
    said.wrote.push(path)
  }
  return said
}

/** A stand-in for the app's icon, drawn here: a light in the dark, in the game's two colours. The game's own art replaces it. */
function icon(size, night, accent, inset) {
  const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)), dark = rgb(night), light = rgb(accent)
  const raw = Buffer.alloc((size * 3 + 1) * size), r = size * (0.3 - inset / 2), mid = size / 2
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - mid, y + 0.5 - mid), solid = Math.min(1, Math.max(0, r - d + 0.5)), glow = Math.max(0, 1 - Math.max(0, d - r) / (size * 0.22)) ** 2 * 0.45, on = Math.max(solid, glow)
    for (let c = 0; c < 3; c++) raw[y * (size * 3 + 1) + 1 + x * 3 + c] = Math.round(dark[c] + (light[c] - dark[c]) * on)
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8)
    let crc = ~0
    for (const byte of body) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0) }
    out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(~crc >>> 0, body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 2], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [game, folder = '.'] = process.argv.slice(2), to = resolve(folder)
  if (!Object.hasOwn(GAMES, game ?? '')) { console.error(`node templates/game/apply.mjs <${Object.keys(GAMES).join('|')}> [folder]`); process.exit(1) }
  if (to === platform || to.startsWith(platform + sep)) { console.error('Name the game’s folder, or run this from it: this one is uma-platform.'); process.exit(1) }
  mkdirSync(to, { recursive: true })
  const { wrote, same, differs, kept } = apply(game, to)
  console.log(`${GAMES[game].title}: wrote ${wrote.length} files in ${to}${same.length ? `, ${same.length} were there already` : ''}.`)
  if (kept.length) console.log(`Left alone, as the game's own: ${kept.join(', ')}`)
  if (differs.length) console.log(`Different here, and not touched. Take from the skeleton what you want:\n${differs.map((f) => `  ${f}`).join('\n')}`)
  console.log('Next: NODE_AUTH_TOKEN=$(gh auth token) pnpm install, then pnpm lint, pnpm test and pnpm build.')
}
