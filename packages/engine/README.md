# @luismlorenzana/uma-engine

What the three Uma games are built on. [Contracts](../../docs/ecosystem/contracts.md) explains the
shapes, and this code is the truth. Each new game builds on it from its scaffold packet ([the roadmap](../../docs/ecosystem/roadmap.md)).

| Subpath | What |
|---|---|
| `.` | Ids, the player and tokens, art and sound slots, scenes and their reader, packs and their checks, the art resolver, rules, battles, saves. Pure, no dependencies, ESM and CommonJS |
| `/device` | The save on the device (Dexie), the content reader, the online save, and the session that ties them together |
| `/react` | `GameApp` (the whole app, from the title), `useGame()`, `Extension`, `Picture`, `Presenter`, `ClashCut` |
| `/engine.css`, `/themes/<game>.css` | The shared look, and each game's |
| `/sample` | An invented scene per game, played until a stand-in is published |
| `/node` | `writePack`, and the check for `versions.json` |
| `/testing` | `playOpening`: plays from the title through a new game and its first scene, to the menu and back, whichever track draws the screens in between |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.

## In a game

A game mounts uma-kit's [`GameShell`](../kit/README.md#a-games-shell-game), which adds signing in, updates and installing to this
package's `GameApp`. What's on screen is the same in all three games:

| Screen | What's there |
|---|---|
| **Title** | Continue (the day, the chapter, when), New game, Settings. A new version, and saving online, are offered in the corner |
| **New game** | Only a name. The player is always they. Then who comes first, when the pack's `release/parties` has more than one of them (`library.released()`). Then the first scene: the game's `opening`, running into hers, or hers alone |
| **Playing** | The game's main screen, the day in one corner and the menu in another. Nothing else stays on screen |
| **Menu** | The Heroines, the calendar, the Journal, the map, the cross-game record, the game's other screens, Settings, Title. A place the game hasn't got isn't shown |
| **Settings** | Text size and speed, lines that move on, what Skip passes, movement, fight splashes, buzzing, saving online, the game as a file, older saves, installing. What the phone can't do isn't shown |

- **Places in the menu** come from extensions: `menu: [{ at: 'calendar', title: 'Calendar', path: 'life/calendar' }]`. A screen that
  isn't the main one is in it already. `ownDay` on the main screen says it shows the day itself.
- **Going back** closes whatever is on top. `Sheet` does it by itself, `useLayer(close)` does it for anything else that opens over
  a screen, and `back()` from `useGame()` returns to the screen before.
- **A theme is one CSS file.** `engine.css` lists its variables: palette, type, frame and motion. Nothing in the shell has a colour
  of its own, and `theme` puts one game's look on another.

`GameApp` owns every address of the site, and an extension's screens open at their own `path`. It asks the game's API for
`/api/content/…` and `/api/save`, and keeps everything on the device under `uma-<game>-v1`.

**From 0.3 to 1.0:** `NextApp` is `GameApp`, `useNext()` is `useGame()`, `playFirstScene` is `playOpening`, `NextScreen` is
`GameScreen` and `NextDatabase` is `GameDatabase`. `versionProblems(files)` takes no game.

**From 1 to 2:** every Heroine's romance is open, so nothing asks about it, and `artResolver` takes only its layers. What's gone is in the
[changelog](CHANGELOG.md). An older pack plays the same.

## How a save works

A save is one envelope, the same in all three games, around the game's own state:

| Field | What |
|---|---|
| `schema` | The envelope's format |
| `game`, `family`, `owner`, `id` | Whose game it is, and which playthrough |
| `savedAt`, `device` | When it was written, and by which of the player's devices |
| `player`, `packs`, `where` | Name only, the content it plays, and the screen Continue opens |
| `state` | **The game's own,** one slice for each module: `story`, `life`, `rpg` |
| `rules` | The version of each slice in `state` |
| `checkpoint`, `journal`, `seq`, `seed` | How `state` came to be, so it can be replayed and checked |

### Putting your game's state in it

