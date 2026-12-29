// The read guard's two rules, on a made-up Windows machine and a made-up Linux one: read only the seven Uma folders,
// never read commit history.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { makeGuard, UMA_FOLDERS, words, workspaceOf } from './guard.mjs'

const WS = 'C:/work/ws'
const windows = makeGuard({
  platform: 'win32',
  workspace: 'C:\\work\\ws',
  home: 'C:\\home\\me',
  tmp: 'C:\\home\\me\\AppData\\Local\\Temp',
  env: { LOCALAPPDATA: 'C:\\home\\me\\AppData\\Local', APPDATA: 'C:\\home\\me\\AppData\\Roaming', ProgramFiles: 'C:\\Program Files' },
  exists: (p) => /^c:\/?$/i.test(p),
})
const farm = `${WS}/uma-farm`
const read = (file_path, cwd = farm) => windows({ tool_name: 'Read', tool_input: { file_path }, cwd })
const bash = (command, cwd = farm) => windows({ tool_name: 'Bash', tool_input: { command }, cwd })
const ps = (command, cwd = farm) => windows({ tool_name: 'PowerShell', tool_input: { command }, cwd })
const ok = (why, label) => assert.equal(why, null, label)
const no = (why, label) => assert.ok(typeof why === 'string' && why.length > 0, `${label} should be refused`)

test('the seven Uma folders are open, and nothing else in the workspace', () => {
  no(read(`${WS}/uma-story-authoring/README.md`), 'the retired checkout')
  for (const name of UMA_FOLDERS) ok(read(`${WS}/${name}/README.md`), name)
  ok(read('C:\\work\\ws\\uma-story\\books\\farm\\BOOK.json'), 'backslashes')
  ok(read('c:/WORK/ws/UMA-FARM/readme.md'), 'any letter case')
  no(read(`${WS}/uma-rpg/README.md`), 'a dormant repo')
  no(read(`${WS}/uma-farm/../uma-racer/x.md`), 'climbing out with ..')
  no(read(`${WS}/notes.txt`), 'the workspace folder itself')
  no(read(`${WS}/uma-farm-old/x.md`), 'a look-alike name')
})

test('the rest of the computer is closed, Claude Code session files stay open', () => {
  no(read('C:/home/me/Desktop/a.txt'), 'the Desktop')
  no(read('D:/backup/a.txt'), 'another drive')
  no(read('\\\\server\\share\\a.txt'), 'a network share')
  ok(read('C:/home/me/AppData/Local/Temp/claude/s/1/scratchpad/a.txt'), 'the scratchpad')
  ok(read('C:/home/me/.claude/plans/plan.md'), 'plans')
  ok(read('C:/home/me/.claude/projects/C--work-ws-uma-canon/abc/tool-results/x.txt'), "this project's tool results")
  ok(read('C:/home/me/.claude/projects/C--work-ws-uma-platform--claude-worktrees-feat/x.jsonl'), "a worktree's project")
  no(read('C:/home/me/.claude/projects/C--work-other/x.jsonl'), "another project's transcripts")
  no(read('C:/home/me/.claude/history.jsonl'), 'prompt history')
  ok(read('C:/home/me/AppData/Local/Claude-Data/x/skills-plugin/1/skills/pdf/SKILL.md'), 'a skill')
  no(read('C:/home/me/AppData/Local/Claude-Data/x/sessions/other.json'), 'other app data')
})

test('.git, Ranker and owner-private folders stay closed inside the seven too', () => {
  no(read(`${farm}/.git/logs/HEAD`), '.git')
  no(read(`${WS}/uma-story/books/ranker-handoff/a.md`), 'the Ranker hand-off')
  ok(read(`${WS}/uma-art-authoring/src/ranker-albums.ts`), 'a file that only mentions ranker')
  no(read(`${WS}/uma-art-authoring/owner-private/a.png`), 'owner-private')
  no(read(`${WS}/uma-art-authoring/art/a.private.json`), 'a .private. file')
  ok(read(`${WS}/uma-art-authoring/docs/private-art-variants.md`), 'the private-art workflow doc')
})

test('searches start inside the seven folders', () => {
  const grep = (tool_input) => windows({ tool_name: 'Grep', tool_input: { pattern: 'x', ...tool_input }, cwd: farm })
  const glob = (tool_input) => windows({ tool_name: 'Glob', tool_input, cwd: farm })
  ok(grep({}), 'the current repo')
  ok(grep({ path: `${WS}/uma-quest`, glob: '*.{ts,tsx}' }), 'another Uma repo')
  no(grep({ path: WS }), 'the whole workspace')
  no(grep({ glob: '**/.git/**' }), 'into .git')
  ok(glob({ pattern: '../uma-quest/**/*.md' }), 'a sibling Uma repo')
  no(glob({ pattern: `${WS}/*/CLAUDE.md` }), 'every folder in the workspace')
  no(glob({ pattern: '../../**/*.md' }), 'above the workspace')
})

