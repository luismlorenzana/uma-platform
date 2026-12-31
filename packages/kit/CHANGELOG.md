# @luismlorenzana/uma-kit

## 2.1.0

### Minor Changes

- ac877c7: The playthrough looks at Life's shared screens after the timed minutes, for the atlas and Uma Design (uma-platform#520): `messages`
  (`/life/messages`, kept across a close), `road` (her page's Road tab) on the morning after the promised evening, and `festival` the
  first time the run presses anything while `.ul-fair` is on the screen, a game's own steps included. Nothing of it counts towards
  the minutes.

## 2.0.0

### Major Changes

- Keep just the player name in new and existing saves. Remove the profile choice, always use they in player text and accept older saves on device and cloud.

## 1.8.0

### Minor Changes

- 585e360: Check the verified Google account before opening a hosted game or a device save. Upgrade the API with GET /api/access first. Only a local check can use a sample. Share the name prompt and first choice across games.
- 0ad28e9: Check the saved opening against the supplied pack and run three fresh saves in sequence.

## 1.7.4

### Patch Changes

- Works with uma-engine 2.

## 1.7.3

### Patch Changes

- The page check never judges contrast on a picture that isn't of the page as it is, so a slow machine can't fail a screen that's fine. After each change of size it waits for the game's own frame to fill it. A picture only counts once a dot that was put in the corner is in it, and it's taken again when a word has moved since. The playthrough waits for a place to be drawn before it looks for her in it, too.

## 1.7.2

### Patch Changes

- The playthrough goes on through a scene that opens on its way to the promised evening. It took the scene's background for a place that was still being drawn, waited for good, and said the evening never came. And in CI the checks' Chrome has no 3D now, unless a check asks for it with `threeD: true` or brings its own `chrome`: with no graphics card a fight's turn took longer than a check waits. A game whose fight can't be played without 3D has to ask.

## 1.7.1

### Patch Changes

- A game with no API yet doesn't offer to save online. The shell asks `/api/health` as it opens. Until this game answers there, the title says the game is saved on this device, Settings says saving online comes later, and nobody who has signed in is told they're offline. The same build offers signing in once the API is up. In uma-engine it's `account.later`.

## 1.7.0

### Minor Changes

- 38087bf: The record the three games share. Each game fills two sides of it, one from its bonds and one from its battles, and once all six are lit every game offers its true ending. uma-engine has its rules (`fillSides`, `trueEnding`, `sideScene`…). uma-kit's `GameShell` takes `record={() => import('./sides')}` and does the rest: it reports, offline too, puts "The light" in the menu, plays the scene when a side lights and gives the way on when they all have. uma-life counts the bonds for it: `closestShare` and `isFree`.

## 1.6.2

### Patch Changes

- The playthrough waits for a place to be drawn before it compares the day before the app was closed with the day after. A slow machine could look once before the doors had their names and once after, and call it a difference. When something does differ, it says what.

## 1.6.1

### Patch Changes

- The checks' Chrome may draw in software, so a place you walk is drawn and measured on a machine with no graphics card too. It used to fall
  back to its list there. `CHROME_FLAGS` starts it with more flags.

## 1.6.0

### Minor Changes

- `checkPlaythrough` waits for a place to be there and walks up to her, where it could take the shortcut on the day's page before the place had
  loaded. `openGame` is exported, for a check of a game's own.

## 1.5.0

### Minor Changes

- 54ee8d9: **The day can be a place you walk.** `lifeWith({ place: () => import('./city/CityDay') })` puts a game's own place where Life draws its street,
  its people and its tram. It's told who's about and where (`DayPlaceProps`), it opens a visit when you walk up to somebody, and it stays as it
  was while one is open. The day's page folds away under its ribbon. If the place can't load, the day draws its own street.

  A visit has an address, `life/visit/<heroine>`, in every game: a map or a message can open one, and the phone's own way back closes it. Meeting
  somebody new can be left too.

  In uma-stage's `PlaceView`, every mark has room or waits: never under something the game has put over its place, never on top of a nearer
  one, and never half off the screen. `checkPlaythrough` walks up to her when the day is a place.

## 1.4.0

### Minor Changes

- e4dbca7: Her page opens by itself the moment you know anybody, at the end of her own two chapters, and once more when you've met. Before you've
  met it has her name, what the day says of her and where to find her. In all three games that brings it in under minute 8.

  `checkPlaythrough` follows a whole opening to her page and on to the meeting, and `only: 'minutes'` stops once the promises are kept or missed.

## 1.3.0

### Minor Changes

- `checkPlaythrough` in `/checks`: a build played as a person would, from the title with a new save, with real presses at a phone's size.
  It times the first ten minutes at a reader's pace and fails when one of them slips, and it closes the app in the middle of a scene and
  an evening to see that everything survives. A game gives it its fight and its own screens, and the atlas grades the same run.

## 1.2.0

### Minor Changes

- - **`/checks`: what holds a game to one feel on the phone.** `checkFeel` plays a build in a real Chrome, from its title to the day and every page in the menu, and finds buttons too small for a thumb, words that are cut off, covered or hard to read, buttons with no name, words that never got filled in, and anything still moving when it shouldn't be. `playerWords` and `wordProblems` read a game's source for words a player should never see.

## 1.1.0

### Minor Changes

- `/game`: `GameShell`, the whole app a game mounts. Signing in is offered and never asked for, a new version waits for the title,
  and the game can be installed and played offline (`/pwa`).

## 1.0.0

### Major Changes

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

## 0.20.1

### Patch Changes

- Use the outfit-aware uma-data release client for content loading.

## 0.20.0

### Minor Changes

- 36327a1: Opt-in landscape variants for uma-farm's layout on a landscape `KitStage` (uma-farm F74): `AppFrame landscape="rail-and-bar"` puts `bottom` in a full-height left rail and `top` in a bar across the top of the page column (the column zeroes `--inset-left` beside the rail); `AccountBar landscape="bar"` is a thin 44 pt top bar with the chips in a row, an `actions` slot and the Menu at its right end, `pt-safe`/`pl-safe`/`pr-safe`, with `initial` and `account` optional; `BottomBar side="left"` is a left rail (a right border, `pl-safe`, the active marker and the raised disc on its inner right edge, no menu slot, `menu` optional); `Sheet`/`BottomSheet` take `size="wide"`, up to `min(34rem, 75cqw)` on a landscape stage; `AccountPage columns={2}` sets its panels in two CSS columns on a page at least 36rem wide, each kept whole; `UpdateNotice clearSides` keeps clear of the left and right safe areas; and `HubMap flow="across"` runs the map sideways, the trunk road across the middle row, panned with `touch-pan-x`, a page swipe a vertical drag (with `hubGrid`, `layTerrain`, `HubCanvas`, `PlaceTargets` and `useHubGrid` taking the same `flow`, and `swipeDirectionAcross`). New types: `LandscapeArrangement`, `AccountBarProps`, `AccountLink`, `BottomBarProps`, `BarMenu`, `RailSide`, `SheetSize`, `HubFlow`. Every default draws exactly what it drew before.

## 0.19.0

### Minor Changes

- Two options from uma-farm's F18. `BottomBar`: the raised disc draws `BarTab.badge` like the
  other tabs (hidden at 0, at the disc's top-right on its ring), and the new `BarTab.glow` adds a soft accent halo that
  pulses, still under reduced motion, in the portrait bar and on the landscape rail. Work: `WorkProvider`'s new
  `formatDuration(ms, use)` words every duration the work screens print, by where (`left`, `length` or `ago`), and is on
  `useWork()`; `sizeChipsView` takes an optional format. Without them the markup and the text are 0.18.0's.

## 0.18.0

### Minor Changes

- The landscape layout (KL1), opt-in through `KitStage` from `/ui`: put it inside a game's own stage box and the
  kit lives on that stage. `Sheet` portals into the stage and sizes by it (`cqh`); on a landscape stage it comes in from
  the right edge, the stage's full height, and its drag to close follows the thumb through the stage's turn. `AppFrame`
  becomes a row with `top` as the left rail and `bottom` as the right; `AccountBar` draws the account rail with an optional
  `menu` at its foot, and `BottomBar` the action rail. `PeekPanel` keeps clear of the right inset and reads its swipe on
  the stage. The `*-safe` utilities read a stage's `--inset-*` variables before `env()`, with new `pl-safe` and `pr-safe`.
  `useKitStage` and `toStageDelta` are exported. Without a `KitStage` every piece draws 0.17.0's markup.

## 0.17.0

### Minor Changes

- 82c23db: `ProfileFrame`'s optional `companion`: a second square beside the portrait, the same size (H151). Omitted, the
  markup is unchanged.

## 0.16.0

### Minor Changes

- Add opt-in compact ProfileFrame headers with 64px portraits, wrapping names, inline chips and accessible progress in either header size. Add optional SlotRow/PeekRow onFace callbacks with a named 44pt profile button and an overridable profile word. Existing markup stays unchanged when the new props are absent; the compact lock uses the newly supported 14px icon size.

## 0.15.0

### Minor Changes

- Hub: `TargetModel.pipsAt: 'arch'` hangs a place's pips over its building's top in a half arch, 28 pt (best with four),
  and moves its Ready badge to the building's foot; `PipModel.badge` adds a short tag on a pip's lower left, such as a
  level. Work: `JobSheet.sizeRule` may be a function of the chosen job, `SizeRule.max` caps one recipe's job below its
  kind's most, and a count past the most (a deep link's, or one kept across recipes) lands on the most. Everything is
  opt-in; the defaults are unchanged.

## 0.14.0

### Minor Changes

- a5e55ef: Let a JobSheet preserve its explicitly selected quantity when the recipe changes, while still clamping it to the new recipe's valid maximum.

## 0.13.0

### Minor Changes

- Let games visually dim eligible Uma picker rows and place a job sheet's quantity controls before long authored recipe grids.

## 0.12.0

### Minor Changes

- 6872da5: AccountBar: `tierShifter` makes the tier crest a link of its own. AppFrame: `tint` (`day`, `dusk`, `night`) shifts the accent and washes the Hub map. Both are off by default.

## 0.11.0

### Minor Changes

- c2fc305: `ProfileFrame`: a tab can show a small green dot (`dot`), named by `dotLabel`. Tabs without it draw as before.

## 0.10.0

### Minor Changes

- 43aafd6: `TargetsStrip`: an optional `grade` on each target draws a "G{grade}" chip in the tile's bottom-right corner (the `targetGrade` word), so the same item at different grades tells apart. Targets without a grade draw as before.

## 0.9.1

### Patch Changes

- f499301: Keep the work job sheet's primary button readable in both themes and let games preview their complete stopped-queue restart against settled state.

## 0.9.0

### Minor Changes

- Add complete offline release snapshots, verified private-pack envelopes, compatible cache keys, cancellable held art URLs and responsive atlas frames for SE4. Keep data interpretation in each game.

## 0.8.0

### Minor Changes

- Add `/work`: shared job rows, queues, speed-up and recall, facility upgrades, targets, stopped queues, size chips and
  the job sheet over uma-work state, with game-injected actions, item art and vocabulary.

## 0.7.1

### Patch Changes

- Keep the album Filter button named for assistive technology when compact Uma pickers hide its visible text. Uses the game's existing `filters` words; no prop or layout change (SB6 integration).

## 0.7.0

### Minor Changes

- d01692d: Add the React album subpath: injected Uma art, shared chrome and filters, three virtualized views, bounded preferences, and the reusable Uma picker.

## 0.6.0

### Minor Changes

- 5aaeb93: `/content` (SE2): master data and art through the game's API. `createContentClient({ base, token })` wraps
  uma-data's release client and fetches private packs; release art is checked against the manifest's SHA-256 and kept
  in memory and in Cache Storage under that hash. `ContentProvider`, `useContent`, `useArtUrl`, `usePackUrl`,
  `imagePath`, `AtlasSprite` and `contentProblem`. uma-data loads on first use.

## 0.5.0

### Minor Changes

- b9247da: `/auth` and `/places` (SD2). `/auth`: Google sign-in through Firebase, loaded only by `import()` with the game's
  config (`AuthProvider`, `useAuth`, `loadAuth`, `idToken`, `signIn`, `signOut`; `firebase` is an optional peer).
  `/places`: the frames around both games, filled by each: `BootGates` (splash → sign-in → boot → first launch → start
  page), `UpdateNotice` with the update lifecycle and `criticalAction`, `AccountPage`, `ShelfView`, `ExchangeRows`,
  `ProfileFrame` and `UnlockConfirm`. Every word is a prop with an English default.

## 0.4.0

### Minor Changes

- 5314901: Add the pure `/roster` subpath: the shared album query engine, level and work ordering, master-data row projection,
  and bounded device preferences.

## 0.3.0

### Minor Changes

- - **A plaza crowd.** `plaza.figures` stands up to five small figures (about 44 px) round the plaza spot: the first in front, two behind, two out wide (`CROWD_SPOTS`). Each bobs 2 px on its own beat (`.kit-bob`, off under reduced motion), and the terrain keeps four columns either side clear of props (`CROWD_CLEARING`). One `node` still works as before. Owner, 2026-10-16: "smaller but multiple Uma chibis" on Town Hall.
  - `Clearing`: a terrain clearing takes an optional `r`, its half-width in columns (2 by default).

## 0.2.0

### Minor Changes

- - **The whole screen in an iOS Home Screen app.** iOS 26 sizes a translucent-status-bar web app's viewport a status bar
    short (62pt on an iPhone 17), and draws no fixed content below that line: the empty band under the bottom bar.
    `fillScreen()` makes the document one screen tall, which gives the page the whole screen; `initAppearance()` calls
    it, so games get it at boot. Measured in the iOS 26.4 Simulator.
  - **A docked bottom bar.** Full width, square, flush to the bottom edge, its panel under the home indicator; five equal
    slots; the Play disc rises out of the bar in a notch of the bar's colour; the active tab has a marker on the top edge.
    New utility `pb-bar-safe`; `mb-bar-safe` stays for games that use it.

## 0.1.2

### Patch Changes

- - `HubMap` re-lays its terrain only when places' ids, frames or spots, the plaza's spot or the ground change, never on
    a count or pip tick (`sceneKey`). From uma-racer.
  - With sheets open over each other, only the topmost one answers Escape, whatever `onClose`'s identity. From
    uma-racer.
  - `MotionRoot` takes optional `features`, so tests can pass `domMax` instead of nesting their own `LazyMotion`.

## 0.1.1

### Patch Changes

- Load in plain Node ESM: every relative import in `dist` carries its `.js`, so a game's Vitest can import the kit. The
  build checks each entry.

## 0.1.0

### Minor Changes

- First release (sibling Phase A): the theme in light and dark, primitives (icons, marks, sheets, buttons, tabs,
  appearance and motion settings), the app shell (fixed frame, account bar, bottom bar, place menu, peek panel, place
  header, floating pill, overlay routing) and the Hub map (terrain, scene, place targets, pips, page swipe), shared by
  uma-racer and uma-rpg.
