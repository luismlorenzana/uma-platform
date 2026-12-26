<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->

# The atlas · what each game really has

> **Nothing has been run yet.** Every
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
