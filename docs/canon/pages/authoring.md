# Authoring · one layout, one path, every book

> **Status: UC39, UC40, UC49, UC51, 18 December 2026; the canon's home, UC59, 21 December.** The owner's notes asked for one folder layout and one publishing
> structure, then for a full cleanup: every earlier pass in archives and one structure for all three books. All three books
> are in the layout: the Farm and Quest moved at the cleanup, Cyberpunk once the game reported its import (UC43). `BOOK.json` says where every role is today, and
> `content/README.md` is the map.

## The short answer

- **Every game's folder looks the same** (UC39): `content/farm/`, `content/quest/` and `content/cyberpunk/`, each with
  the same front and the same book layout.
- **The front is in place now:** `README.md` (the game's front page), `BOOK.json` (the map), `CANON.md` (the book's
  sync list) and `canon/`, a read-only copy of these pages that rebuilds with them.
- **The book lives at `content/<game>/book/`,** with the same folders in every game. **Everything earlier goes to
  `content/<game>/archives/`** (UC49), read only, with an index; a finished packet goes to `book/archives/packets/`.
- **Live paths and links:** a path a game, a Sandbox or an import still reads stays until that reader moves; where an
  outside reader looks at a moved path, a link (a directory junction) stays there.
- **Nothing moves under running work.** The Farm moved at its re-pin, Quest at the cleanup and Cyberpunk after the game
  reported its GH6 and GH7 import (all 18 December). The last Cyberpunk plan, the four-pillars handoff and the four-act
  book into archives, is held while a ChatGPT process holds that folder.
- **One publishing path** (UC40). The game imports `text/` with its own tool. Every accepted state is snapshotted the
  same way, locally and to the authoring bucket. A handoff to the game is a packet like any other.

## The layout

```
content/
├─ README.md              the map of the whole tree
├─ canon                  LINK to uma-platform/docs/canon/ (UC59): the shared canon, its pages and tools
│                         (build, roster, names-check, snapshot, fronts, slices, move, and the plans in moves/)
├─ archives/canon/        the canon's snapshots, and its folder as it was before it moved
├─ ranker-handoff/        the Ranker's cast, parties and web
└─ <game>/                farm · quest · cyberpunk
   ├─ README.md           the game's front page
   ├─ BOOK.json           the map: every role's path
   ├─ CANON.md            this book's canon sync list
   ├─ canon/              a read-only copy of the canon
   ├─ book/               the current book
   │  ├─ README.md        its state, and how to read it
   │  ├─ calls.md         its own calls (W, QN, CN)
   │  ├─ bibles/          prose: world, peoples, foes, rules
   │  ├─ registers/       data: sheets, roster fill, calendar
   │  ├─ kit/             gates and tools: check, accept
   │  ├─ packets/<ID>/    prompt.md · brief.md · review.md
   │  ├─ text/            what the game imports
   │  ├─ archives/        <date>-<what>.tgz snapshots, accepted states,
   │  │                   and packets/ (the finished packets)
   │  └─ sandbox.env      the local Story Sandbox
   ├─ archives/           everything before this book, read only
   │  └─ README.md        the index: what each folder is, when it came
   └─ (live paths)        what a game still reads, until it moves
```

## The roles

