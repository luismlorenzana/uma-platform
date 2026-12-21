import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
import { request } from 'node:http'
import { join } from 'node:path'
import { test } from 'node:test'
import { brokenLinks, register, registerProblems, stale } from './check.mjs'
import { pathsPage, root } from './build.mjs'
import { page, render } from './render.mjs'
import { docsServer } from './serve.mjs'
import { outputs as lifePages } from '../../docs/life/build.mjs'

test('every built page matches its source', () => assert.deepEqual(stale(), []))
test('the Life definition\'s pages match their source', () => {
  for (const [name, text] of lifePages()) assert.equal(readFileSync(join(root, 'docs/life/site', name), 'utf8').replace(/\r\n/g, '\n'), text, `${name}: run node docs/life/build.mjs`)
})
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

test('a link to the repo root goes to GitHub, and one back into docs stays local', () => {
  const html = page({ name: 'x', label: 'X', md: '[a](../../CLAUDE.md) [b](../../docs/roadmap.md) [c](../look/bible.md)', nav: [], base: '../', repo: 'https://git.example/' })
  for (const to of ['https://git.example/CLAUDE.md', '../../roadmap.md', '../../look/bible.md']) assert.ok(html.includes(`href="${to}"`), to)
})

test('the preview server serves the pages, and nothing outside its folder', async () => {
  const server = docsServer(join(root, 'docs'))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  // node:http sends the path as written; fetch would tidy the dots away first
  const get = async (path, method = 'GET') => {
    const req = request({ host: '127.0.0.1', port: server.address().port, path, method, agent: false }).end()
    const [res] = await once(req, 'response')
    let body = ''
    for await (const chunk of res.setEncoding('utf8')) body += chunk
    return { code: res.statusCode, type: res.headers['content-type'], to: res.headers.location, body }
  }
  try {
    const page = await get('/canon/site/')
    assert.equal(page.code, 200)
    assert.match(page.type, /^text\/html/)
    assert.match(page.body, /Uma Story Canon/)
    assert.match((await get('/canon/site/canon.css')).type, /^text\/css/)
    assert.equal((await get('/canon/site?x=1')).to, '/canon/site/?x=1')
    assert.equal((await get('//canon')).to, '/canon/')
    assert.match((await get('/')).body, /href="\.\/ecosystem\/"/)
    for (const out of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/%00', '/nowhere.html']) {
      assert.equal((await get(out)).code, 404, out)
    }
    assert.equal((await get('/%')).code, 400)
    assert.equal((await get('/README.md', 'POST')).code, 405)
    assert.equal((await get('/README.md', 'HEAD')).body, '')
  } finally {
    server.close()
  }
})
