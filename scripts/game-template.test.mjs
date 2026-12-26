// The game template (templates/game): the three games differ by one line, and its cloud scripts make only what they say.
// The scripts run here for real, against a stand-in for gcloud that writes down what it's asked.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { filled } from '../templates/game/apply.mjs'

const template = fileURLToPath(new URL('../templates/game', import.meta.url))
const GAMES = { farm: 'farm', quest: 'quest', cyberpunk: 'cyber' }
const walk = (dir) => readdirSync(dir).flatMap((name) => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : [path] })

/** Runs one of the template's scripts for a game. `has` says which pieces are there already. */
function run(game, script, { args = [], has = false, env = {}, curl = '', built = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uma-template-')), bin = join(dir, 'bin'), log = join(dir, 'asked')
  try {
    cpSync(template, join(dir, 'game'), { recursive: true })
    writeFileSync(join(dir, 'game', 'apps', 'api', 'game.env'), `GAME=${game}\n`)
    if (Object.hasOwn(GAMES, game)) writeFileSync(join(dir, 'game', 'firebase.json'), filled(readFileSync(join(template, 'firebase.json'), 'utf8'), game))
    if (built) { mkdirSync(join(dir, 'game', 'apps', 'web', 'dist'), { recursive: true }); writeFileSync(join(dir, 'game', 'apps', 'web', 'dist', 'index.html'), 'x') }
    cpSync(join(dir, 'game', 'infra'), bin, { recursive: true }) // Any folder will do: it only has to be on the PATH.
    writeFileSync(log, '')
    writeFileSync(join(bin, 'gcloud'), `#!/usr/bin/env bash
printf '%s\\t' "$@" >> "$ASKED"; printf '%s\\n' "project=$CLOUDSDK_CORE_PROJECT" >> "$ASKED"
case "$*" in *"value(status.url)"*) echo https://api.example.test ;; "projects describe"*) echo 12345 ;; *describe*) exit ${has ? 0 : 1} ;; esac
`)
    writeFileSync(join(bin, 'curl'), `#!/usr/bin/env bash\nprintf 'curl %s\\n' "$*" | grep -v Bearer.not-a-token >> "$ASKED.web"\n${curl}\n`)
    // Firebase, which is asked for with its config: the service it would send /api to is what matters.
    writeFileSync(join(bin, 'pnpm'), `#!/usr/bin/env bash
for arg in "$@"; do case "$arg" in --config=*) SENT="$(tr -d ' \\n' < "\${arg#--config=}" | grep -o '"serviceId":"[^"]*"\\|"source":"!/[^"]*"')" ;; esac; done
printf 'firebase %s %s\\n' "$*" "$SENT" | sed 's/--config=[^ ]*//' >> "$ASKED.web"
echo 'Some words first'; echo '{ "status": "success", "result": { "the-site": { "url": "https://a-channel.example.test" } } }'
`)
    writeFileSync(join(bin, 'docker'), `#!/usr/bin/env bash\nprintf 'docker %s\\n' "$*" >> "$ASKED.web"\n`)
    writeFileSync(`${log}.web`, '')
    for (const name of ['gcloud', 'curl', 'pnpm', 'docker']) chmodSync(join(bin, name), 0o755)
    let out = '', code = 0
    try {
      out = execFileSync('bash', [join(dir, 'game', 'infra', script), ...args], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, ...env, ASKED: log, PATH: `${bin}${delimiter}${process.env.PATH}` } })
    } catch (error) { code = error.status; out = `${error.stdout}${error.stderr}` }
    return { code, out, web: readFileSync(`${log}.web`, 'utf8').trim().split('\n').filter(Boolean), asked: readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split('\t').join(' ')) }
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

// What the site answers, once it's up: its page, its headers, its API's health and a shut door.
const site = (build = 'abc') => `case "$*" in *--head*) echo 'cache-control: no-cache' ;; */api/health*) echo '{"ok":true,"game":"quest","build":"${build}"}' ;; */api/save*) echo 401 ;; *) echo '<title>Uma Quest</title>' ;; esac`

