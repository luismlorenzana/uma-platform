// Writes this repo's package versions into the one list the games check themselves against, packages/engine/versions.json,
// and that list into the game template's package files (templates/game).
//   node scripts/versions.mjs           after `changeset version`, as `pnpm version-packages` does
//   node scripts/versions.mjs --check   fails when either is behind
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

/** The template's package files, wherever they sit in it. */
export function templates(folder = TEMPLATE) {
  if (!existsSync(at(folder))) return []
  return readdirSync(at(folder)).filter((name) => name !== 'node_modules').flatMap((name) => {
    const path = `${folder}/${name}`
    return statSync(at(path)).isDirectory() ? templates(path) : name === 'package.json' ? [path] : []
  })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const list = current(), text = (value) => `${JSON.stringify(value, null, 2)}\n`
  const files = [[LIST, text(list)], ...templates().map((path) => [path, text(pinned(read(path), list))])]
  const behind = files.filter(([path, now]) => readFileSync(at(path), 'utf8') !== now)
  if (process.argv.includes('--check')) {
    if (behind.length) console.error(`Behind the packages: ${behind.map(([path]) => path).join(', ')}. Run node scripts/versions.mjs`)
    process.exitCode = behind.length ? 1 : 0
  } else for (const [path, now] of behind) { writeFileSync(at(path), now); console.log(`Updated ${path}`) }
}
