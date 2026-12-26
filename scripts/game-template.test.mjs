// The game template (templates/game): the three games differ by one line, and its cloud scripts make only what they say.
// The scripts run here for real, against a stand-in for gcloud that writes down what it's asked.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const template = fileURLToPath(new URL('../templates/game', import.meta.url))
const GAMES = { farm: 'farm', quest: 'quest', cyberpunk: 'cyber' }
const walk = (dir) => readdirSync(dir).flatMap((name) => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : [path] })

/** Runs one of the template's scripts for a game. `has` says which pieces are there already. */
function run(game, script, { args = [], has = false, env = {}, curl = '' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uma-template-')), bin = join(dir, 'bin'), log = join(dir, 'asked')
  try {
    cpSync(template, join(dir, 'game'), { recursive: true })
    writeFileSync(join(dir, 'game', 'apps', 'api', 'game.env'), `GAME=${game}\n`)
    cpSync(join(dir, 'game', 'infra'), bin, { recursive: true }) // Any folder will do: it only has to be on the PATH.
    writeFileSync(log, '')
    writeFileSync(join(bin, 'gcloud'), `#!/usr/bin/env bash
printf '%s\\t' "$@" >> "$ASKED"; printf '%s\\n' "project=$CLOUDSDK_CORE_PROJECT" >> "$ASKED"
case "$*" in *"value(status.url)"*) echo https://api.example.test ;; *describe*) exit ${has ? 0 : 1} ;; esac
`)
    writeFileSync(join(bin, 'curl'), `#!/usr/bin/env bash\n${curl}\n`)
    for (const name of ['gcloud', 'curl']) chmodSync(join(bin, name), 0o755)
    let out = '', code = 0
    try {
      out = execFileSync('bash', [join(dir, 'game', 'infra', script), ...args], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, ...env, ASKED: log, PATH: `${bin}${delimiter}${process.env.PATH}` } })
    } catch (error) { code = error.status; out = `${error.stdout}${error.stderr}` }
    return { code, out, asked: readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split('\t').join(' ')) }
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
// Windows runs these through Git's bash, whose paths these stand-ins don't know. The scripts themselves run in CI.
const skip = process.platform === 'win32' && 'the cloud scripts run in CI and on macOS or Linux'

test('only the names’ own files name a game', () => {
  const naming = walk(template).filter((path) => /\b(?:farm|quest|cyberpunk|cyber)\b/i.test(readFileSync(path, 'utf8'))).map((path) => path.slice(template.length + 1).replaceAll('\\', '/'))
  // Everywhere else it's a blank that apply.mjs fills in (tools/game-template tests the filled ones).
  assert.deepEqual(naming.sort(), ['README.md', 'apply.mjs', 'apps/api/game.env', 'infra/README.md', 'infra/names.sh'])
})

for (const [game, short] of Object.entries(GAMES)) {
  test(`${game}: the bootstrap makes its own pieces, private, and deletes nothing`, { skip }, () => {
    const { code, out, asked } = run(game, 'bootstrap.sh')
    assert.equal(code, 0, out)
    for (const line of asked) {
      assert.match(line, /project=uma-rpg$/)
      assert.doesNotMatch(line, /\b(?:delete|remove|set-iam-policy|config set)\b/)
      for (const other of Object.keys(GAMES).filter((g) => g !== game)) assert.ok(!line.includes(`uma-${other}-`), line)
    }
    const made = asked.filter((l) => /\b(?:create|deploy)\b/.test(l))
    const buckets = made.filter((l) => l.startsWith('storage buckets create'))
    assert.deepEqual(buckets.map((l) => l.split(' ')[3]), [`gs://uma-${game}-content`, `gs://uma-${game}-saves`])
    for (const line of buckets) assert.match(line, /--uniform-bucket-level-access --public-access-prevention/)
    assert.equal(asked.filter((l) => l.startsWith('storage buckets update') && l.includes('--versioning')).length, 2)
    const services = made.filter((l) => l.startsWith('run deploy'))
    assert.deepEqual(services.map((l) => l.split(' ')[2]), [`${short}-api-dev`, `${short}-api`])
    for (const line of services) assert.match(line, /--min-instances=0 --max-instances=1/)
    const grants = asked.filter((l) => l.includes(`serviceAccount:${short}-api-runtime@`) && l.includes('add-iam-policy-binding'))
    assert.equal(grants.length, 2)
    assert.match(grants[0], new RegExp(`gs://uma-${game}-saves .*storage.objectUser`))
    assert.match(grants[1], new RegExp(`gs://uma-${game}-content .*storage.objectViewer .*objects/release/`))
  })
}

test('run again, the bootstrap makes nothing', { skip }, () => {
  const { code, asked } = run('farm', 'bootstrap.sh', { has: true })
  assert.equal(code, 0)
  assert.deepEqual(asked.filter((l) => /\b(?:create|run deploy)\b/.test(l)), [])
})

test('a name it does not know stops every script', { skip }, () => {
  const { code, out, asked } = run('chess', 'bootstrap.sh')
  assert.equal(code, 1)
  assert.match(out, /farm, quest or cyberpunk/)
  assert.deepEqual(asked, [])
})

// What the deployed API answers: healthy to anyone, and 401 to anyone without a good token.
const answers = (closed) => `case "$*" in */api/health*) echo '{"ok":true,"game":"quest","build":"abc"}' ;; *) echo ${closed} ;; esac`
const deploy = { args: ['img:abc', 'dev', 'abc'], env: { ALLOWED_EMAIL: 'owner@example.test' } }

test('a deploy sets the channel, the buckets and the email, then checks the door is shut', { skip }, () => {
  const { code, out, asked } = run('quest', 'deploy-api.sh', { ...deploy, curl: answers(401) })
  assert.equal(code, 0, out)
  assert.match(asked[0], /^run deploy quest-api-dev --image=img:abc .*--set-env-vars=CHANNEL=dev,CONTENT_BUCKET=uma-quest-content,SAVE_BUCKET=uma-quest-saves,ALLOWED_EMAIL=owner@example\.test,BUILD_ID=abc /)
})

test('a deploy fails when the API is open, when an old build answers, and when nobody is let in', { skip }, () => {
  assert.match(run('quest', 'deploy-api.sh', { ...deploy, curl: answers(200) }).out, /open to anyone/)
  assert.match(run('quest', 'deploy-api.sh', { ...deploy, args: ['img:new', 'dev', 'new'], curl: answers(401) }).out, /wrong build/)
  for (const wrong of [{ ...deploy, env: { ALLOWED_EMAIL: '' } }, { ...deploy, args: ['img:abc', 'live', 'abc'] }]) {
    const { code, asked } = run('quest', 'deploy-api.sh', { ...wrong, curl: answers(401) })
    assert.notEqual(code, 0)
    assert.deepEqual(asked, [])
  }
})