test('a pull request gets an address of its own for a week, on staging’s API', { skip }, () => {
  const { code, out, web } = run('quest', 'deploy-web.sh', { args: ['preview', '42'], curl: site() })
  assert.equal(code, 0, out)
  assert.match(web[0], /^firebase dlx firebase-tools@\S+ hosting:channel:deploy pr-42 --only uma-quest --expires 7d --json --project=uma-rpg +--non-interactive "serviceId":"quest-api-dev"$/)
  assert.equal(out.trim().split('\n').at(-1), 'https://a-channel.example.test')
  for (const args of [['preview'], ['preview', '../live'], ['preview', '4;ls'], ['everywhere', 'abc'], []]) { const wrong = run('quest', 'deploy-web.sh', { args, curl: site() }); assert.notEqual(wrong.code, 0); assert.deepEqual(wrong.web, []) }
})

test('a merge goes to staging on the dev API, and fails when another build answers or nothing was built', { skip }, () => {
  const { code, out, web } = run('quest', 'deploy-web.sh', { args: ['staging', 'abc'], curl: site() })
  assert.equal(code, 0, out)
  assert.match(web[0], /hosting:channel:deploy staging --only uma-quest --expires 30d .*"serviceId":"quest-api-dev"$/)
  assert.match(run('quest', 'deploy-web.sh', { args: ['staging', 'new'], curl: site() }).out, /Another build answers/)
  assert.match(run('farm', 'deploy-web.sh', { args: ['staging', 'abc'], curl: site() }).out, /isn't Uma Farm/)
  const empty = run('quest', 'deploy-web.sh', { args: ['staging', 'abc'], curl: site(), built: false })
  assert.match(empty.out, /no build/); assert.deepEqual(empty.web, [])
})

test('production is live.yml’s and nobody else’s, and goes up alone until there’s an API', { skip }, () => {
  for (const [script, args] of [['deploy-web.sh', ['live', 'abc']], ['deploy-api.sh', ['img:abc', 'prod', 'abc']]]) {
    const shut = run('quest', script, { args, env: deploy.env, curl: site() })
    assert.equal(shut.code, 1); assert.match(shut.out, /Only the Go live workflow/); assert.deepEqual([shut.web, shut.asked], [[], []])
  }
  const { code, out, web } = run('quest', 'deploy-web.sh', { args: ['live', 'abc'], env: { GO_LIVE: 'yes', API_ENABLED: 'true' }, curl: site() })
  assert.equal(code, 0, out)
  assert.match(web[0], /^firebase dlx firebase-tools@\S+ deploy --only hosting:uma-quest .*"serviceId":"quest-api"$/)
  // With no API there's nothing behind /api: not a service that isn't there, and not the game's own page.
  const alone = (health) => run('quest', 'deploy-web.sh', { args: ['live', 'abc'], env: { GO_LIVE: 'yes' }, curl: `case "$*" in *--head*) echo 'cache-control: no-cache' ;; */api/health*) echo ${health} ;; *) echo '<title>Uma Quest</title>' ;; esac` })
  const up = alone(404)
  assert.equal(up.code, 0, up.out); assert.match(up.web[0], /deploy --only hosting:uma-quest .*--non-interactive "source":"!\/@\(api\)\/\*\*"$/)
  assert.match(alone(200).out, /there's no API/)
  // In the workflows too: only one of them says so, and it won't start without the owner's yes.
  const flows = join(template, 'dot-github', 'workflows'), text = (name) => readFileSync(join(flows, name), 'utf8')
  for (const name of readdirSync(flows)) assert.equal(/GO_LIVE|\bprod\b"?\s|deploy-web\.sh live/.test(text(name).replace(/^\s*#.*$/gm, '')), name === 'live.yml', name)
  assert.match(text('live.yml'), /^on:\n {2}workflow_dispatch:\n/m)
  assert.match(text('live.yml'), /owners_yes:\n[^\n]*\n {8}required: true/)
  assert.ok(text('live.yml').indexOf('Read the owner') < text('live.yml').indexOf('actions/checkout'))
  // A colon in a one-line command makes the whole file unreadable to GitHub, and it only says so once it's there.
  for (const name of readdirSync(flows)) for (const [, line] of text(name).matchAll(/^\s*(?:- )?(?:run|name|description): (?![|>"'])(.*)$/gm)) assert.doesNotMatch(line, /: | #/, `${name}: ${line}`)
  // Nothing typed into a form is ever pasted into a command.
  for (const name of readdirSync(flows)) for (const block of text(name).split(/\brun: /).slice(1)) assert.doesNotMatch(block.split(/\n {6}- /)[0].replace(/env:[\s\S]*/, ''), /\$\{\{ *(?:inputs|github\.event)/, name)
})

// Google's answers for a project that has other apps in it.
const cloud = (domains) => `case "$*" in *updateMask*|*POST*) echo '{}' ;; *identitytoolkit*) echo '${domains}' ;; *webApps*) echo '{"apps":[{"displayName":"Another app"}]}' ;; *) echo 404 ;; esac`
for (const [game, short] of Object.entries(GAMES)) {
  test(`${game}: the site’s set-up makes its own pieces, and leaves every other app’s alone`, { skip }, () => {
    const { code, out, asked, web } = run(game, 'site.sh', { curl: cloud('{"authorizedDomains":["localhost","another.example.test"]}') })
    assert.equal(code, 0, out)
    for (const line of [...asked, ...web]) { assert.doesNotMatch(line, /\b(?:delete|DELETE|PUT|set-iam-policy|config set)\b/); for (const other of Object.keys(GAMES).filter((g) => g !== game)) assert.ok(!line.includes(`uma-${other}`), line) }
    // Two ways in for two accounts. A grant holds for the whole pool, so nothing the deployer trusts may come out of the previews' way in.
    const made = asked.filter((l) => l.includes('create-oidc')), binds = asked.filter((l) => l.includes('workloadIdentityUser')).map((l) => [/binding (\S+?)@/.exec(l)[1], /\/(attribute\.\w+)\/(\S+)/.exec(l).slice(1)])
    assert.deepEqual(binds, [[`${short}-deploy`, ['attribute.repository', `luismlorenzana/uma-${game}`]], [`${short}-preview`, ['attribute.preview', `luismlorenzana/uma-${game}`]]])
    assert.equal(made.length, 2)
    assert.match(made[0], new RegExp(`create-oidc uma-${game} .*attribute\\.repository=.*--attribute-condition=assertion\\.repository == 'luismlorenzana/uma-${game}' && assertion\\.ref == 'refs/heads/main' `))
    assert.match(made[1], new RegExp(`create-oidc uma-${game}-previews .*attribute\\.preview=.*--attribute-condition=assertion\\.repository == 'luismlorenzana/uma-${game}' && assertion\\.event_name == 'pull_request' `))
    assert.doesNotMatch(made[1], /attribute\.(?:repository|ref)=/)
    // What's there already is production's: it's never changed.
    const there = run(game, 'site.sh', { has: true, curl: cloud('{"authorizedDomains":["localhost"]}') })
    assert.equal(there.code, 0, there.out); assert.ok(!there.asked.some((l) => /create|update-oidc/.test(l)), there.asked.join('\n'))
    assert.ok(!asked.some((l) => l.includes(`${short}-preview@`) && /run\.admin|artifactregistry|storage/.test(l)))
    // Sign-in's domains are every app's, so this one's is added to them.
    assert.match(web.find((l) => l.includes('updateMask=authorizedDomains')), new RegExp(`\\["localhost","another\\.example\\.test","uma-${game}\\.web\\.app"\\]`))
  })
}

test('the site’s set-up touches sign-in only when there’s something to add, and never without its list', { skip }, () => {
  const again = run('farm', 'site.sh', { curl: cloud('{"authorizedDomains":["localhost","uma-farm.web.app"]}') })
  assert.equal(again.code, 0, again.out); assert.ok(!again.web.some((l) => l.includes('updateMask=authorizedDomains')))
  const lost = run('farm', 'site.sh', { curl: cloud('{}') })
  assert.notEqual(lost.code, 0); assert.match(lost.out, /left alone/); assert.ok(!lost.web.some((l) => l.includes('updateMask=authorizedDomains')))
})
