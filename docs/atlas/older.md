<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->

# Older editions · what to carry over

> Each game replaced an older one, whose code is still in its repo. The new editions left out most of what made those feel
> like games. This list comes from reading the code. Nothing here was run, so play a feature before building on it.

## The short answer

- **Quest loses the most:** animated fights, a deep battle engine, dungeons and towns to walk, classes, a smith.
- **The Farm loses its farm:** fields, animals, cooking, festivals, and rooms to walk into.
- **Cyberpunk keeps its battle screen,** and leaves behind the drawn ship, the ship-battle sequences and the cabins.
- **None of them has sound.**

## Uma Farm · the Valley

|  | Worth having | What the player gets | Who could use it | Where the code is |
|---|---|---|---|---|
| 1 | **HD-2D farm and walk-in rooms** | Pan a 3D farm, then walk into furnished rooms where Heroines and animals stand. | The engine and the Farm RPG | `apps/web/src/world/farm-region-stage.ts`, `apps/web/src/world/RoomDepth.tsx`, `apps/web/src/world/room-kit.ts`, `apps/web/src/world/FarmWorld.tsx`. Test: `world/room-kit.test.ts` |
| 2 | **Tile farming** | Clear, till, plant, water and harvest plots, with seasons and crop grades. | Life | `apps/web/src/loop/FieldScreen.tsx`, `apps/web/src/world/PlotDepth.tsx`, `packages/domain/src/fields/fields.ts`. Test: `fields/fields.test.ts` |
| 3 | **The stove** | A 30 to 60 second cooking game that decides how good the meals are. | Life | `apps/web/src/loop/StovePlayer.tsx`, `packages/domain/src/kitchen/stove.ts`. Test: `kitchen/kitchen.test.ts` |
| 4 | **Five short plays** | Cast, Pick, Rhythm, Walk and Choose, for events and evenings. Unfinished: four activities fall back to Rhythm. | Life | `apps/web/src/loop/PlaySheet.tsx`, `packages/domain/src/romance/plays`. Test: `plays.test.ts` |
| 5 | **Gathering, mining, ranching** | Forage, fish, dig floors, raise animals and run workshops. | Life | `packages/domain/src/gathering/digs.ts`, `packages/domain/src/gathering/stations.ts`, `packages/domain/src/ranch/ranch.ts`. Test: `gathering/digs.test.ts` |
| 6 | **Festival contests** | A flower show, a fishing derby, an animal show and a harvest cup, with rivals and prizes. | Life | `apps/web/src/loop/FestivalSheet.tsx`, `packages/domain/src/festivals/contests.ts`. Test: `contests.test.ts` |
| 7 | **Forge, buildings and Farm Rank** | Tools that improve, buildings to raise, and goals that say what to do next. | The Farm RPG and Life | `apps/web/src/loop/ForgeSheet.tsx`, `apps/web/src/loop/WhatNext.tsx`, `packages/domain/src/farm/rank-rules.ts`. Test: `forge/forge.test.ts` |
| 8 | **Help in place** | A button on each screen that opens help for that screen. | Every track | `apps/web/src/guide/topics.ts`, `apps/web/src/guide/Guide.tsx`. No test found |

## Uma Quest · Concord

