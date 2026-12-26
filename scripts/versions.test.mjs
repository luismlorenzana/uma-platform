import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { current, pinned, templates } from './versions.mjs'

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))

test('the shared version list has every published package, at its own version', () => {
  const list = read('packages/engine/versions.json')
  const published = readdirSync(new URL('../packages', import.meta.url)).map((folder) => read(`packages/${folder}/package.json`)).filter((p) => !p.private && p.publishConfig)
  assert.deepEqual(Object.keys(list.packages).sort(), published.map((p) => p.name).sort())
  assert.deepEqual(list, current(list), 'Run node scripts/versions.mjs')
})

test('a raised package is written into the list, and nothing else changes', () => {
  const list = { about: 'x', libraries: { react: '^19.0.0' }, packages: { '@luismlorenzana/uma-kit': '1.0.0' } }
  assert.deepEqual(current(list, () => '1.1.0'), { ...list, packages: { '@luismlorenzana/uma-kit': '1.1.0' } })
})

test("the game template asks for the list's versions", () => {
  const list = read('packages/engine/versions.json')
  assert.ok(templates().length)
  for (const path of templates()) assert.deepEqual(read(path), pinned(read(path), list), `${path}: run node scripts/versions.mjs`)
  const file = { name: 'web', dependencies: { react: '^18.0.0', other: '1.0.0' }, scripts: { react: 'x' } }
  assert.deepEqual(pinned(file, { libraries: { react: '^19.0.0' }, packages: {} }), { ...file, dependencies: { react: '^19.0.0', other: '1.0.0' } })
})
