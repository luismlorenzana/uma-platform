# The Uma Story Canon

**[Original authoring](pages/heroines.md#original-art-and-story) is the starting point for every session.** Use it for the roster, story, art, and any Ranker handoff.

> **This is the canon's home (UC59, 21 December 2026).** One canon for the three story books: Uma Farm, Uma Quest and Uma
> Cyberpunk. Read it as pages at http://127.0.0.1:4327 (the launch configuration `story-canon`), or open
> [site/index.html](site/index.html). [All calls](pages/calls.md) ends with what to settle next.

**Private.** uma-platform is a private repo, and it stays private while the canon is in it. The public repos get paths
and call ids only, never a line from these pages.

The [original art and story rule](pages/heroines.md#original-art-and-story) applies to every session, every new work and every existing piece proposed for reuse (UC75).

## What's here

| Path | What it is |
|---|---|
| [pages/](pages/index.md) | The canon, one page per topic. **The source of truth.** Edit here |
| [site/](site/index.html) | The visual pages, built from `pages/`. Never edit; `scripts/docs/docs.test.mjs` fails when one is behind |
| [roster.json](roster.json) | The 90 enemy slots every book fills (UC28), built by `roster.mjs` |
| [heroines.json](heroines.json) | The shared original identities of the 200 playable Heroines (UC73) |
| [names.json](names.json) | The names register (UC13): each proper name's owner book, the renames, the free words |
| [moves/](moves) | Every folder move in the story tree, with its steps, so it can be undone |
| `canon.css` | The pages' look, shared with [docs/ecosystem](../ecosystem/README.md) |

| Tool (run from uma-platform) | What it does |
|---|---|
| `node docs/canon/build.mjs` | Builds `site/`, then the read-only copy in every game's `canon/` folder |
| `node docs/canon/names-check.mjs [--deep] [--md]` | Names a book uses that another book owns |
| `node docs/canon/fronts.mjs` | Writes every game's `BOOK.json`, `README.md` and `CANON.md` |
| `node docs/canon/slices.mjs [game]` | Lists and checks every book's slice receipts (UC52) |
| `node docs/canon/snapshot.mjs <farm\|quest\|cyberpunk\|canon> <what>` | Packs a book's text and copies it to the private authoring bucket (UC40) |
| `node docs/canon/roster.mjs` | Rebuilds `roster.json` from Cyberpunk's accepted register |
| `node docs/canon/move.mjs <plan> [--dry-run \| --undo]` | Moves folders in the story tree by a recorded plan (UC49) |

The tools find the private story tree by themselves (`content.mjs`): `UMA_STORY_CONTENT`, or the
`uma-story-authoring/content` folder beside this checkout.

## Who reads it, and where

| Reader | Path |
|---|---|
| **Every book's gate and packet** | `uma-story-authoring/content/canon/`, a link to this folder |
| **A game's session** | `<game repo>/content/story-authoring/canon/index.html`, a read-only copy, and `CANON.md` beside it: what the book and the game's code still carry |
| **Everyone else** | http://127.0.0.1:4327, or the pages here |

## Changing the canon

1. The owner marks a page or says what they want. The Uma Story Canon session writes it; a book session asks it.
2. Write the call on [pages/calls.md](pages/calls.md) with the next free UC id, and edit the pages it changes.
3. `node docs/canon/build.mjs`, `node docs/canon/names-check.mjs`, `node docs/canon/fronts.mjs`.
4. Commit and push, `docs(canon): …`. Git is the history.
5. Tell the book sessions. Each one carries the change in its next packet.
