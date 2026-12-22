# The rebuild · tracks and board

> **Status: 21 December 2026, under way (P260).** The owner asked for parallel tracks: one technical base for the three
> games, stand-in story and art so everything is playable now, top-tier relationships and calendar, and a real RPG in each
> game. This page is the plan and the live board. **Only the program session (the main one) edits it.** The technical
> rules every track shares are in [contracts](contracts.md).

## The short answer

- **One engine, three games.** The games already share a language and libraries, and almost nothing above them. Saves,
  story players, art loaders and calendars were built three times. They become shared packages in this repo.
- **Rebuilt beside what's live.** New work is reachable at `/next` in each game. The live editions keep running, untouched,
  until the new one is better and the owner says switch.
- **Playable on day one.** Every Heroine has a full stand-in story and stand-in art, in each game's own voice. Her page says
  so. Her real story and art replace them piece by piece, and nothing she's earned is lost.
- **Romance and battle are two halves of one game** (UC32, UC34). The relationships track owns what a bond gives; each
  RPG track decides what that does in its battles.
- **Nobody's word is the evidence.** The [atlas](#how-we-know-whats-built) shows what's built by running it.

## What we found

Measured on 21 December, in each repo's `main`:

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **Language and libraries** | TypeScript 5.9, React 19, Vite 7, NestJS 11, Three 0.187, Tailwind 4 | The same | The same |
| **The new edition's web code** | 3,800 lines (`lanternwell/`) | 2,800 (`elarion/`) | 4,600 (`edition/`) |
| **Its largest older web folder** | 15,900 lines (`loop/`) | 1,200 (`fight/`) | 11,800 (`campaign/`) |
| **How it saves** | A journal of commands, replayed. Dexie, plus the cloud | A snapshot with receipts. Dexie, plus the cloud | A progress object in localStorage, plus the cloud |
| **Its story player** | Its own | Its own, with the shared dialogue screen | Its own |
| **Its art loader** | Its own | Its own | Its own, with two more for retired art |
| **Places and people on screen** | Cards and painted maps; one HD-2D view, people at Home | Cards and maps; the stage in some views | Boards on the stage; decks as menus |
| **Shared packages** | uma-kit 0.20, uma-stage 0.10 | uma-kit 0.18, uma-stage 0.3 and 0.10 | uma-kit 0.19, uma-stage 0.10 |

So the base is sound and the layer above it isn't shared. That's where the rebuild starts.

## The tracks

| Track | Session | Owns (writes only here) | First milestone |
|---|---|---|---|
| **1. The atlas** | Uma Atlas | `tools/atlas`, `docs/atlas` | Every screen and feature of all three games captured, graded and ranked by gap |
| **2. The engine** | Uma Engine | `packages/engine`, each game's `/next` shell, save, content and API routes; [contracts](contracts.md) | The packages, and one Heroine's first scene playing at `/next` in all three games from one codebase |
| **3. Stand-in story** | Uma Stand-in Story | `packages/stand-in-story` | One complete road per game, start to ending, in its own voice, for any Heroine |
| **4. Stand-in art** | Uma Stand-in Art | `packages/stand-in-art` | A stand-in for every art slot in all three games, clearly marked and good-looking |
| **5. Relationships and calendar** | Uma Life | `packages/life` | The definition, then the rules and screens for one full week in each game |
| **6. The Farm's RPG** | Uma Farm RPG | uma-farm `packages/domain/src/rpg`, `apps/web/src/rpg`, `docs/rpg` | The definition, and a playable Hollow at `/next/rpg` |
| **7. Quest's RPG** | Uma Quest RPG | uma-quest `packages/domain/src/battle`, `apps/web/src/rpg`, `docs/rpg` | The definition, and a playable road, town and battle at `/next/rpg` |
| **8. Cyberpunk's RPG** | Uma Cyberpunk RPG | uma-cyberpunk `packages/rpg` (started from `packages/battle`, which the live game keeps), `apps/web/src/rpg`, `docs/rpg` | The definition, and a playable mission at `/next/rpg` |
| **The program** | The main session | This page, the canon, the order of merges | The board, kept true |

