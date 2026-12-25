# Paths, ports and commands

> **Built from [paths.json](paths.json); edit that file, then run `pnpm docs:build`.** Updated 2026-12-25. Local paths
> are relative to the workspace folder, `~/workspace`. `pnpm docs:check --local` checks that each one exists.

## Repos

| Repo | Branch | Who can see it | What it is | Start with |
|---|---|---|---|---|
| [uma-platform](https://github.com/luismlorenzana/uma-platform) | `main` | private | Master data, shared packages, original art, the story canon, these docs, and the Uma Platform app | [AGENTS.md](../../AGENTS.md), [CLAUDE.md](../../CLAUDE.md), [docs/README.md](../../docs/README.md), [docs/decisions.md](../../docs/decisions.md) |
| [uma-farm](https://github.com/luismlorenzana/uma-farm) | `main` | public | Uma Farm: the game, its API and its story importer | [AGENTS.md](https://github.com/luismlorenzana/uma-farm/blob/main/AGENTS.md), [docs/game-mechanics.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/game-mechanics.md), [docs/roadmap.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/roadmap.md), [docs/handoff/README.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/README.md), [docs/technical/architecture.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/technical/architecture.md) |
| [uma-quest](https://github.com/luismlorenzana/uma-quest) | `main` | private | Uma Quest: the game, its API and its story importer | [AGENTS.md](https://github.com/luismlorenzana/uma-quest/blob/main/AGENTS.md), [docs/game.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game.md), [docs/roadmap.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/roadmap.md), [docs/tasks/README.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/README.md), [docs/technical/elarion.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion.md) |
| [uma-cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk) | `main` | public | Uma Cyberpunk: the game, its API and its story importer | [AGENTS.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/AGENTS.md), [docs/game/README.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/game/README.md), [docs/design/campaign-edition.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/campaign-edition.md), [docs/handoff/README.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/README.md), [docs/decisions.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/decisions.md) |
| [uma-story-authoring](https://github.com/luismlorenzana/uma-story-authoring) | `feat/initial-preview` | public | Retired: its books moved to the story home (uma-story beside the repos, gs://uma-platform-content/uma-story/) | [AGENTS.md](https://github.com/luismlorenzana/uma-story-authoring/blob/feat/initial-preview/AGENTS.md), [README.md](https://github.com/luismlorenzana/uma-story-authoring/blob/feat/initial-preview/README.md) |
| [uma-art-authoring](https://github.com/luismlorenzana/uma-art-authoring) | `feat/initial-preview` | public | The Art Gallery, the art workflows, the publisher, and the private art (in its git-ignored content/) | [AGENTS.md](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/AGENTS.md), [docs/workflows/authoring.md](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/authoring.md) |
| [uma-rpg](https://github.com/luismlorenzana/uma-rpg) | `main` | private, dormant | The first game; its Google Cloud project hosts every app here | Not checked out on this machine |
| [uma-racer](https://github.com/luismlorenzana/uma-racer) | `main` | private, dormant | The racing game the shared code came from | Not checked out on this machine |
| [uma-puzzle](https://github.com/luismlorenzana/uma-puzzle) | `main` | private, dormant | A puzzle game, never started | Not checked out on this machine |

## Private workspaces

Folders beside the repos, never in git, each kept in step with its own private bucket folder.

| Folder | In the cloud | What it is | Keep it in step |
|---|---|---|---|
| `uma-canon` | `gs://uma-platform-content/canon/` | The creative canon: the shared pages and each game's own. Not git; the bucket's versions are its history | `node tools/canon-viewer/sync.mjs pull, then push` |
| `uma-story` | `gs://uma-platform-content/uma-story/` | The story's home: the three books, the golden default stories, the reports and the verdicts. Not git; the bucket's versions are its history | `node tools/story-viewer/sync.mjs pull, then push` |

## Folders

### The canon and these docs (in git)

| Path | What it holds | Who writes it |
|---|---|---|
| `uma-platform/docs/canon` | Platform canon tooling and neutral release data. Creative canon is in the sibling uma-canon folder | Uma Story Canon |
| `uma-platform/docs/canon/roster.json` | The 90 enemy slots every book fills (UC28) | Uma Story Canon |
| `uma-platform/docs/canon/names.json` | The names register: each name's owner book (UC13) | Uma Story Canon |
| `uma-platform/docs/ecosystem` | These pages and this register | Uma Story Canon |
| `uma-platform/docs/decisions.md` | Cross-game decisions, P1 onward, append-only | uma-platform |

### The story books (private, never in git)

| Path | What it holds | Who writes it |
|---|---|---|
| `uma-story` | The story home: the books, the golden stories, the reports and the verdicts. Its README.md is the map | Uma Story Canon |
| `uma-story/books/farm/BOOK.json` | The Farm's map: every role's path, gate, receipt and live folder | Uma Story Canon |
| `uma-story/books/quest/BOOK.json` | Quest's map | Uma Story Canon |
| `uma-story/books/cyberpunk/BOOK.json` | Cyberpunk's map | Uma Story Canon |
| `uma-story/books/farm/book` | The Farm book: Lanternwell | Uma Farm Story |
| `uma-story/books/quest/book` | The Quest book: Elarion | Uma Quest Story |
| `uma-story/books/cyberpunk/book` | The Cyberpunk book: the Homestretch edition | Uma Cyberpunk Story |
| `uma-story/books/cyberpunk/book/stories` | Cyberpunk Campaign Edition story source | Uma Cyberpunk Story |
| `uma-story-authoring/content/ranker-handoff/current.json` | The cast and party list, as the books' gates read it (linked beside the books as uma-story/books/ranker-handoff) | uma-platform |

### The art (private, never in git)

| Path | What it holds | Who writes it |
|---|---|---|
| `uma-art-authoring/content/uma-farm/roster` | The Farm's character albums, one folder per actor under actors/ | ChatGPT |
| `uma-art-authoring/content/uma-cyberpunk/roster` | Cyberpunk's character albums | ChatGPT |
| `uma-art-authoring/content/uma-quest/roster` | Quest's character albums | ChatGPT |
| `uma-art-authoring/content/uma-cyberpunk/enemies` | Cyberpunk's ranked enemy board | ChatGPT |
| `uma-art-authoring/content/uma-farm/work` | Shared studies, batches and reviews (each game has one) | ChatGPT |

### Platform's private content (never in git)

| Path | What it holds | Who writes it |
|---|---|---|
| `uma-platform/content/authoring/neutral-roster/v2.json` | The canon roster feed, mirrored by roster:pull | The owner |
| `uma-platform/content/authoring/sprites` | Uma sprite sources and approvals | uma-platform |
| `uma-platform/content/release` | The local master data release | uma-platform |

## Links on this machine

Each is a folder junction. Never delete one while a reader still looks there.

| Link | Points to | Why |
|---|---|---|
| `uma-platform/content` | `U:/workspace/uma-platform/content` | Private content sits on the U: drive |
| `uma-art-authoring/content` | `U:/workspace/uma-art-authoring/content` | Private art sits on the U: drive |
| `uma-story/books/canon` | `uma-platform/docs/canon` | Every gate, packet and pointer that names content/canon or canon/ keeps working (UC59) |
| `uma-story/books/ranker-handoff` | `uma-story-authoring/content/ranker-handoff` | The books' gates find their root beside it; never synced, never opened |
| `uma-story-authoring/content/farm` | `uma-story/books/farm` | Old paths in a gate or a packet still land on the one copy |
| `uma-story-authoring/content/quest` | `uma-story/books/quest` | Old paths in a gate or a packet still land on the one copy |
| `uma-story-authoring/content/cyberpunk` | `uma-story/books/cyberpunk` | Old paths in a gate or a packet still land on the one copy |
| `uma-farm/content/story-authoring` | `uma-story/books/farm` | The game's session opens its book and canon from its own repo (UC51) |
| `uma-quest/content/story-authoring` | `uma-story/books/quest` | As above, for Quest |
| `uma-cyberpunk/content/story-authoring` | `uma-story/books/cyberpunk` | As above, for Cyberpunk |

## Live sites

Every site asks for the owner's sign-in. The health page names the running commit.

| Site | What | Health |
|---|---|---|
| [uma-farm.web.app](https://uma-farm.web.app) | Uma Farm | [build](https://uma-farm.web.app/api/health) |
| [uma-quest.web.app](https://uma-quest.web.app) | Uma Quest | [build](https://uma-quest.web.app/api/health) |
| [uma-cyberpunk.web.app/campaign](https://uma-cyberpunk.web.app/campaign) | Uma Cyberpunk | [build](https://uma-cyberpunk.web.app/api/health) |
| [uma-platform.web.app](https://uma-platform.web.app) | The Uma Platform app: the tiles below | [build](https://uma-platform.web.app/api/health) |
| [uma-platform.web.app/character-art](https://uma-platform.web.app/character-art) | Uma Character Art | — |
| [uma-platform.web.app/enemy-art](https://uma-platform.web.app/enemy-art) | Uma Enemy Art | — |
| [uma-platform.web.app/canon](https://uma-platform.web.app/canon) | Uma Canon: the creative canon from its bucket, signed in | — |
| [uma-platform.web.app/story](https://uma-platform.web.app/story) | Uma Story: the books and golden stories from their bucket, signed in, with verdicts | — |

## Local ports

Each name is a launch configuration in that repo's `.claude/launch.json`.

| Address | Launch name | In | What |
|---|---|---|---|
| http://127.0.0.1:4328 | `canon-viewer` | uma-platform | The canon viewer: the uma-canon folder on this machine, read in place |
| http://127.0.0.1:4329 | `story-viewer` | uma-platform | The story viewer: the uma-story folder on this machine, read in place, with verdicts |
| http://127.0.0.1:4401 | `docs` | uma-platform | This docs folder; /ecosystem/site/ is this set |
| http://127.0.0.1:4402 | `atlas` | uma-platform | The atlas: every screen of the three games, graded, with its picture |
| http://127.0.0.1:6300 | `life-demo` | uma-platform | The bond half on its own: /next?game=farm&at=new, friends or dating |
| http://127.0.0.1:6310 | `life` | uma-platform | This docs folder for the Life track; /life/site/ is its definition and screens |
| http://127.0.0.1:4323 | `art-gallery` | uma-platform | The Local Art Gallery: every album and review |
| http://127.0.0.1:4318 | `studio` | uma-platform | Uma Studio: the sprite tools |
| http://127.0.0.1:4410 | `look` | uma-platform | uma-stage's look bench |
| http://127.0.0.1:5204 | `platform-web` | uma-platform | The Platform app; its API is platform-api on 8111 |
| http://127.0.0.1:5194 | `farm-web` | uma-farm | Uma Farm; its API is farm-api on 8101 |
| http://127.0.0.1:5184 | `quest-web` | uma-quest | Uma Quest; its API is quest-api on 8091 |
| http://127.0.0.1:5214 | `cyber-web` | uma-cyberpunk | Uma Cyberpunk; its API is cyber-api on 8121 |

## Cloud

| Name | Project | What it holds | Written by |
|---|---|---|---|
| `gs://uma-platform-master-data` | `uma-platform-lm` | Master data releases, read by every game | pnpm release:publish |
| `gs://uma-platform-authoring` | `uma-platform-lm` | Backups: sprite sources; the books' and the canon's old tgz snapshots (retired: their homes are versioned buckets now) | pnpm sprites:backup |
| `gs://uma-platform-content` | `uma-rpg` | The Platform app's data and every published look, portrait and splash | The app, and uma-art-authoring's publish |
| `gs://uma-platform-content/canon/` | `uma-rpg` | The creative canon's one cloud copy, versioned: the README, pages, games, proposals and the page list. Uma Canon reads it | node tools/canon-viewer/sync.mjs push |
| `gs://uma-platform-content/uma-story/` | `uma-rpg` | The story's one cloud copy, versioned: the books, the golden stories, the reports, the verdicts and the file list. Uma Story reads it | node tools/story-viewer/sync.mjs push |
| `gs://uma-platform-content/neutral-roster/` | `uma-rpg` | Versioned neutral roster feeds for game, story and art readers | The owner's roster tool |
| `gs://uma-farm-content` | `uma-rpg` | The Farm's story releases and art bindings | uma-farm's story publishers |
| `gs://uma-quest-content` | `uma-rpg` | Quest's campaign releases and keys | uma-quest's tools/story-delivery |
| `Cloud Run farm-api, quest-api, cyber-api, platform-api` | `uma-rpg` | One API per app, one instance at most | Each repo's deploy workflow, on a push to main |
| `Firestore farm, quest, cyber` | `uma-rpg` | Cloud saves, one database per game | Each game's API |

## Packages

All published to GitHub Packages from uma-platform, except the last.

| Package | Source | What |
|---|---|---|
| `@luismlorenzana/uma-data` | [packages/data](../../packages/data) | Master types, validators and the release client |
| `@luismlorenzana/uma-art` | [packages/art](../../packages/art) | Original pixel art and HD-2D kits, drawn in code |
| `@luismlorenzana/uma-kit` | [packages/kit](../../packages/kit) | The shared app: theme, shell, sign-in, content loading |
| `@luismlorenzana/uma-stage` | [packages/stage](../../packages/stage) | The HD-2D stage and the full-frame dialogue |
| `@luismlorenzana/uma-server` | [packages/server](../../packages/server) | The NestJS auth guard and content proxy |
| `@luismlorenzana/uma-work` | [packages/work](../../packages/work) | The work engine: jobs, queues, tickets |
| `@luismlorenzana/uma-stand-in-art` | [packages/stand-in-art](../../packages/stand-in-art) | Stand-in pictures for the three games, drawn by code |
| `@luismlorenzana/uma-engine` | [packages/engine](../../packages/engine) | The rebuild's shared engine: contracts, packs, scenes, saves, art |
| `@luismlorenzana/uma-life` | [packages/life](../../packages/life) | Relationships and the calendar in all three games: the rules, then the screens |
| `@uma-platform/art-library` | [packages/art-library](../../packages/art-library) | The published albums' folders and categories; private to this repo |

## Commands

### The canon and these docs

Run in `uma-platform`.

| Command | What it does |
|---|---|
| `node tools/canon-viewer/sync.mjs pull` | Brings the canon from its bucket into ../uma-canon, made if missing; keeps unpushed edits |
| `node tools/canon-viewer/sync.mjs push` | Sends uma-canon's changes to its bucket, where Uma Canon reads them |
| `node tools/canon-viewer/serve.mjs` | The canon viewer on 4328, reading ../uma-canon in place |
| `node tools/story-viewer/sync.mjs pull` | Brings the story from its bucket into ../uma-story, made if missing; keeps unpushed edits, merges verdicts |
| `node tools/story-viewer/sync.mjs push` | Sends uma-story's changes to its bucket, where Uma Story reads them |
| `node tools/story-viewer/serve.mjs` | The story viewer on 4329, reading ../uma-story in place |
| `node docs/canon/build.mjs` | Builds the Platform canon tooling pages |
| `node docs/canon/names-check.mjs` | Finds a name one game's canon pages or book use that another game owns, from the Names page |
| `node docs/canon/fronts.mjs` | Refreshes every game's BOOK.json |
| `node docs/canon/slices.mjs` | Checks every slice receipt |
| `pnpm docs:build` | Builds these pages and the path register's page |
| `pnpm docs:check --local` | Checks every link, path and page, siblings included |

### The roster and master data

Run in `uma-platform`.

| Command | What it does |
|---|---|
| `pnpm roster:pull` | Mirrors the canon roster and release bindings for Story and Art Authoring |
| `node scripts/roster/neutral-roster.mjs <roster> <placement>` | Validates neutral roster files and writes the neutral export to stdout |
| `pnpm release:publish --channel candidate` | Publishes master data for a read-back; then latest |
| `pnpm art:release uma-farm` | Packs, checks and promotes the Farm's portraits in master data |

### Art

Run in `uma-art-authoring`.

| Command | What it does |
|---|---|
| `pnpm gallery` | The Local Art Gallery on 4323 |
| `pnpm roster:check` | Compares all three rosters against the roster feed |
| `pnpm ranker:albums --universe <universe> --dry-run` | Refreshes one game's album index |
| `pnpm albums --check` | Validates the saved album pages |
| `pnpm run publish <game> --dry-run` | Plans a publication; the real run is on the owner's word |

### Uma Farm's story

Run in `uma-farm`.

| Command | What it does |
|---|---|
| `pnpm lanternwell:compile-checked` | Compiles checked parts of the new book against its pinned predecessor |
| `pnpm lanternwell:prepare` | Builds an accepted book into private staging |
| `pnpm lanternwell:readback` | Compares the candidate with what is being served |
| `pnpm lanternwell:publish` | Stages, then selects, with the story and art receipts |

### Uma Quest's story

Run in `uma-quest`.

| Command | What it does |
|---|---|
| `pnpm stories:stage-elarion` | Stages a campaign locally and reads it back |
| `node tools/story-delivery/publish-elarion.mjs inspect\|stage\|promote\|rollback` | The hosted publisher |

### Uma Cyberpunk's story

Run in `uma-cyberpunk`.

| Command | What it does |
|---|---|
| `pnpm campaign:edition check\|pack\|select` | Checks and packs the edition book from its BOOK.json |
| `pnpm campaign:edition:hosted verify-local\|stage\|verify\|selection\|select` | The hosted publisher |
| `pnpm art:publish` | Art-only releases for a selected campaign |