| Role | Holds | Rule |
|---|---|---|
| **README.md** | The game's front page | Same sections in every game: the book, where it stands, read it, write it, check it, publish it, sync |
| **BOOK.json** | The map | Every tool reads paths from here, never from memory. It changes when a book moves |
| **CANON.md** | The book's canon sync list | One row per UC call that the book hasn't carried yet |
| **canon/** | A copy of these pages | Rebuilt by `node docs/canon/build.mjs` in uma-platform; edit `docs/canon/pages/` there, never the copy |
| **book/calls.md** | The book's own calls | The book's log, newest last; a UC call is never repeated here, only pointed to |
| **book/bibles/** | Prose canon | ChatGPT reads these first; a gate pins them during a run |
| **book/registers/** | Data | JSON; each book's foes fill `docs/canon/roster.json`'s slots by id |
| **book/kit/** | Gates and tools | Every gate takes `--all` (the whole book), `--partial` (mid-run) and `--accept` (pins an accepted state) |
| **book/packets/** | One folder per packet | `prompt.md` is pasted in full in the closing message; a game handoff is a packet with the game's prompt |
| **book/text/** | The story the game ships | The game's format only; the game's import tool reads it through the variable in `BOOK.json` |
| **book/archives/** | Snapshots and finished packets | One per accepted state, made by `snapshot.mjs` or a gate's `--accept`; `packets/` takes each packet once it's accepted |
| **book/sandbox.env** | The reader | Port and paths for the game's local Story Sandbox |
| **archives/** | Everything before the book | Read only, with `README.md` as its index; one folder per era (`old-book/`, `library-passes/`, `edition-428/`) |
| **Live paths** | `farm/story/` (release 25), `farm/candidates/night-preview/` (the Valley preview) | The first direction's files at `quest/book/`'s root | `cyberpunk/stories/`, `cyberpunk-four-pillars/` and its `-handoff.json` (to archives, held) |
| **Links** | None | `quest/stories` → `quest/book/` | `cyberpunk-edition` → `cyberpunk/book/` |

## The publishing path (UC40)

```
ChatGPT writes book/text/  →  the gate: <id>-check.mjs --all
→  independent Story review: packets/<ID>/review.md  →  the owning book session verifies the review and gate
→  accepted: <id>-check.mjs --accept  →  snapshot.mjs <game> <what>
→  a handoff packet  →  the game imports book/text/ and releases
```

| Step | The same in every game |
|---|---|
| **Gate** | `book/kit/<id>-check.mjs`: `--all`, `--partial`, `--accept` |
| **Read** | The game's Story Sandbox, from `book/sandbox.env` |
| **Snapshot** | `node docs/canon/snapshot.mjs <game> <what>` |
| **Bucket** | `gs://uma-platform-authoring/authoring/<game>-story/<date>-<what>/` (the Farm's `farm-story/` already) |
| **Handoff** | A packet, `book/packets/GAME-<n>/prompt.md`, for the game's session |
| **Import** | The game's own tool, pointed at `book/text/` by the variable in `BOOK.json` |
| **The app's text backup** | `pnpm run publish <book>` stays with the parked Story site (P150), for the Farm and Quest |

## Each book today (18 December, after the cleanup)

| Role | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The book** | `farm/book/` (moved at W131) | `quest/book/` (moved at UC49) | `cyberpunk/book/` (moved at UC43) |
| **Calls** | `farm/book/calls.md` (W116 on; W1–W115 in `farm/archives/old-book/candidates/fx/world.md`) | `quest/book/calls.md` (QN13 on; earlier calls in the bibles: ND, R, P, A, QR, QN) | `cyberpunk/book/stories/bibles/edition-direction.md` (CN) |
| **Bibles** | `book/bibles/` | `book/bibles/` | `stories/bibles/` |
| **Registers** | `book/registers/` (the reading sheets in `book/kit/sheets/`) | `book/registers/` (the canon's: kingdoms, roster, parties, Heroines, the Crownwheel); the first direction's `setting.json`, `world.json`, `tags.json`, `relationships.json`, `counts-notes.json` and `game/` stay live at the root | `registers/`, `stories/casting.json` |
| **Kit** | `book/kit/` | `book/kit/` (gate `qs1-check.mjs`) | `kit/` (gates `ne-check`, `rl-check`, `uc43-check`) |
| **Open packets** | `book/packets/NB2/` (ready) | `book/packets/QS1/` (ready) | `packets/UC43/` (ready, staged in its `work/`) |
| **Text** | `book/text/` | `book/text/` (QS1's); the live `bundles/` and `packs/` stay at the root | `stories/chapters/`, `stories/worlds/`, `relationships/` |
| **The book's archives** | `book/archives/` (with `packets/`: NB1, NB1-R, NB1-R2) | `book/archives/` | `kit/snapshots/`, `archives/packets/` |
| **The game's archives** | `farm/archives/old-book/` | `quest/archives/library-passes/` | `cyberpunk/archives/` |
| **Live paths** | `farm/story/` (release 25), `farm/candidates/night-preview/` (the Valley preview) | None | `cyberpunk/stories/`, `cyberpunk-edition/`, `cyberpunk-four-pillars/` and its `-handoff.json` |
| **Links** | None | `quest/stories` → `quest/book/` | None yet |
| **Sandbox** | None yet for the new book; the Valley preview (:4325) reads the frozen book | The hub (:4322) | `cyberpunk/book/sandbox.env` (:4326) |
| **Game import** | uma-farm `scripts/story`: `UMA_FARM_CONTENT` (default `farm/story`) | uma-quest `tools/story-delivery`: `UMA_QUEST_CONTENT` (default `quest`, then `stories/`) | uma-cyberpunk `scripts/story`: `UMA_CYBER_STORIES` (default `cyberpunk/stories`) |
| **Bucket** | `authoring/farm-story/` | `authoring/quest-story/` | `authoring/cyberpunk-story/` |
| **Session** | Uma Farm Story | Uma Quest Story | Uma Cyberpunk Story |

## How a book moves

1. Its session picks the safe point: no ChatGPT run writing and no game import reading the book.
2. One plan in `docs/canon/moves/<date>-<what>.json`, run with `node docs/canon/move.mjs <plan> --dry-run`, then
   for real: the book to `content/<game>/book/`, earlier passes to `<game>/archives/`, a link where an outside reader
   still looks. The plan records every step; `--undo` puts it back.
3. Fix the kit's own paths (a gate that finds the content root from its folder moves one level deeper), `book/sandbox.env`
   and uma-platform's launch entry; never the game's repo (its session changes its variable, if it must).
4. Add the move to `docs/canon/fronts.mjs`, run it, and write the game's `archives/README.md`.
5. Run the gate, open the Sandbox, and snapshot.

## Wired into the games (UC51, UC59)

| Layer | Where | What it holds |
|---|---|---|
| **The home** | `uma-platform/docs/canon/`, private and in git (UC59) | The pages, the visual site, the roster, the names register and the tools; every change is a commit |
| **The link** | `uma-story-authoring/content/canon` → `uma-platform/docs/canon/` | Every gate, packet and pointer that says `content/canon/…` keeps working |
| **The authoring side** | `content/<game>/` | `canon/`, `BOOK.json`, `README.md`, and `CANON.md` with the book's sync list and **what the game's code carries** |
| **The local link** | `<game repo>/content/story-authoring/` → `../uma-story-authoring/content/<game>/` | The game's sessions open the canon, the sync lists and the book from inside their own repo; git-ignored there |
| **The committed pointers** | Each game's `CLAUDE.md` (a "Story canon" section) and `AGENTS.md` (a read-first line) | Paths and call ids only; uma-farm and uma-cyberpunk are public |
| **Later: the import path** | Each game's story tool | Reads its text path from `BOOK.json` at the game's cutover (the game's own session) |

If a link is missing (a fresh clone), the folder is `../uma-story-authoring/content/<game>/`; the canon session remakes
it with `node -e "require('fs').symlinkSync(<target>, '<repo>/content/story-authoring', 'junction')"`.

## Slice receipts (UC52)

A game can ship a closed slice of a book before ChatGPT's whole run lands. It's the same in every book:

| Step | Who | Where |
|---|---|---|
| **The game asks** | The game's packet (its consumer id) | A handback in the book's open packet: `packets/<packet>/handback/<slice>/` |
| **The book reviews** | An independent reviewer checks the new scope. The book session keeps acceptance authority | Held: `packets/<packet>/review-<slice>.md` with its blockers. Accepted: a receipt |
| **The receipt** | The book's session, with the book's slice tool | `book/kit/slices/<id>.json`: pieces and sha256s, pins, closure, conditions, the full-book status; art in `<id>-art.md` |
| **The lock** | The book's gate | Fails if an accepted piece changes; a new receipt supersedes the old |
| **The run** | ChatGPT | Writes around the locked pieces; still one run, one review |
| **The end** | The book's one-step acceptance | Marks every receipt `superseded`; the game moves to the whole book |
| **Shipping** | The game | Its call; Story builds no partial registers or waived guards |

| Book | Slice tool | Receipts today |
|---|---|---|
| Uma Farm | `farm/book/kit/nb2-slice.mjs` | Four accepted: `lw3-danjin`, `lw-team-01-w134`, `lw-release-1`, `lw-team-01-personal-endings` |
| Uma Quest | `quest/book/kit/qs1-slice.mjs` (QN40; the lock in Part F) | Five accepted: `elarion`, `elarion-phalaenopsis`, `elarion-mirrorgate`, `elarion-mirrorgate-hall-native-combat`, `elarion-aldenmark-broadscar-quillbank` |
| Uma Cyberpunk | `cyberpunk/book/kit/uc43-slice.mjs` (CN51; the lock in U0) | `gh8c-almond-eye`, superseded by the accepted UC43. Additions to UC43 come back in `kit/handback/` |

`node docs/canon/slices.mjs` lists every book's receipts, checks their fields, and runs each book's own slice tool.

## Levers to iterate (my default first)

| Lever | Default | Other ways |
|---|---|---|
| The book folder's name | `book/` | The edition's own name (`newworld/`, `edition/`): clearer history, but less alike |
| Where the copy of the canon sits | `content/<game>/canon/` | Inside each `book/` too, so ChatGPT finds it beside the bibles |
| When books move | At each book's safe point (all three done; one Cyberpunk plan held while ChatGPT holds its folder) | All three at once on one day (it would break the Cyberpunk import) |
| Old paths | A link where an outside reader still looks | Change every reader (the games' repos are their sessions' to change) |
| The app's text backup | Parked with the Story site | Add Cyberpunk as a fourth book when the site un-parks |