What each RPG aims at, from the [canon](../canon/pages/combat.md) and [flavor](../canon/pages/flavor.md):

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The feel** | Persona-style: hit a weakness and go again, pass the turn, all strike together, friends who power it | Octopath-style: shields and Breaks, points saved for one big turn, jobs, roads and towns in HD-2D | Front Mission and Triangle Strategy: rigs that break part by part, on a grid with height and facing |
| **Where you play it** | The Hollow: a city's grey mirror, explored by night | Roads, towns, dungeons and castles | Missions on the ground, and the ship's bridge |

## The first ten minutes

The atlas's first pass (21 December) found that all three games read as web forms, the first fights win themselves, and
the calendar and the Heroines are locked or empty for a long while. So every new edition is held to this, from the title,
with a new save:

| By minute | The player has | Track |
|---|---|---|
| **2** | Played a full-screen scene with a face, a place and a choice that got its own answer | Engine, Stand-in Story, Stand-in Art |
| **5** | Won a fight they could have lost, against a foe they can see, using the game's own trick | That game's RPG |
| **8** | Met a Heroine, seen her page, and found something to do with her today on the calendar | Life |
| **10** | Never met a word nobody explained | All of them |

- **Sound is parked** (P273). The owner, 22 December: "no music or sound for a bit sir, we'll work on that later". The new
  editions ship silent, behind one switch that's off, and show no sound button. Every moment has to read without it. What's
  built stays where it is, and nobody spends time on it until the owner says so.
- **Teaching:** each track teaches its own system, in play, the first time it matters.
- **Words:** no internal or leftover word on a player's screen.

## The order

```text
now        ATLAS ───────────► ranked gaps ───────────────────────────► re-run after every merge
           ENGINE  contracts ► packages ► /next shell in 3 games ────► migrate ► switch over
           STORY   one road per game ► every Heroine ────────────────► parties, foes, festivals
           ART     every slot has a stand-in ────────────────────────► replaced as art lands
           LIFE    definition ► rules ► one week's screens ──────────► plugs into /next
           RPG x3  definition ► playable slice on stand-ins ─────────► plugs into /next
later                                                                  the owner plays, we iterate
```

Nobody waits. Each track builds against `@luismlorenzana/uma-engine` ([contracts](contracts.md)), inside its own folder.

## How we know what's built

**The atlas** (`docs/atlas`, once its first run lands). It runs each game on this machine, walks every
route and action at phone size, and records what it finds. A feature's grade comes from a run, never from a plan or a pull
request.

| Grade | Means | Needs |
|---|---|---|
| **0 · Missing** | Only in a document | Nothing in the code |
| **1 · Rules** | The logic exists | A test that passes |
| **2 · On screen** | A player can reach it from the title | A capture and the steps to get there |
| **3 · Playable** | It works from start to finish, and survives a reload | A recorded run |
| **4 · Full** | Every Heroine, place or foe it should cover | The count, against the canon |
| **5 · Polished** | Feels like a finished game | The owner's yes |

- **What you look at:** a page per game with every screen, its grade and what's missing, and one ranked list of gaps across
  all three.
- **Where it lives:** the words and grades in git. Captures show private art, so they stay on this machine, in
  `content/atlas/`, and open from the launch configuration `atlas`.

## Rules for every track

1. **Read first:** this page, [contracts](contracts.md), and the canon pages your brief names. Your own folder is yours;
   anything else belongs to its track. Need a change there? Message that session, or the main one.
2. **Work in your worktree, on a branch, through a pull request.** Merge your own once CI is green. Keep them small and
   whole. **The three RPG tracks don't merge:** a merge redeploys a live game, so the program session plays each piece and
   merges it, on the owner's word (22 December), while it stays hidden from players. Anything players would see goes to the
   owner first. Don't wait for the merge: build the next piece on top.
