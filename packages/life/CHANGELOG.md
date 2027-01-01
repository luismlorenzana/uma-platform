# @luismlorenzana/uma-life

## 5.13.0

### Minor Changes

- aeb6a26: A game can say where its people are, over Life's placement (uma-platform#513): `keepPlaces(game, (state, heroine, part) => Whereabouts | undefined)`, passed once as it starts, the way `keepCalendar` is. `placeOf` asks it after what Life keeps (home, stayed), and Life's own placement fills in wherever it answers `undefined`. Life's Visit, `life/visit`, `whoIsAt` and `datesWith` all follow it, and a port date needs her ashore where the game keeps her. While it's answering, `placeOf` is Life's own, so a game can start from Life's place. `keepPlaces(game)` with no function lets Life place everyone again. A game that passes none plays as before.

  Uma Quest's morning board offers only the towns that are open, and starts on an open one (uma-platform#537): a game's own area that's still shut isn't listed until the save opens it.

## 5.12.0

### Minor Changes

- bff0abc: The place you run: stores take what there is and settle at a game's own beat (uma-platform#509).

  - `stores/take { amounts }` takes what there is of each store, never below nothing, and never refuses a store the game keeps. A store
    that can't pay in full counts one more short, as settling does; paid in full, its count goes. `last` says what changed.
  - `StoresConfig.beat: true` pays the standing order only at `stores/settle`, never at the day's end. Sources and runs still move on
    game days only.
  - `stores/settle { order? }` pays the standing order now, or the named one once, with `last` noting it.
  - `stores/take`, `stores/add` and `stores/settle` are events too, so another rule can send them in the same step; `take()`, `add()`
    and `settleOrder()` are the same as functions.
  - `last` gathers what changed on the day until `stores/seen`. The save's shape is unchanged (version 1), and a game that sends none
    of these plays as before.

## 5.11.0

### Minor Changes

- a8e4bf8: A woman works where her game names: `life/workplace` passes a spot of the game's map and, if it likes, the weekday she rests. She's
  there in the part of the day she works, rests that day and works the rest of the week, and passing nothing puts her back at her cast
  workplace on Life's usual days. A married woman's side of the day at home still wins. Games that send nothing play as before.

## 5.10.0

### Minor Changes

- c618a3c: `placeLife(game, spots, { areas })` takes a game's own areas, after the shared ones; an area or a spot can start shut until the save opens it with `life/open`; an area's residents are there on their own days of the week once it's open (luismlorenzana/uma-platform#491).

## 5.9.0

### Minor Changes