test('commit history is closed: git, gh, viewers, code', () => {
  for (const c of [
    'git log -1', 'git --no-pager log --oneline', 'git -C ../uma-quest log', 'git show HEAD:README.md', 'git blame a.ts',
    'git reflog', 'git rev-list --count HEAD', 'git cat-file -p HEAD', 'git.exe log', '"C:/Program Files/Git/cmd/git.exe" log',
    'git diff HEAD~3', 'git diff abc1234..def5678', 'git checkout main -- docs/a.md', 'git restore --source=HEAD~1 a.md',
    'git grep foo HEAD~2', 'gh api repos/o/r/commits', 'gh pr view 5 --json commits,title', 'gh search commits fix',
    'tig', 'bash -c "git log -5"', "node -e \"require('child_process').execSync('git log -1')\"",
    "python -c \"import subprocess; subprocess.run(['git', 'show', 'HEAD'])\"", 'X=1 git shortlog -sn', 'git log | head',
    'curl -s https://api.github.com/repos/o/r/commits',
  ]) no(bash(c), c)
  for (const c of [
    'git status --short', 'git diff', 'git diff --cached --stat', 'git diff main...HEAD', 'git show-ref --heads',
    'git checkout -- a.md', 'git checkout -b feat/x origin/main', 'git switch main', 'git grep -n "^export" -- src',
    'git rev-parse --abbrev-ref HEAD', 'git commit -m "Refuse git log in the guard"', 'gh pr view 5 --json title,body',
    'gh pr checks 214', 'gh pr diff 5', 'gh pr merge 5 --squash --delete-branch', 'git push -u origin feat/x',
    "cat > notes.md <<'EOF'\nnever run git log or git show\nEOF",
  ]) ok(bash(c), c)
  no(ps('git log -1'), 'PowerShell')
  ok(ps('git status; Get-ChildItem docs'), 'PowerShell, current work')
})

test('shell paths: absolute, home, git-bash drives, cd and ../', () => {
  no(bash('ls C:/work/ws'), 'listing the workspace')
  no(bash('cd C:/work/ws && ls'), 'cd into the workspace')
  no(bash('cd .. && ls'), 'cd up out of the repo')
  ok(bash('cd C:/work/ws/uma-platform && cat ../uma-story/README.md'), '../ resolved after cd')
  no(bash('cd C:/work/ws/uma-platform/docs/a && cat ../../../../x.md'), 'climbing out after cd')
  ok(bash('node scripts/a.mjs C:/work/ws/uma-farm C:/work/ws/uma-quest'), 'two Uma paths in a row')
  no(bash('ls C:/work/ws/uma-farm/..'), 'a trailing ..')
  no(bash('cat ~/Desktop/a.txt'), '~')
  no(bash('cat $HOME/.ssh/config'), '$HOME')
  no(bash('ls /c/work/ws/uma-rpg'), 'a git-bash drive path')
  ok(bash('cat /tmp/claude/s/1/out.txt'), 'git-bash /tmp is the temp folder')
  ok(bash('"C:/Program Files/Git/bin/bash.exe" -c "echo hi" > /dev/null'), 'a program and /dev/null')
  ok(bash("grep -rnE '/api/|/a/' src"), 'slashes in a pattern')
  ok(bash("node -e \"console.log(require('../uma-platform/package.json').name)\""), 'a sibling in code')
  no(bash("node -e \"require('fs').readFileSync('C:/home/me/Documents/a.txt')\""), 'a home path in code')
  no(bash("python - <<'EOF'\nopen('D:/data/a.csv').read()\nEOF"), 'a path in a heredoc')
  no(bash('cat books/ranker-handoff/a.md', `${WS}/uma-story`), 'a Ranker folder by a relative path')
  no(bash('ls .git/logs'), '.git by a relative path')
  no(ps('Get-Content $env:USERPROFILE\\Desktop\\a.txt'), 'PowerShell $env:USERPROFILE')
  no(ps('Get-ChildItem -Path C:\\work\\ws -Directory'), 'PowerShell listing the workspace')
  no(ps('Set-Location -Path C:\\home\\me; ls'), 'PowerShell Set-Location')
})

