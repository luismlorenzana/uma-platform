// The game skeleton (templates/game) for real: applied to an empty folder, installed with this checkout's own packages, then its
// own checks, the ones its CI runs. GAMES=all does it for all three games; one is enough here, since they differ by names only.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { apply, GAMES, skeleton } from '../../templates/game/apply.mjs'
import { grade, load } from '../atlas/build.mjs'
import { publicRun } from '../atlas/run.mjs'
import { inventedPacks } from '../packs/test/invented.ts'
import { extension, screen, withFight } from './fight.mjs'

const repo = fileURLToPath(new URL('../..', import.meta.url)), windows = process.platform === 'win32'
const packs = mkdtempSync(join(tmpdir(), 'uma-packs-'))
after(() => rmSync(packs, { recursive: true, force: true }))

const exec = promisify(execFile)
async function run(cwd, file, args) {
  // Nothing of this repo's own run leaks into the game's: it starts as a session would, in its own folder.
  const env = Object.fromEntries(Object.entries({ ...process.env, NODE_AUTH_TOKEN: process.env.NODE_AUTH_TOKEN ?? 'none', CI: 'true' }).filter(([k]) => !/^(?:npm_|pnpm_|NODE_TEST_CONTEXT|TURBO_HASH|INIT_CWD)/i.test(k)).concat([['PLAY_RECORD', join(cwd, 'node_modules/.cache/record')]]))
  try { return (await exec(file, args, { cwd, env, shell: windows, maxBuffer: 1 << 26 })).stdout } catch (error) {
    throw new Error(`${file} ${args.join(' ')} failed in the new game:\n${error.stdout ?? ''}${error.stderr ?? ''}`.slice(-6000))
  }
}

/** This checkout's packages, as they'd be published, so the skeleton is tested against the code beside it. */
let overrides = {}
before(async () => {
  const used = [...new Set([...skeleton('farm')].filter(([path]) => path.endsWith('package.json')).flatMap(([, bytes]) => { const p = JSON.parse(bytes); return Object.keys({ ...p.dependencies, ...p.devDependencies }) }))].filter((name) => name.startsWith('@luismlorenzana/'))
  overrides = Object.fromEntries(await Promise.all(used.map(async (name) => {
    const folder = join(repo, 'packages', name.split('/uma-')[1])
    assert.ok(existsSync(join(folder, 'dist')), `${name} isn't built: pnpm build`)
    const [{ filename }] = JSON.parse(await run(folder, 'npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', packs]))
    return [name, `file:${join(packs, filename)}`]
  })))
})

test('nothing in a game’s repo is left to fill in, and only its own name is there', () => {
  for (const [game, { title, scope }] of Object.entries(GAMES)) {
    const files = skeleton(game), text = (path) => files.get(path).toString()
    for (const [path, bytes] of files) if (!path.endsWith('.png') && path !== '.claude/hooks/guard.mjs') assert.doesNotMatch(bytes.toString(), /__[A-Z_]+__/, path)
    assert.match(text('apps/api/game.env'), new RegExp(`^GAME=${game}$`, 'm'))
    assert.equal(JSON.parse(text('packages/rules/package.json')).name, `@${scope}/rules`)
    assert.match(text('README.md'), new RegExp(`^# ${title}$`, 'm'))
    assert.match(text('CLAUDE.md'), /Read only the seven Uma folders/)
    assert.equal(JSON.parse(text('.claude/settings.json')).includeGitInstructions, false)
    for (const file of ['.gitignore', '.gitattributes', '.npmrc', '.nvmrc', '.github/workflows/check.yml', '.claude/hooks/guard.mjs', 'apps/web/public/icons/icon-512.png']) assert.ok(files.has(file), file)
    const others = Object.entries(GAMES).filter(([g]) => g !== game).map(([, g]) => g.title)
    for (const [path, bytes] of files) if (/\.(?:json|tsx?|html|env)$/.test(path)) for (const other of others) assert.ok(!bytes.toString().includes(other), `${path} names ${other}`)
  }
  assert.throws(() => skeleton('chess'), /farm, quest, cyberpunk/)
})

test('a game that has started keeps what it has', () => {
  const folder = mkdtempSync(join(tmpdir(), 'uma-started-'))
  try {
    apply('farm', folder)
    const mine = join(folder, 'apps/web/src/settings.ts')
    writeFileSync(mine, '// mine\n')
    rmSync(join(folder, 'packages/rules/battle/battle.test.ts')); rmSync(join(folder, 'turbo.json'))
    const again = apply('farm', folder)
    assert.deepEqual({ wrote: again.wrote, differs: again.differs, kept: again.kept }, { wrote: ['turbo.json'], differs: ['apps/web/src/settings.ts'], kept: ['docs', 'packages/rules'] })
    assert.equal(readFileSync(mine, 'utf8'), '// mine\n')
    assert.ok(!existsSync(join(folder, 'packages/rules/battle/battle.test.ts')))
  } finally { rmSync(folder, { recursive: true, force: true }) }
})

