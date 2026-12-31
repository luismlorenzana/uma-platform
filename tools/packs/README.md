# The packs: from the books to the game

> A game plays only released, checked packs. This tool makes them: it reads the private canon and story home beside this
> checkout, puts them together, checks them, and releases them to that game's own private bucket. It never writes in either.

## Commands

From the repo root, with the canon and the story pulled (`node tools/canon-viewer/sync.mjs pull`,
`node tools/story-viewer/sync.mjs pull`).

| Command | What it does |
|---|---|
| `pnpm pack:build <game>` or `all` | Compiles and checks, and says what's in it by kind and count |
| `pnpm pack:build <game> --out <folder>` | The same, and writes the pack: a game's git-ignored `content/packs/` plays it |
| `pnpm pack:release <game> dev` | Compiles, checks and releases to `gs://uma-<game>-content/release/dev/`. `--dry-run` sends nothing |
| `pnpm pack:release <game> prod --release <name>` | Gives production the release `dev` has, file for file. **The owner's yes, each time** |

| `… --pictures first` or `all`, on a build or a `dev` release | With approved art from the library: Parties 1 and 2's, or everybody's. **On the owner's word** |
| `… --fairs`, on a build | Lists the year's festivals by id, and which have stalls and a dusk of their own |
| `pnpm art:coverage <game>` or `all` | What the first release shows in approved art, and what's still a stand-in, by kind of slot. `--list` adds each slot, by soul ID |

`--out` accepts a folder outside Git or one ignored by its working tree, such as a game's `content/packs/`. The output
check follows existing directory aliases and rejects tracked destinations before writing pack files.

What's printed is counts and ids. **A finding can quote a word of the story, so keep it on this machine.**

## What's in a pack

| Layer | From | Holds |
|---|---|---|
| **The registers** | The canon's `registers/` and the calendar in `games/<game>/hub.md`; the book's own registers | The 200 by name with their parties, pairs, waves and ties; the 90 foes; the places; the year |
| **Golden** | `uma-story/golden/<game>/` ([the pieces](../../packages/stand-in-story/docs/pieces.md)) | One road in five temperaments, lent to whoever has none of her own, and the campaign made out to every party, pair and home |
| **Authored** | `uma-story/books/<game>/`, accepted text only | Whatever the book has released. It answers before golden does |
| **Pictures** | The art library's published catalogs, by soul ID | Copies of approved art at a phone's size, each with the hash of the picture it was made from |

The first two are the `stand-in` pack, and the other two are the `authored` one. A game reads both.

Each game's `books/<game>/book/registers/places.json` supplies display names for the areas and spots on its Life map.
Farm also reads names for the farm beyond each quarter and the four city destinations used by its walk. The pack puts
these names in `place/<id>` pieces. The compiler uses the same set of IDs for the unnamed-place count.

