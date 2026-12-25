# Story authoring

> **Status: 25 December 2026, the story's home.** The three books, where they live, and how a line of story gets from a
> packet to a phone. The layout and slice rules are canon ([authoring](../canon/pages/authoring.md): UC39, UC40, UC49,
> UC52); this page is the working guide. Every current path is in each game's `BOOK.json`.

## The short answer

- **Write the owner's original Uma characters.** Create their stories within current canon and use the neutral roster feed for names and placements. Follow the [original authoring rule](http://127.0.0.1:4328/#/heroines/original-art-and-story).
- **The story has one home:** `uma-story/` beside the repos (private, never in git) and its one cloud copy,
  `gs://uma-platform-content/uma-story/`. Any session on any machine gets it with `node tools/story-viewer/sync.mjs pull`
  and sends a change with `push` (from uma-platform). It replaces uma-story-authoring's `content/` and its tgz snapshots.
- **Read it in the story viewer:** http://127.0.0.1:4329 (`node tools/story-viewer/serve.mjs`), or Uma Story signed in at
  https://uma-platform.web.app/story. Leave verdicts in either.
- **Each game has one book** at `uma-story/books/<game>/book/`, worked by its own session, and one **golden default
  story** at `uma-story/golden/<game>/`, which any Heroine without her own released story plays. The creative canon
  lives in the private sibling uma-canon workspace; Platform's book tools are linked beside the books at `books/canon/`.
- **ChatGPT writes; the book's session plans, packets, reviews and accepts.** One big run with its own gate, then one
  review.
- **Nothing ships on trust.** A story reaches a game only behind a gate that passes and a receipt that pins every file.

## The tree

```text
uma-story/
├─ README.md              the map, and the sync commands
├─ reviews.json           the owner's verdicts, one per file
├─ golden/farm/ quest/ cyberpunk/   the golden default stories
├─ reports/               reviews of the books (the alignment report)
└─ books/
   ├─ canon               LINK to uma-platform/docs/canon (never synced)
   ├─ ranker-handoff      LINK to the cast and parties the books pinned (never synced, never opened)
   └─ farm/  quest/  cyberpunk/
      ├─ README.md        the game's front page
      ├─ BOOK.json        every role's path, gate, receipt, link and live folder
      ├─ CANON.md         what this book, and this game's code, still carry from the canon
      ├─ canon/           the book's neutral runtime and authoring data
      ├─ book/            THE BOOK
      └─ archives/        everything before it, read only, with an index
```

Inside every book:

| Folder | Holds | Who writes it |
|---|---|---|
| `bibles/` | The world in prose | The book's session, or an accepted packet |
| `registers/` | The world as data: heroines, parties, enemies, places, the plan | The book's session; frozen while a run is open |
| `kit/` | The gate, the base builder, the slice tool, reading sheets | The book's session |
| `kit/slices/` | Slice receipts | The book's session only |
| `packets/<ID>/` | Open work: `README.md`, `prompt.md`, `work/`, `handback/` | The session writes the packet; ChatGPT writes the rest |
| `text/` | The story the game imports | ChatGPT, inside a packet |
| `archives/` | Accepted states and finished packets | The gate's acceptance step |

Cyberpunk's book keeps its older inner names (`stories/`, `relationships/`, `status.json`), because its importer reads
them; `BOOK.json` maps them.

