# The pillars, side by side

> **Status: 31 December 2026.** An independent audit of M4, [the pillars](roadmap.md#the-pillars-m4), across the three games,
> by a session with no stake in the work. It reads each game's live build: the Farm at
> [`64f6393`](https://github.com/luismlorenzana/uma-farm/tree/64f6393569e3c7effb51e5b40abf9f135511b692) (`live-2026-12-31-10`),
> Quest at [`834c4ec`](https://github.com/luismlorenzana/uma-quest/tree/834c4ec883adf6eb43ce8fee76b65dc5d45dce67) and Cyberpunk at
> [`2ba2296`](https://github.com/luismlorenzana/uma-cyberpunk/tree/2ba2296ecd37e40affebbf6726acf938167763bc) (`live-2026-12-31-9`).
> Each game's own review is its `docs/pillars.md`. This page sets the four pillars next to each other, and every gap it finds is a
> packet at the front of M5 ([the gaps](#the-gaps-and-their-packets)). The coordinating session places them in the roadmap.

## The short answer

- **All three games stand on the canon's four pillars,** each in its own flesh, on the same shared base: Life for bonds,
  uma-life's stores engine for upkeep and gathering, uma-engine's battle contract and uma-kit's shell and record.
- **114 cells, counted once each: 82 aligned, 18 different by design, 14 gaps.** The 14 gaps make 8 packets: one for
  uma-platform, two for the Farm, two for Quest and three for Cyberpunk.
- **Upkeep and gathering are built in all three,** on the owner's direction: the Farm's power, lamp fuel and budget, Quest's
  rations and materials, Cyberpunk's credits, parts and galley. Each settles on game days, never in real time, and nothing ends
  the game.
- **The gaps, in one line each:**
  - **The shared engine** has no "take what's there" and no "settle at a game's own beat," so all three games built their own copy around it.
  - **The record's deed side** lights after any three wins in the Farm and Cyberpunk, where the canon lights it from freeing the
    cities or systems and the acts.
  - **Quest has nothing to play again** once its roads are walked, though its battle spec promises free roads and the other two
    games repeat a night or a patrol.
  - **Some stores have no bond use in play:** Quest's materials and every Cyberpunk store. The shared rules give each one a bond use as well as a fight use.
  - **The Farm shows no days left** before power or fuel runs out, and some two-front fights read its readiness without showing it.
  - **Cyberpunk's galley drains** before anyone's aboard and before any port is open. Its credits have nothing to buy once six
    things are bought, and the final act's sorties show no ledger.
  - **Two year simulations count less than play spends:** Quest's leaves out a crowned castle's defence, and Cyberpunk's docks
    at ports that aren't open yet.

## How it was read

- **The canon gives the direction** (uma-canon `pages/index.md`, "Four pillars", and each game's `games/<game>/index.md`), and each
  game's `docs/` drives its mechanics. [The place you run](place.md) is the shared bar for upkeep and gathering: its ten rules and
  what the shared packages give.
- **Every claim was read in the code at the live commit:** the rules (`packages/rules`) and the app (`apps/web/src`), and in
  uma-platform `packages/life`, `packages/engine` and `packages/kit`. Paths below are from each game's repo root. Nothing was run:
  the three spec-trace audits run each game's tests, and no commit history was read.
- **A verdict for every cell:**
  - **Aligned:** it meets its spec, the canon's direction and the shared bar.
  - **Different by design:** the games differ, and a doc says so (cited).
  - **Gap:** a real shortfall against a spec, the canon's direction or the shared bar, not merely a difference. Each has a packet.
- **Counted once.** Row 8, parity, points back to a gap already in rows 3 to 6 and doesn't count it again.
- **Mechanics only.** No names, places or story: the games' words for things appear only where they're mechanics.

## The table

One line per row and game; each row's section has the cells in full.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **1. The four pillars** | The city's bonds, the mayor's office, elemental night fights, a city's op on two fronts and the festival contests. 4 aligned | The hub, towns and academies, the seat and its crowned castles, shield-and-Break battles, the siege. 4 aligned | Crew life on the calendar, the ship, grid tactics in rigs, ship combat from four stations. 4 aligned |
| **2. Shared systems** | Life whole, the stores engine, the battle contract, the shell and record. 5 aligned, 1 by design, 1 gap (2b) | The same. 5 aligned, 1 by design, 1 gap (2b) | The same, with its own logbook for married life. 5 aligned, 1 by design, 1 gap (2b) |
| **3. Upkeep** | Power, lamp fuel and the budget on a daily dial. 5 aligned, 1 gap (3e) | Rations eaten at rests, materials for mending and the walls. 4 aligned, 1 by design, 1 gap (3f) | Credits, parts and the galley at the day's end. 2 aligned, 4 gaps (3b, 3c, 3e, 3f) |
| **4. Gathering** | Gardens, the women's shops, a week-ahead market, trade runs, shifts, what the night gives back. 5 aligned, 1 by design | Fields, mines, stewards and caravans, the courts, the forge. 5 aligned, 1 gap (4f) | Survey, extractors, cutters and hauls, posts. 5 aligned, 1 gap (4f) |
| **5. Progression** | One lantern rank, petals and keepsakes, no gear. 3 aligned, 2 by design | One Crown's level, the armoury, charms, skills. 3 aligned, 2 by design | Crew level, job ranks, rigs and Marks. 3 aligned, 2 by design |
| **6. Endgame** | Nightly fights, the deep, yearly contests, life after; deed side off canon. 2 aligned, 1 gap (6c) | Life after and the true ending; nothing to fight again. 2 aligned, 1 gap (6a) | Daily patrols, contracts, life after; deed side off canon. 2 aligned, 1 gap (6c) |
| **7. Depth and breadth** | 35 M4 packets, 10 spec pages, 7 night regions, 6 routes. 2 aligned, 1 by design | 18 M4 packets, 10 spec pages, 40 roads and 50 castles, 6 screens. 2 aligned, 1 by design | 30 M4 packets, 8 spec pages, 65 boards and 23 sorties, 8 screens. 2 aligned, 1 by design |
| **8. Parity** | A readable market and a home after the wedding; no days left (3e). 4 aligned | Supper for two, days left; no market, no standing order, nothing to fight again (6a). 1 aligned, 3 by design | A shared cabin and rations to set; no galley meal (4f), no early source (3b). 3 aligned, 1 by design |

## 1. The four pillars

The canon (`pages/index.md`, "Four pillars"): every game stands on the same four, each in its own flesh. Each game's names come
from its `docs/pillars.md`, which rates all four deep, built and its own.

| Pillar | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **Bonds** | City days, dates and their nights, festivals and marriage, on the Farm's own Spark pace; her project, her room, the shift and the garden menu. `docs/life.md`. **Aligned** | The hub, the towns and the five capitals' academies on a six-day week, on Quest's own Vow pace; supper for two and the tourney. `docs/life.md`, `docs/world.md`. **Aligned** | Crew life on the Captain's Calendar: watches, posts, ports, Open Channel and the Free Days, on Cyberpunk's own Morale. `docs/life.md`. **Aligned** |
| **The place you run** | The mayor's desk, the council, the city's projects and the house, on power, lamp fuel and the budget. `docs/city.md`. **Aligned** | The seat's table, castles crowned and given a Law, the courts, on rations and materials. `docs/realm.md`, `docs/upkeep.md`. **Aligned** | The ship: rooms, the watch bill's posts, residents, ports and cutters, on credits, parts and the galley. `docs/ship.md`. **Aligned** |
| **The fight** | Elemental turn battles on the night side: weakness, Dazzle and passing the light. `docs/rpg/definition.md`, `docs/night.md`. **Aligned** | Party battles with shields, Breaks and Focus, one hook per power. `docs/rpg/definition.md`, `docs/road.md`. **Aligned** | Ground tactics on a grid, in rigs: facing, parts, Charge, Tech and Orders. `docs/rpg/definition.md`, `docs/operations.md`. **Aligned** |
| **The bigger mode** | A city's op on two fronts, three teams on the second, and the festival contests. `docs/op.md`, `docs/contests.md`. **Aligned** | The siege: five posts held for six rounds, and a crowned castle's defence at its own posts. `docs/siege.md`. **Aligned** | Ship combat: sorties with four stations and the Captain's orders, and a patrol a day. `docs/bridge.md`. **Aligned** |

## 2. Shared systems

What each pillar takes from uma-life, uma-engine and uma-kit, and what each game built itself. Pins at the live build: the Farm on
uma-life 5.11.0 and uma-engine 3.3.8; Quest and Cyberpunk on 5.10.0 and 3.3.7; all three on uma-kit 2.0.0 and uma-stage 1.1.0.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **2a. Bonds on Life** | `lifeWith`, `tuneLife` (`world/spark.ts`), `placeLife`, `life/home`, `life/stayed`, `life/workplace` with a rest day and `life/open` (`apps/web/src/days/projects.ts`). **Aligned** | `lifeWith`, `tuneLife` (`apps/web/src/world/vow.ts`), `placeLife` and `life/open` for the capitals (`apps/web/src/world/capitals.ts`). **Aligned** | `lifeWith` with the deck as its place, `tuneLife` (`morale.ts`), `life/keep-day` for each Free Day (`apps/web/src/ship/Deck.tsx`); married life in its own logbook module (`homeLife.ts`), as `docs/ending.md` sets out. **Aligned** |
| **2b. Upkeep on the stores engine** | `stores(UPKEEP)` with `stores/order`, `stores/gather`, `stores/send` and `ready` (`apps/web/src/days/upkeep.ts`, `packages/rules/world/upkeep.ts`). Never `stores/spend` or `stores/add`: its own `farm/stores` event pays and brings, clamped at nothing. **Gap:** the engine has no way to take what's there and count it short | `stores(QUEST_STORES)` under its own `kingdom` module (`packages/rules/battle/kingdom.ts`). Its own `kingdom/use` and `kingdom/bring` replace spend and add. It settles at the road's rests itself, so the engine's standing order is empty. **Gap:** the engine settles only at Life's day's end, where [the place you run](place.md#what-the-shared-packages-give) promises "or a game's own beat" | `{...stores(STORES)}` with its own `economy/*` commands, `put` and wear (`apps/web/src/ship/economy.ts`). Never `stores/spend` or `stores/add`. **Gap:** the same missing take, a third copy |
| **2c. The ledger before a big fight** | Its own `readiness` (`packages/rules/world/upkeep.ts`), the same shape as uma-life's `ledger`. **Aligned** | uma-life's `ledger`, through `wallsLedger` (`kingdom.ts`). **Aligned** | uma-life's `ledger`, through `ledgerOf`, with a row for wear (`economy.ts`). **Aligned** |
| **2d. The fight on the battle contract** | `BattleReport` with `moments` (`packages/rules/battle/battle.ts`); orders built from `world.bond` by hand rather than `battleOrder` (`apps/web/src/battle/StoryBattle.tsx`). **Aligned** | `battleOrder` for bonds and lit perks, on the walls too (`packages/rules/battle/rpg.ts`). **Aligned** | uma-engine's `Battle`, `battleOrder` and `BattleReport` (`packages/rules/battle/contract.ts`, `apps/web/src/battle/save.ts`). **Aligned** |
| **2e. The bigger mode** | Its own: `op.ts`, `packages/rules/contest`. **Different by design** (canon `pages/combat.md`, "Keep them apart") | Its own: `packages/rules/battle/siege.ts`. **Different by design** (the same) | Its own: `packages/rules/battle/bridge.ts`. **Different by design** (the same) |
| **2f. The shell and the record** | uma-kit's `GameShell`, `apps/web/src/sides.ts` and `uma-kit/checks` in `apps/web/scripts`. **Aligned** | The same. **Aligned** | The same. **Aligned** |
| **2g. Package pins** | uma-life 5.11.0. **Aligned** | uma-life 5.10.0: 5.11.0 adds only a workplace with a rest day, which Quest doesn't use. **Aligned** | uma-life 5.10.0: the ship keeps watches and takes no rest day (`packages/life/README.md`). **Aligned** |

## 3. Upkeep

The owner's direction: Quest's rations and materials, the Farm's energy and fuel, Cyberpunk's ship maintenance.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **3a. What's kept up** | Power 20 (most 40), lamp fuel 12 (24), the budget 30 (90). `packages/rules/world/upkeep.ts` (`UPKEEP`). **Aligned** | Rations 6 (most 40), materials 4 (40); the road's gold stays the road's. `packages/rules/battle/kingdom.ts`, `upkeep.ts`. **Aligned** | Credits 60 (most 300), parts 8 (40), the galley 14 (28). `apps/web/src/ship/economy.ts`. **Aligned** |
| **3b. How often** | At Life's day's end, on the budget's dial: steady −1 power, −1 fuel, +2 budget; save −2, −2, +5; stock up +2, +2, −4. **Aligned** | At the road's own beats: each rest eats a ration (a campfire once a road, the dungeon's kettle and the inn as often as you rest), and the walls take 4 rations and 4 materials when a siege or a defence begins. **Different by design** (`docs/upkeep.md`, "Settled while building it": the road keeps its own time) | At the day's end, every day from the first: full rations −2 galley, half −1 (`economy.ts`, which hears every `life/day`). **Gap:** the galley drains before anyone's aboard, and no port is open until a capital is freed (`apps/web/src/ship/ship.ts`, `destinationOf`) |
| **3c. Sources and sinks** | In: gardens and shops 2 a day each (to 6), a market lot of 4 at 1 to 3 a unit, a trade run 4 power and 2 budget every 4 days, a shift 6, a lost thing given back 1 fuel. Out: the dial, ribbons (8, 16 or 24 a public work, 12 her project), the gardens once (12), the farms' asks (6). Her project's ribbon keeps the budget spent all game. **Aligned** | In: a road's chest (2 rations, 1 material), a hard fight's or a boss's first win (1 or 2 materials), the shop (4 and 6 gold), a court's help, gathering. Out: rests, supper (1 ration), mending (3 materials), the walls (4 and 4), the forge (2 materials and one more a grade, 99 raises to the top), a court's claim (4). **Aligned** | In: a won fight 4, 8 or 16 credits and 1 to 3 parts, a sortie 4 and 1, salvage, cutters, extractors, posts, the port. Out: wear (2 parts a sortie, 3 a big board), the galley, three rooms (40 each), plating, armour and a condenser (60 to 80 credits and 8 to 10 parts, once each), an extractor (6 parts). **Gap:** once those six are bought (day 42 to 68 in its own pace), credits buy only port goods the extractors already bring, and sit at the strongbox's 300 ([the place you run](place.md#what-goes-wrong): "output that doesn't matter") |
| **3d. When it runs out** | A step at a time, counted by the engine: short of power, the lowest-standing quarter goes dark (its afternoon visits close), one more every two days, two at most, and mended lamps don't light; short of fuel, a lamp gives half its Light and there's no camp; short of budget, no supper packed and no city's cheer at a contest. Never a bond, never the end. **Aligned** | Hungry after a rest with nothing to eat: a tenth of everyone's health down at each fight's start, two tenths after two rests; each store short at the walls makes every post hold 2 less, never below 1; worn gear (from 6 fights) hits 5% softer and takes 5% more. Never a bond, never the end. **Aligned** | Short of galley, half rations: a Power less in each sortie's first round, one step; wear the parts can't mend takes 4 off the hull a point, up to four points, never below 20. Never a bond, never the end. **Aligned** |
| **3e. Where the player sees it** | The desk (`apps/web/src/days/Town.tsx`, `Upkeep`): meters, yesterday's change, "short N days" after the fact, the dark quarters, the dial, the market's week. **Gap:** no days left before power or fuel runs short ([rule 5](place.md#the-rules-for-all-three-games)), and the readiness shows only beside a city's op (`apps/web/src/road/Road.tsx`), though every two-front fight reads it (`StoryBattle.tsx`): a silent effect, against rule 9 | The road's line: days of rations left, materials, hungry, worn (`apps/web/src/road/Road.tsx`); supper for two; the walls' ledger at the gate and on the defence's paper (`Upkeep.tsx`); the table's stores (`apps/web/src/world/Realm.tsx`). **Aligned** | The deck's line: credits, parts, "galley N days", wear (`Deck.tsx`); the ledger before each keel ship and the crossing (`apps/web/src/battle/Sortie.tsx`). **Gap:** the last of the later acts' sorties, flown as a picket (`packages/rules/battle/missions/picket.ts`), read the stores but show no ledger, against rule 9 |
| **3f. Its tests** | `packages/rules/world/upkeep.test.ts`: a year with the dial turned weekly is never short, a year never touching it runs short of fuel and power a step at a time, a played year is never short; `apps/web/src/days/upkeep.test.ts`. **Aligned** | `kingdom.test.ts` (a forty-road model), `gathering.test.ts` (`simulateYear`), `defence.test.ts`. **Gap:** `stores-sim.ts` charges the walls once a road and never a crowned castle's defence, another 4 rations and 4 materials each, up to forty | `economy.test.ts`, `gathering.test.ts`, `posts.test.ts` on `pace.ts`. **Gap:** the pace stocks the galley at port twice a week from day 1, where play opens the first port only with a freed capital |

## 4. Gathering

The owner's direction: Quest's traditional farming and mining, the Farm's modern take, Cyberpunk's planetary farming.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **4a. What's gathered, and how** | Rooftop gardens (set up once), the women's shops (open with her first project), a market read a week ahead, a trade run by train, an evening's shift with her, a lost thing given back. `UPKEEP.sources`, `runs`, `GATHER`. **Aligned** | The seat's fields, a mine under each kingdom's crowned castles, stewards, caravans, the courts' help. `kingdom.ts`, `courts.ts`. **Aligned** | Survey a freed world, set one extractor on salvage, crops or trade, send a cutter for the haul or for salvage. `economy.ts`. **Aligned** |
| **4b. The yield over time** | Gardens and shops 2 a day to 6 each; a trade run every 4 days; the market any day. Over a played year the stores are never short and seldom full. **Aligned** | Fields 2 rations a day to 12, one more a day per better seed (two at most), nothing in the fourth season; a mine 1 material a day, holding as many as its depth (one a crowned castle, held at 2 and 5 until there are stewards); a caravan 2 and 2 after 6 days. **Aligned** | A hotspot 1 a day to 5, a rich one 2 to 10; a haul back in 2 days or the next big board; salvage 4 parts and 6 credits in 3 days or the next fight; posts 1 a day. **Aligned** |
| **4c. One action gathers it** | Gather at the desk. **Aligned** | Gather at the seat's table. **Aligned** | "Bring them home" in the launch bay. **Aligned** |
| **4d. Who runs it** | The keepers of their own projects, each resting one day a week (`life/workplace` with `rests`); a trade run sends a train, nobody aboard. **Different by design** (`docs/city.md`, "She works her own project"; the canon's Farm never trades a favour of office) | A steward from the castle's own five, home to rest 6 days after her third caravan; she has a word at her castle's inn. **Aligned** | The crew and residents posted on the watch bill, three days and a rest; one of the crew on each cutter. **Aligned** |
| **4e. How it feeds upkeep** | Gardens and shops fill the budget, trade runs power and budget, the market power and fuel, the night fuel. **Aligned** | Fields give rations, mines and caravans materials; the forge spends the rest. **Aligned** | Crops feed the galley (a rich world feeds full rations), salvage brings parts, trade credits. **Aligned** |
| **4f. A bond use and a fight use for each store** ([rule 1](place.md#the-rules-for-all-three-games)) | Each store has a day side and a night side (`docs/city.md`, "Upkeep"): power, a quarter's visits and the lamps; fuel, the camp's moment and a lamp's Light; the budget, the contest's cheer and the café's supper. The garden menu turns a meal with her into a supper more that night. **Aligned** | Rations: supper for two (a Focus each, and a moment Life keeps), the rests and the walls. **Gap:** materials only mend, forge and hold the walls; the bond use its page gives (a steward's castle, and her word) costs nothing and plays whatever is in store | Fight uses only in play: the galley's first-round Power, parts for the hull and fits, credits for fits. **Gap:** the galley's meal aboard (`docs/ship.md`, "The ship's stores") isn't wired: Life's meal and supper never read it, and parts have no bond use at all |

## 5. Progression

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **5a. Levels** | One lantern rank for everybody, 1 to 50 (20 + 4 a rank), from fights, bosses and lost things. `packages/rules/battle/numbers.ts`. **Different by design** (`docs/rpg/definition.md`) | One Crown's level for everybody, 1 to 50 (18 a level), with catch-up by the road's rank; skill points to each who fought. `packages/rules/battle/growth.ts`. **Different by design** (`docs/rpg/definition.md`) | Crew level 1 to 20, job ranks 1 to 5 at 3, 7, 12 and 18 missions, partner rank 0 to 3. `growth.ts`. **Different by design** (`docs/rpg/definition.md`) |
| **5b. Gear** | None: petals, panes held (3 to 6), keepsakes (12) and a farm good at camp. **Different by design** (`docs/rpg/definition.md`, HR26: no weapons, no gear ladder) | The armoury, eleven kinds to grade 10; six charms, two worn; the forge in gold or materials. `smith.ts`. **Different by design** (the same spec) | Rigs of 21 part kinds at four Marks set by the act; the Workshop's +1. `rig.ts`, `difficulty.ts`. **Different by design** (the same spec) |
| **5c. Unlocks** | The first region after a team's party chat, a city's line after its Act I, its mirror from the trip, the deep once every mirror is clear; the council, the farms' asks and the shops on the city's own pace. **Aligned** | A five's road after its party chat, a capital when one of its fives sets out, a castle's home with its crowning. **Aligned** | Rooms with each freed capital, the lower deck with the first, three rooms fitted as pairs arrive, posts as rooms open. **Aligned** |
| **5d. Chapter requirements** | From the pack's `after`, scene by scene; never a date, a rank or a store. **Aligned** | The same (`apps/web/src/chapters/routes.ts`). **Aligned** | The same, after the reunion (`chapters.ts`). **Aligned** |
| **5e. Difficulty** | Three: gentler, as written, harder; changed at any lamp. **Aligned** | Three tellings, from kindly to the hardest's second trick; a hint after two losses. **Aligned** | Three: Story, Standard, Hard, chosen at any briefing; none adds a foe's health. **Aligned** |

## 6. Endgame

The canon: a soft ending in each game, then the true ending once all six sides of the record are lit (`pages/soul.md`), and
married life goes on (`pages/bonds.md`).

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **6a. Something to play again** | The first region's square every night, a different coven each time; the deep stays open, its holder turning through the ten covens (`packages/rules/battle/regions.ts`); a contest at every festival, each year's clubs a step stronger (`packages/rules/contest`). **Aligned** | **Gap:** a five walks its road once (`rpg/set-out` returns the walked one, `packages/rules/battle/rpg.ts`), a fight pays once, and after the fortieth road nothing repeats; the battle spec promises free roads and dungeons any five can walk (`docs/rpg/definition.md`, "Five in a party"), and `docs/road.md` lists "more than one road a five" as not built | A patrol a day from the deck, six ways in turn (`missions/picket.ts`); three contracts, each with a new twist every time (`missions/contracts.ts`). **Aligned** |
| **6b. Life after the ending** | Life's `after/<n>` pieces once her ending's played (uma-life `src/react/Visit.tsx`), married life in the house. **Aligned** | The same pieces; the canon gives Quest no move-in. **Aligned** | The same pieces, and shared quarters (`docs/ending.md`). **Aligned** |
| **6c. The true ending: the record's two sides** | Heart: the closest bond, a fifth a tier. Deed: any three different wins (`apps/web/src/sides.ts`, `docs/story.md`, "in the first release"). **Gap:** the canon lights this deed from the night's battles and the city's quests: the covens freed and the acts | Heart: the same. Deed: three wins, a dungeon cleared and a castle crowned, a third each (`deedOf`, `packages/rules/battle/story.ts`), the canon's own list. **Aligned** | Heart: the same. Deed: any three different wins (`sides.ts`, "in the first release"). **Gap:** the canon lights this deed from Operations: the systems freed and the acts |

## 7. Depth and breadth

M4 packets are counted by the first pillar each names, from the closed `M4 · The pillars` milestones (each review round and
design export is under "other"). Content is counted in the code.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **7a. M4 packets** | 35: the fight 7, the bigger mode 5, bonds 4, the place you run 10, other 9 (six review rounds, the design export, a playthrough and a fix). **Aligned:** every pillar has its own | 18: the fight 3, the bigger mode 3, bonds 2, the place you run 6, other 4 (three review rounds and the design export). **Aligned** | 30: the fight 6, the bigger mode 6, bonds 4, the place you run 9, other 5 (review rounds 2 to 4, the design export and a fix). **Aligned** |
| **7b. Systems and content** | 10 spec pages in `docs/`. 7 night regions of 3 streets and a heart; 10 city places and 20 of Life's spots; 5 cities on the road. 16 foe kinds, 10 covens at 3 ranks. 12 keepsakes, 40 panes, 15 farm goods. Camp goods (5) and melting, no cooking. 5 parts, 10 elements, 15 public works and one project a woman. **Different by design** (canon `pages/index.md`: each game's flesh is its own) | 10 spec pages in `docs/`. 5 kingdoms, 50 castles, 40 roads (a town, a three-floor dungeon and a castle each), 5 capitals. 10 powers, 90 named foes, about 139 fixed encounters. 110 armoury grades, 6 charms, 3 foods. One forge recipe. 5 Ways and 5 sashes, 40 skills, 6 kinds of Law. **Different by design** (the same) | 8 spec pages in `docs/`. 5 systems, 65 ground boards, 23 sorties and endless patrols, 13 ship rooms. 90 named foes, 10 Queens. 21 rig parts at 4 Marks, 3 fits, no items. No crafting. 5 jobs, 25 skills, 4 stations, 6 Orders, 20 habits. **Different by design** (the same) |
| **7c. Screens** | 6 routes, 9 door pages and the desk's panels, held by `check-feel` and `check-play`. **Aligned** | 6 screens and 14 road panels; the screen check walks 56 at every size. **Aligned** | 8 screens, held by its checks. **Aligned** |

## 8. Parity

What one or two games have that the others' specs call for, or a player would plainly expect. The parity gaps are already
counted above (3b, 3e, 4f, 6a, 6c), and are only pointed to here.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **8a. A market you read** | Prices for the week ahead on the desk (`Town.tsx`, `Market`). **Aligned** | A town shop at fixed prices. **Different by design** ([the place you run](place.md#each-games-loop) gives the readable market to the Farm) | A port market at fixed prices. **Different by design** (the same) |
| **8b. A home after the wedding** | Her room in the house. **Aligned** | None. **Different by design** (canon `pages/bonds.md`: Quest's ending is her wedding, then her town defended) | One shared cabin. **Aligned** |
| **8c. Standing orders the player sets** | Three dials. **Aligned** | None: the road eats at its rests. **Different by design** (`docs/upkeep.md`) | Full or half rations. **Aligned** |
| **8d. The women working rest in turn** | A rest day each. **Aligned** | A steward rests after three caravans. **Aligned** | Three days on the watch bill and a rest. **Aligned** |
| **Counted above** | No days left before a store runs short, where Quest and Cyberpunk show them (3e). Deed side off canon (6c) | Nothing to fight again, where the Farm has its nights and Cyberpunk its patrols (6a) | No galley meal, where the Farm has its garden menu and Quest its supper for two (4f). No source for the galley before the first port, where the other two have one from the first day (3b). Deed side off canon (6c) |

## The shared rules, game by game

The ten rules of [the place you run](place.md#the-rules-for-all-three-games), as the evidence behind rows 3 and 4. Not counted
again.

| Rule | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **1. A bond use and a fight use** | Met (4f) | Rations met; materials not (4f) | Not met in play (4f) |
| **2. Two or three stores** | Three | Two | Three |
| **3. A natural beat, on standing orders** | The day's end, on the dial | The road's rests, by design | The day's end, but from the first day (3b) |
| **4. Never the calendar's time** | Met; the shift is an evening with her, by design | Met | Met; a cutter's crew is away 2 to 3 days, by design |
| **5. Weakens a step at a time, days left shown** | Steps met; no days left (3e) | Met | Met |
| **6. Game days, never real time** | Met | Met | Met |
| **7. Dispatches never fail, one action gathers** | Met; a train, nobody sent, by design | Met | Met |
| **8. The women run the place** | Her own project, by design | Stewards in rotation | Posts in rotation |
| **9. The ledger before the big fights** | Only beside a city's op (3e) | Siege and defence | Not before the final act's sorties (3e) |
| **10. No tapping, no threat that grows with wealth, short crafting** | Met | Met | Met |

## The gaps and their packets

Every gap above is in one packet, in the repo that owns it, labelled `audit:m4` in `M5 · The pillars, whole` (named `M5 · The story` until 31 December).

| Packet | The gap | Cells |
|---|---|---|
| [uma-platform #509](https://github.com/luismlorenzana/uma-platform/issues/509) | uma-life's stores take what's there and settle at a game's own beat, so the three games drop their own copies | 2b ×3 |
| [Farm #447](https://github.com/luismlorenzana/uma-farm/issues/447) | The Farm's deed side lights from the covens freed and the acts | Farm 6c |
| [Farm #448](https://github.com/luismlorenzana/uma-farm/issues/448) | The city's stores, shown before they matter: days left on the desk, and the readiness before every two-front fight that reads it | Farm 3e |
| [Quest #212](https://github.com/luismlorenzana/uma-quest/issues/212) | Free roads: a walked road again, with any five who've joined | Quest 6a |
| [Quest #213](https://github.com/luismlorenzana/uma-quest/issues/213) | Materials get their bond use, and the year's simulation counts every defence | Quest 4f, 3f |
| [Cyberpunk #384](https://github.com/luismlorenzana/uma-cyberpunk/issues/384) | Cyberpunk's deed side lights from the systems freed and the acts | Cyberpunk 6c |
| [Cyberpunk #385](https://github.com/luismlorenzana/uma-cyberpunk/issues/385) | The galley's meal and the Workshop's hand: the ship's stores reach bonds | Cyberpunk 4f |
| [Cyberpunk #386](https://github.com/luismlorenzana/uma-cyberpunk/issues/386) | The ship's stores over a whole campaign: the galley from the first boarding, a use for credits after the list, the ledger before every sortie, a pace that docks only where it can | Cyberpunk 3b, 3c, 3e, 3f |

## Seen in passing

Spec rules with no code found while reading, inside one game. They're the spec traces' to judge and file, so they carry no
verdict here.

| Game | What |
|---|---|
| **Uma Farm** | A keepsake that comes from her (the battle spec's HR26): `rpg/keepsake` is sent only by a test. `docs/world.md` and `docs/night.md` disagree on when a city's line opens; the code follows the night's page. The trade run's open line is checked only by its screen. `docs/city.md`'s pace tables print their exact lows; the tests hold only bounds |
| **Uma Quest** | One caravan a kingdom at a time isn't held by the rules, only by the screen. The market's Law doesn't discount rations or materials. The menu's map has no stores panel, and the seat's table opens only from the hub's hall. The spec's cooking at an inn or a camp isn't built. Hunger applies only to road fights, not chapter fights |
| **Uma Cyberpunk** | Crew level's landing and shelf gains are read nowhere, and contracts count toward crew level against the spec's "story missions, one each". Survey checks a freed world only on screen, against five fixed ids. `docs/ship.md` says the ship joins Life through `placeLife`, which isn't called. A cutter's run is chosen for the player, where the page makes it the player's choice. A broken Core costing a little money isn't built |
