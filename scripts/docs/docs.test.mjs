import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { request } from 'node:http'
import { join } from 'node:path'
import { test } from 'node:test'
import { brokenLinks, placeProblems, register, registerProblems, stale } from './check.mjs'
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

test('a folder or link kept on some machines only is a note where it is missing, not a failure', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'uma-places-'))
  t.after(() => rmSync(workspace, { recursive: true }))
  for (const dir of ['repo/here', 'repo/content']) mkdirSync(join(workspace, dir), { recursive: true })
  const reg = {
    folders: [{ group: 'G', rows: [
      { path: 'repo/here' }, { path: 'repo/gone' }, { path: 'repo/elsewhere', everyMachine: false },
    ] }],
    links: [
      { path: 'repo/content', target: 'Z:/workspace/repo/content', everyMachine: false },
      { path: 'repo/away', target: 'Z:/workspace/repo/away', everyMachine: false },
      { path: 'repo/needed', target: 'repo/here' },
      { path: 'repo/content', target: 'repo/here' },
    ],
  }
  const { bad, notes } = placeProblems(reg, workspace)
  assert.deepEqual(notes, [
    'missing: repo/elsewhere',
    'repo/content is a folder here: Z:/workspace/repo/content is on another machine',
    'missing link: repo/away',
  ])
  assert.deepEqual(bad.map((b) => b.replace(/ leads to .*, not /, ' leads to …, not ')), [
    'missing: repo/gone', 'missing link: repo/needed', 'link repo/content leads to …, not repo/here',
  ])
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

test('receipt verification reports counts without exposing labels or child output', t => {
  const content = mkdtempSync(join(tmpdir(), 'uma-receipt-test-'))
  t.after(() => rmSync(content, { recursive: true }))
  const book = join(content, 'farm', 'book')
  const receipts = join(book, 'kit', 'slices')
  mkdirSync(receipts, { recursive: true })
  const privateLabel = 'synthetic-private-label'
  const write = (file, value) => writeFileSync(file, JSON.stringify(value))
  write(join(content, 'farm', 'BOOK.json'), {
    book: { now: 'farm/book' },
    slices: { tool: 'farm/book/kit/verify.mjs' },
  })
  const receipt = {
    id: privateLabel, kind: 'story-slice-receipt', call: 'S1', status: 'accepted',
    reviewer: privateLabel, consumer: privateLabel, scope: {}, conditions: [], fullBook: false, issued: '2026-12-22',
    pins: { storyCode: 'a', canon: 'b', ranker: 'c' },
    handback: { sha256: 'a'.repeat(64) }, art: {},
    pieces: [{ id: privateLabel, path: privateLabel + '.json', sha256: 'a'.repeat(64) }],
  }
  const receiptFile = join(receipts, privateLabel + '.json')
  write(receiptFile, receipt)
  const child = join(book, 'kit', 'verify.mjs')
  const check = expectedExit => {
    const run = spawnSync(process.execPath, [join(root, 'docs/canon/slices.mjs'), 'farm'], {
      env: { ...process.env, UMA_STORY_CONTENT: content }, encoding: 'utf8',
    })
    assert.ifError(run.error)
    assert.equal(run.status, expectedExit)
    assert.equal(run.stderr, '')
    assert.doesNotMatch(run.stdout, /synthetic-private-label|verify\.mjs/)
    return run.stdout
  }

  writeFileSync(child, `console.log('${privateLabel}'); console.error('${privateLabel}')`)
  assert.match(check(0), /receipt #1 · accepted · 1 pieces/)
  writeFileSync(child, `console.error('${privateLabel}'); process.exit(1)`)
  assert.match(check(1), /FAIL book receipt check/)
  write(receiptFile, { ...receipt, pieces: [{ ...receipt.pieces[0], sha256: 'invalid' }] })
  assert.match(check(1), /FAIL receipt #1 · invalid or missing: piece records/)
  writeFileSync(receiptFile, `{ "${privateLabel}" }`)
  assert.match(check(1), /FAIL receipt #1 · cannot read receipt JSON/)
})
