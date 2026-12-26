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
| `infra` | The cloud pieces, what they cost, and the scripts that make them and deploy to them | |
| `scripts` | The first load's budget, private content kept out of git, and the shared versions | |
| `apps/web/scripts` | Every word a player can see and every screen, held to one feel, and the first ten minutes played as a person would | [The rules](../../docs/ux.md) |
| `.github/workflows/live.yml` | The only way to production, by hand and on the owner's yes, and the way back | [What goes where](infra/README.md#what-goes-where-and-when) |
| `.github/workflows/check.yml` | On every pull request: types, words, tests, the build, the budget, the feel and the playthrough | |
| `.claude`, `CLAUDE.md`, `AGENTS.md` | The read guard, and what a session has to know | [The guard](../../tools/claude-guard/README.md) |

**The deploys are in [infra](infra/README.md#what-goes-where-and-when):** a pull request to an address of its own, a merge to staging, and production by
hand. Going live needs nothing new. The first two wait for the owner's word on their cloud pieces. Until a game takes them, it keeps the `firebase.json` and `deploy.yml` it has, which
only ever deploy its placeholder.

**A game that has started** takes a check it hasn't got by applying the skeleton again: the script is written, and the line that runs it
is one of the files that differ. Add `"play": "node scripts/check-play.mjs"` to `apps/web/package.json`, and
`&& pnpm --filter web play` to the root `build`.

## Changing it

- **What differs between the games is in one table,** `GAMES` in [apply.mjs](apply.mjs): names, ports, and the colours of the
  stand-in icon. In a file it's a blank such as `__TITLE__`.
- **A file that would act on this repo has another name here:** `dot-gitignore` becomes `.gitignore`, and `CLAUDE.md.tmpl`
  becomes `CLAUDE.md`.
- **The libraries' versions are written for you** by `node scripts/versions.mjs`, as `pnpm version-packages` does.
- **It's tested for real.** [tools/game-template](../../tools/game-template/template.test.mjs) applies it to a temporary folder with this
  checkout's own packages and runs the new repo's checks. `GAMES=all` does all three.