test('only path-shaped pieces of a word meet the folder rules', () => {
  ok(bash("sed -i \"s#from './ranker-album-data.js'#from './ranker-album-data.js'\\nimport x from './franchise-tiers.js'#\" src/a.test.ts"), 'a sed script naming a ranker- file')
  ok(bash("node -e \"import('./src/ranker-albums.js').then(m => m.run())\""), 'code naming a ranker- file')
  no(bash("sed -n 1p 'books/ranker-handoff/a.md'", `${WS}/uma-story`), 'a quoted Ranker folder')
  no(bash('cat "a b/.git/config"'), '.git inside a quoted path')
  ok(bash("sed -i 's#/\\\\/\\\\/|^\\\\s\\\\*\\\\*|#x#' a.mjs"), "a regex's escapes are not a network share")
  no(bash('type \\\\nas\\share\\a.txt'), 'a network share')
})

test('variables the command sets itself are judged per value', () => {
  ok(bash('for r in uma-farm uma-quest uma-cyberpunk; do (cd ../$r && git status --short); done'), 'a loop over Uma repos')
  ok(bash('for pr in "uma-farm 270" "uma-quest 76"; do set -- $pr; gh pr checks $2 --repo o/$1; done'), 'a loop over quoted pairs')
  no(bash('for r in uma-farm uma-rpg; do ls ../$r; done'), 'a loop that reaches a dormant repo')
  no(bash('for r in $(ls ..); do cat ../$r/README.md; done'), 'a loop over values not written in the command')
  no(bash('for r in uma-farm; do ls ../$r/..; done'), 'a loop value that climbs out')
  ok(bash('W=C:/work/ws/uma-quest; cat $W/README.md'), 'an assignment to an Uma folder')
  no(bash('W=C:/work/ws; ls $W'), 'an assignment to the workspace, used')
  no(bash('D=C:/home/me/Desktop; cat "${D}/a.txt"'), 'an assignment outside, used in braces')
  no(bash('ls ../$r'), 'a variable the command never sets')
  ok(ps("foreach ($r in 'uma-farm','uma-quest') { Get-ChildItem ..\\$r }"), 'a PowerShell foreach over Uma repos')
  no(ps("foreach ($r in @('uma-farm','uma-racer')) { Get-ChildItem ..\\$r }"), 'a PowerShell foreach that reaches a dormant repo')
  ok(ps("$w = 'C:\\work\\ws\\uma-farm'; Get-Content $w\\README.md"), 'a PowerShell assignment to an Uma folder')
  no(ps("$w = 'C:\\home\\me\\Documents'; Get-ChildItem $w"), 'a PowerShell assignment outside, used')
})

test('the web: GitHub history pages and local files', () => {
  const fetch = (url) => windows({ tool_name: 'WebFetch', tool_input: { url, prompt: 'x' } })
  const go = (url) => windows({ tool_name: 'mcp__Claude_Browser__navigate', tool_input: { url } })
  no(fetch('https://github.com/o/r/commits/main'), 'a commit list')
  no(fetch('https://github.com/o/r/pull/3/commits'), "a pull request's commits")
  no(fetch('https://github.com/o/r/blob/abc1234/README.md'), 'a file at an old commit')
  no(fetch('https://github.com/o/r/blame/main/a.ts'), 'blame')
  ok(fetch('https://github.com/o/r/pull/3'), 'a pull request')
  ok(fetch('https://github.com/o/r/blob/main/README.md'), 'a file on main')
  no(go('file:///C:/home/me/Desktop/a.html'), 'a local file outside')
  ok(go(`file:///${WS}/uma-platform/site/roadmap.html`), 'a local Uma page')
  no(windows({ tool_name: 'mcp__x__publish_files', tool_input: { files: [{ as: 'a.png', path: 'C:/home/me/Pictures/a.png' }] } }), 'publishing a file from outside')
})

test('Linux: the same rules with posix paths', () => {
  const linux = makeGuard({
    platform: 'linux', workspace: '/w/ws', home: '/home/me', tmp: '/tmp', env: {},
    exists: (p) => ['/home', '/w', '/tmp', '/usr', '/etc'].includes(p),
  })
  const run = (command) => linux({ tool_name: 'Bash', tool_input: { command }, cwd: '/w/ws/uma-farm' })
  ok(linux({ tool_name: 'Read', tool_input: { file_path: '/w/ws/uma-canon/pages/voice.md' } }), 'an Uma folder')
  no(linux({ tool_name: 'Read', tool_input: { file_path: '/home/me/.ssh/id_ed25519' } }), 'the home folder')
  no(run('cat /etc/hosts'), '/etc')
  ok(run('/usr/bin/env node scripts/a.mjs'), '/usr')
  ok(run("grep -rn '/api/' src"), 'a pattern that looks like a path')
  ok(run('cat /tmp/claude/x.txt'), 'the session temp folder')
  no(run('git log'), 'history')
})

