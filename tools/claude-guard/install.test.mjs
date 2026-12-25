// Installing the guard keeps each folder's own settings and notes, and puts the rules in exactly once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mergeSettings, placeRules } from './install.mjs'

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
