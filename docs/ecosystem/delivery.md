# How things go live

> **Status: 21 December 2026.** Five kinds of release, each on its own route. Nothing here needs the owner's hands
> except an approval or a look on the phone.

## The five routes

| What ships | Starts in | Goes live when | Proof |
|---|---|---|---|
| **Code** | A game's repo, or here for the Platform app | A push to `main` passes CI and deploys | `/api/health` shows the commit |
| **Story** | A book's accepted receipt | The game's publisher moves its pointer | The game's readback, and a fresh and a returning profile |
| **Character art** | An approved picture | The publisher updates the index; the game's release binds it | A readback of the index by hash |
| **Master data** | The importers here | `latest` moves, after a candidate is read back | The release id in the channel |
| **Shared packages** | A changeset here | The release workflow publishes; each game pins the exact version | The version in the game's lockfile |

## Story: from a receipt to a phone

<div class="cols">
<div class="col farm"><b>Uma Farm</b>compile-checked → prepare → readback → publish (stage) → publish --select. The bucket's pointer is <code>release.json</code>; the previous pointer and book are archived first.</div>
<div class="col quest"><b>Uma Quest</b>stage locally → inspect → stage → promote. The selection names an immutable manifest; rollback needs only the promotion's receipt.</div>
<div class="col cyber"><b>Uma Cyberpunk</b>check → pack → verify-local → stage → verify → select. A select names the prior release and the pointer's exact generation.</div>
</div>

All three follow the same four gates, from the shared
[rollout plan](https://github.com/luismlorenzana/uma-quest/blob/main/docs/three-game-rollout.md):

| Gate | Passes when |
|---|---|
| **1 · Release and resume** | A candidate can open, save, resume and go back |
| **2 · Play the two halves** | Dates and battles run on their own clocks, and a retry never pays twice |
| **3 · Accept and stage the book** | The story receipt and the art approval match the candidate, byte for byte |
| **4 · Promote on its own** | The switch is made, then checked with one fresh and one returning profile |

**Why there are two keys.** The story receipt says these words are accepted. The Standard Art approval says these
pictures are. Neither covers the other.

**Why saves are safe.** A save records the release it started on. A new one is taken up only when nothing is in progress,
and only if it names the save's release as its predecessor. An open scene, date or fight finishes on its old release.

## Code

| Repo | To land a change | What a push to `main` does |
|---|---|---|
| **uma-platform** | Straight to `main`, or a branch and a pull request for a delegated agent | Runs CI; deploys the Platform app when `apps/` or its packages change; publishes packages after a version commit |
| **uma-farm** | A pull request through protected CI | Deploys `farm-api` and the site |
| **uma-quest** | A pull request through protected CI | Deploys `quest-api` and the site |
| **uma-cyberpunk** | A pull request through protected CI | Deploys `cyber-api` and the site |
| **uma-story-authoring**, **uma-art-authoring** | Their default branch, `feat/initial-preview` | Runs CI. Nothing deploys |

- **A docs-only merge deploys no game.** All three deploy workflows skip `docs/**` and `*.md`, so a live build can be older
  than the newest commit on `main`.
- **Each deploy signs in for its own repo's `main` only,** and each app has its own service account.
- **CI refuses private content** (`check-private-content` or `check-private`), so a book, a pack or a picture can't be
  committed by accident.
- **uma-platform and uma-quest are private,** so their CI uses the account's free Actions minutes. The public repos' doesn't.

## Shared packages

1. The change, with a changeset (`pnpm changeset`): a patch for a fix, a minor for anything visible.
2. On `main`: `pnpm version-packages`, commit, push. The release workflow publishes to GitHub Packages.
3. Each game pins the exact version when it wants it. No game is moved by surprise.

| Package | Newest | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|---|
| `uma-data` | 1.12.0 | 1.12.0 | 1.11.0 | 1.12.0 |
| `uma-art` | 2.31.0 | 2.31.0 | 2.28.0 | 2.29.0 |
| `uma-kit` | 0.20.1 | 0.20.0 | 0.18.0 | 0.19.0 |
| `uma-stage` | 0.10.0 | 0.10.0 | 0.3.0, and 0.10.0 for dialogue | 0.10.0 |

`uma-server` is at 0.2.0 and `uma-work` at 0.1.0. A change to what the kit draws is a "Both apps:" request
([change protocol](../change-protocol.md)).

## Master data

`pnpm release:publish --channel candidate`, read it back with the client, then `latest`. Every file is named by its hash
and nothing is overwritten. A change that removes or renames something a live game reads needs the owner's yes first
([master-data.md](../master-data.md)).

## Roster changes

| Step | Where |
|---|---|
| The owner changes the cast, tiers or parties | The owner's roster tool, outside this repo; it writes a new feed revision |
| `pnpm roster:pull` | Mirrors the canon roster and installed release bindings into the local authoring cache |
| Each book, album and game | Pins the revision it took. The first release pins 1664, and party revision 575 |

A tier move changes nothing live by itself. Each reader takes a newer revision on purpose.

## Backups

| What | Where | How |
|---|---|---|
| **Canon and Platform docs** | Private uma-canon workspace and Platform Git | Edit creative source in uma-canon and commit operational docs in Platform |
| **The books and golden stories** | `gs://uma-platform-content/uma-story/`, versioned | `node tools/story-viewer/sync.mjs push`, after every change |
| **Platform's own authoring** (sprites, the roster feed) | `gs://uma-platform-authoring` | `pnpm sprites:backup` |
| **Character art masters** | This machine only | By the owner's choice (P165, P177) |
| **Saves** | Each game's database, with point-in-time recovery | Automatic |
| **Live releases** | Kept in their buckets; nothing is overwritten | Automatic |

## Cloud

Everything runs in two Google Cloud projects: `uma-platform-lm` (master data and backups) and `uma-rpg` (every app). Each
API sleeps when idle and never runs more than one copy, so it stays in the free tier. The pieces are listed in
[paths](paths.md#cloud); the Platform's are in [infrastructure](../platform-app/infrastructure.md). A daily report of
storage is in the Platform app ([storage](../platform-app/storage.md)).
