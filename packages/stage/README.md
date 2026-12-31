# @luismlorenzana/uma-stage

The Uma games' HD-2D stage: a three.js world built from 2D kits, pixel sprites
from master data, lights, fog and post effects, on uma-kit's turned landscape stage or a portrait one. Private; personal use only.

## The entry points

| Import | What | Needs |
|---|---|---|
| `@luismlorenzana/uma-stage` | Everything: the stage, the world builder, the sprite player, and the formats | three.js, React, uma-kit, uma-data (peers) |
| `@luismlorenzana/uma-stage/formats` | Only the kit and design formats, and `farmProblems`, `standInFarmAtlas` and `SAMPLE_FARM`: pure, no three.js or DOM, **ESM and CommonJS** | Nothing |
| `@luismlorenzana/uma-stage/look` | **The look path, opt-in:** `LookStage`, [scene designs](LOOK.md) for the town square, tavern and forest path, camera families, device tiers, the post stack with a per-scene grade, height fog, shafts, particles, wind, static batching, the packed kit (`LookKit`), and the phone test's `FrameRecorder` and `gpuEstimate`. Every place the games walk is drawn on its `SceneStage`; the review app (`pnpm --filter @luismlorenzana/uma-stage look`) and the platform app's Look sub-app show its hero scenes. It patches three's fog chunks for height fog when a `LookStage` is made | three.js, uma-data (types), a private pack (`pnpm look:pack`) |