|  | Worth having | What the player gets | Who could use it | Where the code is |
|---|---|---|---|---|
| 1 | **The animated fight stage** | Travelers swing, cast, guard and fall on an HD-2D set, with speed, Auto and Skip. Unfinished: foes are drawn as shapes. | Quest's RPG | `apps/web/src/fight/stage.ts`, `apps/web/src/fight/FightScreen.tsx`, `apps/web/src/fight/keyActor.ts`, `apps/web/src/fight/playback.ts`. Test: `playback.test.ts` |
| 2 | **The deep battle engine** | Shields and Breaks, charged moves, Limit Breaks, summons, boss phases and waves. | Quest's RPG | `packages/domain/src/rpg/battle/engine.ts`, `packages/domain/src/rpg/battle/limit.ts`, `packages/domain/src/rpg/battle/auto.ts`. Test: `engine.test.ts` |
| 3 | **Dungeons you walk** | Five floors with chests, springs, bosses you can see, a danger meter and auto-explore. Unfinished: every dungeon uses the forest's foes. | Quest's RPG | `apps/web/src/dungeon/DungeonScreen.tsx`, `apps/web/src/dungeon/director.ts`, `packages/domain/src/dungeon/generate.ts`. Test: `dungeon/director.test.ts` |
| 4 | **Towns you walk** | An inn, a shop, a lodge, townsfolk and a gate, in six layouts. | Quest's RPG | `apps/web/src/town/TownScreen.tsx`, `packages/domain/src/town/towns.ts`. Test: `towns.test.ts` |
| 5 | **Classes and skills** | Level to 50, spend points on ranks and classes, equip up to seven skills. Unfinished: two late tiers. | Quest's RPG | `packages/domain/src/rpg/class-tree.ts`, `packages/domain/src/growth/build.ts`, `apps/web/src/party/TravelerSheet.tsx`. Test: `growth/build.test.ts` |
| 6 | **Shop, smith and drops** | Boss materials raise weapons; gold buys armor and items. Prices are untuned. | Quest's RPG | `apps/web/src/town/ShopPanel.tsx`, `packages/domain/src/economy/smith.ts`. Test: `smith.test.ts` |
| 7 | **The world disc** | Travel a ring map and recruit travelers where they wait. Unfinished: one band of places is open. | Quest's RPG | `apps/web/src/map/WorldMap.tsx`, `apps/web/src/map/RecruitPanel.tsx`. Test: `WorldMap.test.ts` |

## Uma Cyberpunk · the ranked campaign

|  | Worth having | What the player gets | Who could use it | Where the code is |
|---|---|---|---|---|
| 1 | **The tactics board and battle screen** | A board with height, animated fighters, a forecast card, cut-ins and damage by part. The live edition uses this screen. | Cyberpunk's RPG | `apps/web/src/battle/BattleView.tsx`, `apps/web/src/board/scene.ts`, `apps/web/src/board/combat-sprite-actor.ts`. Test: `combat-sprite-composition.test.ts` |
| 2 | **Rig-part rules** | Four parts that break, counters, Cover, Crossfire, hacking and terrain that spreads. The live edition uses only some of it. | Cyberpunk's RPG | `packages/battle/src/battle.ts`, `packages/battle/src/attack.ts`, `packages/battle/src/terrain.ts`, `packages/battle/src/support.ts`. Test: `rules.test.ts` |
| 3 | **Ship battles as a sequence** | An order, an officer answers, the action, the result, and you can skip it. The live edition shows one still. | Cyberpunk's RPG | `apps/web/src/campaign/ShipCommandScreen.tsx`, `apps/web/src/campaign/CommandCinematic.tsx`, `packages/domain/src/ship/command.ts`. Test: `cinematics.test.ts` |
| 4 | **The ship, drawn in section** | Rooms light up as you build and power them. The live edition has buttons. | Cyberpunk's RPG and Life | `apps/web/src/campaign/VesselVisuals.tsx`, `apps/web/src/campaign/StationHome.tsx`, `packages/domain/src/station.ts`. Test: `station.test.ts` |
| 5 | **Equipment and workshop** | Fit parts and see the numbers change, keep three loadouts, craft from salvage. | Cyberpunk's RPG | `apps/web/src/campaign/CharacterEquipment.tsx`, `apps/web/src/campaign/WorkshopPanel.tsx`, `packages/domain/src/crew/parts.ts`. Test: `crew/parts.test.ts` |
| 6 | **Cabins you decorate** | Six places for things, comfort, gifts and tastes. No screen opens it today. | Life | `apps/web/src/cabins/Cabin.tsx`, `packages/domain/src/cabins/cabins.ts`. Test: `cabins.test.ts` |
| 7 | **Help in a fight** | Each rule explained, mid-battle. The live edition has it. | Cyberpunk's RPG | `apps/web/src/battle/help.ts`, `apps/web/src/battle/BattleHelp.tsx`. Test: `help.test.tsx` |
| 8 | **The skirmish sandbox** | Pick a map and a squad, fight, replay. It was a developer tool. | Cyberpunk's RPG, for testing | `apps/web/src/sandbox/SandboxScreen.tsx`. Test: `squad.test.ts` |
