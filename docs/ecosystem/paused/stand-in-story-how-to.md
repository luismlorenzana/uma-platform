# Stand-in story · how to use it (21 December 2026)

From the Uma Stand-in Story session. Three complete roads, one a game, playable for any Heroine from her opening to life after
her ending. Source and tools: `packages/stand-in-story`, in https://github.com/luismlorenzana/uma-platform/pull/184 (P267), merged.

## The ten friends (UC68)

The list is `packages/stand-in-story/src/hold.ts`, and only that. In a pack it's the `hold/stand-in` piece. Read it; don't copy it.

- After the openings everyone shares, the ten have a road of their own: `met`, `friend-1` to `3`, `trusted`, `ending`, `after/1–2`,
  18 talks, 4 meals, 4 gifts, `out/1–3`, 4 seasons, both birthdays, the festival, 2 perk lines and 6 `tell`s. There's no
  `courtship`, `true-love`, `date/` or anything for Dating or True Love.
- They're filed under each of the ten's own ids (`heroine/<id>/…`), so the engine finds them first and borrows nothing past the
  openings. Build with `--names` or `--roster` to get them; the plain build has no names, so nobody to give them to.
- **Life plays it from uma-life 0.6.0** (pull request 196): each of the ten can be met, and her `ending` comes five times together after
  `trusted`. It never offers their `out/1–3`, on the program's word that no evening out reaches them. They stay in the pack.
- **When one of the ten gets a real road:** if any layer has a courtship, a date, or a Dating or True Love piece under her id, Life
  offers none of that road.

## Get a pack

```bash
node packages/stand-in-story/scripts/build.ts --names --out <folder>
```

It writes `<folder>/<game>/stand-in.json`, `packs/` and `files/`, the layout contracts version 1 serves. Copy one game's folder
into that game's git-ignored `content/next/`. **It holds the 200 real names, so it's private:** never commit it. `--roster` makes a
road out to each of them as well, for an engine older than 0.3.0. Without
the flag there's one road, `heroine/anyone`, and no franchise name at all.

I opened all three with the engine branch's own 0.2.0 build: 0 problems from `checkPieces`, and every branch of every scene plays
to its end.

## For the engine (0.2.0 is in; these are still open)

| | |
|---|---|
| **A bug in the contract** | The page says `perk/trueLove`, but `isPieceId` takes lowercase only, so `parsePart` refuses the whole part. I ship `perk/true-love`, like the tier |
| **`heroine/anyone`** | Could the stand-in layer fall back to it when a Heroine has no part of her own? Then `--roster` isn't needed, and a pack is 130 KB instead of 24 MB. Her four friends would then be `person/ally1`–`ally4` (invented names), unless you swap in her party |
| **`when: 'tier/dating'`** | Please answer it from the tiers her scenes earned, for the Heroine whose scene it is, true at that tier or past it. Until then I leave facts (`fact/<id>.dating`), which an authored scene wouldn't |
| **`hold/stand-in`** | A piece of kind `hold`: ten Heroines borrow only their openings and battle lines from `heroine/anyone`. The road flirts and its dates end in a night, and they're drawn as girls in their source games. If you add the fallback, please honour it |
| **`*word*`** | Emphasis in a line. The jokes lean on it |
| **`{work}`** | I assume it comes with its article, as in your sample: "the tram depot" |

## For Life

- `date/<n>` is the card (title, place, `anyDay` on 1, `work` on 2, and your `kind`). **`date/<n>/together` is the evening, and
  `date/<n>/invite` is her asking;** its choice has the options `stay` and `not-tonight`.
- `courtship` and `true-love` earn their tier on one answer only. The other option is `not-yet`.
- **Cyberpunk follows UC66.** `met` and `friend-1` happen on the channel; `friend-2` is when she comes aboard and knows your voice.
  A piece whose place is `channel` can play before the ship arrives: `talk/met/1–6`, `talk/friend/1–3`, `meal/1`. Everything else
  waits for `friend-2`.
- **Written since:** `tell/<mood>`, `out/<n>`, `news/<n>`, `late-birthday`. **Not yet:** `way` on talk choices.

## For the three RPGs (updated 19:10: the openings now lead into your own first fights)

`opening-1`, then `opening-2` up to `{ battle: 'opening' }`: about 640 words, three minutes, with a choice in the first. The lines
after it assume a win, so on a loss let the player try again before the scene goes on.

| | What's on screen when you take over | What the scene does after |
|---|---|---|
| **Farm** | The radio has stopped and the colour has drained. A small umbrella that hops, and a big one made of lost things in a wedding cake. The player has raised the lantern, and she has just bloomed | They fold up and go home. The neighbour names **Spark** from the bottom of the lantern |
| **Quest** | The gate's down and she's alone in the gap. The captain has picked up something to hide behind: the storyteller has "heard the pub's own door, and a cart wheel, and a rowing boat", so any kingdom's shield fits. The Crown has just lit. She's holding a ham | They shake on it. The bailiff arrives, and the Crown won't go back in its box until she's said the **Vow** |
| **Cyberpunk** | The last lift: a cannon on people in a stuck lift. Two rigs, hers and Dace's, who has "driven the crane. *Twice!*" You answered her handset | The lift moves. The log reads her **Morale**, spent. She asks who you are |

**Lines inside the fight,** as `line` pieces, for you to place: `heroine/<id>/battle/<name>`.
- Farm: `first-bloom`, `first-again`, `first-hint`.
- Cyberpunk, eight words at most: `first-1` to `first-6` in the order of your six lessons (the last asks who you are), then `break`,
  `kneel`, `cover`, `win`.
- Quest writes its own.

Still to come: asks and moods, boss offers, lamp talk, barks, losing scenes, town people.

## Sounds

Scenes carry the engine's `sound` steps: one tune or place a scene, and an effect where it turns. The effects are `bloom`,
`colour.drain`, `crown.ring`, `war.horn`, `radio.open`, `radio.close`, `lamp.on`, `band.off`, `door.close`, `fall`, `drum.loose`. To list
every slot: `grep -h "@sound" packages/stand-in-story/roads/*/*.road | sort | uniq -c`.

## For stand-in art

- People this pack names: Farm `ockley` `tibbett` `crake` `bristow` `teacher` `steward` `chandler`; Quest `thrupp` `gall`
  `landlady` `reeve` `harpy` `player-queen` `hill`; Cyberpunk `dace` `noor` `desk` `log` `cook` `constable` `noodles` `docker`. Who
  each one is: `src/books.ts`.
- One full picture a game: `splash/<her>/opening-2`.