for (const game of process.env.GAMES === 'all' ? Object.keys(GAMES) : ['farm']) {
  test(`${game}: an empty folder becomes a repo whose checks pass`, { timeout: 300_000 }, async (t) => {
    const folder = mkdtempSync(join(tmpdir(), `uma-${game}-`))
    try {
      apply(game, folder)
      const file = join(folder, 'package.json'), pkg = JSON.parse(readFileSync(file, 'utf8'))
      writeFileSync(file, JSON.stringify({ ...pkg, pnpm: { ...pkg.pnpm, overrides } }))
      // A battle plugged in the way the contracts say, its rules loaded as the game opens, and played.
      mkdirSync(join(folder, 'apps/web/src/battle'))
      writeFileSync(join(folder, 'apps/web/src/battle/extension.tsx'), extension(GAMES[game].scope))
      writeFileSync(join(folder, 'apps/web/src/battle/Yard.tsx'), screen(GAMES[game].scope))
      const script = join(folder, 'apps/web/scripts/check-play.mjs')
      writeFileSync(script, withFight(readFileSync(script, 'utf8')))
      await run(folder, 'git', ['init', '-q'])
      await run(folder, 'pnpm', ['install', '--no-frozen-lockfile', '--prefer-offline'])
      assert.match(await run(folder, 'pnpm', ['lint']), /Words: \d+ read, 0 a player/)
      // Both to their end, so a failure is told whole and nothing is still writing when the folder goes.
      const [tests, built] = (await Promise.allSettled([run(folder, 'pnpm', ['test']), run(folder, 'pnpm', ['build'])])).map((r) => { if (r.status === 'rejected') throw r.reason; return r.value })
      assert.match(tests, /# fail 0|ℹ fail 0/)
      assert.match(built, /Initial JS|gzip/i)
      // It was played in a real browser, from the title to the day and the menu, and nothing was wrong with a screen.
      assert.match(built, /Feel: 1\d screens at every size, 0 faults/)
      // And as a person plays it: each promise of the first ten minutes in time, a fight that can be lost, and a save that survives.
      assert.match(built, /by minute  2 +minute [01][\d.]* [\s\S]*by minute  5 +minute [234][\d.]* [\s\S]*by minute  8 +minute [\d.]+ [\s\S]*by minute 20 +minute [\d.]+ /)
      // Thirteen, and Life's messages and her road the morning after the evening (docs/ux.md, "The playthrough").
      assert.match(built, /Play: 15 screens, \d+ words, [\d.]+ minutes for a person, 0 faults/)
      // The atlas grades that same run: everything the skeleton has can be played, and there's one woman of two hundred in it.
      const data = load(), played = publicRun(JSON.parse(readFileSync(join(folder, 'node_modules/.cache/record/run.json'), 'utf8')), { packs: 'invented', tests: {}, counts: {} })
      for (const id of ['messages', 'road']) assert.ok(played.routes.some((r) => r.id === id), `${id} was looked at`)
      const grades = Object.fromEntries(data.routes.map((route) => [route.id, grade(data, route, { run: played })]))
      for (const id of ['title', 'new-game', 'menu', 'settings', 'journal', 'light', 'scene', 'her', 'album', 'day', 'calendar', 'evening', 'fight']) assert.equal(grades[id].grade, 3, `${id}: ${grades[id].next}`)
      assert.deepEqual([grades.album.next, grades.fight.next], ['1 of 200 heroines', '1 of 90 foes'])
      assert.equal(grades.hub.grade, 0)
      // With an opening as long as a real one, which has a fight in it, every promise is still kept in time. The Farm's only: in
      // Cyberpunk's short lines the same words take twice the presses, and its own opening has fewer of them.
      if (game === 'farm') {
        const long = await run(folder, 'pnpm', ['--filter', 'web', 'play', '--minutes', '--packs', await inventedPacks(game, join(folder, 'node_modules/.cache/invented'))])
        assert.match(long, /Pack: verified [a-f0-9]{64}/)
        assert.match(long, /by minute  5 +minute [2-4][\d.]* [\s\S]*by minute  8 +minute [5-7][\d.]* [\s\S]*, 0 faults/)
        for (const line of long.split('\n')) if (/by minute|Play:/.test(line)) t.diagnostic(line.trim())
      }
      t.diagnostic(/Initial JS[^\n]*/i.exec(built)?.[0] ?? built.slice(-300))
      // The battle's rules and Life's are out of the first load, and on the phone after it.
      const assets = join(folder, 'apps/web/dist/assets'), page = readFileSync(join(folder, 'apps/web/dist/index.html'), 'utf8'), kept = readFileSync(join(folder, 'apps/web/dist/sw.js'), 'utf8')
      for (const rule of ['rpg/fought', 'life/quiet-day']) {
        const where = readdirSync(assets).filter((name) => name.endsWith('.js') && readFileSync(join(assets, name), 'utf8').includes(rule))
        assert.ok(where.length > 0, rule)
        for (const name of where) { assert.ok(!page.includes(name), `${rule} is in the first load, in ${name}`); assert.ok(kept.includes(name), `${name} isn't kept for a day with no signal`) }
      }
      const dist = readdirSync(join(folder, 'apps/web/dist'))
      for (const name of ['index.html', 'sw.js', 'manifest.webmanifest', 'icons']) assert.ok(dist.includes(name), name)
      assert.equal(JSON.parse(readFileSync(join(folder, 'apps/web/dist/manifest.webmanifest'), 'utf8')).name, GAMES[game].title)
      assert.equal(await run(folder, 'git', ['status', '--short', '--ignored', '--', 'apps/web/dist']), '!! apps/web/dist/\n')
    } finally { rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) }
  })
}