**The Farm's Hollow** names its places from the canon's own table, `games/farm/battle.md`, "The regions"
([uma-farm#348](https://github.com/luismlorenzana/uma-farm/issues/348)): 42 pieces, `place/hollow-<region>/<part>`. The regions go by the
Farm's rules ids: `well` (the home crossing's, the table's first row), each city's mirror by its two covens (`storm-steel`,
`tide-dream`, `flame-radiance`, `shade-frost`, `gale-thorn`, from the coven its row says holds it), and `deep` (the last row).
The parts come from the row's six places: `way` is the first in bold, `camp` the last, and `street-1`, `street-2`,
`street-3` and `heart` are the four between, in order. A book's register that names one of these ids wins. A table that
changes shape stops the build (`src/hollow.ts`).

The row labeled **The years** in each `games/<game>/hub.md` supplies the year count in `calendar/year`. The compiler stops if it
cannot read the row. For a count that starts during play, the pack carries the condition and the game records the day it
is met. See `pages/duality.md` and the game's hub page.

**Released means a receipt says so.** `books/<game>/book/kit/slices/<id>.json`, with the status `accepted`, names each file and its
hash. Text with no receipt plays golden. Text that changed after its receipt stops the build.

## Reading the books

The receipt hash gate runs before a reader gets the file. The readers project the book's own text into the shared pieces
and keep the other layer available for unwritten pieces. The build reports the kinds and counts it cannot map.

| Book | Accepted input under `book/` | Pack pieces and mapping |
|---|---|---|
| Farm | `text/world/opening.json` | `story/first-day` and its `scene`. The file supplies the steps and the chapter card supplies its metadata. |
| Farm | `text/chapters/<id>.json` | `registers/plan.json` supplies the owner, prerequisites and cast. A solo's hook becomes `heroine/<id>/opening-1`, with the remaining scenes in `opening-2`. A gathering supplies `party/<n>/chat` and each cast member's `heroine/<id>/gathering`. A reckoning becomes `heroine/<id>/reckoning`. Other chapters keep their ordered scenes under `party/<n>/…`, `pair/<n>/…`, `home/<id>/…` or `story/…`. |
| Farm | `text/home/<soul id>.json` | Arrival fills `met`, confession fills `courtship` with the tier grant on the yes branch, proposal and wedding fill `true-love`, and moving in fills `ending`. The reader also maps birthday, matching calendar festivals, married follow-ups, chat lines, gift lines and four perks to the heroine's road. |
| Farm | `text/foes.json` | Counted as foe profiles. These entries describe identities and appearances. The shared foe line ids require dialogue. |
| Quest | `text/chapters/<id with slashes as hyphens>.json` | The interchange supplies chapter, scene and prerequisite IDs. The opening hook fills `heroine/<id>/opening-1`, and the rest fills `opening-2`. The gathering fills `party/<n>/gathering` and all five `heroine/<id>/gathering` scenes. Pair keys follow the parties register's order. |
| Quest | `text/roads/<soul id>.json` | Tier scenes through courtship and four perk lines use the heroine's road IDs. All date activities wait for signed slot identities, invitation, decline, overnight and morning boundaries. |
| Quest | `text/heroines/<soul id>.json` | Verify profile ownership and count it separately. An outline cannot replace a playable scene. |
| Cyberpunk | `stories/frequency/<pair>-<kind>.json`, `p<n>-<kind>.json`, `<capital>-capital.json`, `<capital>-node.json` and the game-wide files | The reader uses the pair's number from the parties register and the capital's system key. Pages fill the campaign's `pair/<n>/…`, `party/<n>/…`, `home/<id>/…` and `story/…` chapters and scenes. |
| Cyberpunk | `stories/frequency/soul-<soul id>-<road\|home\|errand\|callback>.json` | Errand and callback fill the two openings, and home keeps its personal scene ID. The road supplies tier scenes with settled reward bindings. Date slots wait for reviewed activity, answer and morning bindings. |

Scratch builds print counts by category. Both a development dry run and a development upload stop on held
mappings, including a book that produces no playable pieces. An accepted receipt cannot approve an inferred answer.
The wedding reward belongs to the affirmative branch alone. A refusal leaves courtship open.

The Farm reader reports unmatched Home events, including the book's rung progression and dates that have no explicit cut
between the outing, invitation, night and morning. It also reports performances and controls with no shared step, including
waits, activities, transformations, camp goods and unavailable expressions. See
`books/farm/book/kit/SHARED-STANDARDS.md` and `books/farm/book/packets/F285-02/requirements.md`.

Quest holds the affected unit on golden for player or unknown speakers, unregistered places, ambiguous answers,
unbound cuts, wedding and ending gates, home and defence scenes, and married dates. The options keep their order.
See `books/quest/book/kit/CHAPTERS.md`, `books/quest/book/kit/roads.mjs` and `pages/bonds.md`.

Cyberpunk checks each address before opening its text. It checks the current page id against the filename,
keeps each prompt and follows answer ids through later branches. Unreviewed date cuts and labels stay held. The reader counts
unregistered speakers, player-attributed lines, scene locations with no piece, consent keys without a matching answer,
the shore-leave gate, married scenes and ending prerequisites. See `books/cyberpunk/book/kit/roads.mjs`,
`books/cyberpunk/book/stories/bibles/frequency.md` and `pages/bonds.md`.

## Who a new game can start with

`release/parties` lists the released parties, from `RELEASED` in `src/compile.ts`: 1 and 2. New game asks which of their ten comes
first. The other hundred and ninety are in the pack and join as the story reaches them.

## Battle sheets

How each Heroine and each named foe fights is one row of data, which her game's rules read. The story lane writes them in the
book's registers, by soul ID and by slot:

```json
{ "sheets": { "<soul id>": { "way": "…", "arm": "…" } } }
```

| Game | `registers/sheets.json` | `registers/foe-sheets.json` |
|---|---|---|
| **Uma Farm** | `sheet/<soul id>`: `element`, `style`, `part`, `habit`, `flourish` | `foe/<slot>/sheet`, of kind `lead`: `coven`, `rank`, and `twist` or `other`. All ninety come from the register already, and the file only adds to them |
| **Uma Quest** | `sheet/<soul id>`: `way`, `arm`, `art`, `gift`, `manner`, `lean` | `foe-sheet/<slot>`: `weak`, `fate`, `threads` |
| **Uma Cyberpunk** | `sheet/<soul id>`: `role`, `stats`, `habit`, `signature` | None asked for |

Each cell starts with the piece's id in the pack. All two hundred are in one part, so a phone loads one file. **A sheet
has these fields and no others.** What each may say is the game's own check, in its `packages/rules/battle`. Whoever has no sheet
is dealt one by the game, so a pack can ship before they're all written.

## Pictures

- **Only what the library has published,** from `character-art/<game>/<group>/base-art/board-index.json`, and only a picture that says
  which outfit it is. One that doesn't is counted and never guessed at.
- **Only ever made smaller.** Each is checked against its approved hash first, then cropped to her frame from the top of her head,
  at two sizes: one for a scene and one for a list.
- **Only what she may be seen in.** Before her review, that's what a friend would see: never nightwear, swimwear, an evening out or
  a wedding.
- **They stay.** A release with no `--pictures` keeps the ones the game has, except any she may not be shown in any more.
- **No stand-in on a title, an opening, a promise, an ending or a wedding.** The engine holds those back until they're approved, and
  the scene goes on over its place. They're still in the art queue.
- **Foes, from the Enemy Art board** (`src/foes.ts`, [uma-farm#352](https://github.com/luismlorenzana/uma-farm/issues/352)), with
  any `--pictures`: every one published in `enemy-art/<game>/base-art/index.json`, as `foe/<subject>`. Each picture in that
  catalog says its `subject` apart from its `actorId`, because a slot has dots in it. A subject is a foe's slot, or on the Farm
  one of its plain foes: `hollowborn-<kind>` for the sixteen kinds, `hollowborn-umbrella|suitcase|clock`, and
  `<coven>-coven-lieutenant|herald|queen` for the ten covens. Anything else, a Heroine above all, is counted and never used.
  Each is the whole of her on nothing, fitted into the battler's frame (two wide to three high) with her feet on its floor, never
  cropped or made larger. One on a wall stops the build. Until the board publishes some, every foe is the game's stand-in.

## What's checked

| Rule | What stops a release |
|---|---|
| `register` | A party without five, a pair without two, a foe in no slot |
| `reference` | A scene, a place, a person or a chapter's step that isn't there |
| `name` | Another game's name, by the canon's names register |
| `golden` | Anything the golden checker finds: the lines, the voice page's numbers, a choice that leads nowhere |
| `road` | One of the 200 who can't be met or has no road, or a scene that's open before her review |
| `sheet` | A battle sheet of nobody in the game, one with a field missing, or one that says something no rule reads |
| `picture` | A picture of nobody in the game, one she may not be shown in yet, or one that isn't her frame's shape |
| `words` | Words no story says: an id, something unfinished, code, or "stand-in" |
| `private` | A field of a register that no pack may have. The readers take named fields only, and this makes sure |

## How a release goes

1. The files go first. Each is named by its hash, and none is ever overwritten.
2. The whole pack is read back and checked against its hashes.
3. Only then does the pointer move, so a game that reads halfway through still has the pack before.
4. The new pack names the one before it. The old one stays in the bucket.

The same words make the same release, so releasing twice sends nothing.

## The buckets

`gs://uma-farm-content` and `gs://uma-quest-content` are there. `gs://uma-cyberpunk-content` isn't made yet: that's the owner's yes,
with the rest of that game's cloud pieces ([#288](https://github.com/luismlorenzana/uma-platform/issues/288)).

### Personal road editions

A review packet is an input to rehearsal only. The CLI has no draft or publish-preview switch. Rehearse in memory
with the same road parser, layer reader and game rules, and report counts only. Do not redirect the production book
folder at packets, normalize in place, create receipts for tests against a workspace or copy private text to a worktree.

The book can present a complete reviewed edition at `text/relationships/<owner>.json` relative to that game's book.
Each whole-file receipt needs an accepted Review decision, its proof path, original piece id and byte hash. An active
receipt whose bytes, selector or register join fail stops the build. The pack ignores unaccepted versions. This reader
does not collect loose files. Keep the selectors and evidence for each join with the private handback.

- Standard version-one envelope with a current relationship header, bonds act, matching owner, party and piece id.
  Its body contains game and owner, arrays of road and mood-line strings, agreements and dates. Verification covers
  the exact normalized file as well as Review's independent source checks. A normalization change requires re-review.
- Bind road suffixes to actual game destinations. Retain chapter and opening pieces separately. Recheck any chapter-seat
  alias against the active register. Every dating and marriage decision needs an explicit scene, choice, yes and later
  mapping. Dialogue and branch order are preserved. No guessing from answer order or display labels.
- Supply seven distinct reviewed activities keyed by `n`, each with its activity key and complete approved card.
  Include the reviewed look, place, calendar and work limits. The compiled road must supply the outing, invitation,
  night, parting and morning as a unit. A missing reviewed component blocks that edition. Preserve both result arms of
  a native game and hold it if the client cannot signal its result. Test saved replies on both routes, including a
  repeat visit and the next day. An accepted story receipt does not approve a different calendar or art binding.
- The layered reader still supplies a stand-in for every unrelated, unwritten address. Keep the current art and story
  layers when rehearsing a release. After approval, rebuild and check the exact release candidate, play it in development
  and verify every promoted piece through the client before reporting it released.
