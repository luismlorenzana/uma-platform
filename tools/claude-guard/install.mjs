#!/usr/bin/env node
// Put the read guard in every Uma folder beside this checkout:
//   - .claude/hooks/guard.mjs, a copy of ./guard.mjs;
//   - .claude/settings.json, merged with ./settings.json (the hook, the history denies), keeping everything else;
//   - the "Where a session may read" section of CLAUDE.md, replaced in place with ./rules.md, or added. The two folders
//     outside git (uma-canon, uma-story) get a whole CLAUDE.md when they have none. uma-story's CLAUDE.md travels in the
//     story sync and Uma Story Canon keeps it, so once it exists the install only reports a rules section that differs:
//     a local edit there would be an unpushed change in the story home, and the next pull would refuse it.
//
//   node tools/claude-guard/install.mjs          write what's missing or out of date
//   node tools/claude-guard/install.mjs --check  only report it (exit code 1 when anything is)
//
// In a git repo the changes land like any other: on a branch, through a pull request.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { UMA_FOLDERS, workspaceOf } from './guard.mjs'

const RULES_HEADING = '## Where a session may read'

// For the two folders outside git, the top of a CLAUDE.md written from nothing. No canon or story text: paths only.
const OUTSIDE_GIT = {
  'uma-canon': `# uma-canon — working notes for Claude

The shared creative canon of the three Uma games; \`README.md\` says what's here and how it's kept. Not a git repo: its
one cloud copy is \`gs://uma-platform-content/canon/\`. From uma-platform, \`node tools/canon-viewer/sync.mjs pull\`
brings it in before work and \`push\` sends a change after. Read it in the canon viewer (\`node
tools/canon-viewer/serve.mjs\`, then http://127.0.0.1:4328) or, signed in anywhere, at https://uma-platform.web.app/canon.
Every session also follows uma-platform's \`AGENTS.md\` and \`CLAUDE.md\`.
`,
  'uma-story': `# uma-story — working notes for Claude

The story home: the three books, the golden default stories and the owner's verdicts; \`README.md\` says where each
lives. Not a git repo, and never copied into one: its one cloud copy is \`gs://uma-platform-content/uma-story/\`. From
uma-platform, \`node tools/story-viewer/sync.mjs pull\` brings it in before work and \`push\` sends a change after. Read
it in the story viewer (\`node tools/story-viewer/serve.mjs\`, then http://127.0.0.1:4329) or, signed in anywhere, at
https://uma-platform.web.app/story. \`books/ranker-handoff/\` stays closed. Every session also follows uma-platform's
\`AGENTS.md\` and \`CLAUDE.md\`.
`,
}

// Folders whose CLAUDE.md travels in a sync that code sessions never push: written only when missing.
export const SYNCED_NOTES = new Set(['uma-story'])

const usesGuard = (entry) => entry?.hooks?.some((h) => String(h.command || '').includes('guard.mjs'))

/** The folder's settings with the template's hook and denies in: every other key, deny and hook stays. */
export function mergeSettings(current, template) {
  const next = structuredClone(current || {})
  if (next.includeGitInstructions === undefined) next.includeGitInstructions = template.includeGitInstructions
  next.permissions ??= {}
  next.permissions.deny = [...new Set([...(next.permissions.deny || []), ...template.permissions.deny])]
  next.hooks ??= {}
  next.hooks.PreToolUse = [...template.hooks.PreToolUse, ...(next.hooks.PreToolUse || []).filter((e) => !usesGuard(e))]
  return next
}

/** CLAUDE.md with the rules section replaced where it stands, or added at the end. Line endings are kept. */
export function placeRules(text, rules) {
  const crlf = text.includes('\r\n')
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const section = rules.replace(/\r\n/g, '\n').trimEnd().split('\n')
  const start = lines.findIndex((l) => l.trim() === RULES_HEADING)
  let out
  if (start === -1) {
    while (lines.length && lines.at(-1).trim() === '') lines.pop()
    out = [...lines, '', ...section, '']
  } else {
    let end = lines.findIndex((l, i) => i > start && /^#{1,2} /.test(l))
    if (end === -1) end = lines.length
    const after = lines.slice(end)
    out = [...lines.slice(0, start), ...section, ...(after.length ? ['', ...after] : [''])]
  }
  const joined = out.join('\n')
  return crlf ? joined.replace(/\n/g, '\r\n') : joined
}

const same = (a, b) => a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n')

export function install({ workspace, source, check, log }) {
  const guard = readFileSync(join(source, 'guard.mjs'), 'utf8')
  const template = JSON.parse(readFileSync(join(source, 'settings.json'), 'utf8'))
  const rules = readFileSync(join(source, 'rules.md'), 'utf8')
  let pending = 0
  const write = (file, text, what) => {
    pending++
    log(`${check ? 'out of date' : 'wrote'}: ${what}`)
    if (!check) {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, text)
    }
  }
  for (const name of UMA_FOLDERS) {
    const dir = join(workspace, name)
    if (!existsSync(dir)) { log(`not here: ${name}`); continue }

    const hook = join(dir, '.claude', 'hooks', 'guard.mjs')
    if (!existsSync(hook) || !same(readFileSync(hook, 'utf8'), guard)) write(hook, guard, `${name}/.claude/hooks/guard.mjs`)

    const settingsFile = join(dir, '.claude', 'settings.json')
    const current = existsSync(settingsFile) ? JSON.parse(readFileSync(settingsFile, 'utf8')) : {}
    const merged = mergeSettings(current, template)
    if (JSON.stringify(merged) !== JSON.stringify(current)) write(settingsFile, `${JSON.stringify(merged, null, 2)}\n`, `${name}/.claude/settings.json`)

    const notesFile = join(dir, 'CLAUDE.md')
    const notes = existsSync(notesFile) ? readFileSync(notesFile, 'utf8') : OUTSIDE_GIT[name]
    if (notes !== undefined) {
      const placed = placeRules(notes, rules)
      if (!existsSync(notesFile)) write(notesFile, placed, `${name}/CLAUDE.md`)
      else if (same(placed, notes)) { /* current */ }
      else if (SYNCED_NOTES.has(name)) log(`left for Uma Story Canon: ${name}/CLAUDE.md's rules section differs; it travels in the sync`)
      else write(notesFile, placed, `${name}/CLAUDE.md`)
    } else {
      log(`no CLAUDE.md: ${name} (add one with the rules section)`)
      pending++
    }
  }
  log(pending ? `${pending} to ${check ? 'update' : 'review'}` : 'every Uma folder has the guard and the rules')
  return pending
}

const self = fileURLToPath(import.meta.url)
if (process.argv[1] && join(process.argv[1]).toLowerCase() === self.toLowerCase()) {
  const check = process.argv.includes('--check')
  const pending = install({
    workspace: process.env.UMA_WORKSPACE || workspaceOf(join(dirname(self), 'guard.mjs')),
    source: dirname(self),
    check,
    log: (line) => console.log(line),
  })
  if (check && pending) process.exitCode = 1
}
