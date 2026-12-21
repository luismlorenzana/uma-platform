# Stand-in stories

> **Private, original text, never published as a package.** One complete road per game, from a Heroine's opening to life
> after her ending, that any Heroine can play until her own story is written (UC62, P260). Track 3 of
> [the rebuild](../../docs/ecosystem/program.md).

## Read them

```bash
node packages/stand-in-story/scripts/read.ts
```

Then open http://127.0.0.1:6400. **Play** steps through a scene the way a game would. **Read** shows a whole road with every
branch. Pick a Heroine, her work, the season and your pronouns at the top. The list of real names comes from the Farm's live
book on this Mac, if it's there; it's never in git.

## What's here

| Path | What it is |
|---|---|
| `roads/<game>/*.road` | The stories, in plain text |
| `docs/beat-sheet.md` | The 97 pieces, what each must do, and its length |
| `docs/write-farm.md`, `write-quest.md`, `write-cyberpunk.md` | One page each: how to write her real story |
| `docs/milestone-2.md` | What to write next |
| `src/` | The format, the checker and the compiler |
| `reader/` | The reading page |

| Command | What it does |
|---|---|
| `pnpm --filter @uma-platform/stand-in-story check` | Every piece exists, every choice leads somewhere, every token resolves, the lines hold as far as a machine can see, and `voice.md`'s numbers are met |
| `… build` | Checks, then writes `dist/<game>/pack.json` and its parts. `--out <folder>` writes somewhere else |
| `node scripts/shares.ts <game>` | Which scenes carry the most narration |

## The format

```text
# met | A gross of bulbs            a piece and its title
@place lantern-house                where it happens; "here" if left out
Narration, one paragraph a line.
her [shy]: A spoken line, with a mood if it needs one.
? loan                              a choice, then its options, their replies indented by two
- when | Ask when she wants it back.
  her: Thursday.
@if piece/opening-2 = played        a condition; @else is optional
  …
@earn tier/met
% a note for writers
% he = Geoffrey the pigeon          who a "he" in this piece is, so nobody thinks it's the player
```

Also `@show splash her bloom`, `@move <who> <place>` and `@battle opening`.

## Tokens

| Token | Reads as | When her data is silent |
|---|---|---|
| `{her}` | Her name | |
| `{place}` | Her quarter, town or home port, after "in" | Willowmere · Muddlebrook · Lowgate |
| `{work}` | One or two words after "the": clinic, print works. Aboard, her station | workshop · mill · pump room |
| `{season}` | The season's name | |
| `{name}`, `{they}`, `{them}`, `{their}` | The player. `{they}` only takes a verb that never changes: "{they} said", "{they} can" | Robin, they |
| `{ally1}`–`{ally4}` | The four she gathers with: her party's other seats, in order | Maren, Isolde, Tamsin, Bryony |

## What the engine must support

These go beyond version 0 of [the contracts](../../docs/ecosystem/contracts.md). `src/contracts.ts` marks them "asked".

| Ask | Why |
|---|---|
| **`heroine/*/<piece>` ids** in a stand-in pack. The loader looks for `heroine/<id>/<piece>` in the authored pack, then for `heroine/*/<piece>` here | One road for everyone, instead of 200 copies of it |
| **`choice` is an id**, unique in its piece, and never shown. The option's label is what the player reads | Conditions and the Journal need something stable |
| **Three conditions:** `piece/<id> = played`, `choice/<piece>/<choice> = <option>`, `season = 1–4`, and **`tier = <tier>`**, true at that tier or past it | Scenes come in any order |
| **`{ally1}`–`{ally4}`** as tokens and as speakers | Gatherings, and Cyberpunk's crew |
| **`title` on a scene** | Chapter lists and the Journal |
| **`*word*` is emphasis** in a line | The jokes lean on it |
| **A `guide` part:** the cast's names, the places' names, and each token's fallback | To label a speaker the engine has never heard of |
| **A `hold` part,** below | Who the road isn't served to |
| **`battle: opening`** | A short solo fight in her opening. The scene goes on after it, win or lose |

## What the Life track must support

- **A date is five pieces:** `date/n`, then `date/n/invite`. Its option `stay` leads to `night` and `morning`; its option
  `not-tonight` leads to `not-tonight`. Both count as a date. Only the night fills the bar.
- **A tier is earned inside a scene,** by `earn: tier/<tier>`. In `courtship` and `true-love` only one answer earns it.
  Option `not-yet` ends the scene with nothing lost, and the scene can be asked again another day.
- **The order of the spine:** met, friend-1, friend-2, friend-3, trusted, courtship, true-love, ending. `friend-1` earns
  Friend; the other two are steps inside it.
- **`gift/1–4`** mean loves, likes, misses, and the one she gives you. The game says which kind a gift is.
- **`season/n`** plays once in that season. `festival/<id>` is `lantern-night`, `tourney-of-five` and `charter-day`.
- **`perk/<tier>`** is one spoken line, to show when the tier is earned.

## Who gets the road

**190 of the 200.** The road flirts from the first scene, and every date ends in a night. Ten Heroines are drawn as children
in the games they come from. They're the ten the Farm's book once kept as friends (W122), before UC37 made every woman a
route. Calling a character an adult doesn't change who she's drawn as, so this pack doesn't put them in it.

- `src/hold.ts` lists them by id. The compiler writes the list into every pack.
- They still get `opening-1`, `opening-2` and `gathering`, which carry no romance, so all 200 are playable in battle.
- Everything after that is held. [Milestone 2](docs/milestone-2.md) proposes a friends' road for them.
- **The loader must honour it:** if `hold.heroines` has her and `hold.serves` doesn't have the piece, there's no stand-in.

## Where it's thin

She's quick, proud, funny and direct, for everyone. The scenes hold up across 200 women. Her voice doesn't, and it fits
worst on the reserved, the gentle and the grand. Temperaments are the first step of milestone 2.
