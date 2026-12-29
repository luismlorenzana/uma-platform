import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { checkPackFiles, packOutput } from '../src/output.ts'

const platform = fileURLToPath(new URL('../../../', import.meta.url))
let work: string, game: string
beforeEach(() => {
  work = realpathSync(mkdtempSync(join(tmpdir(), 'pack-output-')))
  game = join(work, 'game')
  mkdirSync(game)
  expect(spawnSync('git', ['init', '-q'], { cwd: game }).status).toBe(0)
  writeFileSync(join(game, '.gitignore'), '/content/\n')
})
afterEach(() => rmSync(work, { recursive: true, force: true }))

it('refuses an unignored --out in Platform before loading private sources', () => {
  const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url))
  const result = spawnSync(process.execPath, [cli, 'build', 'farm', '--out', 'packages/pack-output-example'], {
    cwd: platform, encoding: 'utf8', env: { ...process.env, UMA_STORY: join(work, 'absent') },
  })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Pack output inside a Git working tree must be ignored')
})

it('allows an ignored game pack folder, the tools content folder, and an output outside Git', () => {
  const ignored = join(game, 'content/packs')
  const outside = join(work, 'exports')
  expect(packOutput(ignored)).toBe(ignored)
  expect(packOutput(join(platform, 'tools/packs/content/packs'))).toBe(join(realpathSync(platform), 'tools/packs/content/packs'))
  expect(packOutput(outside)).toBe(outside)
  expect(() => checkPackFiles(ignored, ['files/example.json', 'stand-in.json'])).not.toThrow()
})

it.skipIf(process.platform === 'win32')('checks the real destination of an alias and refuses a nested symlink', () => {
  const ignored = join(game, 'content/packs'), unignored = join(game, 'exposed')
  mkdirSync(ignored, { recursive: true })
  mkdirSync(unignored)
  symlinkSync(unignored, join(work, 'alias'))
  expect(() => packOutput(join(work, 'alias/new'))).toThrow('must be ignored')
  symlinkSync(unignored, join(ignored, 'files'))
  expect(() => checkPackFiles(ignored, ['files/example.json'])).toThrow('must be ignored')
})
