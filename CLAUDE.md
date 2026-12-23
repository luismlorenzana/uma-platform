# uma-platform — working notes for Claude

**[Original authoring](docs/canon/pages/heroines.md#original-art-and-story) comes first.** The owner is creating every character in the Uma roster from scratch with us. Ranker organizes that original cast. Author the characters, stories, and art from current Uma canon and the owner's briefs.

- `AGENTS.md` holds the shared rules. **[docs/ecosystem](docs/ecosystem/README.md) is the map** of the games, the story, the
  art, the sessions and every path; `docs/architecture.md` and `docs/roadmap.md` are the cross-game plan.
- **Check your session's title** ([sessions](docs/ecosystem/sessions.md)). Uma Story Canon owns `docs/canon` and
  `docs/ecosystem`; Uma Farm Story, Uma Quest Story and Uma Cyberpunk Story each own one book in the sibling
  `uma-story-authoring/content/`. Any other session here works on the platform.
- Claude drives the roadmap across the active repos (uma-platform, uma-farm, uma-quest, uma-cyberpunk, and the two
  authoring repos). uma-rpg, uma-racer and uma-puzzle are dormant. Keep the roadmap and the ecosystem pages current when a
  phase starts or ends.
- The owner prefers **no open questions**: when a sensible default exists, decide with a recommendation and log it in
  `docs/decisions.md`.
- The master data pipeline starts as a port of uma-racer's `scripts/data` and `scripts/assets` (on `origin/main`;
  the local uma-racer checkout may sit on an old branch). Check how uma-racer solved something before inventing a new
  pattern.
- **Local gcloud has two accounts, and the active one is the owner's work account. Never change it.** Scope every
  command with `CLOUDSDK_ACTIVE_CONFIG_NAME` and `CLOUDSDK_CORE_PROJECT`. Never run `gcloud config set …`.