| `@luismlorenzana/uma-stage/place` | **A place you walk:** `PlaceView`, `PlaceStage`, the drawn kits in their biomes and seasons, the weather, and figures from a sheet, a sprite set or a face ([below](#a-place-you-walk-0120)) | three.js, React (peers) |

A game's rules and its API import `formats` (uma-quest's `@quest/domain` re-exports it), so a server never installs or
loads three.js. A farm's domain checks its designs there too: `farmProblems(design, standInFarmAtlas())` is what
`BandStage.setWorld` refuses on, and a test proves the entry reaches no three.js, React or DOM. The peers are optional for that reason; a game that draws the stage installs them.

**Load the stage lazily.** three.js is large: import the screens that use the engine through `lazy()`, so the main
bundle doesn't grow. Constants and small helpers (`BUTTON_SIZE`, `markStageRequested`) tree-shake on their own.

## A place you walk (0.12.0)

A game's hub, and everywhere its battle half goes. A place is data, checked without three.js, and the view plays it.

```tsx
import { parsePlace } from '@luismlorenzana/uma-stage/formats'
import { drawnKit, PLACE_SEASONS, PlaceView, sheetFigure, weatherFor } from '@luismlorenzana/uma-stage/place'   // in a screen you load on demand

const season = PLACE_SEASONS[dateOf(game, day).season]   // uma-life's day, and its weather below
<PlaceView place={place} title="The square" part="dusk" walker="you" people={[{ id, name }]}
  kits={(name, world) => drawnKit('kingdom', world)} figures={async (id) => sheetFigure(await picture(id), sheet)}
  season={season} weather={weatherFor(weatherOn(sky, day), season)}
  doorName={(door) => nameOf(door.to.place)} onDoor={(door) => go(door.to)} onTalk={(id) => talk(id)} />
```

It fills what it's put in, and touches are right however the page is turned, so it goes straight into the shell's frame: no
`ownFrame`, no `TurnedStage`. Give it another `place`, with `through` for the door you came by, and it goes dark and comes back
there. Names are always yours, from the pack.

### The data

One tile is a metre. `parsePlace` says where a place is wrong, down to a spot nobody can reach or a door that's shut off when
everybody's here. `placesProblems(all)` finds a door that leads nowhere or doesn't come back. Put both in your tests.

| Field | What |
|---|---|
| `kit` | The one kit it's built from. Nothing else is loaded for it, and it's freed when a place needs another |
| `biome` | The biome it stands in. `kits` is asked for the kit in it, `(kit, { biome, season })`, and `drawnKit(theme, { biome })` draws it ([biomes](#biomes-seasons-and-weather-120)) |
| `cells`, `ground` | A row a string, a character a metre: a letter for each floor, `#` a wall, `_` nothing, and `N` `E` `S` `W` stairs climbing that way. A floor with `blocks` stops you, as water does |
| `heights` | A digit a tile, half a metre each, up to 6 |
| `around` | The floor that carries on past the edge. Without it the place is indoors, and a wall that would hide somebody is cut low |
| `buildings` | Whole 2 m modules, up to six storeys, with a door in one module and the kit's `shop` or `hall` front |
| `props` | A piece of the kit, where it stands, and what it takes up: one tile, `{ w, d }`, or `false` for something you walk over |
| `doors` | Which way you go through it, and the place and door it leads to |
| `spots` | Where somebody stands, which way she looks, `parts` of the day, and `for` whose it is |
| `light` | A light by name for a part of the day. A part without one uses the light of its own name, or `day` |

**Who stands where:** hand it who's here. She gets the spot she's asked for, then one that's `for` her, then a free one, the same one
every time. `stage.left` is who there was no room for.

### What it does

| | |
|---|---|
| **Moving** | Tap the ground, somebody, or a door. She goes round what's in the way, straight where there's room, and hurries when it's far. A tap on a roof goes to the front of the house. The arrow keys work too |
| **Talking** | A mark over everybody with something to say. You walk up beside her, look at each other, and `onTalk` is yours. `quiet: true` takes the mark off, and `mark: '!'` changes it. A mark is there whole or not at all: it waits while something of yours covers it or somebody nearer has the room |
| **The camera** | One view for every place (`PLACE_VIEW`), following you, stopped at the edges. No zoom to set |
| **Being seen** | What's between you and the camera opens in an arch over your feet, so a house never hides you |
| **Light** | `morning`, `day`, `dusk`, `night`, `indoor`, `indoor-night`, or your own in `lights`. Windows and lamps come on by themselves, and it turns slowly when `part` changes. Outdoors, every one is seen through the `season`'s light and the kit's own sky |
| **Seasons** | `season` paints the kit in it and turns the light. A new season repaints the place around you: the light turns, and the snow is on the roofs |
| **Weather** | `weather`: `rain`, `snow`, `leaves`, `petals` or `clear`, falling about you outdoors. `weatherFor(lifeWeather, season)` turns Life's `weatherOn` into one. The saver tier and `still` leave it out |
| **Without WebGL** | Everybody and every door is a button in a list. On the canvas they're the same buttons, laid over it, so a keyboard, a screen reader and a phone playthrough can all play it |

### What it's built from

`drawnKit('city' | 'kingdom' | 'ship' | 'planet', { biome, season, paint })` is drawn in code: 7 floors, 26 pieces and buildings to
any size, in a look for each game and Cyberpunk's worlds. All four have the same names, and `kit.names` lists them. `packKit(id,
lookKit, drawnKit(…))` puts a look pack over one: its pieces by their own names, and the drawn ones for everything it lacks. A
game's own pieces go the same way: `{ ...kit, piece }`.

People: `sheetFigure` for `sprite` art, drawn or stand-in, `setFigure` for a sprite set, and `cardFigure` for somebody with only a face.

### Biomes, seasons and weather (1.2.0)

Every colour is a table, painted onto the kit's small textures as the place loads: three games, five biomes each and four seasons
cost no download. With no biome and no season a kit is exactly as it was.

| Look | Biomes (`KIT_BIOMES`) | What they are |
|---|---|---|
| `city` (the Farm) | `market`, `hill`, `river`, `works`, `shore` | The Farm's five quarters, each with its own grass, trees and paths, and the Farm's quarter paints over its fronts and roofs |
| `kingdom` (Quest) | `meadow`, `coast`, `steppe`, `highland`, `forest` | Matched to Quest's five battle palettes: red, blue, gold, slate and olive roofs, and their walls and grass |
| `planet` (Cyberpunk's worlds) | `frost`, `tide`, `ember`, `dune`, `bloom` | One for each system, matched to its colour (cyan, violet, orange, gold, magenta): alien ground, plants and sky, its own seasons, and a burning world's winter is ash |
| `ship` | none | The deck stays as it is, and a season leaves it so |

**The planet** answers to the same names as the rest: its trees are stalks with caps and pods that glow at night, its pines are crystal,
its sea is violet, and its buildings are a colony's ceramic panels under domes. Its kit has a sky (`kit.tint`), which the stage lays
over every outdoor light.

**Seasons** (`PLACE_SEASONS`, in Life's order, so `PLACE_SEASONS[dateOf(game, day).season]`): spring's young green, summer as the biome
is, autumn's straw grass and red and gold trees, and winter's snow on the grass, the roofs and the tops of the trees, ice on the water,
and no grass growing through it. `SEASON_LIGHTS` is each season's light, mixed into every part of the day outdoors: `lightFor(place,
part, lights, { season, tint })`, which the stage does for you. A night stays a night.

**Paint** (`paint: { front, roof }`) tints a kit's fronts and roofs, as the Farm painted its quarters; a city biome brings its quarter's.
Snow takes the paint off a roof.

**Weather**, from Life's: rain and snow fall as they are; a fair or windy spring day has petals on the air and an autumn one leaves;
summer's wind takes leaves and winter's carries snow; heat is clear. What falls is the world's own colour (`kit.falls`).

| Export | What |
|---|---|
| `kitPalette(theme, { biome, season, paint })` | Every colour a kit comes to, pure, for a game's own 2D view or its tests |
| `KIT_BIOMES`, `kitBiome` | The biomes' middle colours, from which the rest are shaded |
| `SEASON_LIGHTS`, `tintLight`, `LightTint` | The seasons' light, and a light seen through a tint |
| `weatherFor`, `WEATHER`, `WeatherLayer` | Life's weather to what falls, how each falls, and the layer the stage draws it with |

### What it costs

`PLACE_BUDGET` is for a mid-range phone: 30 frames a second, 220 draws, 180,000 triangles and 140 MB on the GPU. `stage.cost()`
says what a place costs now and what's over. The sample, with three doors and five people, is 92 draws (112 while shadows move),
31,000 triangles and 33 MB on Medium. Everything of one material is drawn at once, shadows are drawn only when something moves,
and a figure's frames are kept no bigger than they're seen. When a phone can't hold 30, the stage drops a tier by itself and stays there.

**Look at it:** `pnpm --filter @luismlorenzana/uma-stand-in-art build`, then `pnpm --filter @luismlorenzana/uma-stage place`, and
http://127.0.0.1:4412/?kit=city&part=day. `kit` is `kingdom`, `ship` or `planet` too; `&biome=shore`, `&season=winter` and
`&weather=snow` dress it, and `&turned=1` holds the phone upright.

## The parts

| Part | Exports |
|---|---|
| **Formats** | `parseKitAtlas`, `KIT_REQUIRED`, `kitMissing`, `kitVariants`, `familyVariants`, `pickVariant` (kinds `biome`, `town` and `farm`; `FARM_WAVE_1`, `FARM_WAVE_2`); `parseRoomDesign`, `parseTownDesign`, `parseFarmDesign`, `gridOf`, `townGrid`, `farmGrid`, `farmReach`, `canStep`, `reachable`, `socketTile`, `WALL_LEVELS`, and their types |
| **The stage** | `StageEngine` (uma-quest: rooms, towns, dungeon floors, the party, townsfolk, foes, scenes, paths, the follow camera); `BandStage` (a farm the game drives: the band camera, taps, walkers, standees, the set cap, the grade, the fade, fit-to-width); the fade's pure half (`farmOccluders`, `coveringOccluders`, `stepFade`, `fitScale`); `TurnedStage` (landscape or portrait), `useFieldInput`, the field controls (`ToggleRow`, `CycleRow`, `initialSaver`, `capture`, `standalone`), the camera (orthographic, pitched 35°, pixel-snapped), `BandCamera` and `TapPan`, picking (`pickAt`, `project`, `farmTargets`), the grade (`StageGrade`, `DAY_GRADE`, `mixGrade`), frames and timing (`FramePacer`, `FpsRecorder`, battery saver), input (stick, keys), the turn |
| **The world** | `roomGeometry`, `townGeometry`, `farmGeometry` and `farmProblems`, `buildWorld`, `walkWorld` and walking, `findPath` and `farmStepCost`, `Effects` (tilt-shift, bloom), the kit loader (`checkedKit`, `loadKitPage`, `loadedKit`, `standInKit`, `pixelTexture`), the stand-in kits (`standInKitAtlas` for the forest and town; `standInFarmKit` and `standInFarmAtlas` for the farm, a module of its own so uma-quest never carries it), the test room's designs, `SAMPLE_FARM` |
| **Sprites** | `SpriteActor`, `Standee`, `liveSets` (`LIVE_SETS`), `AtlasPlayer`, `loadSpriteSet` and `decodeImage`, `SetCache`, `Blinker`, facing and field poses, `Trail`, `tintAt`, `standInSet` |

## The two layouts

| Layout | Who | What it does |
|---|---|---|
| `<TurnedStage>` (`layout="landscape"`, the default) | uma-quest | The stage always draws landscape; on an upright phone it's turned 90° clockwise, and touches go through `toStage` |
| `<TurnedStage layout="portrait">` | uma-farm | Never turned: the viewport as it is, about 9 tiles across on a 3× phone. uma-kit's `KitStage` gets `layout: 'portrait'`, so its sheets stay portrait |

`stageLayout(width, height, insets, layout)` is the pure half: a game that passes no layout gets 0.1.0's behaviour.

## The farm's openings (0.2.0)

Each is opt-in: a game that uses none of them runs exactly as on 0.1.0.

| Opening | How to use it |
|---|---|
| **The `farm` kit kind** | `kind: 'farm'`; `KIT_REQUIRED.farm` is the six roles plus wave 1's 87 names; `checkedKit(kit, name, FARM_WAVE_2)` adds wave 2's 30 once the farm draws a wave-2 place |
| **Sets** | `set` (kebab) on `building-wall`, `window`, `door` and `roof` frames only; a building names its `walls` and `roof` sets, and variants within a set go by the position hash |
| **Two-column doors** | `door` frames are 128 or 256 wide; a building's `door: { column, wide: true }` spans two columns. Without `frame`, the door is the set's `door-<set>` (`door-wide-<set>`) |
| **Mounted pieces** | `mounts: [{ name, face: 'front' \| 'roof', column, level }]` on a building: a `sign` or `prop` frame standing at its foot, on the front at `level` levels up (the eave is `storeys × 2`), or up the roof's slope (the ridge caps it); levels in quarters |
| **The farm design** | `parseFarmDesign`: up to 9 × 48 tiles of ground (`g` grass, `p` path, `t` tilled, `f` forest floor, `w` water, `v` paving, `d` paddock, `q` quarry, `#` rock), heights 0–2, buildings, props anywhere but under a building, markers `place`, `slot`, `gate`, `path` and `lot`; every slot and path point reachable from the gate |
| **The band camera** | `BandStage` pans only up and down: a drag follows the finger, a flick glides, and the view settles with a band's first row (4 tiles) at its top, pixel-snapped; `scrollTo(z)` moves it from the game |
| **Taps** | `pointerDown`, `pointerMove`, `pointerUp` (stage CSS px; on the turned layout, `toStage` first): a tap answers every figure, prop, building and marker under it, nearest first; `pick(x, y)` and `headOf(id)` (a bubble's anchor) too |
| **Walkers** | `walkTo(id, tile, { run })` walks a figure along the paths (A*, paths cost 1 and other ground 3) at uma-quest's field speed, or runs; it resolves true on arrival. `placeFigure` puts her there at once |
| **Standees** | A figure whose `set` is null, or not live yet, is a `Standee`: her face on a card on a base, lit, shadowed, gliding with a bob |
| **The set cap** | At most `cap` (8) live sprite sets, for the figures in view nearest the camera's centre first; a live set stays while its figure is in view. `loadSet` is the game's cached loader |
| **The grade** | `setGrade(grade, ms)`: the sky and key light, the sprites' tint, the background and the lamps, blended over `ms` |

### The fade and fit-to-width (0.3.0)

Both are `BandStage` options, off unless asked:

| Option | What it does |
|---|---|
| `fade: true` or `{ opacity, markers, ms }` | A building (with its mounted pieces) or a blocking prop fades to `opacity` (0.35) while it covers a target, easing over `ms` (150; at once with reduced motion). Targets are every figure with her bubble's anchor, and the markers of the named kinds (`slot`, `gate`, `lot`; the middle of their tile). `setFadeMarkers(kinds or test)` changes which markers count at any time, say only the slots of the sheet that's open. Each part is its own mesh while the fade is on (`buildWorldParts`) |
| `fit: 'width'` | When the canvas is narrower than the design at one texel a pixel (a 2× phone), the camera scales down so the design's width fills it (`fitScale`); never up. The kit's page is mipmapped only while scaled; taps, `headOf` and `project` follow the scale |

With 4-tile bands and the default marker kinds, most buildings cover some slot behind them, so most stand faded at
rest; the review page's toggle shows both ways.

**A finding for the farm's layout:** the camera is uma-quest's, pitched 35°, so whatever stands tall hides the ground
behind it. A one-storey building's roof (its ridge 3 levels up) hides about four tiles behind it, a two-storey one about
seven, and a 384-texel prop (the gate arch) about five. With 4-tile bands, a band's buildings hide the
apron and path row of the band behind them; taps still reach what's hidden (`pointerUp` lists it under what's in
front), but it isn't seen. The sample shows it. And on a 2× phone (an iPhone SE, 750 px; an iPhone 11, 828 px) the
9-tile farm (1,152 px) is wider than the screen: the view shows its middle six tiles or so, and the band camera doesn't
pan sideways.

### Four more options and a three-free check (0.4.0)

Each is opt-in, so a game that uses none runs as on 0.3.0:

| Option | What it does |
|---|---|
| `setFadeFigures(ids or test)` | Which figures count for the fade, beside `setFadeMarkers`: these ids, or any test of `{ id, tile, moving }`. Every figure counts until it's called; a figure that doesn't count leaves the roof in front of her whole (the farm: only a Ready Uma counts, so nothing is faded at rest) |
| `setWorld(design, kit, { keepCamera })` | The camera stays where it is through a rebuild, held inside the new farm's range, instead of going back to the top |
| `setWorld(design, kit, { keepWalks })` | A walking figure keeps her walk through a rebuild when the tile she's on and every step left on her path still stand (`pathStands`). Any other walk stops (it resolves false) and she's placed on her tile, so the game can walk her again from there |
| `onSettled` (a `BandStage` option), `atRest` | Called once each time the stage comes to rest (the camera, every walk, every fade and the grade still), after a frame of that rest is drawn: the saver's pacing never skips it. A change made at rest (a figure placed, a rebuild, a set going live) settles again once drawn. Idle loops (breathing, blinks) don't count as motion |
| `stop({ draw: true })` | Draws the stage as it is now, then stops: a paced loop never stops on an undrawn frame |
| `farmProblems`, `standInFarmAtlas`, `SAMPLE_FARM` from `formats` | A farm's domain tests its designs without three.js (the atlas's layout is its own module, `standInFarmAtlas.ts`; the drawing stays in `standInFarm.ts`) |

**A fix in the fade (0.3.0's):** a building or prop drawn opaque on its first frame never visibly faded, because three.js
compiles an opaque material's shader to write alpha 1 whatever its opacity. The fade now recompiles a part's materials
when it starts or stops fading (`needsUpdate`, once a toggle; three.js caches both programs). The sample only showed
0.3.0's fade because its miller stood behind the Sawmill from the first frame.

### A tunable post layer and a one-off action (0.5.0)

**The post layer:** `Effects` takes options and changes live. A game that passes nothing
draws as before: the same passes and uniforms (uma-quest's `StageEngine` and uma-farm's `BandStage` pass nothing).

| Call | What it does |
|---|---|
| `new Effects(renderer, scene, camera, { bloom?: { strength, radius, threshold }, tiltShift?: { strength, focus } \| false })` | Each value falls back to `BLOOM` (0.35, 0.4, 0.86) and `TILT_SHIFT` (1.6, 0.5); `tiltShift: false` skips its two passes |
| `effects.set({ … })` | Changes only the values given, live (a cut-in's flash, a menu dimming the board); `tiltShift: {}` brings it back with its last values |
| `effects.settings` | The values in use |

The bloom keeps texels whose linear luminance (0.299 R + 0.587 G + 0.114 B) passes `threshold`: at 0.86 only near-white
glows; saturated cyan (`#2ee6ff`, 0.587) needs 0.58 or less, a warm lamp (`#ffb84d`) 0.58, magenta (`#ff3dc8`) 0.39. The
battery saver still turns the whole layer off. Review page: [effects.html](../../docs/stage/previews/effects.html).

**A one-off action:** `BandStage.emote(id, name): Promise<boolean>` plays one action once on a
figure (one pass of a looping one) and puts her back to her stance and facing; it resolves true when it ends.

| Case | Result |
|---|---|
| A standee, or a set not live yet; an action her set lacks; a figure walking; an unknown id | `false` at once, nothing played |
| `walkTo`, `placeFigure`, `removeFigure`, a new set (or the cap dropping hers), another `emote` | Cut short: `false` |
| `setWorld` | Cut short, unless it keeps walks and her tile still stands |
| While it plays | It's motion: `onSettled` and `atRest` wait for it, and the stage rests on a frame showing her stance |

When to play and what is the game's (the farm's seeded 4–7 s nod), and so is reduced motion. `debug.figures` now shows
each figure's `action` and `emote`.

**The review page:** [docs/stage/previews/farm-band.html](../../docs/stage/previews/farm-band.html), a portrait stand-in
farm band (`SAMPLE_FARM` on the stand-in `farm` kit) at phone width, built by `pnpm --filter @luismlorenzana/uma-stage review`.
It has an idler behind the second house who doesn't count (its roof stays whole; a toggle counts her), a rebuild
button that grows a crop mid-walk (the camera and the walk stay), and a count of the times the stage came to rest. The two workers nod every 4–7 s, seeded by their ids, and counts the rests between nods.

## What a game hands in

The package holds no game content. The game passes it:
- **its kits:** a parsed atlas and its page's URL, through `checkedKit` and `loadKitPage` (uma-quest passes uma-art's
  `kit-forest`; uma-farm will pass `kit-farm`);
- **its worlds:** room and town designs, and dungeon floors it generates itself (`StageFloor`: cells, heights, spots,
  the floor's number and where the party arrives); the test room's dungeon comes from `EngineOptions.testDungeon`; a farm
  design it builds from its own rules;
- **its sprites:** sets loaded through its own master data client (`loadSpriteSet(client, …)`), and faces for standees.

The test room's screen, measurement uploads and the sprite batches stay in each game.

## Rules

No original-game content (stand-in sprites and kits only in tests). three.js is pinned exact (`0.187.0`). One canvas
engine alive at a time. Behaviour only one game needs becomes an option, never a copy.