3. **Never break what's live.** A push to a game's `main` deploys it. New code is loaded on demand under `/next`, isn't
   linked from the live game, and never touches a live save. The first load stays under 180 KB.
4. **Private stays private.** uma-farm and uma-cyberpunk are public repos: no names, story lines, art or captures in them.
   Owner-private art is off limits to every agent, always.
5. **The lines hold in stand-ins too** (UC10, UC48): every woman an adult, nothing explicit, her own yes.
6. **Free minutes are shared.** uma-platform and uma-quest are private, so their CI runs on a monthly allowance. Check
   locally, then push finished work, not every commit.
   GitHub's API is shared too: 5,000 requests an hour for all of us, and on 22 December we ran out. Watch one run at a time,
   with `gh run watch --interval 60` or slower, and never loop over `gh`.
7. **Eight sessions share this Mac.** Run the tests for what you changed, one full suite before a pull request, and stop
   every server you start.
8. **Decide and log it.** The owner prefers a decision with a reason over a question. Ask only for what needs their eye.
9. **Report at each milestone:** what works, how to see it, what doesn't yet, and what you need from another track.

### On this Mac

| Need | How |
|---|---|
| **Node 22** | `export PATH=$HOME/.local/opt/node-v22.24.0/bin:$PATH` (the default here is 25, which breaks some tests) |
| **Installing** | `NODE_AUTH_TOKEN=$(gh auth token) pnpm install --frozen-lockfile` |
| **Temporary files in tests** | Set `TMPDIR` to a folder under `node_modules/`; macOS's own path trips the privacy guards |
| **Live stories and art** | In the main checkouts' git-ignored `content/`. In a worktree, make a real `content/` folder and link what you need inside it |
| **Master data** | `~/workspace/uma-platform/content/release` (`MASTER_DIR`) |
| **Ports** | A game's RPG session uses that game's own ports. Others use their block: Atlas 6100, Engine 6200, Life 6300, Story 6400, Art 6500 |
| **Never** | The iOS Simulator (P60), `gcloud config set`, or another session's uncommitted files |

## The board