- f2703df: A game can keep someone somewhere: `life/home` puts a married woman at home on her side of the day, at a spot of the game's map, and her work moves round it; `life/stayed` puts one of tonight's supper table at a spot the next morning (luismlorenzana/uma-platform#477).

## 5.8.0

### Minor Changes

- 49599ca: Cyberpunk's ship gets a battery and a flight deck to work in, and `placeLife(game, { area: spots })` lets a game pass its own spots over the shared map (luismlorenzana/uma-platform#479).

## 5.7.0

### Minor Changes

- 9adcc8c: Offer the five date types in a fixed order. Keep the chosen person's available activities together, preview the selected scene, and confirm its exact activity only on Start.

## 5.6.0

### Minor Changes

- bfb6530: Stores and runs, the shared engine for the place you run (#463): `stores(config)` is a module beside Life, made from a game's own
  stores, standing orders, sources and runs. It settles when Life starts a new day, counts days short and never ends the game,
  builds sources up to a cap in game days, brings runs back after their days or fights without failing, gathers everything in one
  action, and shows a ledger before a big fight.

## 5.5.0

### Minor Changes

- a40c201: Each game passes its own bond tuning with `tuneLife(game, overrides)`: what a talk, a meal, a date or a night gives, the pace up
  the road, the visits a part. Anything left out keeps the shared table (`DEFAULT_TUNING`), no other game changes, and nothing is
  saved, so a save plays on under the game's numbers (#460).

## 5.4.1

### Patch Changes

- 92bc208: Her page opening by itself can't be missed any more. While it's about to open, Home shows its wait, not the day: on a slow phone the day
  showed for a moment, and a tap in that moment walked off to a visit and left her page for later.
- Her page is taught once it's open, not on the way to it, so the wait holds until it's there. Taught first, the day still
  showed for the render or more before the way to her page landed (#450). This went out with 5.4.1, which hadn't been
  published yet.

## 5.4.0

### Minor Changes

- 9d7e923: Add an optional reviewed dateLook to activity cards. Show exact date splashes in the shared picker and play view, restore the chosen look on resume, and retain legacy activity selectors and invitation rules.

## 5.3.0

### Minor Changes

- One road to Trusted in every game (canon `pages/bonds.md`, the tiers). Only her trust scene grants Trusted, and the Farm no longer grants it in her third friendship scene. No saved state changes: a Farm Heroine who is already Trusted stays Trusted, and her trust scene still plays and counts as her step. The engagement command's refusal before she asks now reads "She hasn't asked yet.", because she proposes in every game.

## 5.2.0

### Minor Changes

- b23a4e9: Keep date offers within their seasons and keep an unrestricted offer visible. Require an explicit reply to the current invitation before awarding a date or scheduling a private morning. Limit battle memories to participants.
- Use one trust grant, check card availability on display and activation, and keep calendar commitments separate from wedding rewards.

## 5.1.0

### Minor Changes

- e8aa9de: Use the calendar, date wardrobe and battle context for dialogue outfits. Support measured profile crops and reuse one signed expression page per speaker across dialogue lines.

## 5.0.0

### Major Changes

- Keep just the player name in new and existing saves. Remove the profile choice, always use they in player text and accept older saves on device and cloud.

## 4.2.0

### Minor Changes

- Let games supply the saved year-count change day to both date planners. The circular planner displays the year of the selected day.

## 4.1.0

### Minor Changes

- Read each game's year count from its calendar pack, including the starting year and the condition for a second count. Older packs display plain years.

## 4.0.1

### Patch Changes

- Keep the road visit result, including any wager, open while the game's walkable destination loads behind it.

## 4.0.0

### Major Changes

- Any Heroine can be walked to True Love and past it. `isCourtshipRestricted`, `COURTSHIP_LIMIT` and a cast's `courtshipRestricted` are removed, with the words that were kept for them. An older save lets go of both marks it could carry beside her name, that she was closed and that she wasn't written yet, and nothing between the two of you changes. A Heroine the pack has no meeting for is now found before anybody goes to her, so she's never offered and the book says her story isn't here yet. `closestShare` takes only the bonds. Needs uma-engine 2.

## 3.7.0

### Minor Changes

- 38087bf: The record the three games share. Each game fills two sides of it, one from its bonds and one from its battles, and once all six are lit every game offers its true ending. uma-engine has its rules (`fillSides`, `trueEnding`, `sideScene`…). uma-kit's `GameShell` takes `record={() => import('./sides')}` and does the rest: it reports, offline too, puts "The light" in the menu, plays the scene when a side lights and gives the way on when they all have. uma-life counts the bonds for it: `closestShare` and `isFree`.

## 3.6.1

### Patch Changes

- 7d2cfa5: - **A game always opens, or says why it can't.** Leaving it for another address in its first instant could leave every later page on "Opening" for
  good: the browser had frozen the first one while it was still making the database. It's let go of now, and a device that hasn't opened in eight
  seconds gets the screen that says so and tries again.
  - **"Come back to it later", after a lost fight, goes to the title.** It went to the day, which goes straight back to an open scene.
  - **With less movement on, nothing of Life's eases.** Sizes used to change a level at a time.
  - **Her page's tabs are never narrower than a thumb,** with a game's own tab among them.

## 3.6.0

### Minor Changes

- 54ee8d9: **The day can be a place you walk.** `lifeWith({ place: () => import('./city/CityDay') })` puts a game's own place where Life draws its street,
  its people and its tram. It's told who's about and where (`DayPlaceProps`), it opens a visit when you walk up to somebody, and it stays as it
  was while one is open. The day's page folds away under its ribbon. If the place can't load, the day draws its own street.

  A visit has an address, `life/visit/<heroine>`, in every game: a map or a message can open one, and the phone's own way back closes it. Meeting
  somebody new can be left too.

  In uma-stage's `PlaceView`, every mark has room or waits: never under something the game has put over its place, never on top of a nearer
  one, and never half off the screen. `checkPlaythrough` walks up to her when the day is a place.

## 3.5.0

### Minor Changes

- e4dbca7: Her page opens by itself the moment you know anybody, at the end of her own two chapters, and once more when you've met. Before you've
  met it has her name, what the day says of her and where to find her. In all three games that brings it in under minute 8.

  `checkPlaythrough` follows a whole opening to her page and on to the meeting, and `only: 'minutes'` stops once the promises are kept or missed.

## 3.4.0

### Minor Changes

- - **With less movement on, nothing flickers.** Endless animations ran at a hundred times a second. Now they stop.
  - Words that were hard to read against what's behind them: the ship's room names, the days on her page, the channel's count, a road's button, the weather, a festival's morning.
  - Her page's buttons no longer crowd its words at the largest text on the smallest phone.
  - `/farm.css`, so every game loads its own look by the same name.

## 3.3.0

### Minor Changes

- e390998: - **Life's rules load as the game opens,** so they're out of every game's first load. `lifeExtension.module` is now how to load them. For the rules themselves, import `life` from `@luismlorenzana/uma-life`. Needs uma-engine 1.8.

## 3.2.0

### Minor Changes

- - **A festival takes the whole day.** Go with her, with her five or by yourself, stop at four stalls of seven, and do the one thing everybody does at dusk. An ordinary day, and the lights at dusk, is still there.
  - **The smaller festivals too,** from the pack's calendar, and `life/keep-day` for a day a game's own story makes. A pack's `fair/<festival>` gives a festival its own stalls.
  - **No layout fault in a week, at any text size,** at 844×390 and 667×375, in all three games. The screens that are pictures grow their words until the picture's full, and every button is a thumb wide.

## 3.1.0

### Minor Changes

- ccb6dfe: - **The album:** all two hundred, party by party, under Everyone.
  - **Her page** has the ladder of five tiers, her ending once it's played, her party's name, and a Perks page: each perk, whether it's lit, and what she says of it.
  - Uma Quest's chosen town no longer covers the heading on its day, and the chosen tab on her page can be read.
  - The "Stand-in story" mark is for developers only. Needs uma-engine 1.7.

## 3.0.0

### Major Changes

- Names come from the pack. `place/<id>` says what a place is called, and `calendar/year` what the seasons, days and festivals are, and when. Until a pack says, a place reads as its id and the calendar in plain words. Festivals are on the canon's days.

  **To move:** `CALENDARS[game]` is `calendarOf(game)`, `PORTS` is the calendar's `ports`, and `Spot` and `Area` have no `name`: ask `useLife().placeName(id)`. A game that mounts `lifeExtension` changes nothing. Needs uma-engine 1.4.

## 2.2.0

### Minor Changes

- Life keeps the bars by uma-engine's rules, and a battle only drains whoever was in it. Its lines no longer say the bar's name or
  count. Needs uma-engine 1.3.0.

## 2.1.0

### Minor Changes

- Everyone and the calendar are in the shell's menu, so the day's corner keeps only what has news. Needs uma-engine 1.2.0.

## 2.0.0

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

- ceaed5b: Require True Love for personal endings and remove the separate ending pace from game tuning.

## 1.0.0

### Major Changes

- c0a27b6: Use authored portrayal settings for relationship content and artwork. Remove the built-in character lists and the exports that queried them. Existing pack and save formats still work.

## 0.6.0

### Minor Changes

- **Needs uma-engine 0.3.0.** Life shows a new tier itself, through the engine's `earned`: light pours into her frame, the next mark
  sets, and she says what it means in a fight.
- Her ending unlocks after True Love (LF35). Then `after` pieces join her
  talks, and `season` pieces come round once a year.
- Every moment reads in silence: the day turns with shutters and a sunrise, a gold day clunking under the pointer, or a strip that
  lights the ship; and a plan says so where you made it. Sound follows the engine's one switch.

## 0.5.1

### Patch Changes

- **Silent**: Life plays no sound until the owner says so. One line in `src/react/sound.ts` turns it back on.
- From playing a week each of Quest and Uma Cyberpunk: every reply has two wordings; two strangers a day at most, and in Quest
  they come to the town you're in; nothing can be handed over or found on the channel; a birthday on the channel has its own
  lines; and you aren't offered a gift to give one woman when another has asked for it.
- A birthday without a scene no longer falls back on a flirting line. A test reads every line
  they can be given.

## 0.5.0

### Minor Changes

- A whole week. Messages (three a day at most, free), things you find and give, and a date with seven ways to play it: the dance
  and the night out have their own now. The Farm has a desk, Quest has wagers, and Uma Cyberpunk puts into port (LF34).
- The simulator uses Quest's new battle costs: 1 a fight, 2 a hard one, 4 a boss.
- In Quest, whoever's walking with you brings her own news, so her birthday isn't missed, and a town's page is about that town.
- News from a pack shows its title. Two pairs at one table never get the same line.

## 0.4.0

### Minor Changes

- Uma Quest has its own day, look and words. Each morning you pick a town and who walks there with you (LF33), the evening's in a
  tavern, and the calendar is the Crownwheel. Import `@luismlorenzana/uma-life/quest.css` after `life.css`.
- Reads the stand-in story's `tell`, `news`, `out`, `late-birthday` and `festival` pieces. A new pack now reaches a save that
  already knows her.
- Seats at supper can be swapped. The women next to each other end up closest.

## 0.3.0

### Minor Changes

- Uma Cyberpunk has its own day, look and words. It opens at 0140 on a call. The channel is where you talk, eat and spend a night
  before the ship comes; the ship is a dark cutaway that lights up as each five comes aboard; the week is its watch bill.
  Import `@luismlorenzana/uma-life/cyberpunk.css` after `life.css`.
- A Heroine the pack holds back is a friend at most, by the rules (LF32), and her page says that her story isn't here yet.
- Two of a five are never on one line before the ship reaches them, and they all come aboard together.
- A contest to play on a date, and tools as well as kitchen things to pass. Eating, helping and an outing have their own lines.
- Fixed: after "not tonight", the evening ended on the line for staying.

## 0.2.0

### Minor Changes

- All the rules: visits, six moods and six ways to come to her, evenings, a date that keeps its place, plans, gifts, supper
  guests, birthdays, one festival a season, her road, and where all 200 are each day. A save from 0.1.0 is upgraded.
- `/react`: `lifeExtension` for the engine's shell, with the Farm's day, a visit, the evening, three ways to play a date, the
  week on the wall, her page and the book. Quest and Uma Cyberpunk borrow the Farm's look and words until theirs are in.
- A year of simulated players, `pnpm --filter @luismlorenzana/uma-life simulate`, and a demo on port 6300.
- Needs uma-engine 0.2.0.

## 0.1.0

### Minor Changes

- The first rules: each game's calendar and the parts of its day, the four lights and the perks they light, and the `life`
  module, which turns the day, hears a finished scene and a finished battle, and makes the `BondView` an RPG reads.