You never read or write the save. Give an extension a `module`, and its slice is saved, sent, restored and shown with the rest:

```ts
export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',                                    // its slice is state.rpg, and its commands start with rpg/
  version: 3,
  start: () => ({ party: [], fuel: 10 }),       // a new game, or an old save that never had it
  apply: (state, command, world) => …,          // the next state, or refuse('…')
  tell: (state) => `Fuel ${state.fuel}`,       // a few words for the save's card
  upgrade: (state, from) => (from === 1 ? addFuel(state) : renameParty(state)),   // 1 to 2, then 2 to 3
}
```

- **Load it as the game opens,** so your rules aren't in its first load:
  `module: () => import('@farm/rules/battle').then((m) => m.rpg)`. The game doesn't open until every module's here. If one
  doesn't come, it says so, offers to try again, and leaves the save as it was. After the first launch they're on the phone.
- **Changed the shape?** Raise `version` by one and add that one step to `upgrade`. A save three versions behind goes through
  three steps in order, so earlier steps never change. Test each with a save of the version it starts from. The save from
  before is kept, and one that can't be upgraded is left just as it was.
- **Changed the envelope?** Add a step to `FORMATS` in `src/game.ts`. The same rule holds.
- **A command is refused or it happens.** `rules.send(save, command, at)` gives the next save or throws a `Refusal` with words
  for the player. The old save is never touched.
- **`state` is always `checkpoint` with `journal` played on it.** Opening needs no replay; tests check the two agree. After 200
  entries the oldest hundred fold into the checkpoint.

### When it saves

- **On the device, at every step.** Every command is written as it happens, so there's no save button and nothing to remember to
  call: a scene, a part of the day and a battle are all in before the next one starts. A write is one transaction. If the tab
  closes in the middle, the last good save is still there.
- **Online, when the game is quiet:** soon after a scene, a day's step or a battle, at most once a minute while a scene is being
  read, and as the player leaves the app. `session.leave()` does it now.
- **Looked at on the title screen,** and when the game comes back to the front. A write names the save it was made from: another
  tab's newer one wins and this tab opens it, and the server refuses a stale one.
- **Without signing in** the owner is `GUEST`, and the game stays on the device. At the first sign-in it becomes the account's.
- **As a file:** `session.toFile()` and `session.fromFile(text)`, on the title's Settings. The file never holds the account's id,
  and opening one keeps the game it replaces.

## The scene player

Every beat of story in every game plays through `Presenter`, and no game writes its own dialogue.

| Part | What it does |
|---|---|
| **A line** | Her face, her name on a plate, the place behind her. A tap shows the whole line, and the next one goes on |
| **Log, Auto, Skip** | Skip stops at the first line that hasn't been read, in any playing of that scene |
| **Answers** | Two to four, always whole and always clear of the toolbar, at every text size. The line under them gives way |
| **The door** | A night ends when it closes. Nothing is on screen with it |
| **Talks** | Short scenes that wait under Talks in the menu. `useChats()` offers a place its own |
| **The journal** | Each scene's line, what's next, and her ending. Every one replays as it was played |
| **A new tier** | Her card, with what the perk is in her own words. A track can show its own |

## Which story a device plays

1. **The packs it kept last time,** or on a new device the ones the build was made with (`GameConfig.packs`, by hash), or
   else the newest.
2. **Once the title is up,** the newest story comes onto the device, every word of it, checked against its hashes. It plays
   from the next launch. Nothing changes under somebody who's reading.
3. **With no signal,** everything that was kept is there. Pictures are kept as they're seen.

A borrowed road is one road in the pack, not two hundred. `heroine/anyone/<piece>` is made out to her as it's read: her id, her
other four in place of `ally1` to `ally4` (her `party/<n>` piece says who), and her temperament's telling from
`heroine/anyone-<temper>/<piece>` where there is one.

A track that needs something from the pack before anything plays, such as a calendar, reads it in its extension's `ready`.

## Which picture a slot shows

