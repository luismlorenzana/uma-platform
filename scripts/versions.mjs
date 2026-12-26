// Writes this repo's package versions into the one list the games check themselves against, packages/engine/versions.json,
// and that list into the game template's package files (templates/game).
//   node scripts/versions.mjs           after `changeset version`, as `pnpm version-packages` does
//   node scripts/versions.mjs --check   fails when either is behind
//   node scripts/versions.mjs --before  before `changeset version`: the list ships inside uma-engine, so the engine goes out with
//                                       every release, or a game that pins the new package fails its own check
import { existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const at = (path) => new URL(`../${path}`, import.meta.url)
const read = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const LIST = 'packages/engine/versions.json'
const TEMPLATE = 'templates/game'

/** The list with every Uma package at the version its own package file says. */
export function current(list = read(LIST), versionOf = (name) => read(`packages/${name.replace('@luismlorenzana/uma-', '')}/package.json`).version) {
  return { ...list, packages: Object.fromEntries(Object.keys(list.packages).map((name) => [name, versionOf(name)])) }
}

/** A package file with every dependency the list knows at the list's version. */
export function pinned(file, list) {
  const known = { ...list.libraries, ...list.packages }
  const raise = (deps) => Object.fromEntries(Object.entries(deps).map(([name, version]) => [name, known[name] ?? version]))
  return Object.fromEntries(Object.entries(file).map(([key, value]) => [key, key === 'dependencies' || key === 'devDependencies' ? raise(value) : value]))
}

const ENGINE = '@luismlorenzana/uma-engine'
/** The packages a changeset raises: its lines between the two rules. */
export const raised = (changeset) => [...(/^---\r?\n([\s\S]*?)\r?\n---/.exec(changeset)?.[1] ?? '').matchAll(/^['"]?(@[^'":]+)['"]?\s*:/gm)].map(([, name]) => name)
/** The changeset that sends the list out, when a package on it is raised and the engine isn't. */
export function listChangeset(changesets, list) {
  const names = new Set(changesets.flatMap(raised)), others = [...names].filter((name) => name !== ENGINE && Object.hasOwn(list.packages, name))
  return !others.length || names.has(ENGINE) ? undefined : `---\n'${ENGINE}': patch\n---\n\nThe games' version list, with this release's ${others.map((name) => name.split('/')[1]).sort().join(', ')}.\n`
}

/** The template's package files, wherever they sit in it. */
export function templates(folder = TEMPLATE) {
  if (!existsSync(at(folder))) return []
  return readdirSync(at(folder)).filter((name) => name !== 'node_modules').flatMap((name) => {
    const path = `${folder}/${name}`
    return statSync(at(path)).isDirectory() ? templates(path) : name === 'package.json' ? [path] : []
  })
}

const main = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
if (main && process.argv.includes('--before')) {
  const folder = at('.changeset/'), text = listChangeset(readdirSync(folder).filter((name) => name.endsWith('.md') && name !== 'README.md').map((name) => readFileSync(new URL(name, folder), 'utf8')), read(LIST))
  if (text) { writeFileSync(new URL('the-version-list.md', folder), text); console.log('The engine goes out too: it carries the version list') }
} else if (main) {
  const list = current(), text = (value) => `${JSON.stringify(value, null, 2)}\n`
  const files = [[LIST, text(list)], ...templates().map((path) => [path, text(pinned(read(path), list))])]
  const behind = files.filter(([path, now]) => readFileSync(at(path), 'utf8') !== now)
  if (process.argv.includes('--check')) {
    if (behind.length) console.error(`Behind the packages: ${behind.map(([path]) => path).join(', ')}. Run node scripts/versions.mjs`)
    process.exitCode = behind.length ? 1 : 0
  } else for (const [path, now] of behind) { writeFileSync(at(path), now); console.log(`Updated ${path}`) }
}
