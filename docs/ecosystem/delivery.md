# How things go live

> **Status: 29 December 2026.** Each game goes live on its production site at every [milestone](roadmap.md#milestones-where-every-session-stops)'s stop,
> and all three went live at M1's, on 26 December, and at M2's, on 27 and 28 December. Between stops, only a
> [fix deploy](roadmap.md#where-unplanned-work-goes) goes out, for something broken on a live site. Only the Platform app
> deploys on a merge; a game's merge deploys nothing. Nothing here needs the owner's hands except an approval, or playing the live games.

## The routes

| What ships | Starts in | Goes live when | Proof |
|---|---|---|---|
| **Code** | A game's repo, or here for the Platform app | A pull request merges to `main`, CI passes and the deploy runs | The deploy run's site checks |
| **Story** | A book's accepted text, and the golden roads and campaign | A checked pack is released to the game's bucket ([packs](https://github.com/luismlorenzana/uma-platform/issues/276)) | The pack's checks, and the game loading it |
| **Character art** | An approved picture | The publisher updates the index; the art library binds it ([art](https://github.com/luismlorenzana/uma-platform/issues/280)) | A readback of the index by hash |
| **Master data** | The importers here | `latest` moves, after a candidate is read back | The release id in the channel |
| **Shared packages** | A changeset here | The release workflow publishes; each game pins the exact version | The version in the game's lockfile |
| **A milestone's stop** | The roadmap's milestone | Its last packet closes, and the coordinating session runs each game's production deploy ([deploys](https://github.com/luismlorenzana/uma-platform/issues/288)) with `what` set to the milestone; the owner's yes of 26 December covers every stop | The deploy's site checks, then the owner playing the live game |
| **A fix deploy** | An `unplanned` issue in the current milestone, for something broken on a live site | Its pull request merges, and the coordinating session runs `live.yml` with `what=fix`, on the same standing yes. Anything that isn't broken waits for the stop ([the rule](roadmap.md#where-unplanned-work-goes)) | The deploy's site checks |
| **A game's launch** | Its launch packet | The owner's yes, once it meets [the bar](roadmap.md#the-bar-for-launch) | The last production deploy ([deploys](https://github.com/luismlorenzana/uma-platform/issues/288)). A rollback redeploys the previous stop's tag |

## Story: from the book to the game

One route for all three games:

1. **The book,** in `uma-story/books/<game>/`, written by ChatGPT and accepted by Uma Story Review, in the story lane.
2. **The golden roads and campaign,** in `uma-story/golden/<game>/`, for every Heroine and chapter not yet written
   ([golden](https://github.com/luismlorenzana/uma-platform/issues/277)).
3. **Compile** in [`tools/packs/`](../../tools/packs/README.md), from the registers, the golden stories and accepted text only.
   A book says what's accepted with its receipts, and anything else plays golden.
4. **Check** before release: every name belongs to its game, everything a scene mentions is there, the golden text keeps the
   voice page's numbers, and every Heroine has a road to play.
5. **Release** to the game's own bucket: `pnpm pack:release <game> dev` while it's built. `prod` gets the very release that was
   checked on `dev`, at a milestone's stop, on the owner's standing yes.

**Why there are two keys.** The story's acceptance says these words are accepted. The art approval says these pictures
are. Neither covers the other.

**Why saves are safe.** A save records the release it started on. A new one is taken up only when nothing is in progress,
and only if it names the save's release as its predecessor. An open scene, date or fight finishes on its old release.

## Code

| Repo | To land a change | What a merge to `main` does |
|---|---|---|
| **uma-platform** | A branch and a pull request | Runs CI; deploys the Platform app when `apps/` or its packages change; publishes packages after a version commit |
| **uma-farm**, **uma-quest**, **uma-cyberpunk** | A branch and a pull request through protected CI | A merge deploys nothing. Production changes only at a milestone's stop, or in a fix deploy for something broken live, through `live.yml`, and there's no staging or preview. Live since M1's stop, 26 December: hosting only, saves on the device. M2's, 27 and 28 December: each game's API as well, on its released story pack, with saves on the server. Four deploys followed on 28 and 29 December, the last `live-2026-12-29-6` ([M2's closeout](roadmap.md#done-m2-the-bond-half)) |
| **uma-art-authoring** | Its default branch, `feat/initial-preview` | Runs CI. Nothing deploys |

- **Each deploy signs in for its own repo's `main` only,** and each app has its own service account.
- **CI refuses private content** (`check-private-content` or `check-private`), so a book, a pack or a picture can't be
  committed by accident.
- **uma-quest is public,** like the other two games (the owner, 26 December), so its CI costs no Actions minutes. Check
  locally first, and watch one run.

## Shared packages

1. The change, with a changeset (`pnpm changeset`): a patch for a fix, a minor for anything visible.
2. On `main`: `pnpm version-packages`, commit, push. The release workflow publishes to GitHub Packages.
3. Each game pins the exact version when it wants it. No game is moved by surprise.

The newest versions are in [the README](../../README.md). The foundation's audit gives the new games one version list,
with a test that fails on drift ([audit](https://github.com/luismlorenzana/uma-platform/issues/271)). A change to what
the kit draws is a "Both apps:" request ([change protocol](../change-protocol.md)).

## Master data

`pnpm release:publish --channel candidate`, read it back with the client, then `latest`. Every file is named by its hash
and nothing is overwritten. A change that removes or renames something a game reads needs the owner's yes first
([master-data.md](../master-data.md)).

## Roster changes

| Step | Where |
|---|---|
| The owner changes the cast, tiers or parties | The owner's roster tool, outside this repo; it writes a new feed revision |
| `pnpm roster:pull` | Mirrors the canon roster and the albums' groups into the local authoring cache |
| Each book, album and game | Pins the revision it took |

A tier move changes nothing by itself. Each reader takes a newer revision on purpose.

## Backups

| What | Where | How |
|---|---|---|
| **The canon** | `gs://uma-platform-content/canon/`, versioned | `node tools/canon-viewer/sync.mjs push`, after every change |
| **The books and golden stories** | `gs://uma-platform-content/uma-story/`, versioned | `node tools/story-viewer/sync.mjs push`, after every change |
| **Platform's own authoring** (sprites, the roster feed) | `gs://uma-platform-authoring` | `pnpm sprites:backup` |
| **Character art masters** | This machine only | By the owner's choice |
| **Saves** | None today: the old ones were deleted with the old games. The new games' come with the [save packet](https://github.com/luismlorenzana/uma-platform/issues/275) | — |
| **Releases** | Kept in their buckets; nothing is overwritten | Automatic |

## Cloud

Everything runs in two Google Cloud projects: `uma-platform-lm` (master data and backups) and `uma-rpg` (every app).
Today only the Platform app has an API; each new game's comes with its packets. An API sleeps when idle and never runs
more than one copy, so it stays in the free tier. The pieces are listed in [paths](paths.md#cloud); the Platform's are
in [infrastructure](../platform-app/infrastructure.md). A daily report of storage is in the Platform app
([storage](../platform-app/storage.md)).
