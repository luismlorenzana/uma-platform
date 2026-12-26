// Checks that this machine can work on the Uma games, and says how to fix whatever it can't do:
//   pnpm run doctor        (`pnpm doctor` alone is pnpm's own command)
// It only looks: it installs nothing, signs in nowhere, and never prints or reads a token. Each check is a line, ✓ or ✗,
// and the exit code is 1 when anything is missing. The steps it checks are docs/ecosystem/dispatch.md, "Setting up a
// machine".
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { UMA_FOLDERS, workspaceOf } from '../claude-guard/guard.mjs'
import { gcloudCommand } from '../sync/sync.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

/** The Node line every repo and CI run, its first version that strips types, and one the whole suite has passed on. */
export const NODE = { major: 22, minor: 18, known: '22.24.0' }
const OWNER = 'luismlorenzana'
/** The two folders that are pulled from the bucket, not cloned. */
const PULLED = { 'uma-canon': 'tools/canon-viewer/sync.mjs', 'uma-story': 'tools/story-viewer/sync.mjs' }
/** The repos a session installs and tests in. */
const INSTALLED = ['uma-platform', 'uma-farm', 'uma-quest', 'uma-cyberpunk']

/** Runs a command and never throws: `missing` when there's no such program. */
export const runCommand = (file, args, { env = {}, shell = false, cwd = root } = {}) => new Promise((done) => {
  execFile(file, args, { cwd, shell, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120_000 }, (error, stdout, stderr) =>
    done({ ok: !error, missing: error?.code === 'ENOENT' || error?.code === 127, out: `${stdout}\n${stderr}` }))
})

const good = (name, say) => ({ name, ok: true, say })
const bad = (name, say, fix) => ({ name, ok: false, say, fix })

export function checkNode(version) {
  const [major = 0, minor = 0] = version.replace(/^v/, '').split('.').map(Number)
  const want = `${NODE.major}.${NODE.minor} or later in the ${NODE.major} line`
  if (major === NODE.major && minor >= NODE.minor) return good('Node', version)
  const why = major > NODE.major ? `${version} is newer than the line CI runs, and some tests fail on it` : `${version} is too old to run the TypeScript tools`
  return bad('Node', why, `Install Node ${want}: .nvmrc names it, for nvm or fnm.\nOr let pnpm bring it, a command at a time: pnpm --config.use-node-version=${NODE.known} run test`)
}

export function checkPnpm(version, wanted) {
  if (!version) return bad('pnpm', 'not found', 'corepack enable')
  return version.split('.')[0] === wanted.split('.')[0] ? good('pnpm', version) : bad('pnpm', `${version}, but this repo uses ${wanted}`, 'corepack enable, so each repo gets the version it names')
}

/** gh's own words say whether it's signed in and what its token may do. The token itself is never asked for. */
export function checkGitHub({ ok, missing, out }) {
  if (missing) return [bad('GitHub', 'gh is not installed', 'Install the GitHub CLI: https://cli.github.com'), bad('Packages', 'needs gh', 'Install gh first')]
  if (!ok) return [bad('GitHub', 'gh is not signed in', 'The owner runs: gh auth login'), bad('Packages', 'needs a signed-in gh', 'Sign gh in first')]
  const scopes = /Token scopes:(.*)/.exec(out)?.[1]
  const packages = scopes === undefined
    ? good('Packages', 'gh is signed in; its token does not list its scopes')
    : /(?:read|write):packages/.test(scopes) ? good('Packages', 'the token can read GitHub Packages')
      : bad('Packages', "the token can't read GitHub Packages", 'The owner runs: gh auth refresh -h github.com -s read:packages')
  return [good('GitHub', 'signed in'), packages]
}

export function checkCloud({ ok, missing, out }) {
  if (ok) return good('gcloud', 'answers on the default configuration, project uma-rpg')
  if (missing || /not found|not recognized/i.test(out)) return bad('gcloud', 'not installed', 'Install the Google Cloud CLI: https://cloud.google.com/sdk/docs/install')
  return bad('gcloud', "can't read the Uma bucket", 'The owner runs: gcloud auth login. Never change the active account or project')
}

export function checkFolders(workspace, exists) {
  const missing = UMA_FOLDERS.filter((name) => !exists(join(workspace, name)))
  if (!missing.length) return good('Folders', `all eight are side by side in ${workspace}`)
  const clone = missing.filter((n) => !PULLED[n]), pull = missing.filter((n) => PULLED[n])
  return bad('Folders', `missing beside this one: ${missing.join(', ')}`, [
    ...clone.map((n) => `gh repo clone ${OWNER}/${n} ${n}${n === 'uma-story-authoring' ? ' -- -b feat/initial-preview' : ''}, in ${workspace}`),
    ...pull.map((n) => `node ${PULLED[n]} pull`),
  ].join('\n'))
}

