# Stand-in stories

> **Private, original text, never published as a package.** One complete road per game, from a Heroine's opening to life
> after her ending, that any Heroine can play until her own story is written (UC62, P260). Most of the 200 play a friendship road
> instead (UC68). Track 3 of [the rebuild](../../docs/ecosystem/program.md).

## Read them

```bash
node packages/stand-in-story/scripts/read.ts
```

Then open http://127.0.0.1:6400. **Play** steps through a scene the way a game would. **Read** shows a whole road with every
branch. Pick a Heroine, her work, the season and your pronouns at the top; anyone on the list in `src/hold.ts` opens the friendship road by herself, and
**Road** does it with nobody picked. The real names come from the Farm's live book on
this Mac, if it's there; they're never in git.

## What's here

| Path | What it is |
|---|---|
| `roads/<game>/*.road` | The stories, in plain text |
| `roads/<game>/9-days.lines` | The small lines: her six moods, and forty four-day stories |
| `roads/<game>/friends/` | The friendship road and its six moods. `# talk/met/3 = talk/met/1` takes a piece of the main road that has no romance in it |
| `roads/<game>/friends/voices/<temper>.road` | The same friendship scenes told by another temperament: cool, gentle, grand or sly. The road itself is bold. Farm so far: `met`, its six talks and `friend-1` |
| [docs/beat-sheet.md](docs/beat-sheet.md) | Every piece of a road, what it must do, and its length |
| [Farm](docs/write-farm.md) · [Quest](docs/write-quest.md) · [Cyberpunk](docs/write-cyberpunk.md) | One page each: how to write her real story |
| [docs/milestone-2.md](docs/milestone-2.md) | What to write next |
| `src/` | The format, the checker and the compiler |
| `reader/` | The reading page |

| Command | What it does |
|---|---|
| `node scripts/check.ts [game]` | Every piece exists, every choice leads somewhere, every token resolves, the lines hold as far as a machine can see, and the canon's numbers for each voice are met |
| `node scripts/build.ts` | Checks, then writes one pack a game into `dist/<game>/`, in the layout [contracts version 1](../../docs/ecosystem/contracts.md) serves |
| `… --names` | Adds the 200 names, so a game can offer them, and those who are cleared share one road, and everyone else gets the friendship road: about 8 MB a game. Needs uma-engine 0.3.0. **Private: it holds the real names.** Never commit it |
| `… --roster` | Makes a road out to each of them instead, with her four friends' real names: about 25 MB a game. For an engine that can't lend a road. **Private too** |
| `… --out <folder>` | Writes somewhere else. Copy `<folder>/<game>` into a game's git-ignored `content/next/` to play it there |
| `node scripts/shares.ts <game> [friends]` | Which scenes carry the most narration |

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

Also `@show splash her bloom`, `@battle opening` and `@sound music/tender-night` (or `place/`, `effect/`, `ui/`, or `quiet`). An effect
plays with the next line, so the checker refuses one after the last. There are three conditions: `piece/<id> = played`, `tier = <tier>` (true at
that tier or past it), and `choice/<piece>/<choice> = <option>`.

**Tokens** are the engine's: `{name}`, `{they}`, `{them}`, `{their}`, `{her}`, `{place}`, `{season}`, `{work}`, with `{They}` to
start a sentence and `{they|walk|walks}` to pick the verb. `{work}` comes with its article: "the clinic". A road adds
`{ally1}` to `{ally4}`, the four she gathers with; the compiler turns them into names.

## What the pack holds