1. **Approved art first,** from the exact slot to the nearest one: her look matters more than her mood.
2. **Then a stand-in,** drawn by whoever draws them.
3. **Never a stand-in** for the title, an opening, a promise, an ending or a wedding (`isKeyArt`). `Art.hold` says there's nothing
   to show, and `Picture` draws nothing. In a wedding she's drawn in what she wears every day.

`Picture` loads the small copy when that fills its frame on this screen. A slow one has a still shape in its place, and the last
one stays until the next is ready. `art.wanted()` lists everything that wasn't approved art, most met first.

## Clashes: one blow as still pictures

Every game cuts to the same player for its big blows ([pillars F2, F3](../../docs/ecosystem/pillars.md#f2-one-shared-clash-player)):
Cyberpunk on every attack, the Farm on One More, the all-out attack and the Bloom, Quest on Focus, a Break and the Crowned
Strike. The rules make a `Clash` from what they already know, and `<ClashCut>` from `/react` plays it.

```tsx
import { ClashCut, type ClashCutHandle } from '@luismlorenzana/uma-engine/react'
import type { Clash } from '@luismlorenzana/uma-engine'

const cut = useRef<ClashCutHandle>(null)
// Once, over the fight. It fills its nearest positioned box, and rests the 3D stage while it plays.
<ClashCut ref={cut} stage={{ pause: () => stage.stop(), resume: () => stage.start() }} words={{ broke: 'Break' }} />

const clash: Clash = {
  by: { id: heroineId, side: 'ours', pose: 'attack' },             // look: 'awakened' for a Bloom
  at: [{ id: 'arclight.outer.herald-2', side: 'theirs', hp: { before: 40, after: 12, most: 50 }, weak: true, broke: true }],
  skill: { name: skillName, element: 'flame', kind: 'blade' },
  size: 'full',                                                    // quick, full or big
}
cut.current?.warm(clash)       // as soon as the blow is chosen: its pictures are decoded before it plays
await cut.current?.play(clash) // then step the fight on
```

| Part | What it does |
|---|---|
| **The pictures** | The attacker's `battle/<id>/<look>/<pose>` (her look is `combat` unless the clash says), or a foe's `foe/<id>/attack`; each target in the pose the blow left (`hitPose`: `hit`, `broken`, `down`, `kneel` for ours, `idle` for a miss or a heal). Approved art first, then stand-ins, through the game's resolver like `Picture`. A file that won't open is the drawn card. `clashPictures(clash)` lists them |
| **The motion** | The band and the attacker slide in, she lunges, the screen flashes, the target shakes, the number pops and the hp bar ticks from before to after, then it all fades. Transforms and opacity only. With less movement it only fades |
| **Its time** | `CLASH_TIME`: quick 650 ms, full 1000 ms, big 1600 ms. A tap, Escape, Enter or Space ends it sooner. `play` waits for any clash before it, so a chain plays in turn |
| **Decoding** | `img.decode()` before the first frame, the last eight kept. A picture slower than 300 ms is shown as the drawn card rather than hold up the fight |
| **The stage** | `stage.pause()` as the first clash shows, `stage.resume()` after the last |
| **The setting** | `settings.splashes` (Settings, "Fight splashes"): `full`, `ours` (only our side's blows) or `off`. A clash the setting hides resolves at once. `clashShown(clash, splashes)` says which |
| **The look** | `engine.css`, from the theme's palette. `data-element` and `data-kind` are on `.ue-clash`, so a theme can tint one: `.ue-clash[data-element='flame'] { --clash-tint: … }` |

## Looking at it

```bash
pnpm --filter @luismlorenzana/uma-engine review      # http://127.0.0.1:6200/?game=farm, quest or cyberpunk
```

Once a game has begun, `&saves=two` gives it another device's game to choose between.

In a game's checkout, start its API and web app. To try a stand-in turning into the written scene:

```bash
pnpm --filter @luismlorenzana/uma-engine build
node packages/engine/review/try-swap.mjs farm ../uma-farm/content/packs --authored
```
