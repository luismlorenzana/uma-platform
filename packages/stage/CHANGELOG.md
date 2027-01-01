# @luismlorenzana/uma-stage

## 1.2.0

### Minor Changes

- d811589: **Walking around in the place view** (uma-platform#538, for uma-quest#226). Every option is its own `PlaceView` prop, off unless it's
  passed, so a game that passes none keeps today's view:

  - `followers`: a party walking in line behind you on your trail, stopping when you do, coming through a door with you (`stage.line`).
  - `bubble: { who, text }`: a short line over you or one of them, taking no tap, fading after three seconds or at the next.
  - `stick: true`: a floating stick on the left half (tap-to-go stays) and one action button on the right for the nearest person or door
    within reach, named by `actionName` (her name or `doorName` by default), calling `onTalk` or `onDoor`; 44 pt, inside the safe areas.
  - `pin: { spot } | { door }`: a pin on the screen's edge pointing at it while it's off the screen.
  - `mapped: { places, seen, here }`: a Map button opening the places seen so far, laid out by their doors, with you on it.
  - `onNear(id | null)`: you've come within reach of somebody, or left it.

  `PlaceStage` gains `steer`, `target`, `faceTo`, `headOf`, `pinAt`, `setFollowers` and `line`; `edgePin`, `roadMap`, `REACH` and
  `BUBBLE_MS` are exported.

## 1.1.0

### Minor Changes

- 1e355ac: Load Look scenes from versioned JSON, including the forest path. Support verified GLB and manifest pins for reviewed releases.

## 1.0.0

### Patch Changes

- Updated dependencies
  - @luismlorenzana/uma-kit@2.0.0

## 0.13.0

### Minor Changes

- 54ee8d9: **The day can be a place you walk.** `lifeWith({ place: () => import('./city/CityDay') })` puts a game's own place where Life draws its street,
  its people and its tram. It's told who's about and where (`DayPlaceProps`), it opens a visit when you walk up to somebody, and it stays as it
  was while one is open. The day's page folds away under its ribbon. If the place can't load, the day draws its own street.

  A visit has an address, `life/visit/<heroine>`, in every game: a map or a message can open one, and the phone's own way back closes it. Meeting
  somebody new can be left too.

  In uma-stage's `PlaceView`, every mark has room or waits: never under something the game has put over its place, never on top of a nearer
  one, and never half off the screen. `checkPlaythrough` walks up to her when the day is a place.

## 0.12.0

### Minor Changes

- - **A place you walk, at `/place`.** A place is data: its kit, ground, buildings, props, doors and spots. `PlaceView` plays it: tap to walk, round what's in the way, talk to whoever's there, go through doors, with the camera following and the light of the part of the day. `parsePlace` and `placesProblems` (in `/formats` too, with no three.js) say where one is wrong.
  - **Kits drawn in code,** `drawnKit('city' | 'kingdom' | 'ship')`, so no place waits for art. `packKit` puts a look pack over one.
  - **A budget for a mid-range phone,** `PLACE_BUDGET`, and a stage that draws less by itself when the phone can't keep up.
  - `/look` has `SceneStage`, the core `LookStage` runs on, for a scene of your own without the slice's. `LookStage` is as it was.

## 0.11.0

### Minor Changes

- f1a88e9: Every shared library, checked against what the new games need.

  **uma-engine:** `NextApp`, `useNext()`, `NextScreen`, `NextDatabase` and `playFirstScene` are now `GameApp`, `useGame()`,
  `GameScreen`, `GameDatabase` and `playOpening`. A game mounts `GameApp` at the root of its site, asks its API for `/api/content/…`
  and `/api/save`, and keeps its save on the device under `uma-<game>-v1`. The fight is read from her first chapter on, and the
  scene stays on screen until it's ready. The picker and her page say where she works only when it's hers (`workOf`).
  `playOpening` finishes with Life's own screen for a new tier. `versions.json` has no list of games allowed to be behind, so
  `versionProblems(files)` takes no game.

  **uma-kit:** `/work`, `/hub`, `/album` and `/roster` are gone, with `BottomBar`, `PlaceMenu`, `PeekPanel`, `FloatingPill`,
  `AccountPage`, `ShelfView`, `ExchangeRows`, `ProfileFrame` and `UnlockConfirm`. `VirtualGrid` moved to `/ui`. Phaser and uma-work
  are no longer peers.

  **uma-life** needs uma-engine 1, and **uma-stage** needs uma-kit 1.

### Patch Changes

- e9fa15f: Update story pack metadata, Life's save migration, and shared-scene handling in the renderer and art queue.

  Rebuild named story packs and update the Engine, Life, and stand-in art together when the rebuild resumes.
  The Stage camera labels describe their viewing angles.

## 0.10.0

### Minor Changes

- ec6aad4: Add a full-frame dialogue portrait resolver and presenter for release-pinned native players.

## 0.9.0

### Minor Changes

- Mount caller-built look scenes with a camera and quality profile. Share pixel atlas textures across lit standees and keep their alpha mask in the focus and shadow buffers.

## 0.8.0

### Minor Changes

- Play neutral four-direction character walks with the shared atlas clock and field facing rules.

## 0.7.0

### Minor Changes

- d254215: Kit format v2 (LK2): `parseKitPack`, `KitPack`, `KitPiece` and the importer's defaults `pieceRole` and `wallSockets` in `@luismlorenzana/uma-stage/formats` (pure, ESM and CommonJS): a 3D kit pack's manifest, each piece's role, kind, footprint on the 2 m grid, height, bounds, sockets (a wall's window or door) and source with its licence. The look path's pack index may name it (`kitPack`).

