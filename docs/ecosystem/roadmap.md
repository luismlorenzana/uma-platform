# The roadmap

> **Status: 1 January 2027.** **M5.1, fixed, is live:** the audit's gameplay fixes, Life's shared stores and every screen in
> Uma Design went live at M5.1's stop on 1 January, tagged `live-2027-01-01-11` in the Farm, `live-2027-01-01-10` in Quest and `live-2027-01-01-10` in
> Cyberpunk, for the owner to play ([its closeout](#done-m51-fixed)). **M5.2, the fight's new look, starts on the owner's
> word.** M5, the pillars whole, started on 31 December in [four stops](#m5s-four-stops). It opened with [the audit's packets](#m5-first-the-audits-packets) (what an independent trace of every spec rule, and a
> side-by-side of the pillars, found after M4's stop), then [the pillars as the owner set them](#m5-then-the-pillars-as-the-owner-set-them).
> M4, the pillars, went live and closed on 31 December ([its closeout](#done-m4-the-pillars)).
> The story is M6 and launch M7. M3, the
> battle half, closed on 30 December ([its closeout](#done-m3-the-battle-half)). M2, the bond half, closed on 29 December
> ([its closeout](#done-m2-the-bond-half)). The plan stands as the owner set it on 26
> December: build the three games in three slices, the bond half first,
> then the battle half, then the story, with the books coming in party by party beside them. This page is the one plan
> for all the repos. Every task is a GitHub issue, a *packet*, in the repo it lands in. This page gives their order, what
> can run side by side, and the rules every session shares. [The dispatch guide](dispatch.md) says how a session on any
> machine takes one.

## The short answer

- **The target is the full new release** of all three games: the canon's first release, each game whole from its first
  chapter to its ending and the true ending. Parties 1 and 2 and the chapters every party shares are written in full;
  every other party plays the golden campaign, and every other Heroine the golden road. Each game launches when it meets
  [the bar](#the-bar-for-launch).
- **Four slices,** each one whole in all three games before the next starts:
  1. **[The bond half](#slice-1-the-bond-half):** everything on the calendar. Every Heroine's opening, the hub you walk,
     the game's own week, her page, dates and their nights, festivals and birthdays, and the tiers up to True Love's
     wedding, married life and her ending. All 200, on the golden road wherever the book has none.
  2. **[The battle half](#slice-2-the-battle-half):** each game's own campaign combat, where the three differ most. The
     Farm's nights and its city ops, Quest's roads and sieges, and Cyberpunk's Operations and its ship, whole: every
     region, road and board, with its foes and bosses in play and growing through them.
  3. **[The pillars](#the-pillars-m4):** each game's bonds, the place you run, the fight and the bigger mode, played
     deep as that game's own: the mechanics its docs drive, the upkeep of the place and the gathering that feeds it.
  4. **[The story](#slice-3-the-story):** the four acts, every chapter on its requirements, the game's ending and the
     true ending.
- **The books come in party by party.** The pack plays each Heroine's accepted text as soon as it's released, a piece at
  a time, and her golden stand-in wherever it isn't. One packet per party checks the party whole once its book is
  ([the books, party by party](#the-books-party-by-party)).
- **A milestone is a slice.** Each one ends live on the games' production sites, where the owner plays it, and the next
  starts on the owner's word ([milestones](#milestones-where-every-session-stops)). M1 to M4 are closed. **M5, the pillars
  whole, is current,** in [four stops](#m5s-four-stops): **M5.1, fixed,** went live and closed on 1 January, and M5.2 starts
  on the owner's word. The story is M6 and launch M7.
- **Every open code issue sits in one GitHub milestone,** M5.2 to M5.4, M6 or M7, in its own repo. Unplanned work goes in the
  current one, labelled `unplanned`: a fix found playing a live stop, an improvement, or a follow-up. Nothing floats
  between milestones ([where unplanned work goes](#where-unplanned-work-goes)).
- **Two lanes.** The code lane takes every packet but the story lane's, on the code machine. The story lane writes the
  books and the golden stories on the story machine: its packets are labelled `lane:story`, and code sessions never
  take them ([dispatch](dispatch.md#two-lanes-code-and-story)). Neither waits for the other.
- **The old games are gone.** The wipe and the shared foundation are done. The cleanup results are recorded below
  ([done](#done-the-wipe-and-the-foundation)).
- **The canon decides.** Every packet cites the canon pages it builds from, by path. Where a packet and the canon differ,
  the canon wins, and the owner decides what the canon says. A call the owner makes goes into the canon or the spec page
  it changes, never onto this page.

## Where things live

| What | Where | How a session gets it |
|---|---|---|
| **The canon** | `uma-canon/`, and `gs://uma-platform-content/canon/` | `node tools/canon-viewer/sync.mjs pull`, then http://127.0.0.1:4328 |
| **The books, golden roads, reports and verdicts** | `uma-story/`, and `gs://uma-platform-content/uma-story/` | `node tools/story-viewer/sync.mjs pull`, then http://127.0.0.1:4329 |
| **What a game plays** | Released packs in each game's content bucket (`release/<channel>/`, from [#276](https://github.com/luismlorenzana/uma-platform/issues/276)) | `pnpm pack:release <game> <channel>` |
| **Tasks** | GitHub issues, in each repo, each code issue in one GitHub milestone; the story lane's are labelled `lane:story` | `gh issue list -R luismlorenzana/<repo> --milestone "M3 · The battle half"` |
| **Specs** | Each game's `docs/<system>.md`, written by its packets from the canon; shared rules in this repo's `docs/` | Code and tests cite these pages, never record ids |
| **The order of work** | This page | Change it in the same pull request that changes the order |

**Labels**, in every repo: `slice:1`, `slice:2`, `slice:pillars` and `slice:3` (the story), for the slice a packet is in; `track:foundation`,
`track:life`, `track:battle`, `track:world`, `track:ux`, `track:story`, `track:integration`, `track:art`,
`track:platform`, `track:launch` and `track:wipe`; `game:farm`, `game:quest`, `game:cyberpunk`, `game:all`; `size:S` (an
hour or two), `size:M` (a day or so), `size:L` (several days);
`parked` when the owner has set it aside; `lane:story` for the story lane's packets, which code sessions never take;
`unplanned` for work that wasn't in the milestone's plan. The
`wave:0` to `wave:4` labels are left on closed issues only, and `owner` is retired: no packet waits on the owner.

**GitHub milestones**, in uma-platform, uma-farm, uma-quest and uma-cyberpunk:
`M5.2 · The fight's new look` (6), `M5.3 · The base and its big fight` (7), `M5.4 · The farm, bonds and seasons` (8),
`M6 · The story` (5) and `M7 · Launch` (3), since 31 December, when the owner put the pillars whole ahead of the story and
split them into four stops.
`M3 · The battle half`, `M4 · The pillars` and `M5.1 · Fixed` (2) are closed. Every open code issue is in
exactly one of them. A milestone says *when* the work
ships, at that stop; the slice label says *which half of the game* it touches. So a fix to the bond half that ships at M3's
stop keeps `slice:1` and sits in M3. The story lane's `lane:story` packets take no GitHub milestone, because they follow
`uma-story/AUTHORING.md` and never stop. M1 and M2 closed before GitHub milestones were used; [M2's closeout](#done-m2-the-bond-half) lists its work.

## Milestones: where every session stops

On the owner's word, 26 December: each milestone ends live on the games' production sites, where the owner plays it.
**Every game session works only on packets in the current milestone.** When its part is done, it reports and stops. When
the milestone's last packet closes, the coordinating session checks the result, puts each game live on its production
site and stops every game session. The owner plays the live games and says when the next milestone starts.

**M3, the battle half, stopped, went live and closed on 30 December** ([closeout](#done-m3-the-battle-half)), in the
`M3 · The battle half` milestone of each repo: [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/1?closed=1),
[Farm](https://github.com/luismlorenzana/uma-farm/milestone/1?closed=1), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/1?closed=1) and
[Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/1?closed=1). **M4, the pillars, stopped, went live and closed on 31 December**
([closeout](#done-m4-the-pillars)), in the `M4 · The pillars` milestone of each repo: [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/4?closed=1),
[Farm](https://github.com/luismlorenzana/uma-farm/milestone/4?closed=1), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/4?closed=1) and
[Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/4?closed=1). **M5, the pillars whole, started on 31 December** on the owner's
word, in [four stops](#m5s-four-stops), each live at its own stop. **M5.1, fixed, stopped, went live and closed on 1 January**
([closeout](#done-m51-fixed)), in the `M5.1 · Fixed` milestone of each repo: [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/2?closed=1),
[Farm](https://github.com/luismlorenzana/uma-farm/milestone/2?closed=1), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/2?closed=1) and
[Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/2?closed=1). M5.2 starts on the owner's word.
M6 is the story and M7 launch.
M2 stopped and went live on 27 and 28 December and closed on 29 December ([closeout](#done-m2-the-bond-half)). M1 stopped
and went live on 26 December.

| Milestone | Its packets | Live at the stop, for the owner to play |
|---|---|---|
| **M1 · The fight on the phone** | Closed, 26 December | From the title to a won fight, in all three games |
| **M2 · The bond half** | Closed, 29 December ([closeout](#done-m2-the-bond-half)) | A new game to her wedding and after, in all three games at once |
| **M3 · The battle half** | Closed, 30 December ([closeout](#done-m3-the-battle-half)) | After the party chat, each game's whole battle half: the Farm's regions and its city ops, a road and siege for each of Quest's kingdoms, Cyberpunk's Operations, boards and ship, with their foes, bosses and growing ([the battle half, whole](#the-battle-half-whole)) |
| **M4 · The pillars** | Closed, 31 December ([closeout](#done-m4-the-pillars)) | Each game's four pillars as its own: the fight and the bigger mode with stakes, bonds on the game's own pace, and a place with upkeep and the gathering that feeds it |
| **M5.1 · Fixed** | Closed, 1 January ([closeout](#done-m51-fixed)) | The audit's gameplay fixes, Life's shared stores and every screen in Uma Design |
| **M5.2 · The fight's new look** | [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/6), [Farm](https://github.com/luismlorenzana/uma-farm/milestone/6), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/6), [Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/6) | Each game's own fight look, on the clash player and stand-ins, and the audit's screen fixes |
| **M5.3 · The base and its big fight** | [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/7), [Farm](https://github.com/luismlorenzana/uma-farm/milestone/7), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/7), [Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/7) | Posts at each base's facilities, the Farm's tower defence, Quest's castles built, held and stormed, and Cyberpunk's ship attacked |
| **M5.4 · The farm, bonds and seasons** | [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/8), [Farm](https://github.com/luismlorenzana/uma-farm/milestone/8), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/8), [Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/8) | A lender, selling and a bench; gifts, the ring, jewellery and one pace; the worlds through four seasons; the audit's test and doc fixes |
| **M6 · The story** | [Slice 3](#slice-3-the-story): [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/5), [Farm](https://github.com/luismlorenzana/uma-farm/milestone/5), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/5), [Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/5) | Each game from its first chapter to its ending and the true ending, on the golden campaign wherever the books have none |
| **M7 · Launch** | [The books, party by party](#the-books-party-by-party), then [launch](#launch): [uma-platform](https://github.com/luismlorenzana/uma-platform/milestone/3), [Farm](https://github.com/luismlorenzana/uma-farm/milestone/3), [Quest](https://github.com/luismlorenzana/uma-quest/milestone/3), [Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/milestone/3) | Parties 1 and 2 from the books, the first release's pictures, and each game launched |

### Where unplanned work goes

Decided on 29 December, after two days of fixes and improvements that M2's stop left with no home: **there is always a
current milestone, and unplanned work goes in it.**

| It's… | It goes | Ships |
|---|---|---|
| **A fix or improvement to anything already live**, found playing a stop or while building | A new issue in its repo, in the current GitHub milestone, labelled `unplanned`, and keeping the slice label of the half it touches | At the current milestone's stop |
| **Something broken on a live site**: it crashes, a save is lost, sign-in fails, or a route the owner plays is blocked | The same kind of issue, and a **fix deploy** once its pull request merges (below) | Straight away, as `fix` |
| **A follow-up a packet turns up** | A new issue that names the packet, in the same milestone | With the packet |
| **Work that belongs to a later slice** | That slice's label and that later milestone | At that stop |
| **A decision of the owner's that changes built work** (like [#425](https://github.com/luismlorenzana/uma-platform/issues/425)) | Into the canon or spec page first, then an `unplanned` issue in the current milestone | At the current stop |
| **A line of story the code needs** | A `lane:story` issue naming the kind of piece, never the words; the code builds on the golden stand-in | When the story lane accepts it |

- **Between a stop and the next start**, the next milestone is already open in GitHub. Unplanned work goes there, and
  uma-platform's session can take it. The game sessions take it once the owner starts that milestone.
- **Fix deploys.** A merge still deploys nothing. Only a fix for something broken on a live site goes live before the
  stop: the coordinating session runs `live.yml` with `what=fix`, on the owner's standing yes of 26 December. Anything
  else waits for the stop, so the owner always plays one coherent milestone. At a stop, `what` is the milestone that
  stopped, such as `M3` at M3's stop.
- **Closing a milestone:** when it stops, the coordinating session writes its closeout on this page: what went live and
  its tags, every packet, the unplanned work, and what carries on. It then closes the GitHub milestone in each repo.
  Issues still open move to the next milestone, named in the closeout.

- **The owner tests only the live production games** (the owner, 26 December). Every other check is the sessions':
  phone sizes, the playthrough, budgets, on their own machines and in CI. No session asks the owner to try anything else,
  and what a session couldn't check goes under "Not checked" in its report.
- **No staging and no previews** (the owner, 26 December). Production at a milestone's stop is the only deploy, apart
  from a [fix deploy](#where-unplanned-work-goes) for something broken on a live site, and a merge to `main` deploys
  nothing. No pull request gets a way into the cloud.
- **Every stop goes live.** When a milestone's last packet closes, the coordinating session runs each game's production
  deploy from its `main`, so the site serves the new game as far as the milestones have taken it. The owner's yes of
  26 December covers every stop. Launch is the last of these deploys.
- **uma-platform keeps going** (the owner, 26 December). Its packages don't wait for a milestone, so its session takes
  uma-platform packets past any stop, the current slice's first, and a game's report of a shared bug comes before
  anything else.
- **Finish what's claimed.** A packet a session has already claimed is finished and merged, never left on a branch.
  After that, it takes nothing outside the current milestone.
- **Inside a milestone** are its packets, the fixes and small packets they turn up (a new issue that names one of them),
  must-fixes on its pull requests, and the `unplanned` work taken into it ([where unplanned work goes](#where-unplanned-work-goes)).
  A new packet that belongs to a later slice gets that slice's label and that milestone.
- **No packet waits on the owner** (the owner, 27 December). The owner plays each stop live and says when the next
  milestone starts, and that's all. Sessions decide everything else, with the reason in the doc it changes. Only a
  deletion, a take-down or making something public needs the owner, as a one-line yes in chat to a rule, which the
  coordinating session asks for. Never a list to review.
- **The story lane doesn't stop.** It works beside every milestone, on its own machine. A milestone plays what the
  story lane has accepted, and golden stand-ins for the rest.
- **No milestone waits on the story** (the owner, 30 December). That's what the golden stand-ins are for, and a later
  slice is never a gate on an earlier one. A `lane:story` packet takes no milestone. A code issue that can only close
  once the story lane accepts something sits in M7, with [the books](#the-books-party-by-party), and the stops before it
  play the golden stand-ins.
- **Moving on:** on the owner's word, the coordinating session writes the last milestone's closeout, changes "The
  current milestone" above in a pull request, and starts the sessions on the next slice.

## Slice 1: the bond half

**Closed.** Every packet below is closed and live since M2's stop ([closeout](#done-m2-the-bond-half)). Fixes to it now go
in M3, labelled `unplanned` and keeping `slice:1`.

The calendar half of every game, whole, on golden stand-ins. From the title, with a new save: the first day; a released
Heroine's chapter, whose first fight is the one each game has today; her party's other four, the gathering and the party
chat; then the calendar, for good. The hub you walk, the game's own week, her page and her moods, talks, meals and gifts,
the tier scenes, the seven kinds of date with both answers and their nights and mornings, festivals with their own stalls
and dusk, birthdays, True Love's wedding, married life and her ending. Any of the 200 can be met and courted, and her
opening is one tap from her page. **In Cyberpunk,** where a pair boards only at the end of Act I, slice 1 also plays each
party's Act I chapters from the golden campaign, so the crew can come aboard (the owner, 26 December).

| | uma-platform | Farm | Quest | Cyberpunk |
|---|---|---|---|---|
| **Alongside** | Every Heroine's whole road ([#357](https://github.com/luismlorenzana/uma-platform/issues/357)), then a home for the pieces the story is waiting to write ([#359](https://github.com/luismlorenzana/uma-platform/issues/359)). The playthrough's fix ([#356](https://github.com/luismlorenzana/uma-platform/issues/356)) is in | | | |
| **The hub** | | Done ([Farm #275](https://github.com/luismlorenzana/uma-farm/issues/275)) | [Quest #81](https://github.com/luismlorenzana/uma-quest/issues/81) | [Cyberpunk #220](https://github.com/luismlorenzana/uma-cyberpunk/issues/220) |
| **Her opening** | | [Farm #309](https://github.com/luismlorenzana/uma-farm/issues/309) | [Quest #110](https://github.com/luismlorenzana/uma-quest/issues/110) | [Cyberpunk #263](https://github.com/luismlorenzana/uma-cyberpunk/issues/263), with Act I |
| **The days** | | [Farm #276](https://github.com/luismlorenzana/uma-farm/issues/276) | [Quest #82](https://github.com/luismlorenzana/uma-quest/issues/82) | [Cyberpunk #221](https://github.com/luismlorenzana/uma-cyberpunk/issues/221) |
| **Her ending** | | [Farm #283](https://github.com/luismlorenzana/uma-farm/issues/283) | [Quest #89](https://github.com/luismlorenzana/uma-quest/issues/89) | [Cyberpunk #228](https://github.com/luismlorenzana/uma-cyberpunk/issues/228) |
| **The first ten minutes** | | [Farm #284](https://github.com/luismlorenzana/uma-farm/issues/284) | [Quest #90](https://github.com/luismlorenzana/uma-quest/issues/90) | [Cyberpunk #229](https://github.com/luismlorenzana/uma-cyberpunk/issues/229) |
| **The story lane's part** | The golden texts ([#294](https://github.com/luismlorenzana/uma-platform/issues/294), [#295](https://github.com/luismlorenzana/uma-platform/issues/295), [#296](https://github.com/luismlorenzana/uma-platform/issues/296)), [#307](https://github.com/luismlorenzana/uma-platform/issues/307), [#312](https://github.com/luismlorenzana/uma-platform/issues/312) and [#320](https://github.com/luismlorenzana/uma-platform/issues/320) | [Farm #300](https://github.com/luismlorenzana/uma-farm/issues/300) | | [Cyberpunk #253](https://github.com/luismlorenzana/uma-cyberpunk/issues/253), [Cyberpunk #255](https://github.com/luismlorenzana/uma-cyberpunk/issues/255) |

- **In order:** in each game, the hub and her opening side by side, then the days, then her ending and the first ten
  minutes. uma-platform takes the gate out ([#357](https://github.com/luismlorenzana/uma-platform/issues/357)) beside them, and the days are the first packets that need it:
  while the gate is in, the pack lends every Heroine only her opening and her lines in a fight, and Life stops her at
  Trusted. Each game takes its new versions in its own small pull request, before its days. Then [#359](https://github.com/luismlorenzana/uma-platform/issues/359), which only
  the story lane waits for.
- **The spec** is [Life's definition](../life/definition.md) in all three, and each game's own way is in its
  `docs/life.md`.
- **One stop, at the end** (the owner, 26 December): M2 goes live once all three games have the whole slice.

## Slice 2: the battle half

Each game's own combat campaign, built on the fight M1 put live ([Farm #277](https://github.com/luismlorenzana/uma-farm/issues/277), [Farm #278](https://github.com/luismlorenzana/uma-farm/issues/278) and [Farm #279](https://github.com/luismlorenzana/uma-farm/issues/279); [Quest #83](https://github.com/luismlorenzana/uma-quest/issues/83), [Quest #84](https://github.com/luismlorenzana/uma-quest/issues/84) and [Quest #85](https://github.com/luismlorenzana/uma-quest/issues/85); [Cyberpunk #222](https://github.com/luismlorenzana/uma-cyberpunk/issues/222),
[Cyberpunk #223](https://github.com/luismlorenzana/uma-cyberpunk/issues/223) and [Cyberpunk #224](https://github.com/luismlorenzana/uma-cyberpunk/issues/224)). It opens with the party chat, as the canon's `pages/bonds.md` says, and it never moves the calendar.
Until slice 3 it plays without Act I's chapters around it.

| | Farm | Quest | Cyberpunk |
|---|---|---|---|
| **Where the battle goes** | Done: [Farm #280](https://github.com/luismlorenzana/uma-farm/issues/280), the night, camp, and the road to the cities ([Farm #341](https://github.com/luismlorenzana/uma-farm/pull/341), [Farm #343](https://github.com/luismlorenzana/uma-farm/pull/343)) | Done: [Quest #86](https://github.com/luismlorenzana/uma-quest/issues/86), the first road, its town, dungeon and the cracks in a castle ([Quest #142](https://github.com/luismlorenzana/uma-quest/pull/142)) | Done: [Cyberpunk #225](https://github.com/luismlorenzana/uma-cyberpunk/issues/225), Operations ([Cyberpunk #292](https://github.com/luismlorenzana/uma-cyberpunk/pull/292), [Cyberpunk #293](https://github.com/luismlorenzana/uma-cyberpunk/pull/293)) |
| **The bigger mode** | Done: [Farm #281](https://github.com/luismlorenzana/uma-farm/issues/281), a city's op on two fronts ([Farm #344](https://github.com/luismlorenzana/uma-farm/pull/344)) | Done: [Quest #87](https://github.com/luismlorenzana/uma-quest/issues/87), the siege, the crowning and a castle's Law ([Quest #143](https://github.com/luismlorenzana/uma-quest/pull/143)) | Done: [Cyberpunk #226](https://github.com/luismlorenzana/uma-cyberpunk/issues/226), ship combat ([Cyberpunk #296](https://github.com/luismlorenzana/uma-cyberpunk/pull/296)) |
| **The player, never gendered** ([#398](https://github.com/luismlorenzana/uma-platform/issues/398) first) | Done before M3, live since `live-2026-12-28-4` ([Farm #326](https://github.com/luismlorenzana/uma-farm/issues/326)) | Done ([Quest #131](https://github.com/luismlorenzana/uma-quest/issues/131)) | Done ([Cyberpunk #280](https://github.com/luismlorenzana/uma-cyberpunk/issues/280)) |
| **The last foes** | | | Done ([Cyberpunk #251](https://github.com/luismlorenzana/uma-cyberpunk/issues/251), [Cyberpunk #298](https://github.com/luismlorenzana/uma-cyberpunk/pull/298)) |
| **The rest of the battle half** | [The battle half, whole](#the-battle-half-whole): five packets, done, and [#356](https://github.com/luismlorenzana/uma-farm/issues/356) ([Farm #360](https://github.com/luismlorenzana/uma-farm/pull/360)) | Seven packets, done | Seven packets, done, and [Cyberpunk #309](https://github.com/luismlorenzana/uma-cyberpunk/issues/309) |
| **The story lane's part** | Done ([Farm #293](https://github.com/luismlorenzana/uma-farm/issues/293), [Farm #298](https://github.com/luismlorenzana/uma-farm/issues/298)) | Done ([Quest #102](https://github.com/luismlorenzana/uma-quest/issues/102)) | Done ([Cyberpunk #249](https://github.com/luismlorenzana/uma-cyberpunk/issues/249)) |

- **In order:** in each game, where the battle goes, then the bigger mode, since the second builds on the first.
  Cyberpunk's last foes come after Operations. The Farm takes [#425](https://github.com/luismlorenzana/uma-platform/issues/425)'s
  Life release in [Farm #335](https://github.com/luismlorenzana/uma-farm/issues/335) before its battle packets, since its
  battles read the tiers. Quest and Cyberpunk already work this way.
- **Where it stands (30 December):** the whole battle half is merged in all three games, the Farm's unplanned
  [#356](https://github.com/luismlorenzana/uma-farm/issues/356) included, and no repo has an open M3 issue. The books'
  readers moved to the launch milestone and Quest's story packet left the milestone, since no milestone waits on the story. All of it went
  live at M3's stop, `live-2026-12-30-7`. All three pin uma-life 5.4.1 and uma-engine 3.3.1, ready for the stop
  ([Farm #362](https://github.com/luismlorenzana/uma-farm/pull/362), [Quest #164](https://github.com/luismlorenzana/uma-quest/pull/164),
  [Cyberpunk #318](https://github.com/luismlorenzana/uma-cyberpunk/pull/318)). The packets are
  [below](#the-battle-half-whole).
- **The spec** is each game's RPG definition (`docs/rpg/`) and its battle pages, from the canon's `pages/bonds.md` for
  the party chat that opens it.
- **One stop, at the end:** M3 went live on 30 December, once all three games had the whole battle half and its last
  packet closed. The owner plays it there, live, as at every stop: there's no play from a dev server before it (the owner, 30 December,
  standing by [the rule of 26 December](#milestones-where-every-session-stops)).
  [#439](https://github.com/luismlorenzana/uma-platform/issues/439), which asked for one, is closed.

### The battle half, whole

Each game's first battle slice merged on 29 December. That evening an audit set each game's spec and canon against what
plays, and found the same gap in all three: the battle rules are deep, and the world they run in is one region, one road
or a handful of boards that every party replays. Nothing in the later milestones built the rest. So, on the owner's word that
evening, M3 grew to the whole battle half, and it still ships once.

| What the audit found | Farm | Quest | Cyberpunk |
|---|---|---|---|
| **The world** | One Hollow region, of the canon's seven | One road for all forty fives, of five kingdoms | About twelve maps for thirty missions, the same for every party |
| **Foes** | Three kinds, of the canon's sixteen | About seven of twenty-six looks reach play | Most kinds; some rules stand on no board |
| **Bosses** | One unnamed Herald, every night | Four boss fights, behind a developer link | Two of ten ways have a lead board; one Herald board for twenty pairs |
| **Growing** | Built, with nowhere to grow | The level stays at 1, and nothing is learned | In the rules, never in a fight |
| **Kit** | Keepsakes, built | No armoury | The Hangar, built; no Workshop |
| **Played on a phone** | No | No | No |

The packets, in order in each game. Each game's session takes its own one after another, beside the other games'. All
twenty were merged by the morning of 30 December, each on a green check, with the unplanned work they turned up below them.

| Order | Farm | Quest | Cyberpunk |
|---|---|---|---|
| 1 | [Farm #348](https://github.com/luismlorenzana/uma-farm/issues/348): the Hollow's regions as data | [Quest #146](https://github.com/luismlorenzana/uma-quest/issues/146): the teaching order and the telling | [Cyberpunk #251](https://github.com/luismlorenzana/uma-cyberpunk/issues/251): the last foes |
| 2 | [Farm #349](https://github.com/luismlorenzana/uma-farm/issues/349): lost things by region | [Quest #147](https://github.com/luismlorenzana/uma-quest/issues/147): a road for each kingdom | [Cyberpunk #301](https://github.com/luismlorenzana/uma-cyberpunk/issues/301): crew growth in the save |
| 3 | [Farm #350](https://github.com/luismlorenzana/uma-farm/issues/350): each city's mirror held by its covens | [Quest #148](https://github.com/luismlorenzana/uma-quest/issues/148): growing | [Cyberpunk #302](https://github.com/luismlorenzana/uma-cyberpunk/issues/302): what carries between fights |
| 4 | [Farm #351](https://github.com/luismlorenzana/uma-farm/issues/351): the lantern's rank across the regions | [Quest #149](https://github.com/luismlorenzana/uma-quest/issues/149): bosses in play | [Cyberpunk #303](https://github.com/luismlorenzana/uma-cyberpunk/issues/303): a lead board for every way, a Herald for every pair |
| 5 | [Farm #352](https://github.com/luismlorenzana/uma-farm/issues/352): the foes' art | [Quest #150](https://github.com/luismlorenzana/uma-quest/issues/150): the armoury and two charms | [Cyberpunk #304](https://github.com/luismlorenzana/uma-cyberpunk/issues/304): a board for every place |
| 6 | | [Quest #151](https://github.com/luismlorenzana/uma-quest/issues/151): ten side by side, a castle defended | [Cyberpunk #305](https://github.com/luismlorenzana/uma-cyberpunk/issues/305): capital sorties, keel ships, the repair stop |
| 7 | | [Quest #152](https://github.com/luismlorenzana/uma-quest/issues/152): the party crown, guests, a castle's home | [Cyberpunk #306](https://github.com/luismlorenzana/uma-cyberpunk/issues/306): the six sortie cues |
| 8 | | | [Cyberpunk #307](https://github.com/luismlorenzana/uma-cyberpunk/issues/307): contracts, and every rule on a board |
| *Unplanned* | [Farm #356](https://github.com/luismlorenzana/uma-farm/issues/356): each coven's rule in its half of the streets | | [Cyberpunk #309](https://github.com/luismlorenzana/uma-cyberpunk/issues/309): a deck's first frame waited for on a slow CI machine |

- **Then M3's stop,** on 30 December: all three went live with their packs ([closeout](#done-m3-the-battle-half)). The
  owner plays each game's battle half there, on a phone. What's found becomes `unplanned` work in the next milestone,
  like every stop's.
- **uma-platform** built what these asked of the shared libraries and the pack, as each game's session asked with "Both
  apps:": the Hollow's place names ([#441](https://github.com/luismlorenzana/uma-platform/pull/441)), each kind of lost thing's
  lines ([#442](https://github.com/luismlorenzana/uma-platform/pull/442)), Quest's road and castle pieces
  ([#433](https://github.com/luismlorenzana/uma-platform/pull/433), [#443](https://github.com/luismlorenzana/uma-platform/pull/443)),
  and the foes' published pictures in the pack ([#444](https://github.com/luismlorenzana/uma-platform/pull/444)). It also fixed
  her page being missed after the scene that opens it ([#445](https://github.com/luismlorenzana/uma-platform/pull/445),
  [#451](https://github.com/luismlorenzana/uma-platform/pull/451)), released in uma-life 5.4.1 and uma-engine 3.3.1.
- **The Farm's foes have no art yet:** it never had an Enemy Art board. ChatGPT's packet
  [uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69) makes one; until it's published, every foe
  plays its stand-in.
- **Work found on the way** goes in M3 as `unplanned`, as before.

### What M3 carries besides slice 2

Taken in on 29 December, so the work since M2's stop has a home. Each one is in its repo's
`M3 · The battle half` milestone, and the unplanned ones are labelled `unplanned`.

| Work | Issues | Done when |
|---|---|---|
| **One road to Trusted in every game,** the owner's decision of 29 December (canon `pages/bonds.md`) · *unplanned* | Done: [#425](https://github.com/luismlorenzana/uma-platform/issues/425) in Life ([#430](https://github.com/luismlorenzana/uma-platform/pull/430): uma-life 5.3.0, uma-engine 3.2.1), then [Farm #335](https://github.com/luismlorenzana/uma-farm/issues/335) ([Farm #342](https://github.com/luismlorenzana/uma-farm/pull/342)) | Merged. The Farm's rebuilt golden pack went to production with the Farm at M3's stop. Quest and Cyberpunk already granted Trusted only on the trust scene |
| **The pack reads each book.** The readers merged on 29 December ([#390](https://github.com/luismlorenzana/uma-platform/pull/390), [#391](https://github.com/luismlorenzana/uma-platform/pull/391), [#392](https://github.com/luismlorenzana/uma-platform/pull/392)) | [#383](https://github.com/luismlorenzana/uma-platform/issues/383), [#384](https://github.com/luismlorenzana/uma-platform/issues/384), [#385](https://github.com/luismlorenzana/uma-platform/issues/385) | Merged. Moved to M5 on 30 December: what's left is Uma Story Review accepting each book's receipts, and [no milestone waits on the story](#where-unplanned-work-goes). The two canon questions raised on #384 and #385 go to the owner through Uma Overseer |
| **The read guard names seven folders,** and leaves `uma-story/CLAUDE.md` to the canon session · *unplanned* | Done: [#427](https://github.com/luismlorenzana/uma-platform/issues/427) | Every git repo has the seven-folder copy. It still refuses text in a command that looks like a path outside the seven folders, heredocs included, so sessions edit files with the Edit and Write tools, and leave notes on the packet's issue |
| **The night's extras** in the Farm · *unplanned* | Done: [Farm #340](https://github.com/luismlorenzana/uma-farm/issues/340) ([Farm #345](https://github.com/luismlorenzana/uma-farm/pull/345)) | Merged: lamps mended by day, supper, side doors, changing your five at a lamp, and keepsakes |
| **The docs check passes on a second machine** · *unplanned* | Done: [#428](https://github.com/luismlorenzana/uma-platform/issues/428) ([#449](https://github.com/luismlorenzana/uma-platform/pull/449)), then [#448](https://github.com/luismlorenzana/uma-platform/issues/448): the pages and game pointers that still named the retired links | Merged. `pnpm docs:check --local` passes on this Mac, with a note for each place kept on one machine only. Not run on the Windows machine yet |
| **Fixes found playing M2's stop,** from here on | New `unplanned` issues in M3 | At M3's stop, or as a fix deploy if something live is broken |

## The pillars (M4)

**Done: stopped, live and closed on 31 December** ([closeout](#done-m4-the-pillars)).

On the owner's word, 30 December: the story takes longer to land, in its own places, so the next milestone is the games'
own mechanics. Every game stands on the canon's four pillars (`pages/index.md` in uma-canon, and each game's
`games/<game>/index.md`): **bonds, the place you run, the fight and the bigger mode**. M1 to M3 built each one wide. M4
makes each one deep, so it plays as that game's own and never as the other two's.

- **The game docs drive the mechanics.** The canon gives the direction. Each game's `docs/` turns it into rules and
  numbers, and the code follows its docs. A definition the canon doesn't have yet is made in the game's docs first; when it
  changes the shared world (a kind of person, place or rule every game has), the game's session tells the coordinating
  session, which takes it to the canon session. The game never waits for that.
- **Nothing waits on the story.** A mechanic that needs words plays its golden stand-in or the game's own interface text,
  and a line only the story can write is a `lane:story` issue naming the kind of piece.
- **One session per game, side by side,** each in its own repo, and uma-platform's session for what the shared packages
  need ("Both apps:", as always).
- **Uma Design** (the owner, 30 December) is where the owner checks these definitions: a signed-in sub-app of the Uma
  Platform app at `/design`, with the four pillars side by side, each game's mechanics as charts from numbers the games
  export, and the games' own screens beside their definitions. Screens show Uma art, so they stay in the private bucket.
- **Each game starts with its own review:** each pillar against its docs and its code, the missing mechanics written into
  its docs, then its packets filed in M4, in order. Cyberpunk's was done on 30 December, so its packets are filed.
- **Reviews come in rounds** (30 December, after the owner found Uma Design thin in places): when a round's packets
  close, the game reviews again against main as built, rewrites its `docs/pillars.md` (each pillar's depth word, what
  plays, the ranked gaps), files the next packets, each with its own `**Pillar:**` line, and grows its design export
  until every pillar has charts. Uma Design is rebuilt from the three games' main after each round lands, so the page
  never shows an old snapshot. A game reaches M4's stop when a round finds every pillar deep, built and its own. A pillar its
  review rates precise isn't there yet, and a mechanic isn't left to a later slice because its words or its chapter aren't
  written: it's built in M4 on the golden stand-ins (Quest's bonds, 30 December, [Quest #177](https://github.com/luismlorenzana/uma-quest/issues/177)).
- **The place you run gets upkeep and gathering in every game** (the owner, 30 December): Quest's kingdom on food rations
  and materials for gear and weapons, the Farm's city on energy, fuel and the like, and Cyberpunk's ship on its
  maintenance; then what feeds them, gathered each game's own way: planetary gathering for Cyberpunk, farming and mining
  for Quest, and a modern take for the Farm. Researched for all three at once ([the place you run](place.md),
  [#461](https://github.com/luismlorenzana/uma-platform/issues/461)), on one shared engine for stores and dispatch
  ([#463](https://github.com/luismlorenzana/uma-platform/issues/463)).

| Order | uma-platform | Farm | Quest | Cyberpunk |
|---|---|---|---|---|
| 1 | [#461](https://github.com/luismlorenzana/uma-platform/issues/461): upkeep and gathering, researched | [Farm #365](https://github.com/luismlorenzana/uma-farm/issues/365): its four pillars, reviewed | [Quest #166](https://github.com/luismlorenzana/uma-quest/issues/166): its four pillars, reviewed | [Cyberpunk #320](https://github.com/luismlorenzana/uma-cyberpunk/issues/320): the bridge shows what happens |
| 2 | [#460](https://github.com/luismlorenzana/uma-platform/issues/460): each game passes its own bond tuning · [#463](https://github.com/luismlorenzana/uma-platform/issues/463): stores and dispatch, the shared engine | Its packets from its review, then [Farm #366](https://github.com/luismlorenzana/uma-farm/issues/366) the city's upkeep and [Farm #367](https://github.com/luismlorenzana/uma-farm/issues/367) modern gathering | Its packets from its review, then [Quest #175](https://github.com/luismlorenzana/uma-quest/issues/175) the kingdom's upkeep and [Quest #176](https://github.com/luismlorenzana/uma-quest/issues/176) farming and mining | [Cyberpunk #321](https://github.com/luismlorenzana/uma-cyberpunk/issues/321): the battle docs agree with play |
| 3 | Uma Design, the owner's visual page for these definitions: [#472](https://github.com/luismlorenzana/uma-platform/issues/472) the pillars side by side · [#473](https://github.com/luismlorenzana/uma-platform/issues/473) the mechanics as charts · [#474](https://github.com/luismlorenzana/uma-platform/issues/474) the games' screens | [Farm #385](https://github.com/luismlorenzana/uma-farm/issues/385): its numbers for Uma Design | [Quest #185](https://github.com/luismlorenzana/uma-quest/issues/185): its numbers for Uma Design | [#322](https://github.com/luismlorenzana/uma-cyberpunk/issues/322): stakes inside an Operation · [#323](https://github.com/luismlorenzana/uma-cyberpunk/issues/323): the last boards play · [#324](https://github.com/luismlorenzana/uma-cyberpunk/issues/324): story boards with twists |
| 4 | | | | [#325](https://github.com/luismlorenzana/uma-cyberpunk/issues/325): its own Morale economy · [#326](https://github.com/luismlorenzana/uma-cyberpunk/issues/326): the bridge and the bonds · [#327](https://github.com/luismlorenzana/uma-cyberpunk/issues/327): ship combat that changes |
| 5 | | | | [#328](https://github.com/luismlorenzana/uma-cyberpunk/issues/328): one ship-room model · [#329](https://github.com/luismlorenzana/uma-cyberpunk/issues/329): the ship's upkeep and economy · [#330](https://github.com/luismlorenzana/uma-cyberpunk/issues/330): watches and ports drive crew life · [#331](https://github.com/luismlorenzana/uma-cyberpunk/issues/331): the Crew Book, the people aboard, the cutters · [#332](https://github.com/luismlorenzana/uma-cyberpunk/issues/332): planetary gathering · [#337](https://github.com/luismlorenzana/uma-cyberpunk/issues/337): its numbers for Uma Design |
| 6: round 2 | [#481](https://github.com/luismlorenzana/uma-platform/issues/481): Uma Design refreshes from each game's main | [Farm #401](https://github.com/luismlorenzana/uma-farm/issues/401): its four pillars, reviewed again | [Quest #196](https://github.com/luismlorenzana/uma-quest/issues/196): its four pillars, reviewed again | [Cyberpunk #352](https://github.com/luismlorenzana/uma-cyberpunk/issues/352): its four pillars, reviewed again, in its own `docs/pillars.md` |
| 7: round 2's packets | [#477](https://github.com/luismlorenzana/uma-platform/issues/477): Life keeps a married woman at home and a supper guest, for the Farm | [Farm #406](https://github.com/luismlorenzana/uma-farm/issues/406): the playthrough runs the city · [#407](https://github.com/luismlorenzana/uma-farm/issues/407): lantern night · [#408](https://github.com/luismlorenzana/uma-farm/issues/408): the green belt's agreements · [#409](https://github.com/luismlorenzana/uma-farm/issues/409): the radio's interview · [#410](https://github.com/luismlorenzana/uma-farm/issues/410): bonds on one page · [#392](https://github.com/luismlorenzana/uma-farm/issues/392): married women at home and a supper guest, on #477 | [Quest #197](https://github.com/luismlorenzana/uma-quest/issues/197): a crowned castle's defence is a siege · [#198](https://github.com/luismlorenzana/uma-quest/issues/198): the courts and stewards trade in the stores · [#177](https://github.com/luismlorenzana/uma-quest/issues/177): the academies and a crowned castle's home, so bonds reads deep | [#353](https://github.com/luismlorenzana/uma-cyberpunk/issues/353): posting the crew · [#354](https://github.com/luismlorenzana/uma-cyberpunk/issues/354): patrols · [#355](https://github.com/luismlorenzana/uma-cyberpunk/issues/355): Open Channel · [#356](https://github.com/luismlorenzana/uma-cyberpunk/issues/356): each wave's own way · [#357](https://github.com/luismlorenzana/uma-cyberpunk/issues/357): the ledger before a capital · [#358](https://github.com/luismlorenzana/uma-cyberpunk/issues/358): her habit at her station |
| 8: round 3 | | [Farm #418](https://github.com/luismlorenzana/uma-farm/issues/418): its four pillars, reviewed again | [Quest #208](https://github.com/luismlorenzana/uma-quest/issues/208): its four pillars, reviewed again, after [#177](https://github.com/luismlorenzana/uma-quest/issues/177) and [#203](https://github.com/luismlorenzana/uma-quest/issues/203), Act IV's Queens and allies: **at M4's stop** | [Cyberpunk #367](https://github.com/luismlorenzana/uma-cyberpunk/issues/367): its four pillars, reviewed again |
| 9: round 3's packets | | [Farm #420](https://github.com/luismlorenzana/uma-farm/issues/420): a city's line after its team's Act I · [#421](https://github.com/luismlorenzana/uma-farm/issues/421): a chapter's lost thing, and the Lost · [#422](https://github.com/luismlorenzana/uma-farm/issues/422): a freed coven woman comes home · [#423](https://github.com/luismlorenzana/uma-farm/issues/423): the deep opens · then [#425](https://github.com/luismlorenzana/uma-farm/issues/425): round 4 | None: at M4's stop | [#369](https://github.com/luismlorenzana/uma-cyberpunk/issues/369): the later acts' sorties · [#370](https://github.com/luismlorenzana/uma-cyberpunk/issues/370): bonds at full depth · [#371](https://github.com/luismlorenzana/uma-cyberpunk/issues/371): the Steward and the residents aboard, on [#491](https://github.com/luismlorenzana/uma-platform/issues/491) and [#496](https://github.com/luismlorenzana/uma-platform/issues/496) · [#376](https://github.com/luismlorenzana/uma-cyberpunk/issues/376): pin uma-life 5.10.0 |
| 10: round 4 | | [Farm #425](https://github.com/luismlorenzana/uma-farm/issues/425): the golden road, chapter by chapter ([Farm #435](https://github.com/luismlorenzana/uma-farm/pull/435)) | | [Cyberpunk #378](https://github.com/luismlorenzana/uma-cyberpunk/issues/378): its four pillars, reviewed again |
| 11: round 4's packets | | [Farm #432](https://github.com/luismlorenzana/uma-farm/issues/432): the reveal, and a pair's Act III · [#433](https://github.com/luismlorenzana/uma-farm/issues/433): a city's node, its two Queens · [#434](https://github.com/luismlorenzana/uma-farm/issues/434): the finale, and the ending · then [#437](https://github.com/luismlorenzana/uma-farm/issues/437): round 5 | | None: round 4 is at M4's stop ([Cyberpunk #380](https://github.com/luismlorenzana/uma-cyberpunk/pull/380)); then [#381](https://github.com/luismlorenzana/uma-cyberpunk/issues/381): the first fight won with room to spare, three golden runs at minute 4.9 |
| 12: round 5 | | [Farm #437](https://github.com/luismlorenzana/uma-farm/issues/437): the golden road end to end, one canon direction left ([Farm #442](https://github.com/luismlorenzana/uma-farm/pull/442)) | | |
| 13: round 5's packets | [#500](https://github.com/luismlorenzana/uma-platform/issues/500): Life places a woman at the workplace her game names, with a rest day (uma-life 5.11.0) | [Farm #441](https://github.com/luismlorenzana/uma-farm/issues/441): her project is hers, her work too, on #500 · then its M4 stop review | | |

**Where each game stands:** all three reached M4's stop and went live on 31 December ([closeout](#done-m4-the-pillars)): Quest at its round 3 ([Quest #210](https://github.com/luismlorenzana/uma-quest/pull/210)), Cyberpunk at its round 4 with its first fight given room to spare ([Cyberpunk #380](https://github.com/luismlorenzana/uma-cyberpunk/pull/380), [#382](https://github.com/luismlorenzana/uma-cyberpunk/pull/382)), and the Farm at its round 6 ([Farm #445](https://github.com/luismlorenzana/uma-farm/pull/445)), on Life's workplace option ([#500](https://github.com/luismlorenzana/uma-platform/issues/500)).

**Each game's latest review is its own `docs/pillars.md`:** [Farm](https://github.com/luismlorenzana/uma-farm/blob/main/docs/pillars.md), [Quest](https://github.com/luismlorenzana/uma-quest/blob/main/docs/pillars.md) and [Cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/pillars.md) (Cyberpunk's first round lived here until its second landed, 30 December). Uma Design shows them side by side.

**Done when:** every game's four pillars are in its docs as mechanics with numbers, built and reachable in play, and its
review finds no pillar that plays like another game's. M4 goes live at its stop, like every milestone.

## M5's four stops

On the owner's word of 31 December, M5 is built and played in four stops. Each one is whole in all three games and goes
live at its own stop, and the next starts only on the owner's word. **M5.1 went live on 1 January ([its closeout](#done-m51-fixed)),
and M5.2 starts on the owner's word.** A session works only
on its own list in the current stop, and reports and stops when that list is merged. Work for a later stop stays parked
on its branch, or as a draft pull request, and nothing of it merges: a changeset on main would ride out with the current
stop's release.

| Stop | What's in it | Where it stands |
|---|---|---|
| **M5.1 · Fixed** | The audit's gameplay fixes (Farm 12, Quest 16, Cyberpunk 20), Life's shared stores ([#509](https://github.com/luismlorenzana/uma-platform/issues/509), uma-life 5.12.0, released), Uma Design capturing every screen ([#520](https://github.com/luismlorenzana/uma-platform/issues/520) and each game's part: Farm #483, Quest #253, Cyberpunk #428) | **Live** since 1 January ([closeout](#done-m51-fixed)) |
| **M5.2 · The fight's new look** | The clash player and stand-ins ([#517](https://github.com/luismlorenzana/uma-platform/issues/517), [#518](https://github.com/luismlorenzana/uma-platform/issues/518), merged), each game's look (Farm #481, Quest #251, Cyberpunk #426) and the audit's screen fixes | Waits for the owner's word |
| **M5.3 · The base and its big fight** | Posts and facilities (Farm #477, Quest #247, Cyberpunk #422), the Farm's tower defence (#478), Quest's castles (#248), Cyberpunk's defence sortie (#423) | Waits; the first work is parked as drafts |
| **M5.4 · The farm, bonds and seasons** | Loans and recipes ([#522](https://github.com/luismlorenzana/uma-platform/issues/522)), gifts, the ring, jewellery and the pace band ([#515](https://github.com/luismlorenzana/uma-platform/issues/515), [#516](https://github.com/luismlorenzana/uma-platform/issues/516)), uma-stage's seasons ([#519](https://github.com/luismlorenzana/uma-platform/issues/519)), each game's economy, bonds and world packets, and the audit's test and doc fixes | Waits; #515, #516 and #519 are parked as drafts |

## M5, first: the audit's packets

On the owner's word of 31 December, after M4's stop, four fresh sessions with no stake in the work audited the live builds:
the Farm at `64f6393`, Quest at `834c4ec` and Cyberpunk at `2ba2296`. Three traced every rule on every spec page of one
game to the code and the test that holds it. The fourth set the four pillars side by side across the games
([the alignment](alignment.md), [#510](https://github.com/luismlorenzana/uma-platform/pull/510)). They built nothing. Every
gap they found is a packet labelled `audit:m4` in M5, and those packets come first in M5. Each trace
issue lists every rule with its status and its code: [#449](https://github.com/luismlorenzana/uma-farm/issues/449) for the Farm, [#214](https://github.com/luismlorenzana/uma-quest/issues/214) for Quest and [#387](https://github.com/luismlorenzana/uma-cyberpunk/issues/387) for Cyberpunk.

### What the audit found

| | Rules | Built | Untested | Partial | Missing | Contradicted | Stand-in | Later | Packets |
|---|---|---|---|---|---|---|---|---|---|
| **Farm** | 1,811 | 1,055 | 524 | 96 | 3 | 47 | 40 | 46 | 25 |
| **Quest** | 1,432 | 949 | 333 | 48 | 19 | 56 | 19 | 8 | 31 |
| **Cyberpunk** | 1,471 | 895 | 368 | 115 | 18 | 68 | 7 | 0 | 34 |

- **Built** means the code, and a test that would fail if it broke. **Untested** is most of the rest: built, but held by no
  test, or only by a test that reads the code's own constant, so it can drift from the spec while every check stays green.
  **Contradicted** means the code and the page disagree; each packet says which one changes, and why. **Stand-in** waits
  only on story words and plays the golden stand-in. **Later** is the spec's own M5 or M6, mostly the sound parked until
  after launch ([#253](https://github.com/luismlorenzana/uma-platform/issues/253)).
- **The alignment** read 114 cells: 82 aligned, 18 different by design (each citing the doc that says so) and 14 gaps, in 8
  packets: one in uma-platform and the rest counted in the games' packets above.
- **The worst of it,** each checked in the code by the session that found it; ✓ marks the ones the coordinating session
  checked again:
  - **Farm:** freeing a mirror's second, third or fourth woman changes nothing at home ([#450](https://github.com/luismlorenzana/uma-farm/issues/450)); the contest screen can
    show a win the save records as a loss, and a prize goes on reload ([#463](https://github.com/luismlorenzana/uma-farm/issues/463)); glass can't be chosen or melted in
    play ([#451](https://github.com/luismlorenzana/uma-farm/issues/451)).
  - **Quest:** the rest day's tourney can't be ridden ([#230](https://github.com/luismlorenzana/uma-quest/issues/230)); Act IV's Queens break their own rules in a ten-fight
    ([#219](https://github.com/luismlorenzana/uma-quest/issues/219)); the dungeon heals only to level 1's health ✓ ([#222](https://github.com/luismlorenzana/uma-quest/issues/222)).
  - **Cyberpunk:** a hand at her post can't be played, since a visit to her on watch ends at "On watch" ✓ ([#410](https://github.com/luismlorenzana/uma-cyberpunk/issues/410)); a
    Queen's Core can be hit from far off ([#389](https://github.com/luismlorenzana/uma-cyberpunk/issues/389)); a lost Operation board carries its breaks into the retry ([#388](https://github.com/luismlorenzana/uma-cyberpunk/issues/388)).

### The order

1. **uma-platform first:** [#509](https://github.com/luismlorenzana/uma-platform/issues/509), Life's stores take what there is and settle at a game's own beat. It's a "Both
   apps" release that each game pins. Farm #448, Quest #212 and #213, and Cyberpunk #386 build on its commands once it's
   out, instead of each keeping its own copy.
2. **Then, in each game, side by side, what the player meets:** the rules and flows where the code falls short of its page
   or parts from it.
3. **Then the screens.**
4. **Then the tests and the pages:** numbers pinned to the spec, not to the code's own constants, and stale spec lines
   brought up to what plays. They come last because the fixes above change some of those numbers.
5. **Then slice 3,** where a game still has it: [#282](https://github.com/luismlorenzana/uma-farm/issues/282). Quest's and Cyberpunk's went live with M4.

| | Farm | Quest | Cyberpunk |
|---|---|---|---|
| **What the player meets** | [#450](https://github.com/luismlorenzana/uma-farm/issues/450), [#463](https://github.com/luismlorenzana/uma-farm/issues/463), [#451](https://github.com/luismlorenzana/uma-farm/issues/451), [#459](https://github.com/luismlorenzana/uma-farm/issues/459), [#462](https://github.com/luismlorenzana/uma-farm/issues/462), [#452](https://github.com/luismlorenzana/uma-farm/issues/452), [#454](https://github.com/luismlorenzana/uma-farm/issues/454), [#464](https://github.com/luismlorenzana/uma-farm/issues/464), [#469](https://github.com/luismlorenzana/uma-farm/issues/469), [#447](https://github.com/luismlorenzana/uma-farm/issues/447), [#448](https://github.com/luismlorenzana/uma-farm/issues/448), [#472](https://github.com/luismlorenzana/uma-farm/issues/472) | [#230](https://github.com/luismlorenzana/uma-quest/issues/230), [#219](https://github.com/luismlorenzana/uma-quest/issues/219), [#222](https://github.com/luismlorenzana/uma-quest/issues/222), [#224](https://github.com/luismlorenzana/uma-quest/issues/224), [#217](https://github.com/luismlorenzana/uma-quest/issues/217), [#218](https://github.com/luismlorenzana/uma-quest/issues/218), [#220](https://github.com/luismlorenzana/uma-quest/issues/220), [#221](https://github.com/luismlorenzana/uma-quest/issues/221), [#223](https://github.com/luismlorenzana/uma-quest/issues/223), [#227](https://github.com/luismlorenzana/uma-quest/issues/227), [#228](https://github.com/luismlorenzana/uma-quest/issues/228), [#233](https://github.com/luismlorenzana/uma-quest/issues/233), [#235](https://github.com/luismlorenzana/uma-quest/issues/235), [#212](https://github.com/luismlorenzana/uma-quest/issues/212), [#213](https://github.com/luismlorenzana/uma-quest/issues/213), [#226](https://github.com/luismlorenzana/uma-quest/issues/226) | [#410](https://github.com/luismlorenzana/uma-cyberpunk/issues/410), [#389](https://github.com/luismlorenzana/uma-cyberpunk/issues/389), [#388](https://github.com/luismlorenzana/uma-cyberpunk/issues/388), [#395](https://github.com/luismlorenzana/uma-cyberpunk/issues/395), [#397](https://github.com/luismlorenzana/uma-cyberpunk/issues/397), [#386](https://github.com/luismlorenzana/uma-cyberpunk/issues/386), [#385](https://github.com/luismlorenzana/uma-cyberpunk/issues/385), [#384](https://github.com/luismlorenzana/uma-cyberpunk/issues/384), [#390](https://github.com/luismlorenzana/uma-cyberpunk/issues/390), [#391](https://github.com/luismlorenzana/uma-cyberpunk/issues/391), [#392](https://github.com/luismlorenzana/uma-cyberpunk/issues/392), [#394](https://github.com/luismlorenzana/uma-cyberpunk/issues/394), [#396](https://github.com/luismlorenzana/uma-cyberpunk/issues/396), [#398](https://github.com/luismlorenzana/uma-cyberpunk/issues/398), [#399](https://github.com/luismlorenzana/uma-cyberpunk/issues/399), [#405](https://github.com/luismlorenzana/uma-cyberpunk/issues/405), [#406](https://github.com/luismlorenzana/uma-cyberpunk/issues/406), [#409](https://github.com/luismlorenzana/uma-cyberpunk/issues/409), [#411](https://github.com/luismlorenzana/uma-cyberpunk/issues/411), [#412](https://github.com/luismlorenzana/uma-cyberpunk/issues/412) |
| **The screens** | [#453](https://github.com/luismlorenzana/uma-farm/issues/453), [#466](https://github.com/luismlorenzana/uma-farm/issues/466), [#471](https://github.com/luismlorenzana/uma-farm/issues/471) | [#225](https://github.com/luismlorenzana/uma-quest/issues/225), [#229](https://github.com/luismlorenzana/uma-quest/issues/229), [#231](https://github.com/luismlorenzana/uma-quest/issues/231), [#232](https://github.com/luismlorenzana/uma-quest/issues/232), [#242](https://github.com/luismlorenzana/uma-quest/issues/242), [#243](https://github.com/luismlorenzana/uma-quest/issues/243), [#244](https://github.com/luismlorenzana/uma-quest/issues/244) | [#400](https://github.com/luismlorenzana/uma-cyberpunk/issues/400), [#401](https://github.com/luismlorenzana/uma-cyberpunk/issues/401), [#402](https://github.com/luismlorenzana/uma-cyberpunk/issues/402), [#404](https://github.com/luismlorenzana/uma-cyberpunk/issues/404) |
| **The tests and the pages** | [#456](https://github.com/luismlorenzana/uma-farm/issues/456), [#457](https://github.com/luismlorenzana/uma-farm/issues/457), [#458](https://github.com/luismlorenzana/uma-farm/issues/458), [#460](https://github.com/luismlorenzana/uma-farm/issues/460), [#461](https://github.com/luismlorenzana/uma-farm/issues/461), [#465](https://github.com/luismlorenzana/uma-farm/issues/465), [#467](https://github.com/luismlorenzana/uma-farm/issues/467), [#468](https://github.com/luismlorenzana/uma-farm/issues/468), [#470](https://github.com/luismlorenzana/uma-farm/issues/470), [#455](https://github.com/luismlorenzana/uma-farm/issues/455) | [#234](https://github.com/luismlorenzana/uma-quest/issues/234), [#236](https://github.com/luismlorenzana/uma-quest/issues/236), [#237](https://github.com/luismlorenzana/uma-quest/issues/237), [#238](https://github.com/luismlorenzana/uma-quest/issues/238), [#239](https://github.com/luismlorenzana/uma-quest/issues/239), [#240](https://github.com/luismlorenzana/uma-quest/issues/240), [#241](https://github.com/luismlorenzana/uma-quest/issues/241), [#245](https://github.com/luismlorenzana/uma-quest/issues/245) | [#393](https://github.com/luismlorenzana/uma-cyberpunk/issues/393), [#403](https://github.com/luismlorenzana/uma-cyberpunk/issues/403), [#407](https://github.com/luismlorenzana/uma-cyberpunk/issues/407), [#408](https://github.com/luismlorenzana/uma-cyberpunk/issues/408), [#413](https://github.com/luismlorenzana/uma-cyberpunk/issues/413), [#414](https://github.com/luismlorenzana/uma-cyberpunk/issues/414), [#415](https://github.com/luismlorenzana/uma-cyberpunk/issues/415), [#416](https://github.com/luismlorenzana/uma-cyberpunk/issues/416), [#417](https://github.com/luismlorenzana/uma-cyberpunk/issues/417), [#418](https://github.com/luismlorenzana/uma-cyberpunk/issues/418) |
| **Then** | [#282](https://github.com/luismlorenzana/uma-farm/issues/282), the Farm's story | None | None |

The story lane got six issues, with no milestone: the names the Farm's night and road read, and its city's people at the
desk and the festival ([#473](https://github.com/luismlorenzana/uma-farm/issues/473), [#474](https://github.com/luismlorenzana/uma-farm/issues/474)); each named foe's losing lines and the realm's names in Quest ([#215](https://github.com/luismlorenzana/uma-quest/issues/215),
[#216](https://github.com/luismlorenzana/uma-quest/issues/216)); and what a sortie protects and which foes the later chapters send in Cyberpunk ([#419](https://github.com/luismlorenzana/uma-cyberpunk/issues/419), [#420](https://github.com/luismlorenzana/uma-cyberpunk/issues/420)).
Until then the packets play the golden stand-in.

## M5, then: the pillars as the owner set them

On 31 December the owner set out how each pillar should play in all three games, and started M5 to build it whole, after
the audit's packets. The spec and its packets follow here as they're written. Decided so far:

- **M5 is "The pillars, whole".** The audit's packets come first, then this work. The story moved to M6 and launch to M7.
- **Each game fights in its own look.** The Farm goes Persona-like: turn menus, the foes in front, the five as portraits,
  and cut-ins for the big moments (its weakness-and-go-again already plays like Persona's One More). Quest goes Octopath
  Traveler-like: a side-view HD-2D battle with still sprites, no sprite animation, only tweens, flashes and effects.
  Cyberpunk's tactics stay on the grid with basic HD-2D sprites, and each attack cuts to a static splash, Advance Wars
  and Fire Emblem style. The fight-screen packets the audit filed wait for this spec: Farm #453, Quest #229 and #242,
  and Cyberpunk #400 and #401.
- **The spec is [the four pillars, whole](pillars.md):** four pillars in every game, bonds, the farm, the base and the
  fight, with every call by its id and [every packet](pillars.md#the-packets). In short: gifts top up her bar, one
  relationship pace, a ring that confirms the wedding and jewellery that shows in her scenes; a lender, a market that buys
  back and a crafting bench in every game; women posted to keep the base's facilities running; the Farm's city held as a
  tower defence, Quest's castles built, held and stormed, and Cyberpunk's ship attacked as well as attacking; and the
  worlds through four seasons, with planets for Cyberpunk. The canon follows through the canon lane ([#521](https://github.com/luismlorenzana/uma-platform/issues/521)).

## Slice 3: the story

Every chapter after the opening, on its requirements, through the four acts to the game's own ending and the true
ending: [Farm #282](https://github.com/luismlorenzana/uma-farm/issues/282), [Quest #88](https://github.com/luismlorenzana/uma-quest/issues/88) and [Cyberpunk #227](https://github.com/luismlorenzana/uma-cyberpunk/issues/227). Chapters are data the pack fills, from the book where it has them and from the golden
campaign where it doesn't. The story lane's part is the record's two scenes ([#349](https://github.com/luismlorenzana/uma-platform/issues/349)).

**The one story plan, 31 December.** The owner locked one chapter list, one set of keys and the same counts for all three
games in the canon's `pages/plan.md`, which gives the order of its seven steps. Step 2 is the games' side, all in this
milestone:
- **First, the shared code:** [#532](https://github.com/luismlorenzana/uma-platform/issues/532) brings the chapters, keys and counts to the plan, and [#533](https://github.com/luismlorenzana/uma-platform/issues/533)
  settles Life's four joins: her proposal and then her wedding, date 1 on any day, the pending ending's hint, and the save facts.
- **Then each game plays the plan's chapters:** [Farm #282](https://github.com/luismlorenzana/uma-farm/issues/282) is built to the plan directly. [Quest #257](https://github.com/luismlorenzana/uma-quest/issues/257) and
  [Cyberpunk #432](https://github.com/luismlorenzana/uma-cyberpunk/issues/432) bring the chapters Quest and Cyberpunk already play to it.
- **The golden stories** are re-keyed by the story lane at step 3, before the games' playthroughs can pass on them.

## The books, party by party

- **First, the pack reads each book.** Each book has its own format, and since 29 December the pack reads all three:
  the Farm's ([#383](https://github.com/luismlorenzana/uma-platform/issues/383)), Quest's ([#384](https://github.com/luismlorenzana/uma-platform/issues/384)) and Cyberpunk's ([#385](https://github.com/luismlorenzana/uma-platform/issues/385)).
  Each closes once Uma Story Review accepts that book's receipts, so they sit in M7, with launch (moved from M3 on 30
  December: no milestone waits on the story).
- **Then piece by piece, with no packet.** From there on, the pack plays a Heroine's accepted text in place of her golden
  stand-in as soon as it's released, and a chapter's the same way ([the packs](../../tools/packs/README.md)). Every stop
  plays whatever the story lane has accepted and released by then.
- **Party by party, with a packet.** Once the story lane accepts a party whole and slice 3 is in, the party's packet
  checks it in the game and fixes what the book asks for that the game doesn't have: [Farm #310](https://github.com/luismlorenzana/uma-farm/issues/310) and [Farm #311](https://github.com/luismlorenzana/uma-farm/issues/311), [Quest #111](https://github.com/luismlorenzana/uma-quest/issues/111) and [Quest #112](https://github.com/luismlorenzana/uma-quest/issues/112),
  [Cyberpunk #264](https://github.com/luismlorenzana/uma-cyberpunk/issues/264) and [Cyberpunk #265](https://github.com/luismlorenzana/uma-cyberpunk/issues/265). Party 2's packet carries the chapters the pair shares, and the ones everybody shares, up to the true ending.
- **Later parties** get the same packets as their books are written, after launch.

### The story lane, beside every slice

Labelled `lane:story`, and worked on the story machine in the order `uma-story/AUTHORING.md` gives. Each one's slice
label says which slice it serves:

| Order | Packets |
|---|---|
| 1 | The voice measures in every book's gate ([#261](https://github.com/luismlorenzana/uma-platform/issues/261)) |
| 2 | Quest's chapter format, step 1 of [Quest #91](https://github.com/luismlorenzana/uma-quest/issues/91), which Quest's story code reads |
| 3 | The golden texts for the Farm ([#294](https://github.com/luismlorenzana/uma-platform/issues/294)), Quest ([#295](https://github.com/luismlorenzana/uma-platform/issues/295)) and Cyberpunk ([#296](https://github.com/luismlorenzana/uma-platform/issues/296)): temperaments and the pieces Life and the battles read |
| 4 | Parties 1 and 2's openings in each book ([Farm #285](https://github.com/luismlorenzana/uma-farm/issues/285), [Quest #91](https://github.com/luismlorenzana/uma-quest/issues/91), [Cyberpunk #230](https://github.com/luismlorenzana/uma-cyberpunk/issues/230)) |
| 5 | The golden campaign, in the format [#277](https://github.com/luismlorenzana/uma-platform/issues/277) set |
| 6 | The rest of each book, to the game's ending and the true ending |
| For slice 1 | The romance bar out of the golden openings ([#307](https://github.com/luismlorenzana/uma-platform/issues/307)), who has which temperament ([#312](https://github.com/luismlorenzana/uma-platform/issues/312)), the festivals' stalls and dusk ([#320](https://github.com/luismlorenzana/uma-platform/issues/320)), the city's place names ([Farm #300](https://github.com/luismlorenzana/uma-farm/issues/300)), Cyberpunk's six fight moments ([Cyberpunk #253](https://github.com/luismlorenzana/uma-cyberpunk/issues/253)) and its opening's pace ([Cyberpunk #255](https://github.com/luismlorenzana/uma-cyberpunk/issues/255)) |
| For slice 2 | The Farm's battle sheets ([Farm #293](https://github.com/luismlorenzana/uma-farm/issues/293)) and its fight's last words ([Farm #298](https://github.com/luismlorenzana/uma-farm/issues/298)), Quest's storyteller ([Quest #102](https://github.com/luismlorenzana/uma-quest/issues/102)), and one people's habit in Cyberpunk ([Cyberpunk #249](https://github.com/luismlorenzana/uma-cyberpunk/issues/249)) |
| For slice 3 | The record's two scenes ([#349](https://github.com/luismlorenzana/uma-platform/issues/349)) |

## Launch

Each game launches on its own once it meets [the bar](#the-bar-for-launch): [Farm #286](https://github.com/luismlorenzana/uma-farm/issues/286), [Quest #92](https://github.com/luismlorenzana/uma-quest/issues/92) and [Cyberpunk #231](https://github.com/luismlorenzana/uma-cyberpunk/issues/231). Before that come its
two party packets and the first release's pictures ([#289](https://github.com/luismlorenzana/uma-platform/issues/289)), with the parts that packet lists ([#248](https://github.com/luismlorenzana/uma-platform/issues/248), [#249](https://github.com/luismlorenzana/uma-platform/issues/249), [#250](https://github.com/luismlorenzana/uma-platform/issues/250), [#251](https://github.com/luismlorenzana/uma-platform/issues/251)
and [#255](https://github.com/luismlorenzana/uma-platform/issues/255), carried over from the old editions and each checked against the coverage report first). Then launch day ties
the three together ([#290](https://github.com/luismlorenzana/uma-platform/issues/290)).

## Done: M5.1, fixed

**Stopped, live and closed on 1 January.** Every M5.1 issue is closed in all four repos. The audit's gameplay packets,
where the code fell short of its page or parted from it, are merged in each game. Life's stores take what there is and
settle at a game's own beat (uma-life 5.12.0), a game can say where its people are (5.13.0), and Uma Design sees every
screen (uma-kit 2.1.0). The stop went live on the owner's yes of 26 December, which covers every stop. The owner plays the
live games, so how it plays isn't checked here. Each deploy ran lint, the tests and the build again before it went out,
and each live site's health answered with the build below.

### What went live at the stop

| | Farm | Quest | Cyberpunk | uma-platform |
|---|---|---|---|---|
| **The stop's deploy** | `live-2027-01-01-11` | `live-2027-01-01-10` | `live-2027-01-01-10` | The app deploys on merge |
| **The build** | `b3e4a41` | `14fe2af` | `886dfa1` | uma-life 5.12.0 and uma-engine 3.4.1 in the Farm; 5.13.0 and 3.4.2 in Quest and Cyberpunk; uma-kit 2.1.0 in all three |
| **The audit's gameplay packets** | 12: [#447](https://github.com/luismlorenzana/uma-farm/issues/447), [#448](https://github.com/luismlorenzana/uma-farm/issues/448), [#450](https://github.com/luismlorenzana/uma-farm/issues/450), [#451](https://github.com/luismlorenzana/uma-farm/issues/451), [#452](https://github.com/luismlorenzana/uma-farm/issues/452), [#454](https://github.com/luismlorenzana/uma-farm/issues/454), [#459](https://github.com/luismlorenzana/uma-farm/issues/459), [#462](https://github.com/luismlorenzana/uma-farm/issues/462), [#463](https://github.com/luismlorenzana/uma-farm/issues/463), [#464](https://github.com/luismlorenzana/uma-farm/issues/464), [#469](https://github.com/luismlorenzana/uma-farm/issues/469), [#472](https://github.com/luismlorenzana/uma-farm/issues/472) | 16: [#212](https://github.com/luismlorenzana/uma-quest/issues/212), [#213](https://github.com/luismlorenzana/uma-quest/issues/213), [#217](https://github.com/luismlorenzana/uma-quest/issues/217), [#218](https://github.com/luismlorenzana/uma-quest/issues/218), [#219](https://github.com/luismlorenzana/uma-quest/issues/219), [#220](https://github.com/luismlorenzana/uma-quest/issues/220), [#221](https://github.com/luismlorenzana/uma-quest/issues/221), [#222](https://github.com/luismlorenzana/uma-quest/issues/222), [#223](https://github.com/luismlorenzana/uma-quest/issues/223), [#224](https://github.com/luismlorenzana/uma-quest/issues/224), [#226](https://github.com/luismlorenzana/uma-quest/issues/226), [#227](https://github.com/luismlorenzana/uma-quest/issues/227), [#228](https://github.com/luismlorenzana/uma-quest/issues/228), [#230](https://github.com/luismlorenzana/uma-quest/issues/230), [#233](https://github.com/luismlorenzana/uma-quest/issues/233), [#235](https://github.com/luismlorenzana/uma-quest/issues/235) | 20: [#384](https://github.com/luismlorenzana/uma-cyberpunk/issues/384), [#385](https://github.com/luismlorenzana/uma-cyberpunk/issues/385), [#386](https://github.com/luismlorenzana/uma-cyberpunk/issues/386), [#388](https://github.com/luismlorenzana/uma-cyberpunk/issues/388), [#389](https://github.com/luismlorenzana/uma-cyberpunk/issues/389), [#390](https://github.com/luismlorenzana/uma-cyberpunk/issues/390), [#391](https://github.com/luismlorenzana/uma-cyberpunk/issues/391), [#392](https://github.com/luismlorenzana/uma-cyberpunk/issues/392), [#394](https://github.com/luismlorenzana/uma-cyberpunk/issues/394), [#395](https://github.com/luismlorenzana/uma-cyberpunk/issues/395), [#396](https://github.com/luismlorenzana/uma-cyberpunk/issues/396), [#397](https://github.com/luismlorenzana/uma-cyberpunk/issues/397), [#398](https://github.com/luismlorenzana/uma-cyberpunk/issues/398), [#399](https://github.com/luismlorenzana/uma-cyberpunk/issues/399), [#405](https://github.com/luismlorenzana/uma-cyberpunk/issues/405), [#406](https://github.com/luismlorenzana/uma-cyberpunk/issues/406), [#409](https://github.com/luismlorenzana/uma-cyberpunk/issues/409), [#410](https://github.com/luismlorenzana/uma-cyberpunk/issues/410), [#411](https://github.com/luismlorenzana/uma-cyberpunk/issues/411), [#412](https://github.com/luismlorenzana/uma-cyberpunk/issues/412) | Life's stores ([#509](https://github.com/luismlorenzana/uma-platform/issues/509)), a game's own places ([#513](https://github.com/luismlorenzana/uma-platform/issues/513)), only open towns on Quest's board ([#537](https://github.com/luismlorenzana/uma-platform/issues/537)), the place view's stick, button, pin, road map and party in line ([#538](https://github.com/luismlorenzana/uma-platform/issues/538)), the Farm's keepsake names in the pieces list ([#531](https://github.com/luismlorenzana/uma-platform/issues/531)) |
| **Uma Design sees every screen** | [#483](https://github.com/luismlorenzana/uma-farm/issues/483) | [#253](https://github.com/luismlorenzana/uma-quest/issues/253) | [#428](https://github.com/luismlorenzana/uma-cyberpunk/issues/428) | [#520](https://github.com/luismlorenzana/uma-platform/issues/520): the kit's playthrough records the messages, her road and a festival, and the sync names every picture it drops |
| **The audit's trace, closed** | [#449](https://github.com/luismlorenzana/uma-farm/issues/449) | [#214](https://github.com/luismlorenzana/uma-quest/issues/214) | [#387](https://github.com/luismlorenzana/uma-cyberpunk/issues/387) | |
| **Besides the plan** | The playthrough's chunk-load flake ([#498](https://github.com/luismlorenzana/uma-farm/issues/498)); go live takes a point stop ([#503](https://github.com/luismlorenzana/uma-farm/issues/503)) | Go live takes a point stop ([#270](https://github.com/luismlorenzana/uma-quest/issues/270)) | The tanks contract's second twist in its band ([#434](https://github.com/luismlorenzana/uma-cyberpunk/issues/434)); Life places the crew where the ship has them ([#454](https://github.com/luismlorenzana/uma-cyberpunk/issues/454)); go live takes a point stop ([#456](https://github.com/luismlorenzana/uma-cyberpunk/issues/456)) | |

- **Go live took only a whole milestone.** Its first step refused `M5.1`, so each game's `live.yml` now also takes a point
  stop, and the tag's title names it (Farm #503, Quest #270, Cyberpunk #456, merged before the stop).
- **The Farm stays on uma-life 5.12.0.** 5.13.0 carries a game's own places, which only Cyberpunk registers, and Quest's
  board, so the Farm has nothing in it to pin.

### What carries on

| To | What |
|---|---|
| **M5.2** | Each game's fight look, on the clash player and stand-ins (Farm #481, Quest #251, Cyberpunk #426), the audit's screen fixes (Farm #453, #466, #471; Quest #225, #229, #231, #232, #242, #243, #244; Cyberpunk #400, #401, #402, #404), and a taught fight's own set-up in the Farm (#497, parked as the draft [Farm #500](https://github.com/luismlorenzana/uma-farm/pull/500)). It starts on the owner's word |
| **M5.3** | The base and its big fight, parked as drafts: [Farm #485](https://github.com/luismlorenzana/uma-farm/pull/485), [Quest #256](https://github.com/luismlorenzana/uma-quest/pull/256), [Cyberpunk #451](https://github.com/luismlorenzana/uma-cyberpunk/pull/451) |
| **M5.4** | Life's one pace ([#536](https://github.com/luismlorenzana/uma-platform/pull/536)) and uma-stage's seasons ([#530](https://github.com/luismlorenzana/uma-platform/pull/530)), parked as drafts, with each game's economy, bonds and world packets and the audit's test and doc fixes |
| **The story lane** | The six `lane:story` issues the audit filed, with no milestone: [Farm #473](https://github.com/luismlorenzana/uma-farm/issues/473), [#474](https://github.com/luismlorenzana/uma-farm/issues/474), [Quest #215](https://github.com/luismlorenzana/uma-quest/issues/215), [#216](https://github.com/luismlorenzana/uma-quest/issues/216), [Cyberpunk #419](https://github.com/luismlorenzana/uma-cyberpunk/issues/419), [#420](https://github.com/luismlorenzana/uma-cyberpunk/issues/420). Until then the golden stand-in plays |
| **Not checked** | How Quest's stick, button, pin, road map and the five in line look on a phone: the preview can't draw the 3D scene. Cyberpunk's Visit drawing a woman at her post or in the mess, and the date list on a port day, weren't played in a browser; their tests hold them |

## Done: M4, the pillars

**Stopped, live and closed on 31 December.** Every M4 issue is closed in all four repos. Each game reviewed its four
pillars against main, in rounds, until every one read deep, was built and reachable from a new save, and played as that
game's own; each review is the game's `docs/pillars.md`. The stop went live on the owner's yes of 26 December, which covers
every stop. The owner plays the live games, so how it plays isn't checked here. Each deploy ran lint, the tests and the build
again before it went out, and each live site's health answers with the build below.

### What went live at the stop

| | Farm | Quest | Cyberpunk | uma-platform |
|---|---|---|---|---|
| **The stop's deploy** | `live-2026-12-31-10` | `live-2026-12-31-9` | `live-2026-12-31-9` | The app deploys on merge |
| **The build its API answers with** | `64f6393` | `834c4ec` | `2ba2296` | uma-life 5.11.0 and uma-engine 3.3.8 in the Farm; 5.10.0 and 3.3.7 in Quest and Cyberpunk |
| **Its pack in production** | `stand-in-farm-af45febb643f` | `stand-in-quest-64bc007c7364` | `stand-in-cyberpunk-b6ca104e2176` | Already in production at the stop, the same releases as dev; nothing was promoted |
| **The review that reached the stop** | Round 6, [Farm #445](https://github.com/luismlorenzana/uma-farm/pull/445): the golden road end to end, her project worked by her | Round 3, [Quest #210](https://github.com/luismlorenzana/uma-quest/pull/210): the academies, a crowned castle's home, Act IV's Queens | Round 4, [Cyberpunk #380](https://github.com/luismlorenzana/uma-cyberpunk/pull/380), and its first fight won by minute 4.9 on the golden pack ([#382](https://github.com/luismlorenzana/uma-cyberpunk/pull/382)) | Life's ship spots, a married woman at home and a supper guest, own areas, closed places and residents, a woman's own workplace ([#479](https://github.com/luismlorenzana/uma-platform/issues/479), [#477](https://github.com/luismlorenzana/uma-platform/issues/477), [#491](https://github.com/luismlorenzana/uma-platform/issues/491), [#500](https://github.com/luismlorenzana/uma-platform/issues/500)); the format for the ship's people and a law's kind ([#496](https://github.com/luismlorenzana/uma-platform/issues/496), [#467](https://github.com/luismlorenzana/uma-platform/issues/467)); [Uma Design](https://uma-platform.web.app/design) |
| **Packets** | 35 | 18 | 30 | Uma Design counts 95 in all |

- **Built ahead of its milestone:** Quest's M5 packet ([Quest #88](https://github.com/luismlorenzana/uma-quest/issues/88): every chapter on its requirements) and
  Cyberpunk's ([Cyberpunk #227](https://github.com/luismlorenzana/uma-cyberpunk/issues/227)) were built after each game reached M4's stop and merged to main, so they
  went live with M4. That's against "only the current milestone": the coordinating session sent them on. M5 has no game
  packets left in either.
- **Fixed before the stop:** the Farm's main went red after its workplaces, a seed-dependent playthrough failure; the fix is
  [Farm #446](https://github.com/luismlorenzana/uma-farm/pull/446), and Life's README now says a workplace of her own starts closed ([#506](https://github.com/luismlorenzana/uma-platform/pull/506)).

### What carries on

| To | What |
|---|---|
| **M5** | [The audit's packets](#m5-first-the-audits-packets), then [the pillars as the owner set them](#m5-then-the-pillars-as-the-owner-set-them); M5 started on 31 December |
| **M6** | [The story](#slice-3-the-story), after M5's stop |
| **M7** | The book readers ([#383](https://github.com/luismlorenzana/uma-platform/issues/383)–[#385](https://github.com/luismlorenzana/uma-platform/issues/385)); the playthrough leaving the robot's own pauses out of a person's minutes ([#504](https://github.com/luismlorenzana/uma-platform/issues/504)); Cyberpunk's Parties 1 and 2 from the book and its launch ([Cyberpunk #264](https://github.com/luismlorenzana/uma-cyberpunk/issues/264), [#265](https://github.com/luismlorenzana/uma-cyberpunk/issues/265), [#231](https://github.com/luismlorenzana/uma-cyberpunk/issues/231)) |
| **The story lane** | Every `lane:story` issue the pillars filed, with no milestone: the Farm's ([Farm #380](https://github.com/luismlorenzana/uma-farm/issues/380), [#413](https://github.com/luismlorenzana/uma-farm/issues/413), [#427](https://github.com/luismlorenzana/uma-farm/issues/427), [#429](https://github.com/luismlorenzana/uma-farm/issues/429)), Quest's ([Quest #182](https://github.com/luismlorenzana/uma-quest/issues/182), [#194](https://github.com/luismlorenzana/uma-quest/issues/194), [#205](https://github.com/luismlorenzana/uma-quest/issues/205), [#206](https://github.com/luismlorenzana/uma-quest/issues/206)) and Cyberpunk's ([Cyberpunk #347](https://github.com/luismlorenzana/uma-cyberpunk/issues/347), [#373](https://github.com/luismlorenzana/uma-cyberpunk/issues/373)) |
| **ChatGPT's art** | The foes' pictures. Until they're published, foes play stand-ins |
| **Checked after the stop** | Each review was the game's own session rating its own work, so on the owner's word four fresh sessions audited the live builds the same day: every rule of every spec page traced to code, and the four pillars set side by side. What they found is [the audit's packets](#m5-first-the-audits-packets), at the front of M5 |

## Done: M3, the battle half

**Stopped, live and closed on 30 December.** Every M3 issue is closed in all four repos. The stop ran on the owner's word
in chat that day, and nothing waited on the story: the games play the golden stand-ins wherever no book text is accepted.
The owner plays the live games, so how it plays isn't checked here. The sessions' checks are: each deploy ran lint, the
tests and the build again before it went out.

### What went live at the stop

| | Farm | Quest | Cyberpunk | uma-platform |
|---|---|---|---|---|
| **The stop's deploy** | `live-2026-12-30-7` | `live-2026-12-30-7` | `live-2026-12-30-7` | The app deploys on merge |
| **The build its API answers with** | `70758f2` | `2eab257` | `5debfff` | uma-life 5.4.1, uma-engine 3.3.1 in all three |
| **Its pack in production** | `stand-in-farm-74eafcc73cd4`, the rebuilt golden pack with one road to Trusted | `stand-in-quest-52bc9702e933` | `stand-in-cyberpunk-4fbe523f60ef` | Each one released to dev and checked, then promoted. The picture layer was already in production, unchanged |
| **The battle half** | [Slice 2](#slice-2-the-battle-half): where the battle goes, the bigger mode and [the rest of it](#the-battle-half-whole) | The same | The same, and the last foes | What the games asked for with "Both apps:" ([#433](https://github.com/luismlorenzana/uma-platform/pull/433), [#441](https://github.com/luismlorenzana/uma-platform/pull/441)–[#444](https://github.com/luismlorenzana/uma-platform/pull/444)) |
| **Unplanned, inside M3** | [Farm #335](https://github.com/luismlorenzana/uma-farm/issues/335), [Farm #340](https://github.com/luismlorenzana/uma-farm/issues/340), [Farm #356](https://github.com/luismlorenzana/uma-farm/issues/356) | | [Cyberpunk #309](https://github.com/luismlorenzana/uma-cyberpunk/issues/309) | [#425](https://github.com/luismlorenzana/uma-platform/issues/425), [#427](https://github.com/luismlorenzana/uma-platform/issues/427), [#428](https://github.com/luismlorenzana/uma-platform/issues/428) and [#448](https://github.com/luismlorenzana/uma-platform/issues/448), [#445](https://github.com/luismlorenzana/uma-platform/pull/445) and [#450](https://github.com/luismlorenzana/uma-platform/issues/450), [#455](https://github.com/luismlorenzana/uma-platform/issues/455) |

- **Closed without building:** [#439](https://github.com/luismlorenzana/uma-platform/issues/439), a play from this Mac's dev servers before the stop. The owner tests
  only the live games (26 December, and again on 30 December).
- **Moved out, so nothing waits on the story** (the owner, 30 December): the book readers [#383](https://github.com/luismlorenzana/uma-platform/issues/383)–[#385](https://github.com/luismlorenzana/uma-platform/issues/385)
  to the launch milestone, and Quest's story packet [Quest #161](https://github.com/luismlorenzana/uma-quest/issues/161) out of any milestone.

### What carries on

| To | What |
|---|---|
| **M4** | [The pillars](#the-pillars-m4), started on the owner's word the same day |
| **M5** | [The story](#slice-3-the-story) |
| **M6** | The book readers until each book is accepted ([#383](https://github.com/luismlorenzana/uma-platform/issues/383)–[#385](https://github.com/luismlorenzana/uma-platform/issues/385)) |
| **The story lane** | The books, and Quest's castle moments on every road ([Quest #161](https://github.com/luismlorenzana/uma-quest/issues/161)) |
| **ChatGPT's art** | The Farm's Enemy Art board ([uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69)). Until it's published, the Farm's foes play stand-ins |
| **No milestone yet** | Two "Both apps:" requests, [#435](https://github.com/luismlorenzana/uma-platform/issues/435) and [#436](https://github.com/luismlorenzana/uma-platform/issues/436), with the drafts [Farm #347](https://github.com/luismlorenzana/uma-farm/pull/347) and [Cyberpunk #300](https://github.com/luismlorenzana/uma-cyberpunk/pull/300) held on them |
| **Not checked** | `pnpm docs:check --local` on the Windows machine |

## Done: M2, the bond half

**Stopped and live on 27 and 28 December; closed on 29 December.** Every slice 1 packet is closed in all four repos, and
none carries on. This closeout is drawn from the issues, the pull requests and each game's `live.yml` releases. The owner
plays the live games, so how it plays isn't checked here.

### What went live at the stop

| | Farm | Quest | Cyberpunk | uma-platform |
|---|---|---|---|---|
| **The stop's deploy** | `live-2026-12-27-2` | `live-2026-12-28-2` | `live-2026-12-28-2` | The app deploys on merge |
| **The hub** | [Farm #275](https://github.com/luismlorenzana/uma-farm/issues/275) | [Quest #81](https://github.com/luismlorenzana/uma-quest/issues/81) | [Cyberpunk #220](https://github.com/luismlorenzana/uma-cyberpunk/issues/220) | Every Heroine's whole road ([#357](https://github.com/luismlorenzana/uma-platform/issues/357)) |
| **Her opening** | [Farm #309](https://github.com/luismlorenzana/uma-farm/issues/309) | [Quest #110](https://github.com/luismlorenzana/uma-quest/issues/110) | [Cyberpunk #263](https://github.com/luismlorenzana/uma-cyberpunk/issues/263), with Act I | A home for the pieces the story will write ([#359](https://github.com/luismlorenzana/uma-platform/issues/359)) |
| **The days** | [Farm #276](https://github.com/luismlorenzana/uma-farm/issues/276) | [Quest #82](https://github.com/luismlorenzana/uma-quest/issues/82) | [Cyberpunk #221](https://github.com/luismlorenzana/uma-cyberpunk/issues/221) | The playthrough's fix ([#356](https://github.com/luismlorenzana/uma-platform/issues/356)) |
| **Her ending** | [Farm #283](https://github.com/luismlorenzana/uma-farm/issues/283) | [Quest #89](https://github.com/luismlorenzana/uma-quest/issues/89) | [Cyberpunk #228](https://github.com/luismlorenzana/uma-cyberpunk/issues/228) | |
| **The first ten minutes** | [Farm #284](https://github.com/luismlorenzana/uma-farm/issues/284) | [Quest #90](https://github.com/luismlorenzana/uma-quest/issues/90) | [Cyberpunk #229](https://github.com/luismlorenzana/uma-cyberpunk/issues/229) | |
| **Fixes inside M2** | [Farm #320](https://github.com/luismlorenzana/uma-farm/issues/320) | [Quest #116](https://github.com/luismlorenzana/uma-quest/issues/116), [Quest #123](https://github.com/luismlorenzana/uma-quest/issues/123) | [Cyberpunk #275](https://github.com/luismlorenzana/uma-cyberpunk/issues/275) | [#361](https://github.com/luismlorenzana/uma-platform/issues/361), [#362](https://github.com/luismlorenzana/uma-platform/issues/362), [#370](https://github.com/luismlorenzana/uma-platform/issues/370), [#371](https://github.com/luismlorenzana/uma-platform/issues/371), [#372](https://github.com/luismlorenzana/uma-platform/issues/372), [#373](https://github.com/luismlorenzana/uma-platform/issues/373); Life 4.1.0 and Engine 2.0.3 |
| **The story lane's part** | [Farm #300](https://github.com/luismlorenzana/uma-farm/issues/300), [Farm #318](https://github.com/luismlorenzana/uma-farm/issues/318) | [Quest #118](https://github.com/luismlorenzana/uma-quest/issues/118), [Quest #122](https://github.com/luismlorenzana/uma-quest/issues/122), [Quest #124](https://github.com/luismlorenzana/uma-quest/issues/124) | [Cyberpunk #253](https://github.com/luismlorenzana/uma-cyberpunk/issues/253), [Cyberpunk #255](https://github.com/luismlorenzana/uma-cyberpunk/issues/255), [Cyberpunk #274](https://github.com/luismlorenzana/uma-cyberpunk/issues/274) | The golden texts ([#294](https://github.com/luismlorenzana/uma-platform/issues/294), [#295](https://github.com/luismlorenzana/uma-platform/issues/295), [#296](https://github.com/luismlorenzana/uma-platform/issues/296)), [#307](https://github.com/luismlorenzana/uma-platform/issues/307), [#312](https://github.com/luismlorenzana/uma-platform/issues/312), [#320](https://github.com/luismlorenzana/uma-platform/issues/320) |

Each game went live with its API, saves on the server, and its golden story pack.

### After the stop: the work with no home, 28 and 29 December

M2's stop left no current milestone, so the next two days' work landed without one, and four deploys took it live in all
three games. Each was released as a `fix`, and the last was titled `M3` before M3 had opened. From here on, this kind of
work goes in the current milestone ([where unplanned work goes](#where-unplanned-work-goes)).

| Deploy, all three games | What it carried | Issues |
|---|---|---|
| `live-2026-12-28-3` · fix | The owner's Google sign-in and the released opening are required on a clean install, and every timed run checks the played pack. Engine 2.1.0, Kit 1.8.0 and Server 1.1.0 | [#394](https://github.com/luismlorenzana/uma-platform/issues/394), [#397](https://github.com/luismlorenzana/uma-platform/issues/397); [Farm #323](https://github.com/luismlorenzana/uma-farm/issues/323), [Farm #325](https://github.com/luismlorenzana/uma-farm/issues/325); [Quest #128](https://github.com/luismlorenzana/uma-quest/issues/128), [Quest #130](https://github.com/luismlorenzana/uma-quest/issues/130); [Cyberpunk #277](https://github.com/luismlorenzana/uma-cyberpunk/issues/277), [Cyberpunk #279](https://github.com/luismlorenzana/uma-cyberpunk/issues/279) |
| `live-2026-12-28-4` · fix | The player has no pronoun, and older saves keep working: slice 2's first row, done early | [#398](https://github.com/luismlorenzana/uma-platform/issues/398); [Farm #326](https://github.com/luismlorenzana/uma-farm/issues/326), [Quest #131](https://github.com/luismlorenzana/uma-quest/issues/131), [Cyberpunk #280](https://github.com/luismlorenzana/uma-cyberpunk/issues/280) |
| `live-2026-12-29-5` · fix | The cross-game record counts bonds and distinct victories; one shared wardrobe, seasonal dialogue outfits, and one expression page per speaker | [#417](https://github.com/luismlorenzana/uma-platform/issues/417); [Farm #329](https://github.com/luismlorenzana/uma-farm/issues/329), [Farm #331](https://github.com/luismlorenzana/uma-farm/issues/331); [Quest #134](https://github.com/luismlorenzana/uma-quest/issues/134), [Quest #136](https://github.com/luismlorenzana/uma-quest/issues/136); [Cyberpunk #283](https://github.com/luismlorenzana/uma-cyberpunk/issues/283), [Cyberpunk #285](https://github.com/luismlorenzana/uma-cyberpunk/issues/285) |
| `live-2026-12-29-6` · titled M3, really a fix | The shared invitation, trust and ceremony rules on each game's calendar | [#421](https://github.com/luismlorenzana/uma-platform/issues/421), [#423](https://github.com/luismlorenzana/uma-platform/issues/423); [Farm #333](https://github.com/luismlorenzana/uma-farm/issues/333), [Quest #138](https://github.com/luismlorenzana/uma-quest/issues/138), [Cyberpunk #287](https://github.com/luismlorenzana/uma-cyberpunk/issues/287) |
| uma-platform only | The date planners' saved count, Life 4.2.0 and Engine 2.0.4; no pack inside a public repo; the cast's names from the canon, and the roster's two-feed preview and publishing; the story sync carrying the lane's standard and reports; the old services, picture folders and branches cleaned up; Home opening the three live games; the scene loader's third scene; approved art kept in protected scenes; the three book readers | [#379](https://github.com/luismlorenzana/uma-platform/issues/379), [#381](https://github.com/luismlorenzana/uma-platform/issues/381), [#400](https://github.com/luismlorenzana/uma-platform/issues/400), [#407](https://github.com/luismlorenzana/uma-platform/issues/407), [#267](https://github.com/luismlorenzana/uma-platform/issues/267), [#268](https://github.com/luismlorenzana/uma-platform/issues/268), [#269](https://github.com/luismlorenzana/uma-platform/issues/269), [#289](https://github.com/luismlorenzana/uma-platform/issues/289); parts of [#290](https://github.com/luismlorenzana/uma-platform/issues/290) and [#248](https://github.com/luismlorenzana/uma-platform/issues/248); [#383](https://github.com/luismlorenzana/uma-platform/issues/383)–[#385](https://github.com/luismlorenzana/uma-platform/issues/385) |
| The story lane | The no-men rule in the earlier text, and words that belonged to another game | [#396](https://github.com/luismlorenzana/uma-platform/issues/396), [Farm #322](https://github.com/luismlorenzana/uma-farm/issues/322), [Quest #126](https://github.com/luismlorenzana/uma-quest/issues/126) |

### What carries on

| To | What |
|---|---|
| **M3** | The book readers until each book is accepted ([#383](https://github.com/luismlorenzana/uma-platform/issues/383)–[#385](https://github.com/luismlorenzana/uma-platform/issues/385)), one road to Trusted ([#425](https://github.com/luismlorenzana/uma-platform/issues/425), [Farm #335](https://github.com/luismlorenzana/uma-farm/issues/335)), the read guard ([#427](https://github.com/luismlorenzana/uma-platform/issues/427)) and the docs check ([#428](https://github.com/luismlorenzana/uma-platform/issues/428)): [what M3 carries](#what-m3-carries-besides-slice-2) |
| **M6** (then called M5) | What's left of the launch record ([#290](https://github.com/luismlorenzana/uma-platform/issues/290)), the scene pipeline's real kit ([#248](https://github.com/luismlorenzana/uma-platform/issues/248)) and the Farm's walking sprites ([#255](https://github.com/luismlorenzana/uma-platform/issues/255)) |
| **The story lane** | Its standard ([#406](https://github.com/luismlorenzana/uma-platform/issues/406)) and the books. For parties 1 and 2, the Farm's and Quest's chapters are all accepted, and Cyberpunk's are mostly still draft (`uma-story/reports/status/`) |
| **Uma Overseer, to the owner** | Two canon questions from the readers: player lines that sit outside choices, against each game's `player.md`; and the wedding's place before True Love, against `pages/bonds.md` (on [#384](https://github.com/luismlorenzana/uma-platform/issues/384) and [#385](https://github.com/luismlorenzana/uma-platform/issues/385)) |

## Done: the wipe and the foundation

The wipe and the shared foundation are closed. The legacy `/next` packs ([#267](https://github.com/luismlorenzana/uma-platform/issues/267)),
the old picture folders ([#268](https://github.com/luismlorenzana/uma-platform/issues/268)) and the old branches
([#269](https://github.com/luismlorenzana/uma-platform/issues/269)) were removed on 28 December, and their checks passed.

What was kept is each game's RPG definition (`docs/rpg/`), now its battle spec; the shared libraries; the data,
art and server pipelines; Life's definition; the canon in uma-canon; and the story in uma-story. Each game's `harvest/`
is empty by launch.

### Parked

Sound ([#253](https://github.com/luismlorenzana/uma-platform/issues/253)) and push notifications ([#254](https://github.com/luismlorenzana/uma-platform/issues/254)), on the owner's word. They come back to the owner after launch. uma-rpg,
uma-racer and uma-puzzle stay dormant.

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
   [milestone's stop](#milestones-where-every-session-stops) on the owner's standing yes; launch is the last of them.
   Between stops, only a [fix deploy](#where-unplanned-work-goes) goes out, for something broken on a live site. Each
   deploy is tagged `live-<day>-<run>`, which a rollback puts back.
4. **Private stays private.** uma-platform, uma-farm, uma-quest, uma-cyberpunk, uma-art-authoring are public
   on GitHub: no canon or story text, names, places, plot, art or captures in their commits, issues or pull requests.
   Cite the canon and the story by path, and use only the words a public spec already uses. Owner-private art is off
   limits to every agent, always.
5. **The lines hold everywhere:** every woman an adult, nothing explicit, her own yes.
6. **Shared limits.** GitHub's API allows 5,000 requests an hour for everyone together. Check locally first, watch one run at a time (`gh run watch --interval 60`), and never loop
   over `gh`.
7. **Read only the seven Uma folders, and never commit history** ("Where a session may read" in every CLAUDE.md). The
   read guard in each folder's `.claude/` enforces both, and its refusal is final (`tools/claude-guard/`).
8. **Stop every server you start.** Run the tests for what you changed, and the full suite before a pull request.
9. **Write it in the doc it changes.** The owner prefers a decision with a reason over a question. A choice a packet
   makes goes into the spec page it changes, with its reason, in the same pull request. No packet waits on the
   owner: only a deletion, a take-down or making something public goes to them, as one line in chat.
10. **New work is a new issue** in the repo it lands in, with a slice (or the integration or launch track), a track, a game
    and a size, in a GitHub milestone (the current one, labelled `unplanned`, unless it belongs to a later slice), and
    linked from this page ([where unplanned work goes](#where-unplanned-work-goes)).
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

On 26 December the waves gave way to the three slices. The packets that mixed the bond half with the battle half or
the story were split along the halves, each game's openings got a packet of their own, and each book got one packet
per party. The owner's-calls table went too, and on 27 December the `owner` label followed it: sessions decide, and each
decision goes into the canon or the spec page it changes.