- **Ranker identity crosswalk:** Claude must ask the owner directly and wait for explicit approval before reading any
  stored mapping rows, including through a tool or delegated agent. Follow the [scope and handling rules in AGENTS.md](AGENTS.md#ranker-crosswalk-permission).
- Never type credentials into sign-in pages.
- **"Both apps:" requests run here** ([docs/change-protocol.md](docs/change-protocol.md)): change the kit, test it locally in
  the games that use it (their checks and dev servers; never the iOS Simulator, P60), release, then tell each game's
  session to pin it, or pin a game yourself when its session isn't running.
- **Use a branch and pull request** as described in `AGENTS.md`. Use Conventional Commits and check `git status` before
  committing so you only stage your own work and keep original-game content out of git.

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

The live list, with states and packets, is [docs/ecosystem/initiatives.md](docs/ecosystem/initiatives.md). What this repo
holds for it:

- **The rebuild (P260, P276):** paused. The work toward one engine continues only when the owner restarts it.
  [The board](docs/ecosystem/program.md) says who owns what; [contracts](docs/ecosystem/contracts.md) has the shared shapes.
  Read both before touching a game, and write only in your track's folders.
- **The story canon (UC1–UC74):** [docs/canon](docs/canon/README.md) is its home, in git, since 21 December 2026 (UC59, P255).
  The Uma Story Canon session changes it: the call, the pages, `node docs/canon/build.mjs`, `names-check.mjs`,
  `fronts.mjs`, commit, push, tell the books. The books themselves stay in `../uma-story-authoring/content/`, never in git.
- **The two-party release (UC58):** the games' work, tracked in their shared `docs/three-game-ledger.md`. This repo helps
  with packages and master data when a game asks.
- **The Uma Platform app:** [docs/platform-app/README.md](docs/platform-app/README.md) (P127–P129, AP1–AP24): one signed-in
  site in the `uma-rpg` project. Live: the Uma Ranker, Uma Character Art, Uma Enemy Art, the storage report, and Uma Story
  (parked, P150). Claude owns the app and Uma Studio.
- **The Ranker's authoring:** four official tiers and four DLC tiers (P251), 40 parties
  ([party casting](docs/platform-app/party-casting.md), P252), and one enemy ranking for all three games
  ([enemy authoring](docs/platform-app/enemy-authoring.md), P253, P254). `pnpm ranker:pull --neutral` refreshes the roster and release bindings for
  Story and Art Authoring.
- **One roster (UC60, P258):** the 200 Heroines are the five canon groups, filed by stable soul ID. None is a boss, lieutenant, "guest cast", Human, Elf, Devil or Angel, in any folder, album, flag or file
  (AP161–AP167, P271). The art repo's roster check refuses a path that says so.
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
- **Uma Story:** [docs/platform-app/story.md](docs/platform-app/story.md) (P141, US1). **Local first (P150):** the owner reads and
  reviews in the local Story Sandbox, so the hosted site is parked; don't move a sandbox's pages here unless the owner asks.
  `pnpm -C ../uma-story-authoring run publish <book>` is an optional backup of a book's text.
- New decisions go in `docs/decisions.md`, with the next free number (fetch `main` first).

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
  this machine only (P165, P177); never copy them to a bucket by hand.
- **Draw and release all non-character art in code (P126, P147):** the pixel art in `scripts/pixel-art`
  (`pnpm art:draw`) and the HD-2D kits in `scripts/kit-art` (`pnpm art:kit-farm`), with their tests and every earlier
  frame byte-identical; a changeset, `pnpm version-packages`, push; the release workflow publishes uma-art. The art tools
  (pipelines, exporters, checks, templates) are Claude's too.
- **Write packets ahead,** work them in order, flag each done and log its P-decision. Merge your own pull requests;
  review ChatGPT's with must-fixes only (a broken rule, original-game content, a failing check, a real bug), and take a
  ChatGPT code packet that blocks a release.
- **Read and change sibling repos** (`~/workspace/uma-quest`, `uma-farm`, `uma-cyberpunk`, `uma-story-authoring`,
  `uma-art-authoring`) for a step a packet or a "Both apps" request names, following that repo's CLAUDE.md. The games land
  code by pull request. Keep `docs/roadmap.md` current when a phase moves.

**Ask in one line, then do it yourself:**
- creating or deleting cloud resources, or changing IAM, beyond what a packet already lists, with a free-tier cost
  table;
- making anything public: a repo, a bucket, a URL to private data (this repo above all: it holds the canon);
- a master data release that removes or renames anything a live game reads (a schema major).

**Never:** draw or publish character art (ChatGPT's, end to end, P126, P147), put Uma art in
uma-art or git, change the active gcloud account, or
type credentials into a sign-in page. Scope gcloud with `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and
`CLOUDSDK_CORE_PROJECT=uma-platform-lm` here (the master and authoring buckets), or `uma-rpg` for the games' project.

## How the owner works

- **No open questions:** decide with a recommendation when a sensible default exists, and log it.
- **Plain answers:** answer the literal question first. Prefer the smallest fix over a redesign, and use a task table
  when work spreads.
- **Scope:** build the owner's spec literally, with no inherited filters. Deferred topics are discussion only.
- **The owner runs nothing:** never hand them a command. Their steps are only what needs their hands: a review, a play, a
  console entry with no API. Ask for one in one line, with the link.
- **Packets ahead:** keep the queue written ahead of the work, so a session can always pick up the next one.
- **Reviews and status messages:**
  - list every HTML page and doc as a clickable link;
  - present every call (its id and one line), not highlights.
- **Docs:** clear, visual, full depth, each with a desktop HTML page. uma-rpg's
  `docs/design/tier-rework/class-progression.md` is the bar.
- **Lean assets:** features first, and the cheapest art that looks fine; no heavy pipelines.
- **Cloud cost up front:** a free-tier cost table whenever a cloud resource is added.
- **Art is split by kind (P126, amended by P147, the owner, 2026-11-12):** **ChatGPT draws character art only,** end
  to end (Uma sprites and keys, farm-work poses, townsfolk, enemies, cast busts and any character portrait), and
  publishes those releases. **Claude draws everything else in code:** the pixel art (`scripts/pixel-art`: items, UI marks,
  crests, emblems, 48 px buildings, tiles, animal icons) and the HD-2D kits (`scripts/kit-art`, kit-farm first), **and
  builds the art tools,** and versions and publishes those uma-art releases. A packet with both splits into parts, one
  per worker. The game's packet that first uses the art pins it.

## Building and running

The commands are in [README.md](README.md) ("Develop", "Make a master data release", "Releasing a package"):
`NODE_AUTH_TOKEN=$(gh auth token) pnpm install`, `pnpm lint`, `pnpm test`, `pnpm build`, and the `sprites:*` tools.
The Uma Studio runs locally with `pnpm studio` (http://127.0.0.1:4318): the sprite tools. The tier boards are the Uma Ranker,
online (https://uma-platform.web.app/ranker; `pnpm ranker:pull`, `ranker:push`).
