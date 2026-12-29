# Sessions and paths · who writes what, where

> **Status: 26 December 2026.** The story is written apart from all code, on the story machine: ChatGPT writes, **Uma
> Story Review** reviews and accepts, and the owner leaves verdicts. **Uma Story Canon** keeps the canon, the canon and
> story viewers and apps, and publishing. **Uma Overseer** keeps the plan and directs the sessions. The books live in the story home: the private `uma-story` folder beside the repos
> (never in git) and its one cloud copy, `gs://uma-platform-content/uma-story/`, on one layout ([authoring](authoring.md));
> its `README.md` is the map and its `AUTHORING.md` the lane's plan. The creative canon is the private uma-canon
> workspace and its cloud copy. Platform's canon tools stay in `uma-platform/docs/canon/`.

## The short answer

- **The story lane.** ChatGPT plans and writes every book and the golden stories, through packets, in one thread
  working the long runs. **Uma Story Review**, one Claude session on the story machine, reviews each handback against the canon, the
  voice page and the lines, and accepts it or names the blockers. Its packets are the GitHub issues labelled
  `lane:story`, and code sessions never take them.
- **Uma Story Canon** keeps the canon, the canon and story viewers and apps, and publishing: the two syncs and their
  copies in the bucket.
- **Uma Overseer** keeps the plan: the roadmap, the packets on GitHub, `uma-story/AUTHORING.md` and `AGENTS.md`, and the
  prompts. It takes a clash with the canon to the owner, and a change the owner approves comes to Uma Story Canon.
- **Every game's folder looks the same:** the front (`README.md`, `BOOK.json`, `CANON.md`, `canon/`), the book in
  `book/`, and everything earlier in `archives/`.
