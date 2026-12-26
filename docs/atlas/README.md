<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->

# The atlas · what each game really has

> **Status: no game is graded yet.** Each game gets its register and its first run once it can be played from its title. A grade of 2 or more is seen in play; 0 and 1 come from the code and its tests. None comes from a plan or a
> pull request. Pictures come from the machine that made the run and are never in git: open the launch configuration
> `atlas`, at http://127.0.0.1:4402.

## The grades

| Grade | Means | Needs |
|---|---|---|
| **0** · Missing | Nothing in the code, or nothing a player can reach | Nothing |
| **1** · Rules only | The logic exists | A test that passes |
| **2** · On screen | A player can reach it from the title | A capture, and the steps to get there |
| **3** · Playable | It works from start to finish and survives a reload | A recorded run |
| **4** · Full | Every Heroine, place or foe it should cover | The count, against the canon |
| **5** · Polished | Feels like a finished game | The owner's yes |

A grade says how complete a thing is, not how good it looks. A battle can be 3, playable, and still be cards on a page. A
game launches when it meets [the bar](../ecosystem/roadmap.md#the-bar-for-launch).

## The first ten minutes

Every game is held to [this](../ecosystem/roadmap.md#the-first-ten-minutes), from the title, with a new save:

| By minute | The player has |
|---|---|
| 2 | Played a full-screen scene with a face, a place and a choice that got its own answer |
| 5 | Won a fight they could have lost, against a foe they can see, using the game's own trick |
| 8 | Met a Heroine and seen her page |
| 10 | Never met a word nobody explained |
| 20 | Finished her chapter, with the calendar open and something to do with her today |

## Running it

| Want | Run in uma-platform |
|---|---|
| Capture a walkthrough at phone size | `node tools/atlas/capture.mjs farm --walk ./route.mjs` |
| Play one by hand from the terminal | `node tools/atlas/play.mjs open farm` |
| Rebuild these pages | `node tools/atlas/build.mjs` |
| Read them with pictures | `node tools/atlas/serve.mjs`, or the launch configuration `atlas` |

The local module exports a `walk` function that receives the page controls and capture helpers.

A run uses its own ports (6101 to 6123), save and browser profile, and changes no game. It records what broke in
`docs/atlas/runs/`. The grades and notes are written by hand in `docs/atlas/<game>.json`: a run shows whether they still
hold, and the tests refuse a grade without its evidence.
