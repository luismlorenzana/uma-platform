# The game skeleton

The shape all three new games start from, so whoever knows one knows all three.

```bash
node templates/game/apply.mjs farm ../uma-farm      # or quest, or cyberpunk
```

In an empty folder that's a whole repo whose checks pass, with a title screen that says *Uma Farm*. In a repo that has started, it
adds what's missing and never writes over a file. It lists the files that differ, for whoever runs it to decide, and it leaves
`packages/rules` and `docs` alone when they're there.

## The shape

| Folder | What | From |
|---|---|---|
| `apps/web` | The game, as an installable app: uma-kit's `GameShell` with the game's words, its look and its parts | [The shell](../../packages/kit/README.md#a-games-shell-game) |
| `apps/api` | Three lines on uma-server, and the game's name in `game.env` | [The API](../../packages/server/README.md#game) |
| `packages/rules` | The game's own rules, pure and tested: one package, with a door for each part (`@farm/rules/battle`) | |
| `docs` | A spec page for each system, opening with "The short answer" | |
| `infra` | The API's cloud pieces, what they cost, and its deploy script | |
| `scripts` | The first load's budget, private content kept out of git, and the shared versions | |
| `apps/web/scripts` | Every word a player can see, and every screen on the way from the title to the day, held to one feel | [The rules](../../docs/ux.md) |
| `.github/workflows/check.yml` | On every pull request: types, words, tests, the build, the budget and the feel | |
| `.claude`, `CLAUDE.md`, `AGENTS.md` | The read guard, and what a session has to know | [The guard](../../tools/claude-guard/README.md) |

**Still to come, each from its own packet:** the deploys to a preview, to staging and to production
([#288](https://github.com/luismlorenzana/uma-platform/issues/288)) and the phone playthrough
([#287](https://github.com/luismlorenzana/uma-platform/issues/287)). Until #288, a game repo keeps the `firebase.json` and
`deploy.yml` it has, which only ever deploy its placeholder.

## Changing it

- **What differs between the games is in one table,** `GAMES` in [apply.mjs](apply.mjs): names, ports, and the colours of the
  stand-in icon. In a file it's a blank such as `__TITLE__`.
- **A file that would act on this repo has another name here:** `dot-gitignore` becomes `.gitignore`, and `CLAUDE.md.tmpl`
  becomes `CLAUDE.md`.
- **The libraries' versions are written for you** by `node scripts/versions.mjs`, as `pnpm version-packages` does.
- **It's tested for real.** [tools/game-template](../../tools/game-template/template.test.mjs) applies it to a temporary folder with this
  checkout's own packages and runs the new repo's checks. `GAMES=all` does all three.
