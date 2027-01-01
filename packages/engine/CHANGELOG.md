# @luismlorenzana/uma-engine

## 3.4.2

### Patch Changes

- The games' version list, with this release's uma-life, uma-stage.

## 3.4.1

### Patch Changes

- a22af38: A part of the game loaded on demand (a track's rules, a screen, the fight, the earned screen) is asked for once more after 400 ms when the first try fails, before the failure screen shows (`loadTwice`). A network blip recovers by itself, and a page that's leaving, cutting off what it was fetching, no longer reports a failure it never shows. A chunk that's gone after a deploy still fails to the screen that reloads.

## 3.4.0

### Minor Changes

- ff9d5e3: The clash player (pillars F2, F3): one blow cut to as still pictures, the same in every game.

  - `Clash` beside `Moment`: who strikes (`by`, with a pose and her look), everyone it lands on (`at`, each with hp before and
    after and weak, crit, miss, broke, down), the skill (name, element, kind) and a size, quick, full or big. `CLASH_TIME`,
    `hitPose`, `clashPictures` and `clashShown` go with it.
  - `<ClashCut>` in `/react`, played through its handle: `await cut.current.play(clash)`. Still pictures moved by transform and
    opacity only, decoded ahead with `img.decode()` and the last eight kept, the game's 3D stage paused while it plays, a tap
    to skip. Approved art first, stand-ins after, through the game's resolver.
  - A `splashes` setting, `full`, `ours` or `off`, with its row in Settings ("Fight splashes"). `play` honours it.

## 3.3.9

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.8

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.7

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.6

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.5

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.4

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.3

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.2

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.1

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.3.0

### Minor Changes

- 9d7e923: Add an optional reviewed dateLook to activity cards. Show exact date splashes in the shared picker and play view, restore the chosen look on resume, and retain legacy activity selectors and invitation rules.

## 3.2.1

### Patch Changes

- The games' version list, with this release's uma-life.

## 3.2.0

### Minor Changes

- Use one trust grant, check card availability on display and activation, and keep calendar commitments separate from wedding rewards.

## 3.1.0

### Minor Changes

- e8aa9de: Use the calendar, date wardrobe and battle context for dialogue outfits. Support measured profile crops and reuse one signed expression page per speaker across dialogue lines.

## 3.0.0

### Major Changes

- Keep just the player name in new and existing saves. Remove the profile choice, always use they in player text and accept older saves on device and cloud.

## 2.1.0

### Minor Changes

- 585e360: Check the verified Google account before opening a hosted game or a device save. Upgrade the API with GET /api/access first. Only a local check can use a sample. Share the name prompt and first choice across games.

## 2.0.4

### Patch Changes

- The games' version list, with this release's uma-life.

## 2.0.3

### Patch Changes

- The games' version list, with this release's uma-life.

## 2.0.2

### Patch Changes

- The games' version list, with this release's uma-life.

## 2.0.1

### Patch Changes

- A storyteller's line, `teller/<when>/<n>`, may say `{who}` and `{whom}`: the fight that tells it fills them in, so checking a pack doesn't refuse them any more.

## 2.0.0

### Major Changes

- Every Heroine has her whole road. Romance was held closed behind a list of reviewed portrayals, and that gate is gone: the canon makes every Heroine an adult, and her consent decides each scene. The `eligibility` piece kind, `COURTSHIP_ELIGIBILITY`, `CourtshipEligibility`, `requiresCourtship`, `eligibleRewards`, `canBorrow` and `friendSlot` are removed, and so is `restrictsCourtship` from `Library`, from `About` and from `artResolver`, which now takes only its layers. A pack's road for anyone is lent whole to everybody in the pack who has a party, and to nobody else. An older pack that still has the list plays the same, and nobody reads it.

## 1.9.3

### Patch Changes

- What's done just after a sheet closes stays done on a slow phone. The browser takes the sheet's step back in its own time, and it undid whatever came in between: a second sheet shut by itself, and a page that was gone to was left again. Now a new sheet, `go` and `back` wait for that step. Two sheets closed one just after the other both leave the history clean.

## 1.9.2

### Patch Changes

- The games' version list, with this release's uma-kit.

## 1.9.1

### Patch Changes

- A game with no API yet doesn't offer to save online. The shell asks `/api/health` as it opens. Until this game answers there, the title says the game is saved on this device, Settings says saving online comes later, and nobody who has signed in is told they're offline. The same build offers signing in once the API is up. In uma-engine it's `account.later`.

## 1.9.0

### Minor Changes

- 38087bf: The record the three games share. Each game fills two sides of it, one from its bonds and one from its battles, and once all six are lit every game offers its true ending. uma-engine has its rules (`fillSides`, `trueEnding`, `sideScene`…). uma-kit's `GameShell` takes `record={() => import('./sides')}` and does the rest: it reports, offline too, puts "The light" in the menu, plays the scene when a side lights and gives the way on when they all have. uma-life counts the bonds for it: `closestShare` and `isFree`.

## 1.8.8

### Patch Changes

- The games' version list, with this release's uma-kit.

## 1.8.7

### Patch Changes

- The games' version list, with this release's uma-kit.

## 1.8.6

### Patch Changes

- The games' version list, with this release's uma-kit.

## 1.8.5

### Patch Changes

- 7d2cfa5: - **A game always opens, or says why it can't.** Leaving it for another address in its first instant could leave every later page on "Opening" for
  good: the browser had frozen the first one while it was still making the database. It's let go of now, and a device that hasn't opened in eight
  seconds gets the screen that says so and tries again.
  - **"Come back to it later", after a lost fight, goes to the title.** It went to the day, which goes straight back to an open scene.
  - **With less movement on, nothing of Life's eases.** Sizes used to change a level at a time.
  - **Her page's tabs are never narrower than a thumb,** with a game's own tab among them.

## 1.8.4

### Patch Changes

- The games' version list, with this release's uma-kit, uma-life, uma-stage.

## 1.8.3

### Patch Changes

- The games' version list, with this release's uma-kit, uma-life.

## 1.8.2

### Patch Changes

- The games' version list, with this release's uma-kit.

## 1.8.1

### Patch Changes

- The games' version list, with uma-kit 1.2.0 and uma-life 3.4.0. A game that pinned them with 1.8.0 failed its own version check.

## 1.8.0

### Minor Changes

- e390998: - **A game's rules can load as it opens,** `module: () => import('@farm/rules/battle').then((m) => m.rpg)`, so they're out of its first load. The save isn't opened until every extension's are here. If one doesn't come, the game says so, offers to try again and leaves the save alone. A module given as it is still works.

## 1.7.0

### Minor Changes

- ccb6dfe: - **A new game can start with any released Heroine.** The pack says which parties are released (`release/parties`), `library.released()` has their women, and New game asks who comes first when there's more than one. A pack that doesn't say starts as before. The game's own first scene runs into hers.
  - **Which story is golden is for developers.** The "Stand-in story" mark shows only after opening the game with `?dev=1` on that device. `useGame().dev` says so.

## 1.6.0

### Minor Changes

- The scene player is whole.

  - **Skip stops at the first line that hasn't been read,** in any playing of the scene, and it's the default. Settings can let it run to the next answer.
  - **`{ door: true }`** closes a night at the threshold. Nothing past it is ever shown.
  - **`{ note, thread }`** writes in the journal, which now says what's next and marks her ending.
  - **Talks:** a scene with `opens` waits in the menu with a mark, and `useChats()` offers it at a place.
  - **A new tier's card** has her perk line in her own words.
  - **Answers always fit,** clear of the toolbar, at every text size on a small phone.

  `Presenter` needs `maySkip`.

## 1.5.0

### Minor Changes

- - **No stand-in on a title, an opening, a promise, an ending or a wedding.** Until there's approved art the resolver says `hold`, and `Picture` shows what's behind it. It's still in the art queue.
  - **Pictures have a small copy.** `Picture` loads it when it fills the frame, so a page of faces doesn't load full portraits.
  - **A slow picture has a still shape in its place** until it arrives.

## 1.4.0

### Minor Changes

- - **A borrowed road is lent as it's read,** with her own four from her party in it and in her own temperament. A pack holds one road instead of two hundred.
  - **New kinds of piece:** `party` and `chapter`, both checked. A pair and a home have parts of their own.
  - **A device keeps the whole story.** It opens on the packs it kept, brings the newest down in the background, and plays it from the next launch, offline too. `GameConfig.packs` names the ones a build was made with.
  - **`Extension.ready`** reads what a track needs from the pack before anything plays.

## 1.3.0

### Minor Changes

- The romance bar's rules, one contract for three battles: `world.bond(her)` and `useGame().bond(her)` give a battle her bond without
  importing Life, and `battleOrder` puts everybody's in its order. `BondView` gains `lights`, `earned` and `ties`.

## 1.2.0

### Minor Changes

- The shell's screens: a title with Continue, New game and Settings; a new game that goes from a name straight into the first scene
  (`opening`); the day and a menu while playing; a settings page with text size, what Skip passes and buzzing. Extensions put places
  in the menu (`menu`), `theme` puts any look on any game, and going back closes whatever is on top (`useLayer`, `back()`).
  `playOpening` no longer picks a Heroine, and goes on to the menu and back.

## 1.1.0

### Minor Changes

- Saves that are never lost. An upgrade now goes one version at a time: `upgrade(state, from)` takes a slice from `from` to the
  version after it and no further. A game goes online as the player leaves it, and at most once a minute inside a scene. It can be
  kept and opened as a file (`toFile`, `fromFile`), and one begun as `GUEST` becomes the account's at the first sign-in. When
  two saves differ, each card says how far it has come.

## 1.0.1

### Patch Changes

- The shared version list names uma-server 1.0.0, the games' API.

## 1.0.0

### Major Changes

- e9fa15f: Update story pack metadata, Life's save migration, and shared-scene handling in the renderer and art queue.

  Rebuild named story packs and update the Engine, Life, and stand-in art together when the rebuild resumes.
  The Stage camera labels describe their viewing angles.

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

## 0.3.1

### Patch Changes

- Sound is switched off in every game until `SOUND_ON` says otherwise: nothing plays, nothing is downloaded, and no control shows. A screen that makes its own sounds reads `useNext().hasSound`, and an extension's `layers` gets `about.hasSound`.
- `versions.json` names uma-server 0.3.1. A game's battle extension can name its own fight for a story's word (`fights`).

## 0.3.0

### Minor Changes

- A road any Heroine can borrow (`heroine/anyone`), with a hold that says who it isn't for. Sound: a level and a mute for each kind, `load` to read ahead, music in layers on the beat, and a first tap that Safari accepts. `tier/<tier>` as a scene's question, `*word*` in lines, a lost fight that can be tried again, `opening-1` straight into `opening-2`, and extensions that load pictures and sounds on demand or show a new tier themselves.

  Changed: perk pieces and `earn` are `perk/true-love`, not `perk/trueLove`. `createSound` takes layers that bring their own reader. `Library` has `versions`, `heroines` and `meet`. Settings have a level for places and buttons, and `off`.

## 0.2.0

### Minor Changes

- The engine itself. Content packs with a stand-in and an authored layer, one scene reader for play, log and replay, an art resolver that always answers, sound slots, saves as a checked journal with checkpoints, two-device handling, and the `/next` shell with its scene presenter, themes and an invented pack to play until a stand-in is published. `versions.json` is the one list of library versions.

## 0.1.0

### Minor Changes

- Contracts version 1: ids, the player and tokens, art slots, scenes, packs, rules, battles and saves.
