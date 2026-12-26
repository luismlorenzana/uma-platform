<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->

# The atlas · what each game really has

> **Last runs: The skeleton, 26 December 2026, with the invented scene.** Every
> grade is worked out from a run: the game's own playthrough, from its title with a new save, at a phone's size. None comes from
> a plan or a pull request.

**Not run yet:** Uma Farm, Uma Quest, Uma Cyberpunk. A game can be run once it has `apps/web/scripts/check-play.mjs`, which comes with [the skeleton](../../templates/game/README.md).

## The grades

| Grade | Means | Needs |
|---|---|---|
| **0** | Missing | Nothing a player can reach, and no rule that’s tested |
| **1** | Rules | The logic is there: the test that’s named passes |
| **2** | On screen | The run got there from the title |
| **3** | Playable | The run did what it’s for, and it was all still there once the app had been closed |
| **4** | Full | It covers every Heroine, place or foe it should |
| **5** | Polished | The owner says so |

Where there's nothing to count, such as Settings, 3 is as far as a run can say. A story counts once it's hers and accepted: a
stand-in is named beside it and never counted. A game launches when it meets [the bar](../ecosystem/roadmap.md#the-bar-for-launch).

## Every route, side by side

|  | Route | The skeleton |
|---|---|---|
| **Starting** | The title | **3** |
|  | A new game | **3** |
|  | The menu | **3** |
|  | Settings | **3** |
|  | The journal | **3** |
| **Story** | Her opening | **3** |
|  | Her road | **0** |
|  | The party's chapters | **0** |
|  | Her ending | **0** |
|  | The light | **3** |
| **Her** | Her page | **3** |
|  | Everyone | **3** |
|  | How she fights | **0** |
| **Days** | The day | **3** |
|  | The calendar | **3** |
|  | An evening | **3** |
|  | A date | **0** |
|  | A festival | **0** |
|  | Messages | **0** |
| **World** | The hub | **0** |
|  | Places you go into | **0** |
|  | Getting around | **0** |
| **Battle** | A fight | **0** |
|  | Who fights | **0** |
|  | A night, a road, an operation | **0** |
|  | The big one | **0** |

## The first ten minutes

Every game is held to [this](../ecosystem/roadmap.md#the-first-ten-minutes), from the title, with a new save. The minutes are a
person's: every word once at 200 a minute, and a moment for each press. Where the game itself takes longer, its time counts.

| By minute | The player has | The skeleton |
|---|---|---|
| 2 | A full-screen scene with a face, a place and a choice that’s answered | Minute 0.9 |
| 5 | A fight won that could have been lost | Not yet: [uma-farm#278](https://github.com/luismlorenzana/uma-farm/issues/278) |
| 8 | A Heroine met, and her page seen | Minute 1.9 |
| 20 | The calendar open, and something to do with her today | Minute 2.7 |

The fifth, that nobody ever meets a word that wasn't explained, is the words check's in each game's `lint` ([the rules](../ux.md)).

## Each game

| Game | Routes at 3 or more | Words in the run | A person’s minutes | Between it and launch |
|---|---|---|---|---|
| [The skeleton](skeleton.md) | 12 of 26 | 443 | 2.7 | It isn’t a game |

## Running it

| Want | Run in uma-platform |
|---|---|
| Play a game and grade it | `node tools/atlas/run.mjs farm`, with its repo beside this one |
| The same, with its real packs | `pnpm pack:build farm --out .cache/packs/farm`, then add `--packs tools/packs/.cache/packs/farm` |
| Grade the skeleton | Apply [the template](../../templates/game/README.md) to an empty folder and install it, then `node tools/atlas/run.mjs skeleton --in <folder>` |
| Rebuild these pages | `node tools/atlas/build.mjs` |
| See them with each screen’s picture | The launch configuration `atlas`, at http://127.0.0.1:4402. Pictures stay on the machine that made the run |

The run is the game's own `check-play.mjs`, the one its CI runs on every pull request, so the two can't disagree. A game adds its
screens there: `page.at('hub')` when it gets to one, and `page.did('hub')` once it did what the screen's for. The routes are in
`docs/atlas/routes.json`. A game's own file here, `docs/atlas/<game>.json`, holds what a run can't know: the test that proves a
route's rules (`{ "tests": { "fight": { "in": "packages/rules", "file": "battle/battle.test.ts" } } }`), and the owner's yes
(`{ "owner": { "title": "2027-01-31" } }`).
