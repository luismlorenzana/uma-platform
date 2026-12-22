# Paths, ports and commands

> **Built from [paths.json](paths.json); edit that file, then run `pnpm docs:build`.** Updated 2026-12-21. Local paths
> are relative to the workspace folder, `~/workspace`. `pnpm docs:check --local` checks that each one exists.

## Repos

| Repo | Branch | Who can see it | What it is | Start with |
|---|---|---|---|---|
| [uma-platform](https://github.com/luismlorenzana/uma-platform) | `main` | private | Master data, shared packages, original art, the story canon, these docs, and the Uma Platform app | [AGENTS.md](../../AGENTS.md), [CLAUDE.md](../../CLAUDE.md), [docs/README.md](../../docs/README.md), [docs/decisions.md](../../docs/decisions.md) |
| [uma-farm](https://github.com/luismlorenzana/uma-farm) | `main` | public | Uma Farm: the game, its API and its story importer | [AGENTS.md](https://github.com/luismlorenzana/uma-farm/blob/main/AGENTS.md), [docs/game-mechanics.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/game-mechanics.md), [docs/roadmap.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/roadmap.md), [docs/handoff/README.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/README.md), [docs/technical/architecture.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/technical/architecture.md) |
| [uma-quest](https://github.com/luismlorenzana/uma-quest) | `main` | private | Uma Quest: the game, its API and its story importer | [AGENTS.md](https://github.com/luismlorenzana/uma-quest/blob/main/AGENTS.md), [docs/game.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game.md), [docs/roadmap.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/roadmap.md), [docs/tasks/README.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/README.md), [docs/technical/elarion.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion.md) |
| [uma-cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk) | `main` | public | Uma Cyberpunk: the game, its API and its story importer | [AGENTS.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/AGENTS.md), [docs/game/README.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/game/README.md), [docs/design/campaign-edition.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/campaign-edition.md), [docs/handoff/README.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/README.md), [docs/decisions.md](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/decisions.md) |
| [uma-story-authoring](https://github.com/luismlorenzana/uma-story-authoring) | `feat/initial-preview` | public | The Story Sandbox and the private books (in its git-ignored content/) | [AGENTS.md](https://github.com/luismlorenzana/uma-story-authoring/blob/feat/initial-preview/AGENTS.md), [README.md](https://github.com/luismlorenzana/uma-story-authoring/blob/feat/initial-preview/README.md) |
| [uma-art-authoring](https://github.com/luismlorenzana/uma-art-authoring) | `feat/initial-preview` | public | The Art Gallery, the art workflows, the publisher, and the private art (in its git-ignored content/) | [AGENTS.md](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/AGENTS.md), [docs/workflows/authoring.md](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/authoring.md) |
| [uma-rpg](https://github.com/luismlorenzana/uma-rpg) | `main` | private, dormant | The first game; its Google Cloud project hosts every app here | Not checked out on this machine |
| [uma-racer](https://github.com/luismlorenzana/uma-racer) | `main` | private, dormant | The racing game the shared code came from | Not checked out on this machine |
| [uma-puzzle](https://github.com/luismlorenzana/uma-puzzle) | `main` | private, dormant | A puzzle game, never started | Not checked out on this machine |

## Folders

### The canon and these docs (in git)

| Path | What it holds | Who writes it |
|---|---|---|
| `uma-platform/docs/canon` | The Uma Story Canon's home: pages, site, roster, names register, tools (UC59) | Uma Story Canon |
| `uma-platform/docs/canon/pages/calls.md` | Every canon call, UC1 onward, and what to settle next | Uma Story Canon |
| `uma-platform/docs/canon/roster.json` | The 90 enemy slots every book fills (UC28) | Uma Story Canon |
| `uma-platform/docs/canon/names.json` | The names register: each name's owner book (UC13) | Uma Story Canon |
| `uma-platform/docs/ecosystem` | These pages and this register | Uma Story Canon |
| `uma-platform/docs/decisions.md` | Cross-game decisions, P1 onward, append-only | uma-platform |

### The story books (private, never in git)

| Path | What it holds | Who writes it |
|---|---|---|
| `uma-story-authoring/content` | The story tree. Its README.md is the map | Uma Story Canon |
| `uma-story-authoring/content/farm/BOOK.json` | The Farm's map: every role's path, gate, receipt and live folder | Uma Story Canon |
| `uma-story-authoring/content/quest/BOOK.json` | Quest's map | Uma Story Canon |
| `uma-story-authoring/content/cyberpunk/BOOK.json` | Cyberpunk's map | Uma Story Canon |
| `uma-story-authoring/content/farm/book` | The Farm book: Lanternwell | Uma Farm Story |
| `uma-story-authoring/content/quest/book` | The Quest book: Elarion | Uma Quest Story |
| `uma-story-authoring/content/cyberpunk/book` | The Cyberpunk book: the Homestretch edition | Uma Cyberpunk Story |
| `uma-story-authoring/content/farm/story` | The Farm's released old book (release 25); stays until every reader moves | Uma Farm Story |
| `uma-story-authoring/content/cyberpunk/stories` | Cyberpunk's four-act book; the ranked campaign reads it | Uma Cyberpunk Story |
| `uma-story-authoring/content/ranker-handoff/current.json` | The Ranker's cast and party list, as the books read it | uma-platform |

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
| `uma-platform/content/authoring/ranker/plan.json` | The Ranker's plan: the official roster, the tiers, the parties, the enemy picks | The owner, in the Ranker |
| `uma-platform/content/authoring/ranker/neutral-roster/v2.json` | The private neutral roster feed mirrored by ranker:pull | Uma Roster Identity Cutover |
| `uma-platform/content/authoring/sprites` | Uma sprite sources and approvals | uma-platform |
| `uma-platform/content/release` | The local master data release | uma-platform |

## Links on this machine

Each is a folder junction. Never delete one while a reader still looks there.

| Link | Points to | Why |
|---|---|---|
| `uma-platform/content` | `U:/workspace/uma-platform/content` | Private content sits on the U: drive |
| `uma-art-authoring/content` | `U:/workspace/uma-art-authoring/content` | Private art sits on the U: drive |
| `uma-story-authoring/content` | `U:/workspace/uma-story-authoring/content` | The private books sit on the U: drive |
| `uma-story-authoring/content/canon` | `uma-platform/docs/canon` | Every gate, packet and pointer that names content/canon keeps working (UC59) |
| `uma-story-authoring/content/quest/stories` | `uma-story-authoring/content/quest/book` | Quest's importer, the Sandbox and two other games read the old path (UC49) |
| `uma-story-authoring/content/cyberpunk-edition` | `uma-story-authoring/content/cyberpunk/book` | Cyberpunk's edition importer defaults to the old path (CN36) |
| `uma-farm/content/story-authoring` | `uma-story-authoring/content/farm` | The game's session opens its book and canon from its own repo (UC51) |
| `uma-quest/content/story-authoring` | `uma-story-authoring/content/quest` | As above, for Quest |
| `uma-cyberpunk/content/story-authoring` | `uma-story-authoring/content/cyberpunk` | As above, for Cyberpunk |

## Live sites

Every site asks for the owner's sign-in. The health page names the running commit.

| Site | What | Health |
|---|---|---|
| [uma-farm.web.app](https://uma-farm.web.app) | Uma Farm | [build](https://uma-farm.web.app/api/health) |
| [uma-quest.web.app](https://uma-quest.web.app) | Uma Quest | [build](https://uma-quest.web.app/api/health) |
| [uma-cyberpunk.web.app/campaign](https://uma-cyberpunk.web.app/campaign) | Uma Cyberpunk | [build](https://uma-cyberpunk.web.app/api/health) |
| [uma-platform.web.app](https://uma-platform.web.app) | The Uma Platform app: the tiles below | [build](https://uma-platform.web.app/api/health) |
| [uma-platform.web.app/ranker](https://uma-platform.web.app/ranker) | Uma Ranker: tiers, parties, relationships | — |
| [uma-platform.web.app/ranker/enemies](https://uma-platform.web.app/ranker/enemies) | Enemies Authoring: one pick per slot for all three games | — |
| [uma-platform.web.app/character-art](https://uma-platform.web.app/character-art) | Uma Character Art | — |
| [uma-platform.web.app/enemy-art](https://uma-platform.web.app/enemy-art) | Uma Enemy Art | — |
| [uma-platform.web.app/story](https://uma-platform.web.app/story) | Uma Story: the books' review copies (parked, P150) | — |

## Local ports

Each name is a launch configuration in that repo's `.claude/launch.json`.

| Address | Launch name | In | What |
|---|---|---|---|
| http://127.0.0.1:4327 | `story-canon` | uma-platform | The Uma Story Canon's pages |
| http://127.0.0.1:4401 | `docs` | uma-platform | This docs folder; /ecosystem/site/ is this set |
| http://127.0.0.1:4402 | `atlas` | uma-platform | The atlas: every screen of the three games, graded, with its picture |
| http://127.0.0.1:6300 | `life-demo` | uma-platform | The bond half on its own: /next?game=farm&at=new, friends or dating |
| http://127.0.0.1:6310 | `life` | uma-platform | This docs folder for the Life track; /life/site/ is its definition and screens |
| http://127.0.0.1:4322 | `story-sandbox` | uma-platform | The Story Sandbox: Cyberpunk, Quest and Farm |
| http://127.0.0.1:4326 | `story-sandbox-edition` | uma-platform | The Sandbox on Cyberpunk's edition book |
| http://127.0.0.1:4325 | `story-sandbox-valley` | uma-platform | The Sandbox on the Farm's frozen old book |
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
| `gs://uma-platform-authoring` | `uma-platform-lm` | Backups: the books' snapshots under authoring/<game>-story/, the canon's under authoring/story-canon/, sprite sources | node docs/canon/snapshot.mjs, pnpm sprites:backup |
| `gs://uma-platform-content` | `uma-rpg` | The Platform app's data and every published look, portrait and splash | The app, and uma-art-authoring's publish |
| `gs://uma-platform-content/ranker-private/identity-registry/` | `uma-rpg` | The private Ranker crosswalk outside the mirrored prefix. Owner approval is required for agent row reads | Ranker initial roster installer |
| `gs://uma-platform-content/ranker/neutral-roster/` | `uma-rpg` | Versioned neutral roster feeds for game, story and art readers | Ranker initial roster installer |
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
| `@uma-platform/tiers` | [packages/tiers](../../packages/tiers) | The Ranker's model; private to this repo |

## Commands

### The canon and these docs

Run in `uma-platform`.

| Command | What it does |
|---|---|
| `node docs/canon/build.mjs` | Builds the canon's pages and refreshes the copy in every game's folder |
| `node docs/canon/names-check.mjs` | Finds a name one book uses and another owns |
| `node docs/canon/fronts.mjs` | Writes every game's BOOK.json, README.md and CANON.md |
| `node docs/canon/slices.mjs` | Checks every slice receipt |
| `node docs/canon/snapshot.mjs <game> <what>` | Packs a book and copies it to the private bucket |
| `pnpm docs:build` | Builds these pages and the path register's page |
| `pnpm docs:check --local` | Checks every link, path and page, siblings included |

### The Ranker and master data

Run in `uma-platform`.

| Command | What it does |
|---|---|
| `pnpm ranker:pull` | Mirrors the live Ranker to content/authoring/ranker |
| `pnpm ranker:pull --neutral` | Mirrors the canon roster and release bindings for Story and Art Authoring |
| `node scripts/ranker/roster-coverage.mjs [story-content]` | Counts official, DLC, excluded, outfit, enemy and cast coverage from a Ranker plan on stdin |
| `node scripts/ranker/neutral-roster.mjs <roster> <placement>` | Validates neutral roster files and writes the neutral export to stdout |
| `node scripts/ranker/install-initial-roster.mjs --story-content <books> --names <drafts>` | Checks first-install coverage. The explicit --install flag performs the create-only install |
| `pnpm release:publish --channel candidate` | Publishes master data for a read-back; then latest |
| `pnpm art:release uma-farm` | Packs, checks and promotes the Farm's portraits in master data |

### Art

Run in `uma-art-authoring`.

| Command | What it does |
|---|---|
| `pnpm gallery` | The Local Art Gallery on 4323 |
| `pnpm roster:check` | Compares all three rosters against the Ranker's export |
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
| `pnpm story:ship` | The old book's numbered releases |

### Uma Quest's story

Run in `uma-quest`.

| Command | What it does |
|---|---|
| `pnpm stories:stage-elarion` | Stages a campaign locally and reads it back |
| `node tools/story-delivery/publish-elarion.mjs inspect\|stage\|promote\|rollback` | The hosted publisher |
| `pnpm stories:import` | The first direction's importer |

### Uma Cyberpunk's story

Run in `uma-cyberpunk`.

| Command | What it does |
|---|---|
| `pnpm campaign:edition check\|pack\|select` | Checks and packs the edition book from its BOOK.json |
| `pnpm campaign:edition:hosted verify-local\|stage\|verify\|selection\|select` | The hosted publisher |
| `pnpm story:check` | The four-act book's check |
| `pnpm art:publish` | Art-only releases for a selected campaign |
