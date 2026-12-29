// Installing the guard keeps each folder's own settings and notes, and puts the rules in exactly once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { install, mergeSettings, placeRules } from './install.mjs'

const template = JSON.parse(readFileSync(new URL('./settings.json', import.meta.url), 'utf8'))
const rules = readFileSync(new URL('./rules.md', import.meta.url), 'utf8')

test('settings: the hook and the denies go in, nothing of the folder\'s own goes away, and twice is once', () => {
  const own = {
    autoMemoryEnabled: false,
    includeGitInstructions: true,
    permissions: { deny: ['Read(~/.claude/projects/**)', 'Bash(git log *)'], allow: ['Bash(pnpm test)'] },
    hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node other.mjs' }] }] },
  }
  const merged = mergeSettings(own, template)
  assert.equal(merged.autoMemoryEnabled, false)
  assert.equal(merged.includeGitInstructions, true, "the folder's own choice stands")
  assert.deepEqual(merged.permissions.allow, ['Bash(pnpm test)'])
  assert.equal(merged.permissions.deny[0], 'Read(~/.claude/projects/**)')
  assert.equal(merged.permissions.deny.filter((r) => r === 'Bash(git log *)').length, 1)
  for (const rule of template.permissions.deny) assert.ok(merged.permissions.deny.includes(rule), rule)
  assert.equal(merged.hooks.PreToolUse.length, 2)
  assert.match(merged.hooks.PreToolUse[0].hooks[0].command, /guard\.mjs/)
  assert.deepEqual(mergeSettings(merged, template), merged)
  assert.equal(mergeSettings({}, template).includeGitInstructions, false)
})

test('notes: the rules section is replaced where it stands, or added at the end, with the line endings kept', () => {
  const heading = '## Where a session may read'
  const before = '# Notes\r\n\r\nIntro.\r\n\r\n## Where a session may read\r\n\r\n- old rule\r\n\r\n## Story canon\r\n\r\n- canon\r\n'
  const placed = placeRules(before, rules)
  assert.ok(!placed.replace(/\r\n/g, '').includes('\n'), 'still CRLF')
  assert.ok(!placed.includes('old rule'))
  assert.ok(placed.indexOf(heading) < placed.indexOf('## Story canon'), 'in the same place')
  assert.equal(placed.split(heading).length, 2, 'once')
  assert.ok(placed.endsWith('- canon\r\n'))
  assert.equal(placeRules(placed, rules), placed, 'twice is once')
  const added = placeRules('# Notes\n\nIntro.\n\n\n', rules)
  assert.ok(added.startsWith('# Notes\n\nIntro.\n\n## Where a session may read\n'))
  assert.ok(added.endsWith('.\n'))
  assert.equal(placeRules(added, rules), added)
})

test("install: uma-story's CLAUDE.md travels in the story sync, so an existing one is reported and never written", () => {
  const workspace = mkdtempSync(join(tmpdir(), 'guard-install-'))
  try {
    const stale = '# Story notes\n\n## Where a session may read\n\n- an older rule\n'
    for (const name of ['uma-story', 'uma-canon']) {
      mkdirSync(join(workspace, name), { recursive: true })
      writeFileSync(join(workspace, name, 'CLAUDE.md'), stale)
    }
    const lines = []
    const source = dirname(fileURLToPath(import.meta.url))
    install({ workspace, source, check: false, log: (l) => lines.push(l) })
    assert.equal(readFileSync(join(workspace, 'uma-story', 'CLAUDE.md'), 'utf8'), stale, 'the story home is left as it is')
    assert.ok(lines.some((l) => l.startsWith('left for Uma Story Canon: uma-story/CLAUDE.md')))
    assert.ok(!readFileSync(join(workspace, 'uma-canon', 'CLAUDE.md'), 'utf8').includes('an older rule'), 'the canon folder, not synced, is updated')
    assert.match(readFileSync(join(workspace, 'uma-story', '.claude', 'hooks', 'guard.mjs'), 'utf8'), /UMA_FOLDERS/, 'the guard itself goes in')
    const again = []
    assert.equal(install({ workspace, source, check: true, log: (l) => again.push(l) }), 0, 'nothing left for a code session to do')
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
})