export function checkInstalled(workspace, exists) {
  const missing = INSTALLED.filter((name) => exists(join(workspace, name)) && !exists(join(workspace, name, 'node_modules')))
  return missing.length
    ? bad('Dependencies', `not installed in ${missing.join(', ')}`, 'In each: NODE_AUTH_TOKEN=$(gh auth token) pnpm install --frozen-lockfile')
    : good('Dependencies', 'installed in this repo and each game')
}

/** A sync's `status`, read by its own headings: what the bucket has that this folder doesn't, and the other way. */
export function checkSync(name, { ok, out }) {
  const label = name === 'uma-canon' ? 'Canon' : 'Story', command = `node ${PULLED[name]}`
  if (!ok) return bad(label, /^No /m.test(out) ? 'not pulled yet' : "couldn't compare it with the bucket", `${command} pull`)
  const count = (heading) => Number(new RegExp(`^${heading} \\((\\d+)\\)`, 'm').exec(out)?.[1] ?? 0)
  const behind = count('Changed in the bucket, not here') + count('Changed on both sides'), edited = count('Changed here, not in the bucket')
  if (behind) return bad(label, `behind the bucket by ${behind} ${behind === 1 ? 'file' : 'files'}`, `${command} pull`)
  return good(label, edited ? `current, with ${edited} unpushed ${edited === 1 ? 'edit' : 'edits'} here` : 'current')
}

export function checkGuard({ ok, out }) {
  return ok ? good('Read guard', 'installed in every Uma folder')
    : bad('Read guard', out.split('\n').filter((l) => /^(out of date|no CLAUDE\.md)/.test(l)).join('; ') || "couldn't check it", 'node tools/claude-guard/install.mjs')
}

/** Every check, in the order a machine is set up. What needs a missing piece says so instead of failing twice. */
export async function examine({ run = runCommand, exists = existsSync, node = process.version, platform = process.platform, workspace, wanted }) {
  const win = platform === 'win32', here = (name) => exists(join(workspace, name))
  const cloud = gcloudCommand(['storage', 'ls', 'gs://uma-platform-content/canon/'], platform)
  const [pnpm, gh, bucket, guard] = await Promise.all([
    run('pnpm', ['--version'], { shell: win }),
    run('gh', ['auth', 'status']),
    run(cloud.file, cloud.args, { shell: cloud.shell, env: { CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-rpg', PYTHONWARNINGS: 'ignore' } }),
    run(process.execPath, ['tools/claude-guard/install.mjs', '--check']),
  ])
  const storage = checkCloud(bucket)
  const synced = await Promise.all(Object.keys(PULLED).map(async (name) => {
    const label = name === 'uma-canon' ? 'Canon' : 'Story'
    if (!here(name)) return bad(label, 'not pulled yet', `node ${PULLED[name]} pull`)
    return storage.ok ? checkSync(name, await run(process.execPath, [PULLED[name], 'status'])) : bad(label, 'needs gcloud to compare it with the bucket', 'Fix gcloud first')
  }))
  return [
    checkNode(node), checkPnpm(pnpm.ok ? /\d+\.\d+\.\d+/.exec(pnpm.out)?.[0] : undefined, wanted), ...checkGitHub(gh), storage,
    checkFolders(workspace, exists), checkInstalled(workspace, exists), ...synced, checkGuard(guard),
  ]
}

export const report = (results) => {
  const wide = Math.max(...results.map((r) => r.name.length))
  const lines = results.map((r) => `${r.ok ? '✓' : '✗'} ${r.name.padEnd(wide)}  ${r.say}${r.ok ? '' : `\n${r.fix.split('\n').map((l) => `  ${' '.repeat(wide)}  → ${l}`).join('\n')}`}`)
  const missing = results.filter((r) => !r.ok).length
  return `${lines.join('\n')}\n\n${missing ? `${missing} to fix.` : 'This machine is ready.'}`
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const wanted = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).packageManager.replace(/^pnpm@/, '')
  const workspace = process.env.UMA_WORKSPACE ?? workspaceOf(join(root, 'tools', 'claude-guard', 'guard.mjs'))
  const results = await examine({ workspace, wanted })
  console.log(report(results))
  process.exitCode = results.every((r) => r.ok) ? 0 : 1
}
