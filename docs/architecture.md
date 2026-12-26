# Uma Games — Architecture

How the Uma games share code and data. **This doc is the source of truth for anything shared between repos.** For the
whole picture today (the games, the story, the art, the sessions, every path), start at [ecosystem](ecosystem/README.md). Each game repo
owns its own design docs for everything else. The order of work is in the [roadmap](ecosystem/roadmap.md).

## 1. Repos

| Repo | Role | Owns |
|---|---|---|
| `uma-platform` | Shared foundation | Master data pipeline and releases, shared packages, original art, the story canon ([canon](canon/README.md)), the Uma Platform app, this cross-game plan |
| `uma-farm` | Game | Uma Farm: a city life sim with magical-girl battles ([its battle spec](https://github.com/luismlorenzana/uma-farm/blob/main/docs/rpg/definition.md)) |
| `uma-quest` | Game | Uma Quest: a sword-and-sorcery party RPG ([its battle spec](https://github.com/luismlorenzana/uma-quest/blob/main/docs/rpg/definition.md)) |
| `uma-cyberpunk` | Game | Uma Cyberpunk: ship life and tactical battles ([its battle spec](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/rpg/definition.md)) |
| `uma-story-authoring` | Retired | Its books moved to the story home, `uma-story` beside the repos and `gs://uma-platform-content/uma-story/` ([guide](ecosystem/story-authoring.md)) |
| `uma-art-authoring` | Authoring | The Art Gallery and publisher, and the private art in its git-ignored `content/` ([guide](ecosystem/art-authoring.md)) |

All are under `github.com/luismlorenzana`. uma-platform, uma-farm, uma-cyberpunk, uma-story-authoring and
uma-art-authoring are public, with no original-game content, canon, story text or character art in git. uma-quest is
private. Everything is personal and never distributed.

**Each game stands alone**: its own save format, game rules, game-only content, docs, decisions and release
cycle. The three share one Google Cloud project, `uma-rpg`, with every piece of their own. Games never import from each
other and never read each other's saves; what they share is one small cross-game record
([the packet](https://github.com/luismlorenzana/uma-platform/issues/285)). Every game starts with fresh saves.

uma-platform also runs **the Uma Platform app** ([design](platform-app/README.md)): one signed-in site for the
platform's own tools, in the `uma-rpg` project with every piece its own, like the games. It reads master data and what the
games publish, and writes only to its own bucket.

Character Art uses `character-art/<universe>/<group>/<soul-id>/<category>` for the canon roster. The five neutral
placement groups supply membership and order for official Tiers 1–4. Publication writes
`character-art/<universe>/<group>/<category>/board-index.json` with checksum-pinned references to approved media.
The compatibility reader resolves earlier publication records. Enemy Art uses `enemy-art/<universe>/<category>`
and the separate Enemies Authoring roster.

`uma-planner` is **not part of this initiative**. It may be used once as a source for initial loads into
uma-platform. It never consumes uma-platform.

## 2. Master data

### 2.1 Scope

The shared data package defines schemas and release readers. [Original authoring](http://127.0.0.1:4328/#/heroines/original-art-and-story) governs Farm, Quest, and Cyberpunk. Canon supplies original character names and soul IDs. The [neutral roster feed](platform-app/neutral-roster.md) supplies placements; catalog and import adapters stay private.

| Set | Catalog family | Holds |
|---|---|---|
| Characters | `characters` | Private catalog records |
| Outfits (trainee cards) | `character-cards` | Base stats, growth rates, aptitudes, rarity, skills, release dates |
| Support cards | `support-cards` | Type, rarity, effects, unique effects, granted skills, how obtained |
| Skills | `skills` | Kind, conditions, costs, icons |
| Scenarios | `scenarios` | Release order, identity, icons |
| Races and courses | `races`, `racetracks` | Grade, surface, distance, venue, course layout |
| Career objectives | `ura-objectives` | Per character |
| Art | Catalog previews | Icons, portraits, and other reference media |

**Rule: master data stays neutral.** Each game owns its interpretations and authored overlays, and a field that only
makes sense inside one game's rules belongs in that game's adapter (§2.4).

### 2.2 Pipeline and releases

```text
The upstream catalog + owner overrides ── pnpm data:import ──▶ normalized packs     ─┐
image sources ─────────────── pnpm assets:import ▶ WebP art + atlases   ─┼─ pnpm release:publish ─▶ private bucket
approved sprite revisions ─── pnpm sprites:pack ─▶ outfit-sprites ──────┤
enemy boards + approved keys ─ pnpm enemies:pack ▶ enemies, enemy-keys  ─┘
```

- **Original-game content never goes in git or on a public host** (the owner-written story canon in `docs/canon` is not
  original-game content). Packs, images and caches live only in the
  gitignored `/content/` folder locally and in the private bucket in production. Test fixtures are small and synthetic.
- A release is a **content-addressed manifest**: every file is named by its hash, the manifest
  lists them, files upload before the manifest, and old files are kept.
- Bucket layout (final; every set and field is in [master-data.md](master-data.md)):

  ```text
  files/data/<set>.<hash16>.json        one per master set, plus the art index (data/art.<hash16>.json)
  files/atlases/<family>-<n>.<hash16>.webp
  files/art/<family>/<key>.<hash16>.webp
  manifests/v<major>/<version>.json     one per release, immutable
  channels/v<major>/latest.json         points at the newest release for that schema major
  ```

  Files and manifests are never overwritten or deleted; moving the channel is the only replace. The release client in
  `uma-data` reads channel → manifest → files and checks every hash.
- Each game's API service account gets **read-only** access to the bucket. Games serve master data to their web app
  through their own logged-in API.

### 2.3 Versioning: import once, available everywhere

- `@luismlorenzana/uma-data` carries the schema (types and runtime validators) and the release client. Its major
  version is the **schema major**.
- **Games follow `latest` automatically within the schema major they were built for.** New characters, cards, skills
  and scenarios are additive, so they reach every game without a code change.
- A breaking schema change bumps the major. A game picks it up only when it upgrades the package. Until then it keeps
  the last release of its old major.
- A game may pin a specific release for testing or rollback.

### 2.4 Stable IDs and adapters

- Games refer to master records **only by stable IDs**: character, outfit, card, skill, scenario and race. These are
  the original game's IDs.
- Saves store IDs plus the game's own progress, never copies of master records. A save stays valid when a release
  corrects a record.
- Each game has **one adapter module** that turns master records into its own shapes. Uma levels, classes, stats and
  unlocks are per game: leveling an Uma in one game changes nothing in another.
- Games handle IDs they don't know (new release, old client) and IDs that vanish (record removed) without crashing.

## 3. Shared code

### 3.1 Distribution

- Packages publish privately to **GitHub Packages** under `@luismlorenzana/*` (GitHub Packages requires the scope to
  match the account), versioned with **Changesets**.
- Each game depends on exact versions and upgrades on its own schedule.
- Shared code changes in a uma-platform session and ships as a new version. To try a change in a game before
  publishing, link it locally (`pnpm link`) and never commit the link.
- Game CI installs packages with a token that has `read:packages`.

### 3.2 The libraries

The one map of the shared code. Every library was checked on 26 December 2026 against what the new games need: the canon,
[Life's definition](life/definition.md) and the three battle specs. "The games" means all three.

| Library | What it's for | Who uses it | Next |
|---|---|---|---|
| **`uma-engine`** | The game's spine: ids, content packs, scenes and their player, saves on the device and online, the art resolver, the rules runner, and the React app a game mounts (`GameApp`, `useGame()`) | The games, uma-life, uma-stand-in-art's tests, `stand-in-story` | Saves ([#275](https://github.com/luismlorenzana/uma-platform/issues/275)), packs ([#276](https://github.com/luismlorenzana/uma-platform/issues/276)), the bar contract ([#283](https://github.com/luismlorenzana/uma-platform/issues/283)), pictures ([#280](https://github.com/luismlorenzana/uma-platform/issues/280)) |
| **`uma-life`** | The bond half: the day, the evening's four lights, moods, dates, festivals and her page, with a simulator for each game | The games | Life in the new games ([#284](https://github.com/luismlorenzana/uma-platform/issues/284)) |
| **`uma-kit`** | The app around a game: theme tokens, buttons, sheets, the frame, Google sign-in, updates and content loading | The games, the Uma Platform app, uma-stage | The game shell ([#278](https://github.com/luismlorenzana/uma-platform/issues/278)), the cast's pages ([#282](https://github.com/luismlorenzana/uma-platform/issues/282)) |
| **`uma-stage`** | The HD-2D world in three.js: places and battles, sprites, light and fog, and full-frame dialogue | The games, the Uma Platform app's Look, `scripts/kit-art` | Walking a place on a phone ([#281](https://github.com/luismlorenzana/uma-platform/issues/281)) |
| **`uma-server`** | The NestJS API: the sign-in guard and owner allowlist, content, and saves | The games' APIs, the Uma Platform app's API | One API for the three games ([#274](https://github.com/luismlorenzana/uma-platform/issues/274)) |
| **`uma-data`** | Master data: its types, validators and release client | The data and art pipelines, the Uma Platform app, uma-stage, uma-kit's content loading | Kept as it is |
| **`uma-art`** | Original pixel art and HD-2D kits, drawn in code | The games, the Uma Studio | Kept as it is |
| **`uma-stand-in-art`** | A picture drawn in code for any slot. A fallback only, for a slot whose approved art doesn't exist yet | The games, through the art resolver | Fallback rules ([#280](https://github.com/luismlorenzana/uma-platform/issues/280)) |
| **`stand-in-story`** (private) | The golden stories' format, checker and compiler | The story lane, and the packs | The golden campaign ([#277](https://github.com/luismlorenzana/uma-platform/issues/277)) |
| **`art-library`** (private) | The published art library's names and paths | The Uma Platform app, the data pipeline | Kept as it is |

**Retired on 26 December 2026:** `uma-work`, the timed jobs, queues and Speed Tickets of the dormant games, which no new
game's spec asks for; and with it uma-kit's `/work`, `/hub`, `/album` and `/roster`, its tab bar and side panel, and its shop,
warehouse, account and profile frames. Published versions stay on GitHub Packages.

**What stays each game's own:** its worlds, places and words, its battle and its numbers, and its look.

### 3.3 One list of versions

[`packages/engine/versions.json`](../packages/engine/versions.json) says which version of every library the three games use.
Outside libraries are raised there by hand; `pnpm version-packages` writes the Uma packages' own versions into it, and a test
here fails when it's behind. Each game's own test checks its package files against the list and fails when one drifts.

### 3.4 Extract on second use

What two games need alike is built once, here. No shared package is created before a game needs it.

## 4. Game baseline

Every game is built on one stack, which runs well on the owner's iPhone.

| Layer | Choice |
|---|---|
| Tooling | pnpm 10, Node 22, Turbo, TypeScript strict with `noUncheckedIndexedAccess`, Vitest |
| Web | React 19, Vite, Tailwind 4, Motion (`LazyMotion strict`), Zustand + Dexie, TanStack Query for network data only, PWA |
| Canvas scenes | **three.js**, through uma-stage |
| API | NestJS on Cloud Run: `AuthGuard` (Firebase token + owner allowlist), save and sync, content proxy |
| Hosting | Firebase Hosting, one site a game, in the `uma-rpg` project, isolated |
| Deploy | GitHub Actions with keyless Workload Identity Federation |

Rules every game keeps:

- Mobile first, in landscape at 844×390: 44 pt touch targets and safe-area padding.
- Main JS ≤ 180 KB gzip. Engines, Firebase and scenes are lazy-loaded.
- One canvas engine alive at a time, destroyed when its screen closes and paused when hidden.
- Game rules are pure and tested. Scenes only play back the events the rules produce.
- Text-heavy UI (menus, HUD, forecasts) stays in React, layered over the canvas.
- Every animation uses elapsed time, never frame counts.
- `lint` is a TypeScript type-check (`tsc --noEmit`) per package, with no ESLint. `turbo.json` sets
  `agentGuidance: false`, so Turbo never writes into `AGENTS.md`.

## 5. Original art

- **No paid asset packs, ever.** Claude authors the kits from references, with free CC0 kits as reference and raw
  material.
- `assets/` holds art made for these games: tilesets, Hub and farm maps (Tiled or LDtk), buildings, crops, UI frames,
  icons and effects. It's original, so it lives in git.
- Pixel families come from **generator scripts**: `scripts/pixel-art` draws from code without dependencies (`pnpm art:draw`). Full-colour props, kits and foes use authored masters and a deterministic export; `scripts/authored-art` exports held items and emotes (`pnpm art:props`) and world kits (`pnpm art:kits <kit-id>`). Masters and prompts for original art are committed; character-derived masters stay private.
- Uma characters use the original chibi and bust art from master data. **Uma sprites** are drawn from that art,
  so they're private like it: authored in `content/authoring/sprites/` to [the sprite format](sprites/format.md), and
  published only in the master-data release's `outfit-sprites` family ([the pipeline](sprites/pipeline.md)). Their
  props and emote bubbles are original, so they're uma-art. Original art never contains copied game art.

## 6. Infrastructure (runbook in `infra/README.md`)

| Thing | Value |
|---|---|
| GCP project | `uma-platform-lm` (`uma-platform` was taken) |
| Bucket | `gs://uma-platform-master-data`: private, `us-central1`, uniform access, public access prevention on |
| Authoring backup | `gs://uma-platform-authoring`: private, `us-central1`, uniform access, public access prevention, object versioning and default seven-day soft delete; owner approved 2026-11-08. No game service accounts granted access. Rebuildable model/binary/dependency caches excluded |
| Read access | Each game's Cloud Run service account: `roles/storage.objectViewer` on the bucket, granted when its API is made; `platform-api-runtime`, the Uma Platform app's, has it |
| Publishing | From the owner's machine, with gcloud scoped by environment variables |
| The Uma Platform app | In project `uma-rpg`: site `uma-platform`, Cloud Run `platform-api`, bucket `gs://uma-platform-content`; `platform-api-runtime` reads the master bucket, and uma-quest's `traveler-keys/` under an IAM condition ([infrastructure](platform-app/infrastructure.md)) |

**Local gcloud has two accounts, and the active one is the owner's work account. Never change it.** Scope every command
with `CLOUDSDK_ACTIVE_CONFIG_NAME` and `CLOUDSDK_CORE_PROJECT`, never `gcloud config set`.

## 7. Working across repos

- A session works inside one repo. Each repo has `README.md`, `AGENTS.md` (all agents) and `CLAUDE.md`.
- Cross-game architecture and the roadmap live here in `docs/`; each game's design lives in its own docs. No repo keeps a
  decision log: a call goes into the doc it changes.
- A game session that needs a shared change writes it down for a uma-platform session instead of editing shared code
  in place.

Local character and enemy art authoring lives in `uma-art-authoring`. The books and the golden default stories live in
the private story home (`uma-story`, synced to `gs://uma-platform-content/uma-story/`), read in the story viewer. The Platform owns
shared packages and master-data releases, and each game owns its story parser and game release.
