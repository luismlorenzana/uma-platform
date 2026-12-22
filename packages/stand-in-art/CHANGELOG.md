# @luismlorenzana/uma-stand-in-art

## 0.3.1

### Patch Changes

- Only the 68 cleared Heroines are ever drawn in a romance (UC68). Everyone else is a friend by default, 132 held by name and any id nobody has judged: no date, wedding, swimwear or sleepwear picture, whoever asks, none in the art queue, and nobody held in the background of somebody else's.
- Eleven places in Uma Cyberpunk's live book get the picture their scenes describe, and half of all places are drawn the other way round, by id, so two harbours no longer share one view.

## 0.3.0

### Minor Changes

- 6899124: Figures know their own left and right: `broken: ['left']` and `arms: { left, right }` are hers whichever way she looks, a broken arm hangs, sparks amber and drops what it held, foes break too, and `faces` takes `front` and `back`. `actions` takes a fight's own words. `placeOf` takes a book's own word for a place.

## 0.2.1

### Patch Changes

- The art layer enforces the current relationship content eligibility (UC68): callers cannot get a restricted picture on a date, at a wedding, in swimwear or in sleepwear, from `standIn`, the engine's layer or a sprite set, and the art queue never asks for one. Only a short list of shared moments stays as asked; anything else is an evening with everyone. They keep endings of their own.

## 0.2.0

### Minor Changes

- A picture for every slot. `standIn(slot)` and `createStandIns(world)`, the engine's stand-in art layer, draw portraits, faces, splashes, places by hour and weather, maps, walking sheets, battle and foe stills, icons, crests and effects, each in its game's own look and the engine's frames. The slot list is data, and `artQueue` says what's still a stand-in. Figures gain `windup` and `leave`, shields, a door that loses its planks, a hammer, a water trough, a cannon arm, a goods lift, more lost things, and townsfolk of fourteen peoples. Fixed: a long hem or a planted staff no longer lifts a kneeling figure off the ground, and drawing is about twice as fast.

- Music and sounds, at `/sound`: every moment the three RPG definitions and the relationships design name, a tune a game in the key its RPG chose, and music in layers that join on the beat. `createStandInSounds(game)` is the engine's sound index with its reader.
- `createStandIns` gives portraits as cut-outs, for uma-engine 0.2.0's scenes, and goes straight into an extension's `art`.
- `friendsOnly` keeps a Heroine whose story holds no romance out of every date, wedding, beach and bedroom, in what's drawn and in the queue.
- Ids are read the way the live books write them: `arclight-outer-lieutenant-3`, `iron-horde-herald`, `radiance-coven-lieutenant-1`. `placeOf` lets a game say what a place is.

## 0.1.0

### Minor Changes

- First version: battle and walking stand-ins for the three games, in the stage's sprite format. Any Heroine in any outfit, the 90 foe slots, and each game's rank and file, with idle, attack, cast, guard, hurt, broken, down and victory.