## The three books

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **Session** | Uma Farm Story | Uma Quest Story | Uma Cyberpunk Story |
| **Text** | `text/home`, `text/chapters`, `text/world`, `text/foes.json` | `text/`, with canon backstories exported by soul ID | `stories/chapters`, `stories/worlds`, `relationships` |
| **Gate** | `kit/nb2-check.mjs` | `kit/qs1-check.mjs` | `kit/ne-check.mjs` |
| **Slice tool** | `kit/nb2-slice.mjs` | `kit/qs1-slice.mjs` | Pending a fresh Story review |
| **Receipt status** | Local slice list cleared | Local slice list cleared | Local approvals retired |
| **Read it** | [The story viewer](http://127.0.0.1:4329/#/books/farm) | [The story viewer](http://127.0.0.1:4329/#/books/quest) | [The story viewer](http://127.0.0.1:4329/#/books/cyberpunk) |
| **Golden story** | `golden/farm/` | `golden/quest/` | `golden/cyberpunk/` |

Every version of every file is kept by the story's bucket; there are no snapshots to make.

### Checking the cast

`pnpm canon:check-books` in uma-story-authoring checks all 200 current names and Soul IDs against each book's working
text and registers (it reads the books through the old path, which links to the home). Set `UMA_STORY_CONTENT` to
`uma-story/books` to point it, or any canon tool, somewhere else.

## How a packet runs

Every brief and review applies [UC75](http://127.0.0.1:4328/#/heroines/original-art-and-story). Work from the book's own Uma canon and original material. Confirm that every existing piece carried into a packet meets the same rule.

```text
the owner says what they want
→  the book's session updates the registers and writes one packet: README.md (what and how), prompt.md (paste this)
→  ChatGPT runs it to the end, over as many sessions as it takes, writing in work/ and text/
→  the gate runs with --partial during the run and --all at the end
→  ChatGPT hands back: handback/ with a progress log, its own review and the gate's output
→  the book's session reads it, fixes small lines, and either accepts or holds it with named blockers
→  acceptance pins the state and archives the packet; the session pushes the home
```

- **One big run, never a relay of small ones.** The packet says how to resume, so a new ChatGPT session can pick it up.
- **A gate passing means the shapes are right.** Someone still reads the prose.
- **The author never gives the only verdict on their own addition** (UC53). An independent reviewer can be a person or an
  agent; the book's session issues the receipt.
- **A held packet names its blockers** in `review-<what>.md`, and says what is already accepted so nobody rewrites it.

### What a gate checks

| Checks | For example |
|---|---|
| **Shape** | Every file parses with the game's own reader; every id resolves |
| **Coverage** | Every heroine has her opening, her dates, her nights and her ending, at the planned counts |
| **Canon** | Herald, never General; "you" for the player; no name another world owns; every date ends in a night with a yes and a "not tonight" |
| **Voice** | No repeated openings, closings or gestures across a wave; caps on overused words |
| **Locks** | No accepted piece changed since its receipt |

## Slices and receipts (UC52)

A game can ship part of a book before the whole is done, on a **slice receipt**: `book/kit/slices/<id>.json`.

| Part of the receipt | What it proves |
|---|---|
| `pieces` | Each file, or part of one, with its sha256 |
| `consumer`, `call` | Which game packet asked, and the call that accepted it |
| Pins | The handback, the story code, the canon calls, the roster revision, the gate and its baseline |
| Closure | Every id the slice needs is written and included |
| `status` | `accepted`, or `superseded` when a newer receipt or the whole book replaces it |

A closed, clean slice is accepted; an open one is held with its blockers. `node docs/canon/slices.mjs` checks every
receipt in every book. The check reports counts and results by book without printing private labels or paths.
A game that changes its code but not the story reuses the receipt it has.

## From a book to a game

| Step | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **Compile and check** | `pnpm lanternwell:compile-checked`, then `lanternwell:prepare` | `pnpm stories:stage-elarion` | `pnpm campaign:edition check`, then `pack` |
| **Compare with what is live** | `pnpm lanternwell:readback` | `publish-elarion.mjs inspect` | `campaign:edition:hosted verify-local` and `selection` |
| **Stage, not visible** | `pnpm lanternwell:publish` | `publish-elarion.mjs stage` | `campaign:edition:hosted stage`, `verify` |
| **Switch to it** | The same command with `--select --deployed-build` | `publish-elarion.mjs promote` | `campaign:edition:hosted select` |
| **Needs** | The story receipt and the art receipt | The story approval and the art approval | The accepted handback, and the prior release |
| **Go back** | The archived previous pointer | `publish-elarion.mjs rollback` | Select the retained predecessor |
| **Full steps** | [Release contract](https://github.com/luismlorenzana/uma-farm/blob/main/docs/technical/lanternwell-release-contract.md) | [Releases](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion-release.md) | [Release boundary](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/edition-release-boundary.md) |

Quest and Cyberpunk use their current edition importers. Farm uses Lanternwell delivery.

## How a game reads the canon

Each game repo has a git-ignored link, `content/story-authoring/`, to its book's folder in the home, `../uma-story/books/<game>/` (UC51).

| Open | To find |
|---|---|
| `content/story-authoring/CANON.md` | The sync list: what the book and the game's code still carry, by call |
| `content/story-authoring/BOOK.json` | Where everything is |
| [The canon viewer](http://127.0.0.1:4328/) | The creative canon, as pages |

Code and commits cite calls by id (UC57, not its words). uma-farm and uma-cyberpunk are public.

## Never

- Commit a book, a draft, a receipt or a name list to any repo. Keep the creative canon in the private sibling workspace.
- Edit another book, or another session's open run.
- Keep shared creative rules anywhere but the sibling uma-canon workspace.
- Move or delete a folder `BOOK.json` calls live, or a link, while something still reads it.
- Search the whole tree; go through `BOOK.json` and the viewer's search.
- Put story text in a commit, an issue or a pull request: cite a file by its path.
