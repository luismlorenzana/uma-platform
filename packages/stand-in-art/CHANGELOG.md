# @luismlorenzana/uma-stand-in-art

## 4.2.0

### Minor Changes

- 05249ef: Stand-ins for every foe of every game, in the clash's poses (pillars F5).

  - `FOES[game]`: every foe id each game fights, the 90 and its own rank and file. `RANK_AND_FILE` now lists exactly the ids the
    games ask for: the Farm's sixteen kinds and three lost things as `hollowborn-<id>` and its slotless coven women as
    `<element>-coven-<rank>` (139 in all); Quest's soldiers as `soldier-<n>.<court>.<position>` and the Dimmed as `dimmed-<n>`
    (145); Cyberpunk's rank and file and lead voices as `chorus.` and `voice.<court>.<position>`, and `mute-walker`,
    `mute-turret`, `mute-gate` and `goods-lift` (114). The ids no game asked for (`hollowborn-hat`, `shade-1`, `wolf`,
    `mute-drone` and the like) are gone from the list; any id still draws.
  - `CLASH_POSES`: `attack`, `hit`, `limit` for her and `attack`, `hit`, `broken`, `down` for a foe, the poses uma-engine's clash
    player asks for. A `voice` id draws as one of her people.
  - A fixture per game of its foe ids, and tests that every one has a stand-in in every clash pose, each its own picture.

## 4.1.0

### Minor Changes

- dc49404: Accept distinct day and night outing costumes with the same art slot contract as the engine.

## 4.0.1

### Patch Changes

- e8aa9de: Use the calendar, date wardrobe and battle context for dialogue outfits. Support measured profile crops and reuse one signed expression page per speaker across dialogue lines.

## 4.0.0

### Major Changes

- Keep just the player name in new and existing saves. Remove the profile choice, always use they in player text and accept older saves on device and cloud.

## 3.0.0

### Major Changes

- Every picture is drawn for every Heroine: `courtshipRestricted` is removed from what's known of her and from `Roster`, and the queue asks for all of her moments.

## 2.0.0

### Major Changes

- e9fa15f: Update story pack metadata, Life's save migration, and shared-scene handling in the renderer and art queue.

  Rebuild named story packs and update the Engine, Life, and stand-in art together when the rebuild resumes.
  The Stage camera labels describe their viewing angles.

## 1.0.0

### Major Changes

- c0a27b6: Use authored portrayal settings for relationship content and artwork. Remove the built-in character lists and the exports that queried them. Existing pack and save formats still work.

## 0.3.0

### Minor Changes

- 6899124: Figures know their own left and right: `broken: ['left']` and `arms: { left, right }` are hers whichever way she looks, a broken arm hangs, sparks amber and drops what it held, foes break too, and `faces` takes `front` and `back`. `actions` takes a fight's own words. `placeOf` takes a book's own word for a place.

## 0.2.1

### Patch Changes

## 0.2.0

### Minor Changes

- A picture for every slot. `standIn(slot)` and `createStandIns(world)`, the engine's stand-in art layer, draw portraits, faces, splashes, places by hour and weather, maps, walking sheets, battle and foe stills, icons, crests and effects, each in its game's own look and the engine's frames. The slot list is data, and `artQueue` says what's still a stand-in. Figures gain `windup` and `leave`, shields, a door that loses its planks, a hammer, a water trough, a cannon arm, a goods lift, more lost things, and townsfolk of fourteen peoples. Fixed: a long hem or a planted staff no longer lifts a kneeling figure off the ground, and drawing is about twice as fast.

- Music and sounds, at `/sound`: every moment the three RPG definitions and the relationships design name, a tune a game in the key its RPG chose, and music in layers that join on the beat. `createStandInSounds(game)` is the engine's sound index with its reader.
- `createStandIns` gives portraits as cut-outs, for uma-engine 0.2.0's scenes, and goes straight into an extension's `art`.
- Ids are read the way the live books write them: `arclight-outer-lieutenant-3`, `iron-horde-herald`, `radiance-coven-lieutenant-1`. `placeOf` lets a game say what a place is.

## 0.1.0

### Minor Changes

- First version: battle and walking stand-ins for the three games, in the stage's sprite format. Any Heroine in any outfit, the 90 foe slots, and each game's rank and file, with idle, attack, cast, guard, hurt, broken, down and victory.
