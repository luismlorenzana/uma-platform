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

What's printed is counts and ids. **A finding can quote a word of the story, so keep it on this machine.**

## What's in a pack

| Layer | From | Holds |
|---|---|---|
| **The registers** | The canon's `registers/` and the calendar in `games/<game>/hub.md`; the book's own registers | The 200 by name with their parties, pairs, waves and ties; the 90 foes; the places; the year |
| **Golden** | `uma-story/golden/<game>/` ([the pieces](../../packages/stand-in-story/docs/pieces.md)) | One road in five temperaments, lent to whoever has none of her own, and the campaign made out to every party, pair and home |
| **Authored** | `uma-story/books/<game>/`, accepted text only | Whatever the book has released. It answers before golden does |
| **Pictures** | The art library | None yet: [#280](https://github.com/luismlorenzana/uma-platform/issues/280) |

The first two are the `stand-in` pack and the third is the `authored` one. A game reads both.

**Released means a receipt says so.** `books/<game>/book/kit/slices/<id>.json`, with the status `accepted`, names each file and its
hash. Text with no receipt plays golden. Text that changed after its receipt stops the build.

**Each book's format gets its reader in `src/books.ts` once its first text is accepted.** Until then the format can still change.
Accepted text with no reader stops the build, so it can never go missing quietly.

## Whose romance is open

Nobody's, until the owner has reviewed her adult portrayal. The canon's `registers/portrayals.json` lists who has been:

```json
{ "approved": ["<soul id>"] }
```

She has the whole road. Everybody else has her opening, her fights and her party's chapters. This tool only reads the list. No
session fills it in without the owner's word.

## What's checked

| Rule | What stops a release |
|---|---|
| `register` | A party without five, a pair without two, a foe in no slot |
| `reference` | A scene, a place, a person or a chapter's step that isn't there |
| `name` | Another game's name, by the canon's names register |
| `golden` | Anything the golden checker finds: the lines, the voice page's numbers, a choice that leads nowhere |
| `road` | One of the 200 who can't be met or has no road, or a scene that's open before her review |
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