test('words keep quoted paths whole and separators apart', () => {
  assert.deepEqual(words('cd "C:/Program Files" && git log|head'), ['cd', 'C:/Program Files', { sep: '&' }, { sep: '&' }, 'git', 'log', { sep: '|' }, 'head'])
})

test('the workspace is the parent of the Uma folder the guard sits in, worktrees included', () => {
  assert.equal(workspaceOf('C:\\work\\ws\\uma-farm\\.claude\\hooks\\guard.mjs'), 'C:/work/ws')
  assert.equal(workspaceOf('/w/ws/uma-platform/tools/claude-guard/guard.mjs'), '/w/ws')
  assert.equal(workspaceOf('/w/ws/uma-platform/.claude/worktrees/feat-x/.claude/hooks/guard.mjs'), '/w/ws')
})

test('a git worktree of an Uma repo counts as that repo, wherever it sits', () => {
  const root = mkdtempSync(join(tmpdir(), 'uma-guard-'))
  try {
    const ws = join(root, 'ws')
    mkdirSync(join(ws, 'uma-farm', '.git', 'worktrees', 'wt'), { recursive: true })
    mkdirSync(join(root, 'elsewhere', 'wt', 'src'), { recursive: true })
    mkdirSync(join(root, 'other', 'src'), { recursive: true })
    writeFileSync(join(root, 'elsewhere', 'wt', '.git'), `gitdir: ${join(ws, 'uma-farm', '.git', 'worktrees', 'wt')}\n`)
    writeFileSync(join(root, 'other', '.git'), `gitdir: ${join(root, 'stranger', '.git', 'worktrees', 'x')}\n`)
    const guard = makeGuard({ platform: process.platform, workspace: ws, home: join(root, 'home'), tmp: join(root, 'tmp'), env: {} })
    const readIn = (file_path) => guard({ tool_name: 'Read', tool_input: { file_path } })
    ok(readIn(join(root, 'elsewhere', 'wt', 'src', 'a.ts')), "an Uma repo's worktree")
    no(readIn(join(root, 'other', 'src', 'a.ts')), "another repo's worktree")
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('as a hook: a refusal is a deny decision, anything else prints nothing', () => {
  const script = fileURLToPath(new URL('./guard.mjs', import.meta.url))
  const hook = (input) => spawnSync(process.execPath, [script], {
    input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, UMA_WORKSPACE: '/w/ws' },
  })
  const denied = hook({ tool_name: 'Bash', tool_input: { command: 'git log -3' }, cwd: '/w/ws/uma-farm' })
  assert.equal(denied.status, 0)
  const out = JSON.parse(denied.stdout).hookSpecificOutput
  assert.equal(out.permissionDecision, 'deny')
  assert.match(out.permissionDecisionReason, /git log reads commit history/)
  const allowed = hook({ tool_name: 'Bash', tool_input: { command: 'git status' }, cwd: '/w/ws/uma-farm' })
  assert.equal(allowed.status, 0)
  assert.equal(allowed.stdout, '')
})

test("settings.json's hook command runs the guard in bash and in PowerShell", () => {
  const settings = JSON.parse(readFileSync(new URL('./settings.json', import.meta.url), 'utf8'))
  const command = settings.hooks.PreToolUse[0].hooks[0].command
  const project = mkdtempSync(join(tmpdir(), 'uma-guard-project-'))
  try {
    mkdirSync(join(project, '.claude', 'hooks'), { recursive: true })
    writeFileSync(join(project, '.claude', 'hooks', 'guard.mjs'), readFileSync(new URL('./guard.mjs', import.meta.url)))
    const env = { ...process.env, CLAUDE_PROJECT_DIR: project, UMA_WORKSPACE: '/w/ws' }
    const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git log -1' }, cwd: '/w/ws/uma-farm' })
    const shells = [['bash', ['-c', command]]]
    if (process.platform === 'win32') shells.push(['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command]])
    for (const [shell, args] of shells) {
      const run = spawnSync(shell, args, { input, encoding: 'utf8', env })
      if (run.error?.code === 'ENOENT') continue
      assert.equal(run.status, 0, `${shell}: ${run.stderr}`)
      assert.equal(JSON.parse(run.stdout).hookSpecificOutput.permissionDecision, 'deny', shell)
    }
  } finally {
    rmSync(project, { recursive: true, force: true })
  }
})
