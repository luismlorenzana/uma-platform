# uma-platform — working notes for Claude

**[Original authoring](http://127.0.0.1:4328/#/heroines/original-art-and-story) comes first.** The owner is creating every character in the Uma roster from scratch with us. The neutral roster feed names that original cast. Author the characters, stories, and art from current Uma canon and the owner's briefs.

- `AGENTS.md` holds the shared rules. **[docs/ecosystem](docs/ecosystem/README.md) is the map** of the games, the story, the
  art, the sessions and every path; `docs/architecture.md` and `docs/ecosystem/roadmap.md` are the cross-game plan.
- **Check your session's title** ([sessions](docs/ecosystem/sessions.md)). Uma Story Canon owns the sibling uma-canon workspace and
  `docs/ecosystem`; the books and golden stories in the sibling story home
  are the story lane's (`uma-story/AUTHORING.md`): ChatGPT writes and Uma Story Review accepts, on the story machine.
  Any other session here is a code session: it reads the story and never writes in it.
- Claude drives the roadmap across the active repos (uma-platform, uma-farm, uma-quest, uma-cyberpunk, and the two
  authoring repos). uma-rpg, uma-racer and uma-puzzle are dormant. Keep the roadmap and the ecosystem pages current when a
  phase starts or ends.
- The owner prefers **no open questions**: when a sensible default exists, decide with a recommendation and write it
  into the doc it changes.
- **Local gcloud has two accounts, and the active one is the owner's work account. Never change it.** Scope every
  command with `CLOUDSDK_ACTIVE_CONFIG_NAME` and `CLOUDSDK_CORE_PROJECT`. Never run `gcloud config set …`.
- **Restricted identity data.** Obtain explicit owner approval before access. See [AGENTS.md](AGENTS.md#restricted-identity-data).
- Never type credentials into sign-in pages.
- **"Both apps:" requests run here** ([docs/change-protocol.md](docs/change-protocol.md)): change the kit, test it locally in
  the games that use it (their checks and dev servers; never the iOS Simulator), release, then tell each game's
  session to pin it, or pin a game yourself when its session isn't running.
- **Use a branch and pull request** as described in `AGENTS.md`. Use Conventional Commits and check `git status` before
  committing so you only stage your own work and keep original-game content out of git.

## Where a session may read

- **Read only the eight Uma folders,** side by side in the workspace: uma-farm, uma-quest, uma-cyberpunk,
  uma-platform, uma-canon, uma-story, uma-art-authoring and uma-story-authoring. Nothing else in the workspace (the
  dormant uma-rpg, uma-racer and uma-puzzle included) and nothing else on the computer: not the home folder, Desktop,
  Documents, Downloads or another drive. Claude Code's own session files (scratchpad, plans, this project's tool
  results) stay open, and a git worktree of one of the eight counts as that folder.
- **Never read commit history,** in any repo: no `git log`, `git show`, `git blame`, `git reflog`, `git rev-list` or
  `git cat-file`, no old file versions (`git show <rev>:<path>`, `git diff HEAD~3`, `git checkout <ref> -- <path>`),
  nothing under `.git/`, and no GitHub commit lists, on the web or through `gh api`. See current work with
  `git status`, `git diff` and branch names, and a pull request's change with `gh pr diff`.
- **Both are enforced.** `.claude/hooks/guard.mjs` runs before every file, shell and web tool. It refuses a path
  outside the eight folders, a history command, a Ranker folder and an owner-private folder, and `.claude/settings.json`
  denies the history commands as well. A refusal is final: don't reach the same thing another way. If a task truly
  needs something outside, tell the owner. The guard's source and tests are uma-platform's `tools/claude-guard/`, and
  `node tools/claude-guard/install.mjs` there copies it into all eight folders.

## Start with current files

- Start each task in a fresh Claude Code session. Use the current checkout, the docs named in `AGENTS.md`, and what the
  owner tells you in the current session. Leave old transcripts and auto-memory files unopened.
- Use `git status`, working-tree or staged diffs, and branch names to check current changes. Leave git history, including
  previous file versions and GitHub commit lists, unopened. Apply this to scripts, tools, and subagents too.
- [Project settings](.claude/settings.json) disable auto memory, local transcript writing, and the startup snapshot of
  recent commits. They also deny common history lookups through Claude Code tools. For an existing local installation,
  close the old sessions before clearing the project's saved state. On a CLI with
  [`claude purge`](https://code.claude.com/docs/en/cli-reference), preview with `claude purge . --dry-run` from the repo
  root and check the affected project before confirming `claude purge .`. Repeat the cleanup on each machine that has
  saved this project's sessions.

## The current work

The order of work is the [roadmap](docs/ecosystem/roadmap.md), and every task is a GitHub issue. What this repo holds for
it:

- **The rebuild:** paused on 22 December and picked up again on 25 December, on the owner's word.
  [The roadmap](docs/ecosystem/roadmap.md) gives the order of work and links every issue; [contracts](docs/ecosystem/contracts.md) has the shared shapes.
  Read both before touching a game, and write only in your track's folders.
- **The story canon.** Read the private sibling uma-canon workspace in the canon viewer: `node tools/canon-viewer/serve.mjs`, then http://127.0.0.1:4328. Its one cloud copy is `gs://uma-platform-content/canon/`: `node tools/canon-viewer/sync.mjs pull` brings it in (and makes the folder if it's missing), `push` sends a change ([how](tools/canon-viewer/README.md#the-cloud-copy)). Signed in anywhere: https://uma-platform.web.app/canon. Platform retains the [book tools and neutral feeds](docs/canon/README.md).
- **The story.** The three books and the golden default stories live in the private sibling `uma-story` folder (not git) and its one cloud copy, `gs://uma-platform-content/uma-story/`. `node tools/story-viewer/sync.mjs pull` before work (it makes the folder if it's missing), `push` after a change ([how](tools/story-viewer/README.md)). Read it in the story viewer: `node tools/story-viewer/serve.mjs`, then http://127.0.0.1:4329; signed in anywhere, https://uma-platform.web.app/story. No story text in this repo, an issue or a pull request.
- **The two-party release:** the games' work, tracked in each game's issues, in the roadmap's order. This repo helps
  with packages and master data when a game asks.
- **The Uma Platform app:** [docs/platform-app/README.md](docs/platform-app/README.md) (AP1–AP24): one signed-in
  site in the `uma-rpg` project. Live: Uma Character Art, Uma Enemy Art, the storage report, and Uma Story
  (parked). Claude owns the app and Uma Studio.
- **The roster feed:** `pnpm roster:pull` refreshes the canon roster and release bindings for Story and Art Authoring
  ([neutral roster](docs/platform-app/neutral-roster.md)). The tiers, parties and enemy picks are decided outside this repo.
- **One roster:** the 200 Heroines are the five canon groups, filed by stable soul ID. None is a boss, lieutenant, "guest cast", Human, Elf, Devil or Angel, in any folder, album, flag or file
  (AP164–AP167). The art repo's roster check refuses a path that says so.
- **Character Art:** ChatGPT's, in the sibling `uma-art-authoring` checkout ([art authoring](docs/ecosystem/art-authoring.md)).
  Approved work lives in `../uma-art-authoring/content/<game>/roster/actors/<actor-id>/`. Review it in the
  [local gallery](http://127.0.0.1:4323/); validate with `pnpm -C ../uma-art-authoring albums --check`. Publish only on the
  owner's word, after `pnpm -C ../uma-art-authoring run publish <game> --dry-run`; `--portraits` sends the crops, faces and
  recipe. The Farm's master data release is `pnpm art:release uma-farm`. Boards are published under
  `character-art/<game>/<group>/<category>/` ([layout](docs/platform-app/art-layout.md)).
- **Enemy Art:** the ranked enemy board is `../uma-art-authoring/content/<game>/enemies/`, published under
  `enemy-art/<game>/<category>/`. It holds the 90 ranked enemies and never a Heroine. For Cyberpunk, follow the
  [Cyberpunk guide](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/uma-cyberpunk.md).
- **Uma sprites:** [docs/sprites/format.md](docs/sprites/format.md) and [pipeline.md](docs/sprites/pipeline.md) (CR1–CR34).
  They derive from original art, so they're private: `content/authoring/sprites/` and master data's private release only,
  never git or uma-art. Props, bubbles, kits and foes are original and go to uma-art.
- **Uma Story:** [docs/platform-app/story.md](docs/platform-app/story.md) (US5): the story viewer, local at 4329 and hosted at
  `/story`, over the story's home; verdicts left in either travel in its `reviews.json`.
- **There's no decision log.** A call goes into the doc it changes: the canon in uma-canon, shared rules in this repo's
  docs, a game's design in its own docs. Code and tests cite those docs, never record ids; the commit says what changed
  and why.

## Autonomy: what you do without asking

The owner gave every session full autonomy to commit, publish and deploy (2026-11-08). Do the work end to end:
- **Open a pull request**, watch CI (`gh pr checks --watch`), and merge after the required checks pass.
- **Release packages:** a changeset with the change; on `main`, `pnpm version-packages`, commit and push; the release
  workflow publishes. Then tell the games' sessions to pin it, or pin a game yourself (the "Both apps" flow).
- **Publish master data** with `pnpm release:publish`: `--channel candidate` first, read it back with the client, then
  `latest`. Sprites publish sprite-only (UA5), and only sets whose `reviews.json` approval matches their current hashes.
  The owner's set approval is the go.
- **Back up** `content/authoring/` with `pnpm sprites:backup` to `gs://uma-platform-authoring` (it runs on Windows too). It
  leaves out `character-universes/`, `character-art/`, `character-art-trials/` and `splash-art/`, which the owner keeps on
  this machine only; never copy them to a bucket by hand.
- **Draw and release all non-character art in code:** the pixel art in `scripts/pixel-art`
  (`pnpm art:draw`) and the HD-2D kits in `scripts/kit-art` (`pnpm art:kit-farm`), with their tests and every earlier
  frame byte-identical; a changeset, `pnpm version-packages`, push; the release workflow publishes uma-art. The art tools
  (pipelines, exporters, checks, templates) are Claude's too.
- **Write packets ahead,** work them in order, flag each done and log its P-decision. Merge your own pull requests;
  review ChatGPT's with must-fixes only (a broken rule, original-game content, a failing check, a real bug), and take a
  ChatGPT code packet that blocks a release.
- **Read and change sibling repos** (`~/workspace/uma-quest`, `uma-farm`, `uma-cyberpunk`, `uma-art-authoring`) for a step a packet or a "Both apps" request names, following that repo's CLAUDE.md. The games land
  code by pull request. Keep `docs/ecosystem/roadmap.md` current when the order of work changes.

**Ask in one line, then do it yourself:**
- creating or deleting cloud resources, or changing IAM, beyond what a packet already lists, with a free-tier cost
  table;
- making anything public: a repo, a bucket, a URL to private data. This repo is public already, so no canon, story, names
  or art goes in it;
- a master data release that removes or renames anything a game reads (a schema major).

**Never:** draw or publish character art (ChatGPT's, end to end), put Uma art in
uma-art or git, change the active gcloud account, or
type credentials into a sign-in page. Scope gcloud with `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and
`CLOUDSDK_CORE_PROJECT=uma-platform-lm` here (the master and authoring buckets), or `uma-rpg` for the games' project.

## How the owner works

- **No open questions:** decide with a recommendation when a sensible default exists, and write it into the doc it changes.
- **Plain answers:** answer the literal question first. Prefer the smallest fix over a redesign, and use a task table
  when work spreads.
- **Scope:** build the owner's spec literally, with no inherited filters. Deferred topics are discussion only.
- **The owner runs nothing:** never hand them a command. Their steps are only what needs their hands: a review, a play, a
  console entry with no API. Ask for one in one line, with the link.
- **Packets ahead:** keep the queue written ahead of the work, so a session can always pick up the next one.
- **Reviews and status messages:**
  - list every HTML page and doc as a clickable link;
  - present every call (its id and one line), not highlights.
- **Docs:** clear, visual, full depth, each with a desktop HTML page.
- **Lean assets:** features first, and the cheapest art that looks fine; no heavy pipelines.
- **Cloud cost up front:** a free-tier cost table whenever a cloud resource is added.
- **Art is split by kind (the owner, 2026-11-12):** **ChatGPT draws character art only,** end
  to end (Uma sprites and keys, farm-work poses, townsfolk, enemies, cast busts and any character portrait), and
  publishes those releases. **Claude draws everything else in code:** the pixel art (`scripts/pixel-art`: items, UI marks,
  crests, emblems, 48 px buildings, tiles, animal icons) and the HD-2D kits (`scripts/kit-art`, kit-farm first), **and
  builds the art tools,** and versions and publishes those uma-art releases. A packet with both splits into parts, one
  per worker. The game's packet that first uses the art pins it.

## Building and running

The commands are in [README.md](README.md) ("Develop", "Make a master data release", "Releasing a package"):
`NODE_AUTH_TOKEN=$(gh auth token) pnpm install`, `pnpm lint`, `pnpm test`, `pnpm build`, and the `sprites:*` tools.
The Uma Studio runs locally with `pnpm studio` (http://127.0.0.1:4318): the sprite tools.
