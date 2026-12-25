# Authoring · one layout, one path, every book

> **Status: UC39, UC40, UC49, UC51, 18 December 2026; the story's home, 25 December.** One folder layout and one publishing
> structure for all three books. The books live in the story home, `uma-story/books/<game>/` beside the repos and
> `gs://uma-platform-content/uma-story/` in the cloud; `BOOK.json` says where every role is, and the home's `README.md` is
> the map.

Every story packet follows [UC75](http://127.0.0.1:4328/#/heroines/original-art-and-story). Plan and write from Uma's own canon and original material. Confirm that any existing text or art used as a creative reference meets the same rule.

## The short answer

- **Every game's folder looks the same** (UC39): `books/farm/`, `books/quest/` and `books/cyberpunk/` in the story home,
  each with the same front and the same book layout.
- **The front is in place now:** `README.md` (the game's front page), `BOOK.json` (the map), `CANON.md` (the book's
  sync list) and `canon/`, a read-only copy of these pages that rebuilds with them.
- **The book lives at `books/<game>/book/`,** with the same folders in every game. **Everything earlier goes to
  `books/<game>/archives/`** (UC49), read only, with an index; a finished packet goes to `book/archives/packets/`.
- **Live paths and links:** a path a game or an import still reads stays until that reader moves; where an
  outside reader looks at a moved path, a link (a directory junction) stays there.
- **Nothing moves under running work.** The Farm moved at its re-pin, Quest at the cleanup and Cyberpunk after the game
  reported its GH6 and GH7 import (all 18 December). The last Cyberpunk plan, the four-pillars handoff and the four-act
  book into archives, is held while a ChatGPT process holds that folder.
- **One publishing path** (UC40). The game imports `text/` with its own tool. Every accepted state is pushed to the
  story's bucket, which keeps every version. A handoff to the game is a packet like any other.

## The layout

```
uma-story/                the story's home (not git), kept in gs://uma-platform-content/uma-story/
├─ README.md              the map of the whole home
├─ reviews.json           the owner's verdicts
├─ golden/<game>/         each game's golden default story
├─ reports/               reviews of the books
└─ books/
   ├─ canon               LINK to uma-platform/docs/canon/: the roster, names and book tools (never synced)
   ├─ ranker-handoff      LINK: the roster's cast, parties and web, read by the gates (never synced, never opened)
   └─ <game>/             farm · quest · cyberpunk
      ├─ README.md        the game's front page
      ├─ BOOK.json        the map: every role's path
      ├─ CANON.md         this book's canon sync list
      ├─ canon/           the readers' exports
      ├─ book/            the current book
      │  ├─ README.md     its state, and how to read it
      │  ├─ calls.md      its own calls (W, QN, CN)
      │  ├─ bibles/       prose: world, peoples, foes, rules
      │  ├─ registers/    data: sheets, roster fill, calendar
      │  ├─ kit/          gates and tools: check, accept
      │  ├─ packets/<ID>/ prompt.md · brief.md · review.md
      │  ├─ text/         what the game imports
      │  └─ archives/     accepted states, and packets/ (the finished packets)
      ├─ archives/        everything before this book, read only
      └─ (live paths)     what a game still reads, until it moves
```

## The roles

| Role | Holds | Rule |
|---|---|---|
| **README.md** | The game's front page | Same sections in every game: the book, where it stands, read it, write it, check it, publish it, sync |
| **BOOK.json** | The map | Every tool reads paths from here, never from memory. It changes when a book moves |
| **CANON.md** | Where the book's canon is | The shared pages and the game's own set in uma-canon, read in the canon viewer |
| **canon/** | The readers' exports | Story notes, duets or backstories; never a copy of the canon's pages |
| **book/calls.md** | The book's own calls | The book's log, newest last |
| **book/bibles/** | Prose canon | ChatGPT reads these first; a gate pins them during a run |
| **book/registers/** | Data | JSON; each book's foes fill `docs/canon/roster.json`'s slots by id |
| **book/kit/** | Gates and tools | Every gate takes `--all` (the whole book), `--partial` (mid-run) and `--accept` (pins an accepted state) |
| **book/packets/** | One folder per packet | `prompt.md` is pasted in full in the closing message; a game handoff is a packet with the game's prompt |
| **book/text/** | The story the game ships | The game's format only; the game's import tool reads it through the variable in `BOOK.json` |
| **book/archives/** | Accepted states and finished packets | One per accepted state, made by a gate's `--accept`; `packets/` takes each packet once it's accepted |
| **archives/** | Accepted book states | Read-only inputs for any checks that require an exact retained revision |
| **Live paths** | `farm/book/` for Lanternwell | `quest/canon/backstories.json` for the local canon reader | `cyberpunk/book/stories/` for the Campaign Edition |
| **Links** | None | None | `cyberpunk-edition` → `cyberpunk/book/` |

## The publishing path (UC40)

```
ChatGPT writes book/text/  →  the gate: <id>-check.mjs --all
→  independent Story review: packets/<ID>/review.md  →  the owning book session verifies the review and gate
→  accepted: <id>-check.mjs --accept  →  node tools/story-viewer/sync.mjs push (in uma-platform)
→  a handoff packet  →  the game imports book/text/ and releases
```

| Step | The same in every game |
|---|---|
| **Gate** | `book/kit/<id>-check.mjs`: `--all`, `--partial`, `--accept` |
| **Read** | The story viewer, http://127.0.0.1:4329/#/books/<game>, or Uma Story signed in |
| **Save** | `node tools/story-viewer/sync.mjs push`: the story's bucket keeps every version of every file |
| **Handoff** | A packet, `book/packets/GAME-<n>/prompt.md`, for the game's session |
| **Import** | The game's own tool, pointed at `book/text/` by the variable in `BOOK.json` |

## Each book today (18 December, after the cleanup)

| Role | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The book** | `farm/book/` (moved at W131) | `quest/book/` (moved at UC49) | `cyberpunk/book/` (moved at UC43) |
| **Bibles** | `book/bibles/` | `book/bibles/` | `stories/bibles/` |
| **Registers** | `book/registers/` (the reading sheets in `book/kit/sheets/`) | `book/registers/` for kingdoms, roster, parties, Heroines, and the Crownwheel | `registers/`, `stories/casting.json` |
| **Kit** | `book/kit/` | `book/kit/` (gate `qs1-check.mjs`) | `kit/` (gate `ne-check.mjs`) |
| **Open packets** | `book/packets/NB2/` (ready) | `book/packets/QS1/` (ready) | `packets/UC43/` (ready, staged in its `work/`) |
| **Text** | `book/text/` | `book/text/` | `stories/chapters/`, `stories/worlds/`, `relationships/` |
| **The book's archives** | `book/archives/` (with `packets/`: NB1, NB1-R, NB1-R2) | `book/archives/` | `kit/snapshots/`, `archives/packets/` |
| **The game's archives** | `farm/book/archives/` | `quest/archives/library-passes/` | `cyberpunk/archives/` |
| **Live paths** | `farm/book/` for Lanternwell | `quest/canon/backstories.json` | `cyberpunk/book/stories/` for the Campaign Edition |
| **Links** | None | None | `cyberpunk-edition` → `cyberpunk/book/` |
| **Read it** | http://127.0.0.1:4329/#/books/farm | http://127.0.0.1:4329/#/books/quest | http://127.0.0.1:4329/#/books/cyberpunk |
| **Game import** | uma-farm `pnpm lanternwell:compile-checked --source <book>` | uma-quest `pnpm stories:stage-elarion --canon --campaign <file>` | uma-cyberpunk `pnpm campaign:edition check --book <BOOK.json>` |
| **Session** | Uma Farm Story | Uma Quest Story | Uma Cyberpunk Story |

## How a book moves

1. Its session picks the safe point: no ChatGPT run writing and no game import reading the book.
2. One plan file, run with `node docs/canon/move.mjs <plan> --dry-run`, then
   for real: the book to `books/<game>/book/`, earlier passes to `<game>/archives/`, a link where an outside reader
   still looks. The plan records every step; `--undo` puts it back.
3. Fix the kit's own paths (a gate that finds the content root from its folder moves one level deeper); never the game's
   repo (its session changes its variable, if it must).
4. Add the move to `docs/canon/fronts.mjs`, run it, and write the game's `archives/README.md`.
5. Run the gate, open the story viewer, and push the home.

## Wired into the games (UC51, UC59)

| Layer | Where | What it holds |
|---|---|---|
| **The tools** | `uma-platform/docs/canon/` | The roster, the names register and the book tools |
| **The link** | `uma-story/books/canon` → `uma-platform/docs/canon/` | Every gate, packet and pointer that says `content/canon/…` or `canon/…` keeps working |
| **The authoring side** | `uma-story/books/<game>/` | `canon/`, `BOOK.json`, `README.md`, and `CANON.md` with the book's sync list and **what the game's code carries** |
| **The local link** | `<game repo>/content/story-authoring/` → `../uma-story/books/<game>/` | The game's sessions open the canon, the sync lists and the book from inside their own repo; git-ignored there |
| **The committed pointers** | Each game's `CLAUDE.md` (a "Story canon" section) and `AGENTS.md` (a read-first line) | Paths and call ids only; uma-farm and uma-cyberpunk are public |
| **Later: the import path** | Each game's story tool | Reads its text path from `BOOK.json` at the game's cutover (the game's own session) |

If a link is missing (a fresh clone), pull the home (`node tools/story-viewer/sync.mjs pull` in uma-platform); the folder
is `../uma-story/books/<game>/`, and `node -e "require('fs').symlinkSync('../../uma-story/books/<game>', '<repo>/content/story-authoring', 'junction')"`
remakes the link. The links beside the books (`canon`, `ranker-handoff`) are remade the same way; the sync never moves
them.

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
| Uma Farm | `farm/book/kit/nb2-slice.mjs` | Local slice list cleared |
| Uma Quest | `quest/book/kit/qs1-slice.mjs` (QN40; the lock in Part F) | Local slice list cleared |
| Uma Cyberpunk | `cyberpunk/book/kit/uc43-slice.mjs` (CN51; the lock in U0) | Local UC43 and slice approvals retired. A future release needs fresh Story approval |

`node docs/canon/slices.mjs` lists every book's receipts, checks their fields, and runs each book's own slice tool.

## Levers to iterate (my default first)

| Lever | Default | Other ways |
|---|---|---|
| The book folder's name | `book/` | The edition's own name (`newworld/`, `edition/`): clearer history, but less alike |
| Where the copy of the canon sits | `content/<game>/canon/` | Inside each `book/` too, so ChatGPT finds it beside the bibles |
| When books move | At each book's safe point (all three done; one Cyberpunk plan held while ChatGPT holds its folder) | All three at once on one day (it would break the Cyberpunk import) |
| Old paths | A link where an outside reader still looks | Change every reader (the games' repos are their sessions' to change) |
| The app's text backup | Parked with the Story site | Add Cyberpunk as a fourth book when the site un-parks |