- **One shared canon:** the private uma-canon workspace, read in the canon viewer, with one cloud copy that every session
  pulls and pushes ([a session's copy](#a-sessions-copy-of-the-canon)). The story lane reads each game's `CANON.md`
  before its next packet, and asks the owner for any change to the canon.
- **Roles and review.** The author never gives the only verdict on their own work: ChatGPT writes, Uma Story Review
  accepts, and the owner decides the canon and unresolved creative direction.

## The story lane's sessions

| | Uma Story Canon | ChatGPT, the writer | Uma Story Review |
|---|---|---|---|
| **Owns** | uma-canon, `uma-platform/docs/canon/`, the canon and story viewers and apps, the two syncs, the story home's `README.md` and `CLAUDE.md`, every game's front and its `CANON.md` | The open packets it runs, in `uma-story/books/<game>/book/packets/` and `uma-story/golden/<game>/packets/` | Each packet's review, the receipts in `book/kit/slices/`, and "Where it stands" in `AUTHORING.md` |
| **Start here** | `canon/README.md`, the uma-canon pages | `uma-story/AGENTS.md`, then `AUTHORING.md` | `uma-story/CLAUDE.md`, then `AUTHORING.md` |
| **Writes** | Pages, shared world-building, standardization, the tools | Bibles, registers, kit and gates, text, handbacks | Reviews, acceptances, the lane's GitHub comments, by path and count |
| **Never** | A book's text | Its own acceptance, the games' code, the canon, GitHub | The story, the games' code, the canon |
| **Gates** | `names-check.mjs` | Each book's own (`book/kit/`), and `packages/stand-in-story/scripts/check.ts` for the golden stories | The same, to accept |
| **History** | The canon bucket's versions | The story bucket's versions | The story bucket's versions |

Code sessions, on the code machine, read the canon and the story and never write in either. Uma Overseer keeps the
plan ([sessions](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/sessions.md)). The roadmap gives the
[order](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-story-lane-beside-every-slice)
and links every issue.

## What's shared, and where it lives

| What | Where | Who changes it |
|---|---|---|
| The cast's names | The canon's `registers/heroines.json`, which the roster feed copies (`pnpm roster:build`, [#400](https://github.com/luismlorenzana/uma-platform/issues/400)) | Uma Story Canon, on the owner's word. A book's registers follow through a story packet |
| The tiers, parties, game casts and relationships | The roster feed; its handoff, read by the books' gates beside the books (`books/ranker-handoff/`) | Nobody: they stay as roster revision 2 has them. A change is the owner's decision |
| The books and the golden stories | The story home: `uma-story/` and `gs://uma-platform-content/uma-story/`, read in the story viewer (http://127.0.0.1:4329) or Uma Story (https://uma-platform.web.app/story) | The story lane: ChatGPT writes, Uma Story Review accepts |
| The creative canon | The private uma-canon workspace: `pages/` and `games/<game>/`, kept in `gs://uma-platform-content/canon/` and read in the canon viewer (http://127.0.0.1:4328) or Uma Canon (https://uma-platform.web.app/canon) | The canon session, on the owner's word |
| The enemy roster | `uma-canon/registers/roster.json`, built by `roster.mjs` from Cyberpunk's accepted register | The canon session; each book fills the slots by id |
| The names | The Names page's signature lists in uma-canon; `names-check.mjs` reads them, and `--sync` keeps the copy the story checker reads, `uma-canon/registers/names.json` | The session that coins or renames a name |
| The tools | `docs/canon/`: `build.mjs`, `roster.mjs`, `names-check.mjs`, `fronts.mjs`, `move.mjs <plan>`; `tools/canon-viewer/` and `tools/story-viewer/` (each a viewer and a sync) | The canon session; every session pulls and pushes |

## Before every packet

Before planning, writing, drawing or reviewing a packet, every story and art session applies the canon's [original art and story](http://127.0.0.1:4328/#/heroines/original-art-and-story) rule to the work and its creative references. Carry this rule in each brief.

## A session's copy of the canon

| Step | How |
|---|---|
| **Sign in** | Nothing new: the owner's gcloud sign-in on this machine. The sync scopes gcloud to the `default` configuration and project `uma-rpg` with environment variables, and never changes the active account. If gcloud asks for a sign-in, the owner signs in; a session never does |
| **Get it** | From uma-platform, `node tools/canon-viewer/sync.mjs pull`: it makes the sibling `uma-canon` folder if it's missing, else brings in what changed |
| **Before work** | `sync.mjs status`, then `pull`. A pull keeps edits not pushed yet, and stops when a page changed on both sides |
| **After a change** | `sync.mjs push`. It stops while the bucket has changes this folder doesn't: pull first |
| **Read it** | The canon viewer on this machine (`node tools/canon-viewer/serve.mjs`, http://127.0.0.1:4328), or Uma Canon anywhere, signed in (https://uma-platform.web.app/canon) |
| **History** | The bucket keeps every earlier version of each file, and a deleted file for seven days |
| **Cloud sessions** | No canon: it never leaves the owner's sign-in |

## A session's copy of the story

The same steps, with the story's own commands. Run them from uma-platform.

| Step | How |
|---|---|
| **Get it** | `node tools/story-viewer/sync.mjs pull`: it makes the sibling `uma-story` folder if it's missing, else brings in what changed |
| **Before work** | `sync.mjs status`, then `pull`. A pull keeps edits not pushed yet, and stops when a file changed on both sides; verdicts merge item by item |
| **After a change** | `sync.mjs push`. It stops while the bucket has changes this folder doesn't: pull first |
| **Read it** | The story viewer on this machine (`node tools/story-viewer/serve.mjs`, http://127.0.0.1:4329), or Uma Story anywhere, signed in (https://uma-platform.web.app/story) |
| **Release it** | The packs (uma-platform #276) compile accepted text into each game's own bucket. Games never read the home |
| **History** | The bucket keeps every earlier version of each file, and a deleted file for seven days |

## How a change to the canon travels

```
The owner marks a page  →  the canon session edits the page
→  the canon viewer shows it at once
→  node tools/canon-viewer/sync.mjs push  →  Uma Canon shows it
→  node docs/canon/names-check.mjs  →  node docs/canon/fronts.mjs (after a book moves)
→  the story lane pulls it (sync.mjs pull), and its next packet carries it
```

## roster notes

- **System names** (Arclight, Nacre, Cindervale, Far Meridian, Virelai) are Cyberpunk's systems and the roster's labels
  for every book's party roots and the roster's courts. Outside Cyberpunk they appear only in writers' tables.
