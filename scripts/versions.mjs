// Writes this repo's package versions into the one list the games check themselves against, packages/engine/versions.json.
//   node scripts/versions.mjs           after `changeset version`, as `pnpm version-packages` does
//   node scripts/versions.mjs --check   fails when the list is behind
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const at = (path) => new URL(`../${path}`, import.meta.url)
const read = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const LIST = 'packages/engine/versions.json'

/** The list with every Uma package at the version its own package file says. */
export function current(list = read(LIST), versionOf = (name) => read(`packages/${name.replace('@luismlorenzana/uma-', '')}/package.json`).version) {
  return { ...list, packages: Object.fromEntries(Object.keys(list.packages).map((name) => [name, versionOf(name)])) }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const text = `${JSON.stringify(current(), null, 2)}\n`, same = readFileSync(at(LIST), 'utf8') === text
  if (process.argv.includes('--check')) {
    if (!same) console.error(`${LIST} is behind the packages: run node scripts/versions.mjs`)
    process.exitCode = same ? 0 : 1
  } else if (!same) { writeFileSync(at(LIST), text); console.log(`Updated ${LIST}`) }
}
