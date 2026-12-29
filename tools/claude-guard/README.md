# Claude read guard

Two rules for every Claude Code session in the Uma workspace, written in each folder's CLAUDE.md and enforced here:

1. **Read only the seven Uma folders:** uma-farm, uma-quest, uma-cyberpunk, uma-platform, uma-canon, uma-story,
   uma-art-authoring. Nothing else in the workspace, nothing else on the computer.
2. **Never read commit history:** no `git log`, `git show`, `git blame`, `git reflog`, old file versions, `.git/`,
   or GitHub commit lists.

| File | What it is |
|---|---|
| `guard.mjs` | The PreToolUse hook. It reads the tool call on stdin and answers `deny` with a reason, or nothing |
| `settings.json` | What each folder's `.claude/settings.json` gets: the hook, `includeGitInstructions: false`, and `permissions.deny` rules for the history commands as a second line |
| `rules.md` | The "Where a session may read" section of each CLAUDE.md |
| `install.mjs` | Copies the guard into every Uma folder beside this checkout, merges the settings, places the rules |

```sh
node tools/claude-guard/install.mjs           # install or update, in all seven folders
node tools/claude-guard/install.mjs --check   # report what's missing or out of date
node --test tools/claude-guard/*.test.mjs     # the tests (also in pnpm test)
```

Change the guard here, run the tests, then run the install and land each git repo's copy through its own pull request.
uma-canon and uma-story are not git and their syncs don't carry `.claude/`, so on a new computer run the install after
the first pull. uma-canon's `CLAUDE.md` stays on each computer, and the install keeps its rules section current.
uma-story's `CLAUDE.md` travels in the story sync and Uma Story Canon keeps it: the install writes one only when it's
missing, and otherwise just reports a rules section that differs, because a code session never pushes the story.

## What it checks

- **Paths:** the file tools' paths, Grep and Glob roots and patterns, and the paths a shell command names (absolute,
  `~`, `$HOME`, `$env:USERPROFILE`, git-bash `/c/...`, and `..` resolved against the command's `cd`). A variable the
  command sets itself (`for r in uma-farm uma-quest`, `foreach ($r in ...)`, `W=...`) is judged once per value; one
  whose value isn't written in the command is judged as it stands, so `ls ../$r` alone is refused. Allowed besides
  the seven folders: Claude Code's own session files (temp `claude/`, plans, skills, this workspace's projects), a git
  worktree of an Uma repo wherever it sits, and program folders such as `C:/Program Files`.
- **Closed even inside the seven:** `.git/`, Ranker folders and owner-private folders (as their AGENTS.md says).
- **History:** git's history commands and old revisions, `gh` commit queries, history viewers, the same run from
  `bash -c`, `-Command`, `node -e` or `python -c`, and GitHub history pages on the web.
- **The workspace** is the folder that holds the Uma folder the guard sits in, so nothing about one computer is
  written down. `UMA_WORKSPACE` overrides it.

The hook command starts the guard through `node -e`, so it reads the same in bash and in PowerShell (Claude Code uses
PowerShell on Windows when Git Bash isn't installed).

It sees Claude's tool calls only. A program that a documented command runs (a build, a sync, `pnpm uma:import`)
reads what it reads. If the guard itself fails, it reports the error and lets the call through, so a broken guard never
stops work; the tests are what keep it right.
