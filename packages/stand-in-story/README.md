# Stand-in stories

> **Private, original text, never published as a package.** One complete road per game, from a Heroine's opening to life
> after her ending, that any Heroine can play until her own story is written (UC62, P260). Track 3 of
> [the rebuild](../../docs/ecosystem/program.md).

## Read them

```bash
node packages/stand-in-story/scripts/read.ts
```

Then open http://127.0.0.1:6400. **Play** steps through a scene the way a game would. **Read** shows a whole road with every
branch. Pick a Heroine, her work, the season and your pronouns at the top. The real names come from the Farm's live book on
this Mac, if it's there; they're never in git.

## What's here

| Path | What it is |
|---|---|
| `roads/<game>/*.road` | The stories, in plain text |
| [docs/beat-sheet.md](docs/beat-sheet.md) | Every piece of a road, what it must do, and its length |
| [Farm](docs/write-farm.md) · [Quest](docs/write-quest.md) · [Cyberpunk](docs/write-cyberpunk.md) | One page each: how to write her real story |
| [docs/milestone-2.md](docs/milestone-2.md) | What to write next |
| `src/` | The format, the checker and the compiler |
| `reader/` | The reading page |

| Command | What it does |
|---|---|
| `node scripts/check.ts [game]` | Every piece exists, every choice leads somewhere, every token resolves, the lines hold as far as a machine can see, and the canon's numbers for each voice are met |
| `node scripts/build.ts` | Checks, then writes one pack a game into `dist/<game>/`, in the layout [contracts version 1](../../docs/ecosystem/contracts.md) serves |
| `… --roster` | Also makes a road out to each of the 200, with her four friends' names. **Private: it holds the real names.** Never commit it |
| `… --out <folder>` | Writes somewhere else. Copy `<folder>/<game>` into a game's git-ignored `content/next/` to play it there |
| `node scripts/shares.ts <game>` | Which scenes carry the most narration |

## The format

```text
# met | A gross of bulbs            a piece and its title
@place lantern-house                where it happens; "here" (her own place) if left out
Narration, one paragraph a line.
her [shy]: A spoken line, with one of the engine's moods if it needs one.
? loan                              a choice, then its options, their replies indented by two
- when | Ask when she wants it back.
  her: Thursday.
@if piece/opening-2 = played        a condition; @else is optional
  …
@earn tier/met
% a note for writers
% he = Geoffrey the pigeon          who a "he" in this piece is, so nobody thinks it's the player
```

Also `@show splash her bloom` and `@battle opening`. There are three conditions: `piece/<id> = played`, `tier = <tier>` (true at
that tier or past it), and `choice/<piece>/<choice> = <option>`.

**Tokens** are the engine's: `{name}`, `{they}`, `{them}`, `{their}`, `{her}`, `{place}`, `{season}`, `{work}`, with `{They}` to
start a sentence and `{they|walk|walks}` to pick the verb. `{work}` comes with its article: "the clinic". A road adds
`{ally1}` to `{ally4}`, the four she gathers with; the compiler turns them into names.

## What the pack holds

| Piece | Notes |
|---|---|
| `person/<id>`, `place/<id>` | This pack's own people and places, plus `person/anyone` and `person/ally1` to `ally4`, with invented names |
| `heroine/anyone/<piece>` | The road, made out to nobody |
| `heroine/<id>/<piece>` | The same road made out to her, with `--roster` |
| `…/date/<n>` | The calendar's card. `…/date/<n>/invite` plays the whole day and then her asking |
| `hold/stand-in` | Who the road isn't served to |

What I've asked the Engine and Life tracks for is in the group's shared notes, `stand-in-story-how-to.md`. The three that matter:
fall back to `heroine/anyone`, honour the hold, and answer `tier/<tier>` as a condition.

## Who gets the road

**190 of the 200.** The road flirts from her first scene, and every date ends in a night. The other ten are drawn as girls in the
games they come from. The Farm's book once kept them as friends for that reason (W122), before UC37 made every woman a route.
Writing "every woman is an adult" doesn't change who the picture shows, so this pack doesn't put them in a romance.

- `src/hold.ts` lists them by id: the ten the live Cyberpunk book moved from friends to routes. The compiler leaves their road out.
- They still get `opening-1`, `opening-2` and `gathering`, which carry no romance, so they can start a story and fight.
- [Milestone 2](docs/milestone-2.md) proposes a friends' road for them, with no flirting in it.

## Uma Cyberpunk before the ship arrives

It follows UC66. You're a voice in `opening-2` and `gathering`, `met` is the night she calls back, and `friend-1` is a night on her
roofs. In `friend-2` she comes aboard and knows your voice. A piece whose place is `channel` can play before that: `talk/met/1–6`,
`talk/friend/1–3` and `meal/1`. That's why this road has 108 pieces and the others 97.

## Where it's thin

She's quick, proud, funny and direct, for everyone. The scenes hold up across 190 women. Her voice doesn't, and it fits worst on the
reserved, the gentle and the grand. Temperaments are the first step of milestone 2.
