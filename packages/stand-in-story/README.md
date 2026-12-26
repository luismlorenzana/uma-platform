# Golden stories: the format, the checker and the compiler

> The tools for the **golden stories**: one complete default road per game, from a Heroine's opening to life after her
> ending, that any Heroine plays until her own story is written and released, and one default chapter for each kind of
> chapter in the game's story, so the game plays to its ending. **[The pieces list](docs/pieces.md)** has every kind of
> piece, its id and what reads it. The words themselves are private story text and live in the story home, `uma-story/golden/<game>/` (never in git); its `README.md` is the beat sheet and the
> map to each book. Get them with `node tools/story-viewer/sync.mjs pull`.

## Commands

From the repo root, with the story home beside this checkout (or `UMA_GOLDEN` pointing at its `golden/` folder). None of
them runs in CI, which has no golden folder: the repo's `pnpm build` skips this package, and the tests skip the golden roads.

| Command | What it does |
|---|---|
| `node packages/stand-in-story/scripts/check.ts [game] [--whole]` | The road is whole, every choice leads somewhere, every token resolves, the lines hold as far as a machine can see, and the canon's numbers for each voice are met. Then what isn't written yet, by kind and count. With `--whole`, a gap there fails too |
| `node packages/stand-in-story/scripts/read.ts` | The reading page, http://127.0.0.1:6400: **Play** steps through a scene the way a game would, **Read** shows a whole road with every branch |
| `node packages/stand-in-story/scripts/build.ts --out <folder>` | Checks, then writes one pack a game into `<folder>/<game>/`, in the layout of a release ([contracts](../../docs/ecosystem/contracts.md#where-content-is-served)). Copy it into a game's git-ignored `content/packs/` to play it. Private output: never commit it |
| `node packages/stand-in-story/scripts/publish.ts [game] [--dry-run]` | Builds, then publishes each game's golden pack to the folder its `/next` reads in its private bucket: `gs://uma-farm-content/next/`, `gs://uma-quest-content/next/`, `gs://uma-platform-content/campaign/cyberpunk/next/`. The pointer goes last. Run it after changing a golden road |
| `… --names`, `… --roster` | Also includes the private roster's shared scenes, or personalizes them with party members' names. Private output |
| `node packages/stand-in-story/scripts/shares.ts <game>` | Which scenes carry the most narration |

## What's here

| Path | What it is |
|---|---|
| `src/beats.ts` | Every piece of a road, its job and its length: the checker's copy of the beat sheet |
| `src/books.ts` | Reads a road's `book.json`: its people, places, seasons and defaults |
| `src/parse.ts`, `src/days.ts` | The `.road` and `.lines` formats |
| `src/asked.ts` | What the battles and the towns asked for since: her lines in a fight, foes' lines, tellers and briefs |
| `src/campaign.ts` | The campaign's sheet: every kind of chapter, its scenes, and what it waits for |
| `src/tempers.ts` | The five temperaments |
| `src/registers.ts` | Who's who, as the compiler needs it: parties, pairs, homes and foes. It names nobody |
| `src/check.ts`, `src/measure.ts` | The checker, with the canon's voice targets |
| `src/compile.ts`, `src/fill.ts` | The pack compiler, and the campaign made out to everybody it belongs to |
| `docs/pieces.md` | Every piece a game reads. A test holds it to the sheets above |
| `src/load.ts` | Reads the golden folder (Node only) |
| `reader/` | The reading page |
| `test/` | A whole golden folder of invented text, checked, compiled and played to the end; the golden roads themselves, where the story home is (skipped in CI) |

## The format

```text
# met | An example title           a piece and its title
@place a-place                     where it happens; "here" (her own place) if left out
Narration, one paragraph a line.
her [shy]: A spoken line, with one of the engine's moods if it needs one.
? help                              a choice, then its options, their replies indented by two
- carry | Offer to carry it.
  her: Thank you.
- joke [tease] | Say it looks heavy.  in a talk, how you say it: tease, flirt, dare, hand, listen or quiet
  her: It is.
@if piece/opening-2 = played        a condition; @else is optional
  …
@earn tier/met
% a note for writers
% he = the shopkeeper               who a "he" in this piece is, so nobody thinks it's the player
```

Also `@show splash her <look>`, `@battle opening` and `@sound music/a-tune` (or `place/`, `effect/`, `ui/`, or `quiet`). An effect
plays with the next line, so the checker refuses one after the last. There are three conditions: `piece/<id> = played`, `tier = <tier>` (true at
that tier or past it), and `choice/<piece>/<choice> = <option>`.

**Tokens** are the engine's: `{name}`, `{they}`, `{them}`, `{their}`, `{her}`, `{place}`, `{season}`, `{work}`, with `{They}` to
start a sentence and `{they|walk|walks}` to pick the verb. `{work}` comes with its article: "the clinic". A road adds
`{ally1}` to `{ally4}`, the four she gathers with; the compiler turns them into names.

## What the pack holds

| Piece | Notes |
|---|---|
| `person/<id>`, `place/<id>` | The road's own people and places (from its `book.json`), plus `person/anyone` and `person/ally1` to `ally4` |
| `heroine/anyone/<piece>` | The road, made out to nobody |
| `heroine/<id>/<piece>` | Shared opening and battle scenes for a named character |
| `…/date/<n>` | The calendar's card, with Life's `kind`. Beside it: `/together` (the evening), `/invite` (she asks), then `/night` and `/morning`, or `/not-tonight` |
| `…/out/<n>`, `…/late-birthday` | An evening before you're dating, which ends at her door. The week after her birthday |
| `…/tell/<mood>` | How she is today: `see` (two), `why`, `told`. Six moods |
| `news/<n>` | Forty small stories about any two of them, `{a}` and `{b}`: `title`, and `days` (four) |
| `eligibility/stand-in` | Shared scenes for the named roster |
| `party/<n>/…`, `pair/<n>/…`, `home/<id>/…`, `story/…` | The campaign: chapters, their scenes, and the chats. Only with registers, since a chapter is always somebody's |
| `foe/<slot>` and `foe/<slot>/<what>/<n>` | Each foe by name, with her rank's lines |
| `town/…`, `thing/…`, `teller/…` and the rest | What the towns, the tellers and the briefs say |

A named Heroine's pieces are in her own temperament where it's written, and the road's where it isn't.

## How a game plays it

uma-engine makes `heroine/anyone` out to whoever has no piece of her own, and answers `tier/<tier>` from what her scenes
have earned, golden or authored. A game plays her own piece when there is one, else the golden piece. Packs are released to
a game's bucket by the packs' own tool ([#276](https://github.com/luismlorenzana/uma-platform/issues/276)), never from here.