| Piece | Notes |
|---|---|
| `person/<id>`, `place/<id>` | This pack's own people and places, plus `person/anyone` and `person/ally1` to `ally4`, with invented names |
| `heroine/anyone/<piece>` | The road, made out to nobody |
| `heroine/<id>/<piece>` | The same road made out to her, with `--roster`. For whoever is held, the friendship road, with either flag |
| `…/date/<n>` | The calendar's card, with Life's `kind`. Beside it: `/together` (the evening), `/invite` (she asks), then `/night` and `/morning`, or `/not-tonight` |
| `…/out/<n>`, `…/late-birthday` | An evening before you're dating, which ends at her door. The week after her birthday |
| `…/tell/<mood>` | How she is today: `see` (two), `why`, `told`. Six moods |
| `news/<n>` | Forty small stories about any two of them, `{a}` and `{b}`: `title`, and `days` (four) |
| `hold/stand-in` | `heroines`, who has no romance; `serves`, which pieces of `heroine/anyone` they may still borrow; and `cleared`, the only ones who may be courted. From uma-engine 0.3.2 anyone in neither list is a friend, and that goes for `anyone` in the plain build |

uma-engine 0.3 does the three things a pack leans on: it makes `heroine/anyone` out to whoever has no piece of her own, honours the
hold, and answers `tier/<tier>` from what her scenes have earned, stand-in or authored.

## The first five minutes

Held to [the program's first ten minutes](../../docs/ecosystem/program.md), and the checker counts it: a choice with its own answer
inside 220 words, and the first fight inside 640, about three minutes at a phone's pace. `opening-2` hands over to the fight each
RPG has designed and picks it up on a win. If she loses, the RPG tries again before the scene goes on.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The fight** | Two lost things: a small one that hops, a big one in a wedding cake | One raider captain, behind whatever her kingdom's shield is. The storyteller has heard it was a door, a wheel or a rowing boat | The last lift: a cannon on people in a stuck lift, two rigs, you on the handset |
| **The word, after the deed** | **Spark:** it's written round the top of the lantern | **Vow:** the Crown won't go back in its box until she's said it | **Morale:** the ship's log reads it off her voice |
| **How it's explained** | "It'll go down when you use it, and come up when you're happy. Like anybody's" | "It wears thin with fighting, so come in of an evening, have your supper, and say it again" | "Morale, spent. It comes back. The log recommends soup, and company" |

Somebody else always says the word, once, and never with a number. She never counts it (UC34).

## Who gets the road

**68 of the 200.** The road flirts from her first scene, and every date ends in a night. So it's only for women who are clearly grown in
the games they come from, in how they're written and how they're drawn. The other 132 are held.

- **The test:** a school student, a child or a teenager in her source game, or drawn as one. An age written in our own text doesn't
  change that. When it's unclear, or nobody here knows her well enough, she's held.
- **`src/hold.ts` is the one list,** by id, with a reason for each. It also lists who is cleared. A pack won't build with anyone who's in
  neither.
- They share `opening-1`, `opening-2`, `gathering` and the `battle/` lines with everyone, which carry no romance.
- After that they have **the friendship road**: 46 pieces a game, from `met` to life after her ending. Their bond stops at Trusted, and
  `ending` comes after it.
- They have no `courtship`, `true-love`, `date/`, or any piece or perk for Dating or True Love, and they're never cast as a friend in the
  background of somebody else's. The checker refuses romance's words in what they do have, and a person reads the rest.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **What you two start** | A club for no reason, on Thursdays | Taking back a library book, 304 years late | A radio programme with nobody listening |
| **What she trusts you with** | There were five Thursdays before you came, and nobody was there | She's never finished a book, so that it isn't over | She asked people to click, and thinks one of them was caught for it |
| **How it ends** | Every chair's taken, and you've saved her one | There's a volume two | She asks again, and five worlds click |

## Uma Cyberpunk before the ship arrives

It follows UC66. You're a voice in `opening-2` and `gathering`, `met` is the night she calls back, and `friend-1` is a night on her
roofs. In `friend-2` she comes aboard and knows your voice. A piece whose place is `channel` can play before that: `talk/met/1–6`,
`talk/friend/1–3`, `out/1–2` and `meal/1`. With ten lines for its first
fight and a fourth evening out, that makes 123 pieces. The Farm has 104 and Quest 101.

## Where it's thin

She's quick, proud, funny and direct, for everyone. The scenes hold up across 190 women. Her voice doesn't, and it fits worst on the
reserved, the gentle and the grand. Temperaments are the first step of milestone 2.
