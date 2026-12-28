import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { UMA_FOLDERS } from '../claude-guard/guard.mjs'
import { checkCloud, checkFolders, checkGitHub, checkGuard, checkNode, checkPnpm, checkSync, examine, NODE, report } from './doctor.mjs'

const workspace = join('/', 'w')
const yes = { ok: true, missing: false, out: '' }
const none = { ok: false, missing: true, out: '' }

test('Node has a floor and a ceiling', () => {
  for (const v of ['v22.18.0', 'v22.21.1']) assert.ok(checkNode(v).ok, v)
  for (const v of ['v22.11.0', 'v20.19.0']) assert.match(checkNode(v).say, /too old/, v)
  for (const v of ['v24.0.0', 'v25.5.0']) assert.match(checkNode(v).say, /newer than the line CI runs/, v)
  assert.ok(checkNode(NODE.known).ok)
  assert.match(checkNode('v25.5.0').fix, /use-node-version/, 'a way that needs no version manager')
})

test('this repo asks for the Node the doctor checks', () => {
  const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
  assert.equal(JSON.parse(read('package.json')).engines.node, `>=${NODE.major}.${NODE.minor}.0`)
  assert.equal(read('.nvmrc').trim(), String(NODE.major))
})

test('pnpm is the major this repo names', () => {
  assert.ok(checkPnpm('10.1.0', '10.33.0').ok)
  assert.match(checkPnpm('9.0.0', '10.33.0').say, /uses 10\.33\.0/)
  assert.match(checkPnpm(undefined, '10.33.0').fix, /corepack enable/)
})

test('GitHub: signed in, and allowed to read the packages', () => {
  const say = (r) => checkGitHub(r).map((c) => c.ok)
  assert.deepEqual(say({ ...yes, out: "- Token scopes: 'repo', 'write:packages'" }), [true, true])
  assert.deepEqual(say({ ...yes, out: "- Token scopes: 'repo'" }), [true, false])
  assert.deepEqual(say({ ok: false, missing: false, out: 'You are not logged into any GitHub hosts.' }), [false, false])
  assert.match(checkGitHub(none)[0].say, /not installed/)
})

test('gcloud: missing and signed out are told apart', () => {
  assert.ok(checkCloud(yes).ok)
  assert.match(checkCloud(none).say, /not installed/)
  assert.match(checkCloud({ ok: false, missing: false, out: "'gcloud' is not recognized as an internal or external command" }).say, /not installed/)
  assert.match(checkCloud({ ok: false, missing: false, out: 'ERROR: (gcloud.storage.ls) Reauthentication failed.' }).fix, /gcloud auth login/)
})

test('a missing repo is cloned, and a missing workspace is pulled', () => {
  const gone = ['uma-farm', 'uma-story-authoring', 'uma-canon'].map((n) => join(workspace, n))
  const { ok, say, fix } = checkFolders(workspace, (p) => !gone.includes(p))
  assert.equal(ok, false)
  assert.match(say, /uma-farm/)
  assert.match(fix, /gh repo clone luismlorenzana\/uma-farm uma-farm/)
  assert.doesNotMatch(fix, /uma-story-authoring/)
  assert.ok(checkFolders(workspace, (p) => p !== join(workspace, 'uma-story-authoring')).ok)
  assert.match(fix, /canon-viewer\/sync\.mjs pull/)
  assert.ok(checkFolders(workspace, () => true).ok)
})

test("a sync's status says whether to pull", () => {
  assert.equal(checkSync('uma-canon', { ok: true, out: '42 files the same.' }).say, 'current')
  assert.match(checkSync('uma-story', { ok: true, out: 'Changed in the bucket, not here (2):\n  ↓ a\n  ↓ b\n9 files the same.' }).say, /behind the bucket by 2 files/)
  assert.match(checkSync('uma-canon', { ok: true, out: 'Changed here, not in the bucket (1):\n  ↑ a' }).say, /1 unpushed edit here/)
  assert.match(checkSync('uma-canon', { ok: false, out: 'No canon at /w/uma-canon: it needs README.md.' }).say, /not pulled yet/)
})

test('the guard names what is out of date', () => {
  assert.ok(checkGuard(yes).ok)
  assert.match(checkGuard({ ok: false, out: 'out of date: uma-farm/CLAUDE.md\n1 to update' }).say, /uma-farm\/CLAUDE\.md/)
})

/** A machine where every command answers. */
const configured = async (file, args) => ({ ...yes, out: file === 'pnpm' ? '10.33.0' : file === 'gh' ? "Token scopes: 'write:packages'" : args[1] === 'status' ? '42 files the same.' : '' })

test('a configured machine is ready, and a bare one names every missing piece', async () => {
  const full = await examine({ run: configured, exists: () => true, node: 'v22.18.0', platform: 'linux', workspace, wanted: '10.33.0' })
  assert.deepEqual(full.filter((r) => !r.ok), [])
  assert.match(report(full), /This machine is ready\.$/)

  const bare = await examine({ run: async (file) => file === process.execPath ? { ok: false, missing: false, out: 'out of date: uma-platform/CLAUDE.md' } : none, exists: (p) => p === join(workspace, 'uma-platform'), node: 'v18.0.0', platform: 'linux', workspace, wanted: '10.33.0' })
  assert.deepEqual(bare.filter((r) => r.ok), [])
  const text = report(bare)
  for (const name of UMA_FOLDERS.filter((n) => n !== 'uma-platform')) assert.ok(text.includes(name), name)
  assert.match(text, /\d+ to fix\.$/)
})

test('without gcloud, the canon and story say so instead of asking the bucket', async () => {
  const asked = []
  const run = async (file, args) => { asked.push(args.join(' ')); return file === 'gcloud' ? { ok: false, missing: false, out: 'Reauthentication failed' } : configured(file, args) }
  const results = await examine({ run, exists: () => true, node: 'v22.18.0', platform: 'linux', workspace, wanted: '10.33.0' })
  assert.deepEqual(results.filter((r) => !r.ok).map((r) => r.name), ['gcloud', 'Canon', 'Story'])
  assert.ok(!asked.some((a) => a.endsWith('sync.mjs status')))
})

test('every cloud call is scoped, and none changes the active configuration', async () => {
  let env
  await examine({ run: async (file, args, options) => { if (file === 'gcloud') env = options.env; return configured(file, args) }, exists: () => true, node: 'v22.18.0', platform: 'linux', workspace, wanted: '10.33.0' })
  assert.equal(env.CLOUDSDK_ACTIVE_CONFIG_NAME, 'default')
  assert.equal(env.CLOUDSDK_CORE_PROJECT, 'uma-rpg')
})
