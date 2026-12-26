# The roadmap

> **Status: 25 December 2026.** The owner's word that day: wipe the live games completely, with no support, drop `/next`,
> and build toward the full new release. This page is the one plan for all the repos. Every task is a GitHub issue, a
> *packet*, in the repo it lands in. This page gives their order, what can run side by side, and the rules every session
> shares. [The dispatch guide](dispatch.md) says how a session on any machine takes one.

## The short answer

- **Nothing of the old games stays live.** Since M1's stop on 26 December, each site serves the new game as far as the milestones have taken it, and the
  services and stored saves are taken down once the owner says yes to the exact list ([#267](https://github.com/luismlorenzana/uma-platform/issues/267)).
- **The old code goes after a harvest, not blind.** Sessions never read git history, so what leaves `main` is gone for
  them. Each game's wipe first moves the code that implements an accepted spec to where the new game uses it: the battle
  rules into `packages/rules/battle`, and the battle screens and `/next` wiring into `harvest/`. Then every old edition
  is deleted. `harvest/` is empty by launch.
- **What's kept:** each game's RPG definition (`docs/rpg/`), which is now the new game's battle spec, with what the harvest
  keeps; the shared libraries,
  checked and reworked ([#271](https://github.com/luismlorenzana/uma-platform/issues/271)); the data, art and server pipelines; Life's definition; the canon in uma-canon; and the
  story in uma-story.
- **The target is the full new release** of all three games: the canon's first release, each game whole from its first
  chapter to its ending and the true ending. Parties 1 and 2 and the chapters every party shares are written in full;
  every other party plays the golden campaign, and every other Heroine the golden road. Each game launches when it meets [the bar](#the-bar-for-launch).
- **Two lanes.** The code lane takes every packet but the story lane's, on the code machine. The story lane writes the
  books and the golden stories on the story machine: its packets are labelled `lane:story`, and code sessions never
  take them ([dispatch](dispatch.md#two-lanes-code-and-story)). Neither waits for the other.
- **Five waves:** the wipe, the shared foundation, each game's systems, the first release's story and art, then the launch.
  Within a wave, the lanes below run side by side.
- **Small milestones.** Work goes one [milestone](#milestones-where-every-session-stops) at a time. Every session stops
  at the end of one, and the owner picks the next.
- **The canon decides.** Every packet cites the canon pages it builds from, by path. Where a packet and the canon differ,
  the canon wins, and the owner decides what the canon says.

## Where things live

| What | Where | How a session gets it |
|---|---|---|
| **The canon** | `uma-canon/`, and `gs://uma-platform-content/canon/` | `node tools/canon-viewer/sync.mjs pull`, then http://127.0.0.1:4328 |
| **The books, golden roads, reports and verdicts** | `uma-story/`, and `gs://uma-platform-content/uma-story/` | `node tools/story-viewer/sync.mjs pull`, then http://127.0.0.1:4329 |
| **What a game plays** | Released packs in each game's content bucket (`release/<channel>/`, from [#276](https://github.com/luismlorenzana/uma-platform/issues/276)) | `pnpm pack:release <game> <channel>` |
| **Tasks** | GitHub issues, in each repo; the story lane's are labelled `lane:story` | `gh issue list -R luismlorenzana/<repo> --label wave:<n>` |
| **Specs** | Each game's `docs/<system>.md`, written by its packets from the canon; shared rules in this repo's `docs/` | Code and tests cite these pages, never record ids |
| **The order of work** | This page | Change it in the same pull request that changes the order |

**Labels**, in every repo: `wave:0` to `wave:4`; `track:wipe`, `track:foundation`, `track:life`, `track:battle`,
`track:world`, `track:ux`, `track:story`, `track:art`, `track:platform`, `track:launch`; `game:farm`, `game:quest`,
`game:cyberpunk`, `game:all`; `size:S` (an hour or two), `size:M` (a day or so), `size:L` (several days); `owner` when
it needs the owner's word, hands or eye; `parked` when the owner has set it aside; `lane:story` for the story
lane's packets, which code sessions never take.

## Milestones: where every session stops

On the owner's word, 26 December: the waves say what needs what, and the milestones cut what's left of waves 1 and 2
into short steps, each ending live on the games' production sites, where the owner plays it. **Every game session works
only on packets in the current milestone.** When its part is done, it reports and stops. When the milestone's last packet
closes, the coordinating session checks the result, puts each game live on its production site and stops every game
session. The owner plays the live games and picks the next milestone, which starts only on the owner's word.

**Current milestone: M1, the fight on the phone. Stopped and live on 26 December:** all three games play from the title to a won fight on their production sites, and every game session has stopped. M2 starts on the owner's word, after the packet split.

| Milestone | uma-platform | Farm | Quest | Cyberpunk | Live at the stop, for the owner to play |
|---|---|---|---|---|---|
| **M1 · The fight on the phone** | The engine's version list ([#326](https://github.com/luismlorenzana/uma-platform/issues/326)), then the phone playthrough and the atlas ([#287](https://github.com/luismlorenzana/uma-platform/issues/287)), then the production deploy that puts each game live at a stop ([#288](https://github.com/luismlorenzana/uma-platform/issues/288)'s production half), which each game takes in a small pull request | [Farm #278](https://github.com/luismlorenzana/uma-farm/issues/278) | [Quest #84](https://github.com/luismlorenzana/uma-quest/issues/84) | [Cyberpunk #223](https://github.com/luismlorenzana/uma-cyberpunk/issues/223) | Each game from the title to a won fight. The playthrough's captures and the atlas's grades are the sessions' check |
| **M2 · A place to walk, a day to live** | A walked place as the day, with a visit opening from it ([#331](https://github.com/luismlorenzana/uma-platform/issues/331)), which every world lane needs | [Farm #275](https://github.com/luismlorenzana/uma-farm/issues/275), then [Farm #276](https://github.com/luismlorenzana/uma-farm/issues/276) | [Quest #81](https://github.com/luismlorenzana/uma-quest/issues/81), then [Quest #82](https://github.com/luismlorenzana/uma-quest/issues/82) | [Cyberpunk #220](https://github.com/luismlorenzana/uma-cyberpunk/issues/220), then [Cyberpunk #221](https://github.com/luismlorenzana/uma-cyberpunk/issues/221) | Walking the hub and living one day, in each game |
| **M3 · Where the battle goes** | Nothing | [Farm #280](https://github.com/luismlorenzana/uma-farm/issues/280), then [Farm #281](https://github.com/luismlorenzana/uma-farm/issues/281) | [Quest #86](https://github.com/luismlorenzana/uma-quest/issues/86), then [Quest #87](https://github.com/luismlorenzana/uma-quest/issues/87) | [Cyberpunk #225](https://github.com/luismlorenzana/uma-cyberpunk/issues/225), then [Cyberpunk #226](https://github.com/luismlorenzana/uma-cyberpunk/issues/226) and [Cyberpunk #251](https://github.com/luismlorenzana/uma-cyberpunk/issues/251) | Leaving the hub, fighting on the way and coming back |
| **M4 · The story plays** | The cross-game record ([#285](https://github.com/luismlorenzana/uma-platform/issues/285)) | [Farm #282](https://github.com/luismlorenzana/uma-farm/issues/282) | [Quest #88](https://github.com/luismlorenzana/uma-quest/issues/88) | [Cyberpunk #227](https://github.com/luismlorenzana/uma-cyberpunk/issues/227) | From the title through the opening and the first act, with golden stand-ins wherever a book isn't written yet |
| **M5 · The first ten minutes, and the endings** | Nothing | [Farm #283](https://github.com/luismlorenzana/uma-farm/issues/283), [Farm #284](https://github.com/luismlorenzana/uma-farm/issues/284) | [Quest #89](https://github.com/luismlorenzana/uma-quest/issues/89), [Quest #90](https://github.com/luismlorenzana/uma-quest/issues/90) | [Cyberpunk #228](https://github.com/luismlorenzana/uma-cyberpunk/issues/228), [Cyberpunk #229](https://github.com/luismlorenzana/uma-cyberpunk/issues/229) | [The first ten minutes](#the-first-ten-minutes), which the sessions have measured three runs in a row, and an ending. Wave 2 is done, and the owner picks what follows from waves 3 and 4 |

- **The owner tests only the live production games** (the owner, 26 December). Every other check is the sessions':
  phone sizes, the playthrough, budgets, on their own machines and in CI. No session asks the owner to try anything else, and what a
  session couldn't check goes under "Not checked" in its report.
- **No staging and no previews** (the owner, 26 December). Production at a milestone's stop is the only deploy, and a
  merge to `main` deploys nothing. No pull request gets a way into the cloud.
- **Every stop goes live.** When a milestone's last packet closes, the coordinating session runs each game's production
  deploy from its `main`, so the site serves the new game as far as the milestones have taken it. The owner's yes of
  26 December covers every stop. Launch is the last of these deploys.
- **uma-platform keeps going** (the owner, 26 December). Its packages don't wait on the games' packet split, so its
  session takes uma-platform packets in the waves' order past any milestone, and a game's report of a shared bug comes
  first.
- **Finish what's claimed.** A packet a session has already claimed is finished and merged, never left on a branch.
  After that, it takes nothing outside the current milestone.
- **Inside a milestone** are its packets, the fixes and small packets they turn up (a new issue that names one of them),
  and must-fixes on its pull requests. A new packet that belongs to a later milestone goes into that row.
- **Owner calls are asked when a milestone starts,** so its stop isn't held up. In M2, a day has someone to meet
  only once the owner says whose portrayals are approved ([#311](https://github.com/luismlorenzana/uma-platform/issues/311)).
- **The story lane doesn't stop.** It works beside every milestone, on its own machine. A milestone plays what the
  story lane has accepted, and golden stand-ins for the rest.
- **Moving on:** on the owner's word, the coordinating session changes "Current milestone" above, in a pull request,
  and starts the sessions on the next row.

## The waves

### Wave 0: the wipe

| Packet | Lane |
|---|---|
| The owner's yes on the takedown list ([#267](https://github.com/luismlorenzana/uma-platform/issues/267)) | First. The three game wipes merge only after it |
| Wipe the Farm ([Farm #273](https://github.com/luismlorenzana/uma-farm/issues/273)), Quest ([Quest #79](https://github.com/luismlorenzana/uma-quest/issues/79)) and Cyberpunk ([Cyberpunk #218](https://github.com/luismlorenzana/uma-cyberpunk/issues/218)), each in three pull requests: offline, harvest, delete | Side by side, one session per repo. Each reads its harvest sources: the draft pull requests [Farm #241](https://github.com/luismlorenzana/uma-farm/pull/241), [Quest #51](https://github.com/luismlorenzana/uma-quest/pull/51), [Cyberpunk #185](https://github.com/luismlorenzana/uma-cyberpunk/pull/185) and [Cyberpunk #192](https://github.com/luismlorenzana/uma-cyberpunk/pull/192), and the branches each packet names |
| Wipe uma-platform of the old editions and `/next` ([#270](https://github.com/luismlorenzana/uma-platform/issues/270)) | Side by side with the game wipes |
| Then: take the services down and delete the saves ([#267](https://github.com/luismlorenzana/uma-platform/issues/267)) | After each game's offline pull request merges, so no deploy brings a service back. The `/next` golden packs go last, once the wipes close |
| The old picture folders, checked against the art library ([#268](https://github.com/luismlorenzana/uma-platform/issues/268)), and the old branches ([#269](https://github.com/luismlorenzana/uma-platform/issues/269)) | Any time, each on the owner's yes to its own list. Branches a harvest still reads wait until its wipe closes |

### Wave 1: the foundation, shared by the three games

All in uma-platform. Start with the two that need nothing, then follow the arrows:

| Lane | Packets, in order |
|---|---|
| **Machines** | [#272](https://github.com/luismlorenzana/uma-platform/issues/272): every machine gets to green tests in one pass. Start now, beside the wipe |
| **Libraries** | [#271](https://github.com/luismlorenzana/uma-platform/issues/271) first. Then side by side: the skeleton ([#273](https://github.com/luismlorenzana/uma-platform/issues/273)), the API ([#274](https://github.com/luismlorenzana/uma-platform/issues/274)), the bar contract ([#283](https://github.com/luismlorenzana/uma-platform/issues/283)) and the stage ([#281](https://github.com/luismlorenzana/uma-platform/issues/281)) |
| **Story into the game** | The golden stories' tools ([#277](https://github.com/luismlorenzana/uma-platform/issues/277)), then packs ([#276](https://github.com/luismlorenzana/uma-platform/issues/276)). Can start beside [#271](https://github.com/luismlorenzana/uma-platform/issues/271) |
| **Saves and shell** | Saves ([#275](https://github.com/luismlorenzana/uma-platform/issues/275), after [#274](https://github.com/luismlorenzana/uma-platform/issues/274)), then the shell ([#278](https://github.com/luismlorenzana/uma-platform/issues/278)), then the scene player ([#279](https://github.com/luismlorenzana/uma-platform/issues/279), after [#276](https://github.com/luismlorenzana/uma-platform/issues/276)) |
| **What fills the shell** | After the shell and packs: pictures ([#280](https://github.com/luismlorenzana/uma-platform/issues/280)), the cast ([#282](https://github.com/luismlorenzana/uma-platform/issues/282)), Life ([#284](https://github.com/luismlorenzana/uma-platform/issues/284), after [#279](https://github.com/luismlorenzana/uma-platform/issues/279) and [#283](https://github.com/luismlorenzana/uma-platform/issues/283)) and the cross-game record ([#285](https://github.com/luismlorenzana/uma-platform/issues/285)). Then what the games found: her page opens the moment you meet her ([#332](https://github.com/luismlorenzana/uma-platform/issues/332)), and the day can be a place you walk ([#331](https://github.com/luismlorenzana/uma-platform/issues/331)), which every world lane needs |
| **A game's own rules** | A game's battle rules load as it opens, outside the first load ([#313](https://github.com/luismlorenzana/uma-platform/issues/313)). The Farm's first load is at its limit without it, so it comes before [Farm #278](https://github.com/luismlorenzana/uma-farm/issues/278), and Quest's and Cyberpunk's fight screens may need it too |
| **Feel and checks** | [The UX rules](../ux.md) ([#286](https://github.com/luismlorenzana/uma-platform/issues/286)) any time; then the phone playthrough and atlas ([#287](https://github.com/luismlorenzana/uma-platform/issues/287)) and the production deploy ([#288](https://github.com/luismlorenzana/uma-platform/issues/288)), after [#273](https://github.com/luismlorenzana/uma-platform/issues/273) |

uma-engine packets ([#271](https://github.com/luismlorenzana/uma-platform/issues/271), [#275](https://github.com/luismlorenzana/uma-platform/issues/275), [#276](https://github.com/luismlorenzana/uma-platform/issues/276), [#283](https://github.com/luismlorenzana/uma-platform/issues/283), [#280](https://github.com/luismlorenzana/uma-platform/issues/280)) touch one package, so they go one at a time, in
that order, or land as small pull requests rebased often. The same goes for uma-kit ([#278](https://github.com/luismlorenzana/uma-platform/issues/278), [#282](https://github.com/luismlorenzana/uma-platform/issues/282), [#285](https://github.com/luismlorenzana/uma-platform/issues/285)).

### Wave 2: each game's systems

Three game lanes, side by side. Each game starts from its scaffold, once its wipe has merged and the skeleton and shell
are released. Inside a game, the battle lane and the world lane run side by side, and the story-in-play lane joins them.

| | Farm | Quest | Cyberpunk |
|---|---|---|---|
| **Start** | [Farm #274](https://github.com/luismlorenzana/uma-farm/issues/274) | [Quest #80](https://github.com/luismlorenzana/uma-quest/issues/80) | [Cyberpunk #219](https://github.com/luismlorenzana/uma-cyberpunk/issues/219) |
| **World lane** | [Farm #275](https://github.com/luismlorenzana/uma-farm/issues/275), then [Farm #276](https://github.com/luismlorenzana/uma-farm/issues/276) | [Quest #81](https://github.com/luismlorenzana/uma-quest/issues/81), then [Quest #82](https://github.com/luismlorenzana/uma-quest/issues/82) | [Cyberpunk #220](https://github.com/luismlorenzana/uma-cyberpunk/issues/220), then [Cyberpunk #221](https://github.com/luismlorenzana/uma-cyberpunk/issues/221) |
| **Battle lane** | [Farm #277](https://github.com/luismlorenzana/uma-farm/issues/277), [Farm #278](https://github.com/luismlorenzana/uma-farm/issues/278), then [Farm #279](https://github.com/luismlorenzana/uma-farm/issues/279) | [Quest #83](https://github.com/luismlorenzana/uma-quest/issues/83), [Quest #84](https://github.com/luismlorenzana/uma-quest/issues/84), then [Quest #85](https://github.com/luismlorenzana/uma-quest/issues/85) | [Cyberpunk #222](https://github.com/luismlorenzana/uma-cyberpunk/issues/222), [Cyberpunk #223](https://github.com/luismlorenzana/uma-cyberpunk/issues/223), [Cyberpunk #224](https://github.com/luismlorenzana/uma-cyberpunk/issues/224), then the capitals' Heralds and the ten Queens ([Cyberpunk #251](https://github.com/luismlorenzana/uma-cyberpunk/issues/251)) |
| **Where the battle goes** | [Farm #280](https://github.com/luismlorenzana/uma-farm/issues/280), then [Farm #281](https://github.com/luismlorenzana/uma-farm/issues/281) | [Quest #86](https://github.com/luismlorenzana/uma-quest/issues/86), then [Quest #87](https://github.com/luismlorenzana/uma-quest/issues/87) | [Cyberpunk #225](https://github.com/luismlorenzana/uma-cyberpunk/issues/225), then [Cyberpunk #226](https://github.com/luismlorenzana/uma-cyberpunk/issues/226) |
| **Story in play** | [Farm #282](https://github.com/luismlorenzana/uma-farm/issues/282), then [Farm #283](https://github.com/luismlorenzana/uma-farm/issues/283) | [Quest #88](https://github.com/luismlorenzana/uma-quest/issues/88), then [Quest #89](https://github.com/luismlorenzana/uma-quest/issues/89) | [Cyberpunk #227](https://github.com/luismlorenzana/uma-cyberpunk/issues/227), then [Cyberpunk #228](https://github.com/luismlorenzana/uma-cyberpunk/issues/228) |
| **The phone playthrough** | With the skeleton | With the skeleton | With the skeleton (it came with [Cyberpunk #223](https://github.com/luismlorenzana/uma-cyberpunk/issues/223)) |
| **The first ten minutes** | [Farm #284](https://github.com/luismlorenzana/uma-farm/issues/284) | [Quest #90](https://github.com/luismlorenzana/uma-quest/issues/90) | [Cyberpunk #229](https://github.com/luismlorenzana/uma-cyberpunk/issues/229) |

### Wave 3: the first release's story and art

| Packet | Who |
|---|---|
| The Farm's book: Parties 1 and 2 ([Farm #285](https://github.com/luismlorenzana/uma-farm/issues/285)) | The story lane, in `uma-story/books/farm/` |
| Quest's book ([Quest #91](https://github.com/luismlorenzana/uma-quest/issues/91)) | The story lane |
| Cyberpunk's book, rebuilt to the canon first ([Cyberpunk #230](https://github.com/luismlorenzana/uma-cyberpunk/issues/230)) | The story lane |
| The first release's pictures ([#289](https://github.com/luismlorenzana/uma-platform/issues/289)) | The art track and the owner |
| The books' shared gate: the voice measures ([#261](https://github.com/luismlorenzana/uma-platform/issues/261)) | The story lane, first |

The books start now, beside every wave: they live in uma-story, not in the game repos. A game plays them once its story
code and the packs are in.

### The story lane, beside every wave

Labelled `lane:story`, and worked on the story machine in the order `uma-story/AUTHORING.md` gives:

| Order | Packets |
|---|---|
| 1 | The voice measures in every book's gate ([#261](https://github.com/luismlorenzana/uma-platform/issues/261)) |
| 2 | Quest's chapter format, step 1 of [Quest #91](https://github.com/luismlorenzana/uma-quest/issues/91), which Quest's story code reads ([Quest #88](https://github.com/luismlorenzana/uma-quest/issues/88)) |
| 3 | The golden texts for the Farm ([#294](https://github.com/luismlorenzana/uma-platform/issues/294)), Quest ([#295](https://github.com/luismlorenzana/uma-platform/issues/295)) and Cyberpunk ([#296](https://github.com/luismlorenzana/uma-platform/issues/296)): temperaments and the pieces Life and the battles read |
| 4 | Parties 1 and 2's openings in each book ([Farm #285](https://github.com/luismlorenzana/uma-farm/issues/285), [Quest #91](https://github.com/luismlorenzana/uma-quest/issues/91), [Cyberpunk #230](https://github.com/luismlorenzana/uma-cyberpunk/issues/230)) |
| 5 | The golden campaign, once [#277](https://github.com/luismlorenzana/uma-platform/issues/277) sets its format |
| 6 | The rest of each book, to the game's ending and the true ending |
| Beside these | How everybody fights: the Farm's sheets ([Farm #293](https://github.com/luismlorenzana/uma-farm/issues/293)) and one people's habit in Cyberpunk ([Cyberpunk #249](https://github.com/luismlorenzana/uma-cyberpunk/issues/249)). Who has which temperament ([#312](https://github.com/luismlorenzana/uma-platform/issues/312)), and the golden openings without the bar's name ([#307](https://github.com/luismlorenzana/uma-platform/issues/307)) |

### Wave 4: launch

Each game launches on its own once it meets the bar: [Farm #286](https://github.com/luismlorenzana/uma-farm/issues/286), [Quest #92](https://github.com/luismlorenzana/uma-quest/issues/92) and [Cyberpunk #231](https://github.com/luismlorenzana/uma-cyberpunk/issues/231). Then launch day
ties the three together ([#290](https://github.com/luismlorenzana/uma-platform/issues/290)).

### Parked

Sound ([#253](https://github.com/luismlorenzana/uma-platform/issues/253)) and push notifications
([#254](https://github.com/luismlorenzana/uma-platform/issues/254)), on the owner's word. They come back to the owner
after launch. uma-rpg, uma-racer and uma-puzzle stay dormant.

## The owner's calls

Every issue labelled `owner`. Right now:

| Call | Issue |
|---|---|
| The old picture folders and the old branches, each from its exact list | [#268](https://github.com/luismlorenzana/uma-platform/issues/268), [#269](https://github.com/luismlorenzana/uma-platform/issues/269) |
| Open Uma Story signed in | [#245](https://github.com/luismlorenzana/uma-platform/issues/245) |
| The look on the phone | [#247](https://github.com/luismlorenzana/uma-platform/issues/247) |
| Each launch, after the owner's own play on the iPhone | [Farm #286](https://github.com/luismlorenzana/uma-farm/issues/286), [Quest #92](https://github.com/luismlorenzana/uma-quest/issues/92), [Cyberpunk #231](https://github.com/luismlorenzana/uma-cyberpunk/issues/231) |

**Settled on 25 December:** the takedown and the old API images; her page opens when you meet her, and the calendar
when her chapter ends; Cyberpunk's first fight ends her Errand, and the party's strike is its first fight together; and
the first release is each game whole, with every other party on the golden campaign. The canon's `pages/bonds.md`,
`games/cyberpunk/battle.md` and `README.md` say so, and the packets build to them.

The picks the tracks made, accepted on 25 December, are written into each game's `docs/rpg/definition.md` and
[Life's definition](../life/definition.md#the-five-choices).

## The bar for launch

### The first ten minutes

The atlas's first pass (21 December) found that all three old games read as web forms, their first fights won
themselves, and the calendar and the Heroines stayed locked or empty for a long while. So every new game is held to this,
from the title, with a new save, and the phone playthrough measures it ([#287](https://github.com/luismlorenzana/uma-platform/issues/287)):

| By minute | The player has | Track |
|---|---|---|
| **2** | Played a full-screen scene with a face, a place and a choice that got its own answer | Scenes, story, art |
| **5** | Won a fight they could have lost, against a foe they can see, using the game's own trick | That game's battle |
| **8** | Met a Heroine and seen her page | Life, story |
| **10** | Never met a word nobody explained | All of them |
| **20** | Finished her chapter, with the calendar open and something to do with her today | Life, story |

- **Sound is parked.** The new games ship silent, and every moment has to read without it.
- **Teaching:** each system is taught in play, the first time it matters ([#286](https://github.com/luismlorenzana/uma-platform/issues/286)).
- **Words:** no internal or leftover word on a player's screen, checked in CI.

### How we know what's built

[The atlas](../atlas/README.md) runs each game, walks every route at phone size and grades what it finds. A grade comes
from a run, never from a plan or a pull request:

| Grade | Means | Needs |
|---|---|---|
| **0 · Missing** | Only in a document | Nothing in the code |
| **1 · Rules** | The logic exists | A test that passes |
| **2 · On screen** | A player can reach it from the title | A capture and the steps to get there |
| **3 · Playable** | It works from start to finish, and survives a reload | A recorded run |
| **4 · Full** | Every Heroine, place or foe it should cover | The count, against the canon |
| **5 · Polished** | Feels like a finished game | The owner's yes |

A game launches when every route of its release is at 3 or more, its counts for Parties 1 and 2 are at 4, it meets the
first ten minutes three runs in a row, its first load stays under 180 KB gzip, and the owner has played it on the iPhone.
Each launch packet lists the whole bar.

## Rules for every session

1. **Read first:** the repo's CLAUDE.md and AGENTS.md, this page, [the dispatch guide](dispatch.md), your packet, the
   packets it needs, and the canon pages it names (pulled fresh).
2. **Work on a branch, through a pull request** (`feat/…`, `fix/…`, `docs/…`), never on `main`. Merge your own once CI
   passes, with `Closes luismlorenzana/<repo>#n` in its description. Keep pull requests small and whole.
3. **Production changes only at a stop.** A merge to a game's `main` deploys nothing: there's no staging and no
   preview. Production changes only through the production deploy ([#288](https://github.com/luismlorenzana/uma-platform/issues/288)), which the coordinating session runs at each
   [milestone's stop](#milestones-where-every-session-stops) on the owner's standing yes; launch is the last of them. Each deploy is tagged `live-<day>-<run>`, which a rollback puts back.
4. **Private stays private.** uma-platform, uma-farm, uma-cyberpunk, uma-art-authoring and uma-story-authoring are public
   on GitHub: no canon or story text, names, places, plot, art or captures in their commits, issues or pull requests.
   Cite the canon and the story by path, and use only the words a public spec already uses. Owner-private art is off
   limits to every agent, always.
5. **The lines hold everywhere:** every woman an adult, nothing explicit, her own yes.
6. **Shared limits.** uma-quest is private, so its CI runs on a monthly allowance. GitHub's API allows 5,000 requests an
   hour for everyone together. Check locally first, watch one run at a time (`gh run watch --interval 60`), and never loop
   over `gh`.
7. **Read only the eight Uma folders, and never commit history** ("Where a session may read" in every CLAUDE.md). The
   read guard in each folder's `.claude/` enforces both, and its refusal is final (`tools/claude-guard/`).
8. **Stop every server you start.** Run the tests for what you changed, and the full suite before a pull request.
9. **Write it in the doc it changes.** The owner prefers a decision with a reason over a question. A choice a packet
   makes goes into the spec page it changes, with its reason, in the same pull request. Ask only for what needs the
   owner's word or eye, and label that issue `owner`.
10. **New work is a new issue** in the repo it lands in, with a wave, a track, a game and a size, linked from this page.
11. **One lane each.** A code session never takes a `lane:story` packet and never writes in uma-story or uma-canon. The
    story lane never writes the games' code; each book's own kit and gates, in uma-story, are its own.
12. **Stay inside the current milestone** ([milestones](#milestones-where-every-session-stops)). When your part is done,
    say so and stop. The next milestone starts on the owner's word. uma-platform's session keeps going past a milestone.

### On every machine

| Need | How |
|---|---|
| **Node** | 22, at 22.18 or later. `pnpm run doctor` in uma-platform checks it, with everything below |
| **Installing** | `NODE_AUTH_TOKEN=$(gh auth token) pnpm install --frozen-lockfile` |
| **gcloud** | Scope every command: `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`. Never `gcloud config set` |
| **Setting up** | [The dispatch guide](dispatch.md#setting-up-a-machine) |

## What this replaces

On 25 December the old ledgers went, once every live item in them was an issue: this repo's `docs/roadmap.md`,
`docs/handoff/`, `docs/ecosystem/program.md`, `paused/`, `initiatives.md`, `docs/new-apps/` and `docs/sibling/phases.md`;
the games' roadmaps, handoffs, task folders and three-game ledgers; and both decision logs. Each live rule now sits in the
doc it changed.

The same day, the wipe closed the old editions' issues and pull requests: their work is gone with the editions, and what
still counts is folded into the packets above, each of which says what it replaces.