## 0.6.0

### Minor Changes

- 028cea8: The look path (LK1): `@luismlorenzana/uma-stage/look`, an opt-in `LookStage` beside `StageEngine` and `BandStage`, with the town square by day and the tavern at night, the camera families (front, 3/4, high), device tiers, the post stack with a per-scene grade and chromatic aberration, height fog, light shafts, embers, dust, wind on foliage, a character rim, static batching by material, the packed kit (`LookKit`, `PIECES`), and the phone test's `FrameRecorder` and `gpuEstimate`. No game uses it before LK3.

## 0.5.0

### Minor Changes

- 99a8ee4: ST5 and ST6, each opt-in, so a game that uses neither draws and plays as on 0.4.0:

  - ST5 (uma-cyberpunk's CY7): `new Effects(renderer, scene, camera, { bloom?: { strength, radius, threshold },
tiltShift?: { strength, focus } | false })`, each value falling back to `BLOOM` and `TILT_SHIFT`; `effects.set(…)`
    changes the given values live; `effects.settings`. With no options, the same passes and uniforms as before.
  - ST6 (uma-farm F12's request): `BandStage.emote(id, name): Promise<boolean>` plays one action once on a live
    sprite figure, then back to her stance; false for a standee, a set not live, an unknown action, a walking figure or an
    unknown id; cut short by a walk, a placing, a removal, a new set or a rebuild that doesn't keep her; it counts as
    motion for `onSettled` and `atRest`. `debug.figures` gains `action` and `emote`.

## 0.4.0

### Minor Changes

- ceda7ca: ST4 (uma-farm F12's stage request), each opt-in, so a game that uses none runs as on 0.3.0:

  - `BandStage.setFadeFigures(ids | (figure) => boolean)`: which figures count for the fade, beside `setFadeMarkers`.
  - `setWorld(design, kit, { keepCamera, keepWalks })`: the camera stays through a rebuild; a walk whose tiles still stand
    keeps going (`pathStands`), any other stops and resolves false.
  - `onSettled` and `atRest`: told once each time the stage comes to rest, after that frame is drawn (the saver's pacing
    never skips it); `stop({ draw: true })` draws the current state before stopping.
  - `farmProblems`, `standInFarmAtlas` and `SAMPLE_FARM` from the three-free `formats` entry (ESM and CommonJS).
  - Fix: a fade part first drawn opaque now visibly fades (its materials recompile when the fade toggles).

## 0.3.0

### Minor Changes

- d7e45ab: ST3 (uma-farm F11's stage request): two `BandStage` options, off unless asked, so uma-quest is unchanged.
  `fade` fades a building (with its mounted pieces) or a blocking prop to 0.35 while it covers a figure, her bubble's
  anchor or a marker of the named kinds (slot, gate, lot), easing over 150 ms (at once with reduced motion);
  `setFadeMarkers` changes which markers count. `fit: 'width'` scales the camera down so the design's width fills a
  narrower canvas (a 2× phone), never up, with the kit mipmapped only while scaled. Also `buildWorldParts`, the fade's pure
  half (`farmOccluders`, `coveringOccluders`, `stepFade`, `fitScale`) and a `scale` on picking's `View`.

## 0.2.1

### Patch Changes

- b0653a8: The farm's stand-in kit moves into its own module (`standInFarmAtlas`, `drawStandInFarm`, `standInFarmKit`), so a game
  that never draws a farm doesn't carry it: uma-quest's stage chunk is +0.66 KB gzip over 0.1.0 instead of +4.04.
  `standInKitAtlas` and `standInKit` take `'biome' | 'town'` again, as in 0.1.0; `pixelTexture` is exported.

## 0.2.0

### Minor Changes

- 42a5052: The farm's openings (ST2; uma-farm F57's release 2), each opt-in, so a game using none of them runs as on 0.1.0:
  a portrait layout (`TurnedStage layout="portrait"`, never turned); the kit format's `farm` kind with wave 1 and wave 2
  lists, a `set` on building pieces and doors 128 or 256 wide; `parseFarmDesign` (up to 9 × 48 tiles, buildings from sets
  with one- or two-column doors and mounted pieces, props, markers `place`, `slot`, `gate`, `path`, `lot`) and
  `farmGeometry`; and `BandStage`: a vertical band camera that glides and settles on a band, tap picking on either layout,
  walkers by grid path-finding at a walk or a run, standees for outfits with no sprite set, a cap of 8 live sprite sets
  nearest the camera's centre, and a live grade per scene. A stand-in farm kit and `SAMPLE_FARM`, with a review page.

## 0.1.0

### Minor Changes

- 925a9b6: New package (ST1): uma-quest's HD-2D stage, shared. The engine, camera, frames, input, turn, `TurnedStage`,
  the field controls, the world builder, walking, effects, the kit loader, the sprite player and the stand-ins, with the
  kit and design formats also under a pure `./formats` entry point (ESM and CommonJS). three.js 0.187.0, React, uma-kit and
  uma-data are optional peers. Game content stays in the game: its kits, worlds and sprite sets are handed in.
