# The three games

> **Status: 21 December 2026.** What each game is, what is live and where its docs are. The current truth is each game's
> health page (the running commit) and the shared ledger, `docs/three-game-ledger.md`, kept identical in all three repos
> ([read it](https://github.com/luismlorenzana/uma-quest/blob/main/docs/three-game-ledger.md)).

## Side by side

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The game** | A life sim: run a city, court its women, fight at night | An RPG: lead parties of five through five kingdoms | A ship's life and tactical battles across five systems |
| **You are** | The Mayor by day, the Lamplighter by night | The Crownbearer | The Captain |
| **The bond half** | Home: a 120-day calendar, five passes a day, then the estate night | The Crownwheel: a six-day week with a rest day | The Captain's Calendar: seven days, Free, Duty and Night watches |
| **The battle half** | The Road and the Hollow: elemental turn battles, one to five a side | Districts, academies and castles: turn battles with shields, Breaks and Focus | Operations: ground tactics on a grid, and ship combat from the bridge |
| **Her romance bar** | Spark | Vow | Morale |
| **The hub and five homes** | Lanternwell, then Silverbank, Harbourlight, Amberdune, Whitepeak, Fernbrook | The Hub, then Aldenmark, Corvenna, Sunreach, the Northmarch, Sylvane | The Homestretch, then Arclight, Nacre, Cindervale, Far Meridian, Virelai |
| **Live edition** | Lanternwell, first release | Elarion: Mirrorgate and Aldenmark | The Campaign Edition, on the synced book |
| **Live build** | `2f07f8b` | `6158e96` | `a2809b7` |
| **New edition** ([below](#the-new-editions)) | The Hollow, to a boss with three masks | The Toll Road, to its third fight | Two missions and the bench |
| **Endings live, of the first ten** | 5 | 10 | 1 |
| **Endings live, of all 200** | 5 | 21 | 1 |
| **Repo** | [uma-farm](https://github.com/luismlorenzana/uma-farm), public | [uma-quest](https://github.com/luismlorenzana/uma-quest), private | [uma-cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk), public |
| **Play** | [uma-farm.web.app](https://uma-farm.web.app) | [uma-quest.web.app](https://uma-quest.web.app) | [uma-cyberpunk.web.app/campaign](https://uma-cyberpunk.web.app/campaign) |

All three are Home Screen apps for the owner's iPhone, in landscape, tested at 844 × 390 and 667 × 375.

## Uma Farm

**How it plays.** The title starts the Mayor's first morning at the Lantern House. **Home** runs five passes a day (two
Morning actions, one crew shift, three Afternoon actions), then an estate night with ten visits. **Calendar**,
**Heroines** and **Chapters** share one profile. Talks and meals fill Spark; a date's night fills it to the top. The
**Road** moves on chapter progress and never costs a day. The **Hollow** is where the heroines Bloom and fight.

| | |
|---|---|
| **Live content** | The ten-team first release: 50 Home routes, 950 dates, 800 married nights, 90 Act I chapters, 120 fights |
| **The older game** | The Valley (five towns, 250 Umas) keeps its own save and stays readable; its old save uploads are switched off |
| **Its saves** | A journal of commands on the device, replayed against the pinned book, with a cloud copy |
| **Packages it pins** | uma-art 2.31.0, uma-data 1.12.0, uma-kit 0.20.0, uma-server 0.2.0, uma-stage 0.10.0, uma-work 0.1.0 |
| **Rules reference** | [game-mechanics.md](https://github.com/luismlorenzana/uma-farm/blob/main/docs/game-mechanics.md) (its tables are generated from the code) |
| **Design** | [Lanternwell build plan](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/lanternwell-build.md), [systems](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/lanternwell-systems.md), [road cities](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/lanternwell-road-cities.md) |
| **Release and saves** | [Lanternwell release contract](https://github.com/luismlorenzana/uma-farm/blob/main/docs/technical/lanternwell-release-contract.md), [architecture](https://github.com/luismlorenzana/uma-farm/blob/main/docs/technical/architecture.md), [infrastructure](https://github.com/luismlorenzana/uma-farm/blob/main/docs/technical/infrastructure.md) |
| **Queue** | [handoff](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/README.md), [two-party release](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/tasks/lanternwell-two-party-release.md), [canon entry](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/tasks/farm-canon-entry.md) |

## Uma Quest

**How it plays.** The title opens the Crownbearer's own story in Mirrorgate. The Hub leads to **Calendar**,
**Heroines** and **Chapters**. A kingdom opens in pairs of sister districts, each with its own choices, stores and
companies; a shared mission joins them. In battle all five act once a round in any order, and a Break stops an enemy's
plan. Dates run on the Crownwheel, now or booked, and never move the battle half.

| | |
|---|---|
| **Live content** | Mirrorgate's opening and Aldenmark's first parties; the book has five kingdoms and 1,050 chapters accepted |
| **The older game** | Concord, the first travelers RPG (76 places, one band open), keeps its own save |
| **Its saves** | A canon profile on the device and in the cloud, pinned to the release it started on |
| **Packages it pins** | uma-art 2.28.0, uma-data 1.11.0, uma-kit 0.18.0, uma-server 0.2.0, uma-stage 0.3.0 (with 0.10.0 for the full-frame dialogue), uma-work 0.1.0 |
| **Rules reference** | [game.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game.md), [Elarion](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion.md) |
| **Systems** | [Kingdoms](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion-kingdom.md), [sister districts and dates](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion-sisters.md), [contacts, ranks and endings](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion-contacts.md) |
| **Release and saves** | [Releases](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion-release.md), [canon entry](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion-canon.md), [infrastructure](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/infrastructure.md) |
| **Queue** | [tasks](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/README.md), [Q100, the first two parties](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/Q100-elarion-first-two-parties.md), [Q99, the canon cutover](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/Q99-elarion-canon-cutover.md) |

## Uma Cyberpunk

**How it plays.** The title names the Captain and starts in the first party's home district. Each heroine has a Home
prologue and an errand; her party reunites, wins Act I and boards with its sister party. After that the ship opens:
**Calendar**, **Heroines**, **Chapters**, and **Operations** from the Bridge. The Captain's Calendar and Operations run
on separate clocks. Ground battles use rigs, Tech and Charge; sorties are fought from the ship's stations.

| | |
|---|---|
| **Live content** | The synced edition (UC43): 40 parties, 600 dates, 200 personal nights, 200 perks, five Prism chapters |
| **The older game** | The ranked four-act campaign keeps its own book, entry and save |
| **Its saves** | One canonical profile per Captain, pinned to its book, on the device and in the cloud |
| **Packages it pins** | uma-art 2.29.0, uma-data 1.12.0, uma-kit 0.19.0, uma-server 0.2.0, uma-stage 0.10.0, uma-work 0.1.0 |
| **Rules reference** | [The manual](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/game/README.md), [calendar, dates and Morale](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/edition-calendar-morale.md) |
| **Design** | [The Campaign Edition](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/campaign-edition.md), [its roadmap](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/edition-implementation-roadmap.md), with the live 40-party counts |
| **Release and saves** | [Release boundary](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/edition-release-boundary.md), [art publishing](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/campaign-art-publishing.md), [infrastructure](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/infrastructure.md) |
| **Queue** | [handoff](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/README.md), [canonical entry](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/tasks/canonical-campaign-entry.md) |

## The new editions

The [rebuild](program.md) (P260) is making a second edition of each game beside the live one: one engine, one design for
relationships, a separate RPG for each. It ships silent for now (P273). The code is merged but not in what players load: each RPG's
definition says how to open it in development until `/next` lands. The live editions get fixes only, and stay up until the owner switches a game over.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The fight in one line** | Hit her weakness and go again; pass the light down the chain until they're all Dazzled | Save up, break her shield, then spend it all in one big turn | Where you stand is the part you hit |
| **What you explore** | Ten regions of the Hollow, lantern raised or lowered, then the Court below | Roads, towns with proper and cheeky ways to ask, and castles you crack, storm and crown | Missions on a board, the bench where you build rigs, and the ship |
| **Its foes** ([one rule each](../canon/pages/antagonists.md#one-rule-each-uc70)) | Lost things you can talk down; ten covens in masks | Ten powers who flirt, and the flirt is a rule | Ten peoples with a habit each, machines and soldiers |
| **Playable so far** | Her opening; all five together; a Herald with three masks, with your bonds in the fight | The first fight; the Toll Road, its campfire and two more fights | The last lift; the bench; Shift change, for three |
| **In a pull request** | `/next`, from the title to the first fight ([241](https://github.com/luismlorenzana/uma-farm/pull/241)) | `/next` ([51](https://github.com/luismlorenzana/uma-quest/pull/51)); the town by the bridge ([54](https://github.com/luismlorenzana/uma-quest/pull/54)) | `/next` ([185](https://github.com/luismlorenzana/uma-cyberpunk/pull/185)); the dry lock, with all five ([189](https://github.com/luismlorenzana/uma-cyberpunk/pull/189)) |
| **Its rules** | [The Hollow's definition](https://github.com/luismlorenzana/uma-farm/blob/main/docs/rpg/definition.md) | [The road's definition](https://github.com/luismlorenzana/uma-quest/blob/main/docs/rpg/definition.md) | [The board's definition](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/rpg/definition.md) |

| Shared by all three | Where |
|---|---|
| **The engine**: scenes, saves, packs, the `/next` shell | [contracts](contracts.md) |
| **Relationships and the calendar**: four visits and one evening a day | [Uma Life's definition](../life/definition.md), [the canon's page](../canon/pages/duality.md#the-shape-of-a-day-uc72) |
| **A stand-in story for any Heroine**, marked on her page until hers lands (UC62) | `packages/stand-in-story` |
| **A stand-in picture for every slot** | `packages/stand-in-art` |
| **What the old games had, and what's worth keeping** | [The atlas](../atlas/README.md) |

## What the three share

| Shared | How |
|---|---|
| **The road with a heroine** | Met, Friend, Trusted, Dating, True Love, then her ending: the same five names and meanings (UC55, [her road](../canon/pages/bonds.md)) |
| **Two entries to her chapter** | **Chapters → Party → Heroine**, and her own page under **Heroines** (UC54) |
| **Two clocks** | Dates and nights spend the bond half's time; battles never do (UC32, UC33) |
| **Save rule** | A save keeps the story release it started on. A new release is taken up only at an idle point, and only when it declares that save's release as its predecessor |
| **Sign-in** | One account, checked by every API but the health page |
| **The app's shell and dialogue** | uma-kit and uma-stage, from this repo |
| **Where a request goes** | One game's rules or screens: that game's session. Anything the kit draws: "Both apps:", here ([change protocol](../change-protocol.md)) |

## The dormant games

uma-rpg, uma-racer and uma-puzzle have had no work since November and are not checked out on this machine. Their repos
stay. **uma-rpg's Google Cloud project still hosts every live app here**, so never delete or rename it.
