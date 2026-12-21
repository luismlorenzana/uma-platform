import assert from 'node:assert/strict'
import { test } from 'node:test'
import { brokenLinks, register, registerProblems, stale } from './check.mjs'
import { pathsPage } from './build.mjs'
import { render } from './render.mjs'

test('every built page matches its source', () => assert.deepEqual(stale(), []))
test('every relative link and heading resolves', () => assert.deepEqual(brokenLinks(), []))
test('the path register is sound', () => assert.deepEqual(registerProblems(register()), []))

test('the register catches a double port and an unknown repo', () => {
  const reg = structuredClone(register())
  reg.local.push({ ...reg.local[0] })
  reg.links.push({ path: 'nowhere/content', target: 'x', why: 'x' })
  const bad = registerProblems(reg).join('\n')
  assert.match(bad, /port \d+ appears twice/)
  assert.match(bad, /nowhere\/content starts with no known repo/)
})

test('a command with a pipe stays in one cell', () => {
  const reg = structuredClone(register())
  reg.commands = [{ group: 'G', in: 'uma-platform', rows: [['tool a|b', 'does it']] }]
  const { html } = render(pathsPage(reg))
  assert.match(html, /<code>tool a\|b<\/code><\/td><td[^>]*>does it/)
})