| Track | State | Now | Waits on |
|---|---|---|---|
| **1. The atlas** | [Its pages](../atlas/README.md) are in: what each game has, graded from playing it, and the ranked gaps | A run after every merge | Nothing |
| **2. The engine** | **`/next` plays in all three games,** from the title through two scenes and the first fight into Life’s days (below) | Landing Cyberpunk [185](https://github.com/luismlorenzana/uma-cyberpunk/pull/185), the Farm [241](https://github.com/luismlorenzana/uma-farm/pull/241) and Quest [51](https://github.com/luismlorenzana/uma-quest/pull/51) together | **The owner:** a yes to put `/next` on the live games |
| **3. Stand-in story** | One road per game is merged, opening to ending, and a friendship road for the ten (UC68) | Temperaments, so 190 women don’t share one voice | Nothing |
| **4. Stand-in art** | uma-stand-in-art 0.3.0 is out: a picture for every slot ([the page](../stand-in-art/index.html)), and arms that break on the side she was hit. Its queue against the live books is done | Whatever the tracks find missing | Nothing |
| **5. Relationships and calendar** | uma-life 0.6.0 is out: a full week in each game, the tier moment, her ending, and it ships silent ([the definition](../life/definition.md)) | Festival dates from the books (UC69), and layout fixes | Nothing |
| **6. The Farm's RPG** | Merged and unlinked: the first fight, all five, the Herald, and **a night out:** three streets, lamps and things to do that aren’t a fight | Asking, then flourishes and petals | Nothing |
| **7. Quest's RPG** | Merged and unlinked: the first fight, the Toll Road, **the town** with its path actions, and **the cellar** | The boss | Nothing |
| **8. Cyberpunk's RPG** | Merged and unlinked: The last lift, Shift change, **The dry lock, the Hangar and signature moves** | The bridge, the last piece of the slice | Nothing |

**The access the games need** is on for uma-engine: at 00:53 UTC on 22 December uma-farm's CI installed it. uma-stand-in-art,
uma-life and the other two games are proven when the `/next` pull requests run.

**The new edition, played by the program session** on 22 December, in Chrome at 844×390, on this Mac, with the stand-in story:

| By | What the player has done | The bar |
|---|---|---|
| **About 20 seconds** | Named themselves, picked a Heroine, and answered a choice in a full-screen scene | Minute 2 |
| **About a minute and a half to two and a half** | Won the RPG's own first fight, opened from inside her story | Minute 5 |
| **A minute later** | Met her, seen her page, and had supper with her or called her back | Minute 8 |

A script pressed the buttons, so a person takes longer. It closed each game partway and came back to the same place.

**Checked by the program session,** in Chrome at 844×390, on the version that was merged. Not checked: a real iPhone.

| | Played well | Played badly |
|---|---|---|
| **Uma Farm · the first fight** | Won in seven turns, about 30 seconds from the grey street | Only striking: lost on the second turn |
| **Uma Farm · all five** | Won in three rounds, with two Full Blooms and nobody down | Only striking: lost in the fourth round |
| **Uma Farm · the Herald** | Won in six rounds after an evening in, and in seven after supper for six | Only striking: lost at her second mask |
| **Uma Farm · a night out** | Two streets, four fights, a lamp lit, closed and resumed. The square wasn’t reached | Not tried |
| **Uma Quest · the first fight** | Won in six rounds, about 20 seconds | One button: lost on the fourth turn |
| **Uma Quest · the Toll Road** | The second fight won in three rounds | The third, with no Skills or Guard: lost twice, then won by following the move that glows |
| **Uma Quest · the town** | Seven people met, three cracks’ worth of deals tried, a fair bout won for the key | Not tried |
| **Uma Quest · the cellar** | Both floors won, eel included | Not tried |
| **Uma Cyberpunk · The last lift** | Won in the five taught turns | Only holding: lost on the count |
| **Uma Cyberpunk · Shift change** | The dockhand reached the skiff in 17 turns, with the game closed and resumed partway | Only holding: all three down |
| **Uma Cyberpunk · The dry lock** | Won with an Order, the cable and four signatures, closed and resumed | A muddled run lost the gate in the last round |

**A bug in a live game.** None of Uma Cyberpunk's own 186 pictures load: the shared server refuses a file named only by its hash.
The engine session has the fix.

**Picks to judge by playing.** On 21 December the owner said "keep working through everything", so the tracks build with their
own picks (P265). None has the owner's own yes yet, and each is kept in one place so it's cheap to change:

| Track | The picks |
|---|---|
| **The Farm's RPG** | The coloured lantern · the stained-glass look · a boss beaten about three times in four |
| **Quest's RPG** | A flirt can take a Heroine out of the fight · one shared level for all 200 · the joking stops only for crownings and the Dimmed |
| **Cyberpunk's RPG** | No dice · Act III's ten as two fives · one fixed view · one crew level |
| **Relationships and calendar** | Loving more than one, openly · four visits and an evening a day · dates you play · a mood you read · a rite for each world |
| **Where they met** | In Cyberpunk you're a voice on her channel until the ship arrives (UC66) |

## What happens to the work in flight

| Work | What changes |
|---|---|
| **The two-party release** (UC58) | Its stories keep going. They become the first real stories to replace a stand-in. No new features go into the old editions' code |
| **ChatGPT** | Keeps writing the books and drawing the characters. Recommended: it stops writing game code, so nobody builds the same screen twice. The owner tells it |
| **The live editions** | Stay up. Fixes only |
| **Old editions** (the Valley, Concord, the ranked campaign) | Read-only references for features worth keeping. The atlas lists them |
