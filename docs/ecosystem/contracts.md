# Contracts · what the three games share

> **Status: version 1, 21 December 2026 (P260, P261, P263); uma-engine 0.3.0.** The shapes every track of [the rebuild](program.md) builds against.
> **The code is the truth:** `@luismlorenzana/uma-engine`, in [packages/engine](../../packages/engine/README.md). This page
> explains it. The Uma Engine session owns both. Want a change? Message that session with the reason.

## Use it

```bash
NODE_AUTH_TOKEN=$(gh auth token) pnpm add -E @luismlorenzana/uma-engine
```

Inside uma-platform, a package depends on `"@luismlorenzana/uma-engine": "workspace:*"`. The main entry works in the browser,
in Node and in the games' CommonJS APIs. If you copied shapes from version 0 into your own `contracts.ts`, delete that file and import.

| Import | For |
|---|---|
| `@luismlorenzana/uma-engine` | The shapes, the scene reader, packs and their checks, the art resolver, the rules runner. Pure |
| `…/react` | `NextApp`, `useNext()`, `Extension`, `Picture`, `Presenter`, `Sheet` |
| `…/device` | The save on the device, the content reader, the online save |
| `…/node` | `writePack(folder, files)` and the version check |
| `…/testing` | `playFirstScene`: plays `/next` like a player, for a game's own test |

## What changed from version 0

| | Version 0 | Version 1 | Why |
|---|---|---|---|
| **A pack** | One, with both layers in mind | One pack per layer, and it says which (`source`) | The two are made and published by different tracks |
| **Pointing at a pack** | A release name | `PackRef`: the name and its manifest's hash | Uma Cyberpunk's archives proved a name alone can drift |
| **Finding a piece** | Not said | A part holds every id that starts with its name; the longest name wins | No index to download or keep in step |
| **A piece** | `data` of any kind | Has a `kind`, and each kind has a shape. A track adds its own | Checked when it loads |
| **Names** | Not said | `person/<id>`, `place/<id>` and `foe/<slot>` pieces, and nowhere else | uma-farm and uma-cyberpunk are public |
| **Moods and looks** | Free words | 16 moods and 12 outfit slots, from the art team's own lists | Stand-ins and real art match one for one |
| **`portrait` and `expression`** | Overlapped | A portrait is head to thigh and takes a mood. An expression is her face, square | Both exist in the real art |
| **Scene steps** | 8 | 10, all settled: `place` and `sound` are new, `battle` can branch on won and lost, `earn` has fixed words | See [scenes](#scenes) |
| **Where a scene is up to** | Not said | One number: how many lines in, given the answers so far | From Uma Quest. It survives a reload and drives the log and replay |
| **A save's journal** | Commands only, replayed on load | Commands, their checkpoint **and** the current state, kept together | Opens at once, and an old journal can't break on new rules |
| **`revision`** | Inside the save | Beside it, in `CloudSave` | It belongs to the server's copy |
| **Rules** | `(state, command) → state` | A `Module` per track, with events between them | Life and each RPG share a save without touching each other's state |
| **Sound** | Not there | A slot, like art: `music/tender`, `effect/hit-heavy` | [The first ten minutes](program.md#the-first-ten-minutes) |
| **`moments`** | Sentences | `{ kind, by, whom }` | A battle has no names or words to write one with |

## The decisions

| | All three games | Why |
|---|---|---|
| **Language** | TypeScript, strict, everywhere: client, API, tools | Already true |
| **Client** | React 19, Vite 7, one state store (Zustand), React Router, Tailwind on the shared theme | Already true; the versions move together from [one shared list](moving-over.md#one-list-of-library-versions) |
| **Rules** | Pure functions with no input or output. Seeded randomness only | Tests, replays and undo come free |
| **Screens** | Menus in React. Places, dungeons and battles on `uma-stage` (HD-2D, Three.js), one version in all three | One look, one set of fixes. No more card-only places |
| **Dialogue** | One player and one full-frame presenter for every scene in every game | Three players became three sets of bugs |
| **Saves** | One model: a journal of commands with checkpoints, in Dexie, synced by revision. Never localStorage | Resume anywhere, replay, and safe updates |
| **Content** | One pack format for story, foes, dates and places, checked when it loads | One importer, one publisher, one set of tools |
| **Art** | One resolver: ask for a slot, get the best picture there is | A missing picture is never a broken screen |
| **API** | One set of routes on uma-server: content, art, saves, health | Three copies drift |
| **What stays apart** | Each game's worlds, rules, balance, combat and look | They must feel like three games (UC18, UC23) |

## Ids

`HeroineId` is her stable actor id from the Ranker, the same in every game. `FoeSlot` is one of the canon's 90 slots, such as
`arclight.outer.queen`. A `PieceId` is a path: `heroine/<id>/friend-1`. Ids are lowercase letters and digits joined by dots,
dashes or underscores. An id never changes meaning and never holds a name. A save keeps ids only, so words and pictures can
be replaced freely.

## Content packs

Each game has two packs, one per layer. A pack is a manifest (`Pack`) and its parts, every file named by its hash.

- **Two layers.** The stand-in pack covers everything. The authored pack covers what's written. The loader takes the
  authored piece when there is one, piece by piece, and the stand-in otherwise.
- **The same piece ids in both layers.** `heroine/<id>/friend-1` is that scene, whoever wrote it. That's what makes the swap
  safe.
- **A swap never takes anything away** (UC55): tiers, perks, dates and endings stay earned. The Journal replays the version
  that was played.
- **Her page shows it:** a small "Stand-in story" mark while any of her road is a stand-in, gone when it isn't.

| Part | Holds |
|---|---|
| `person`, `place`, `foe` | Every name in the game: people, places, foes |
| `heroine/<id>` | Her whole road |
| `party/<n>` | A party's pieces |
| `art`, `sound` | This layer's index of pictures (`ArtIndex`) and of sounds (`SoundIndex`), not pieces |

**A road anyone can borrow.** A stand-in pack can hold one road, `heroine/anyone/<piece>`. Any Heroine without a piece of her own
gets it, made out to her: her id in the cast, the questions, the facts and the pictures. Hers takes over piece by piece. Everyone
with a `person/<id>` piece and a `party` can then be met.

- **It's lent to nobody unless the pack says who it isn't for.** The `hold/stand-in` piece lists those Heroines and the few pieces they
  still get. With no such piece, or one that can't be read, nobody borrows. A layer that draws asks `about.friendsOnly(id)`, so their
  stand-in pictures hold the same line.
- **Friendship is the default** (UC68). The same piece can list who has been `cleared`: checked, and passed as an adult in her source
  and in how she's drawn. Anyone it doesn't name is then a friend and never more, so a Heroine nobody has looked at is never
  courted. Being held wins over being cleared, and a pack with no such piece courts nobody.
- **They stay friends whoever wrote the scene** (UC68). For a held Heroine the library never finds a courtship, a date or anything past
  Trusted, in either layer, and no scene can give her those tiers or perks. Whatever a screen asks for, no art layer is
  asked for a picture of her on a date, at a wedding, or in swimwear or sleepwear.

| Kind | Shape | Ids |
|---|---|---|
| `scene` | `Scene` | Everything played as dialogue |
| `line` | `Line`: one line in her voice | `heroine/<id>/perk/<friend, trusted, dating or true-love>` (`perkPiece` builds it) |
| `person`, `place`, `foe` | `Person`, `Place`, `Foe` | `person/<id>`, `place/<id>`, `foe/<slot>` |
| `date` | `DateCard`: what the calendar offers. A card, never a scene | `heroine/<id>/date/<n>` |
| `hold` | `Hold`: who the borrowed road isn't for | `hold/stand-in` |

Need another kind? Declare it, and it's checked and typed like the rest:

```ts
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { festival: { day: number; title: string } }
}
```

**Making one:** `checkPieces(pieces)` says everything wrong in words an author can act on. `buildPack({ game, source, release,
pieces, art, sound })` gives the files, the same bytes for the same input. `writePack(folder, files)` puts them where a game
serves them.

### The pieces of a Heroine's road

| Piece | How many | Canon |
|---|---|---|
| `opening-1`, `opening-2`, `gathering` | Her solo chapters, then her five | UC54 |
| `met`, `friend-1..3`, `trusted`, `courtship`, `true-love` | The scenes that earn each tier. `friend-1` earns Friend | UC55 |
| `talk/<tier>/<n>`, `meal/<n>`, `gift/<n>` | Everyday scenes, at least 6 talks a tier | UC32 |
| `date/<n>`, with scenes `date/<n>/together` (the evening, if it isn't in the next one), `/invite`, `/night`, `/morning`, `/not-tonight` | 7 at least, one with `anyDay` | UC46, UC48, UC57 |
| `season/<n>`, `birthday`, `festival/<id>` | The calendar's moments | UC33 |
| `perk/<friend, trusted, dating or true-love>` | One line in her voice, four in all | UC34 |
| `ending`, `after/<n>` | Her ending, and life after it | UC56 |

Party pieces (`party/<n>/strike`, `lost`, `lieutenant`, `crossing`…) and foes follow the same rule.

### Scenes

```ts
{ title: 'The long way round', place: 'mill-bridge', cast: ['actor-0'], steps: [
  { narrate: 'The bridge lamps come on one at a time.' },
  { say: 'her', line: '{name}. You walked.', mood: 'happy' },
  { choice: 'answer', options: [
    { id: 'yes', label: 'I wanted to.', then: [{ say: 'her', line: 'Good. So did I.', mood: 'shy' }] },
    { id: 'not-yet', label: 'The tram was full.' } ] },
  { when: 'answer', is: 'yes', then: [{ earn: 'tier/friend' }] } ] }
```

| Step | What it does |
|---|---|
| `say`, `line`, `mood?`, `thought?` | She speaks. `say` is a cast id, or `her` for the scene's Heroine |
| `narrate` | The world speaks |
| `choice`, `prompt?`, `options` | The player answers. The one way the player speaks |
| `when`, `is?`, `then`, `else?` | Branches on a choice in this scene, on `<piece id>#<choice>` from an earlier one, on `fact/<id>`, or on `tier/<tier>`: whether she's that close to you, or closer |
| `show` | A full picture over the place. `null` takes it down. Its subject can be `her` |
| `move`, `to`, `look?` | Someone comes to the `left`, `center` or `right`, or goes `away` |
| `place`, `time?` | The scene goes on somewhere else |
| `sound` | `music/…` and `place/…` go on until the next one, and `quiet` stops them. `effect/…` plays once, with the next line |
| `battle`, `won?`, `lost?` | Hands over to the game's battle and waits for its report. With no `lost` steps, a lost fight can be tried again |
| `earn` | `tier/<tier>`, `perk/<friend, trusted, dating or true-love>`, `ending` or `fact/<id>`. Counted when the scene ends, and only if it was reached |

Nobody needs placing: one person stands in the middle, two face each other, three share the frame. A `move` keeps someone
where you put them. A fourth takes the first one's place.

`*word*` leans on a word. A new game goes from `opening-1` straight into `opening-2`, with no menu before the first fight.

**Tokens:** `{name}`, `{they}`, `{them}`, `{their}`, `{theirs}`, `{themself}` and `{title}` for the player (UC35); `{her}` for
the Heroine's name; `{place}`, `{season}` and `{work}`. A capital starts a sentence: `{They}`. `{they|walk|walks}` picks the verb
that agrees. A check refuses a line with a token nobody can fill.

## Art

Every screen asks for a slot, never for a file: `resolve({ kind: 'portrait', subject: id, look: 'pajamas', mood: 'shy' })`.

1. **The authored picture,** exactly as asked.
2. **The nearest authored one:** the same look in neutral, then her base look in that mood, then her base look in neutral. For
   a place, the day view.
3. **The stand-in,** looked for in the same order.
4. **A drawn placeholder** with the slot's shape, so nothing is ever missing.

- `ART_FRAMES` has the frame each kind is laid out in. A picture may be larger, never another shape, so a layout never moves
  when real art lands.
- `MOODS` and `LOOKS` are the art team's own lists. A game's outfit fills the slot: `workwear` is Farm Work, Mining Work or
  Mechanic Work.
- `cutout: true` on a file says it's a figure on nothing. Without it, a painted background is melted into the place.
- The resolver counts the stand-ins it served. That list is the art queue.
- A layer can also be code: an extension's `art` draws what it's asked for.

## Sound

**Switched off for now (P273).** `SOUND_ON` in `packages/engine/src/react/audio.ts` is false, so nothing plays, no sound is
downloaded or made, and no control shows. The calls below still work and do nothing. If your track makes its own sounds or draws its
own mute button, check `useNext().hasSound` first; in an extension's `layers` it's `about.hasSound`. Turning sound on is that one
line and a release.

Ask for a moment, never a file: `music/title`, `place/rain`, `effect/hit-heavy`, `ui/choose`. `music/tender-night` falls back to
`music/tender`, and `light.1` and `light-1` are the same moment. A missing sound is silence, never an error.

```ts
const { sound } = useNext()
await sound.load(['effect/hit-heavy', 'effect/hit-weak', 'music/fight'])   // while the fight opens
sound.music('music/fight', ['drums'])                                       // the layers you hear
sound.music('music/fight', ['drums', 'tune'])                               // the tune joins, on the beat
sound.play('effect/hit-heavy')
```

- **Music in layers** has a file each, all the same length: `music/fight.drums`, `music/fight.tune`. They start together, and only
  their loudness changes. `bpm` on the file puts that on the beat. `once` is for music that ends.
- **The player sets a level and a mute** for music, places, effects and buttons, and one mute for everything.
- **On the phone:** the first tap wakes it, the ring switch silences it, the player's own music keeps playing, and it goes quiet when
  the game leaves the screen.

## Rules and saves

Each track writes one **module**: a slice of the save and the pure rules that change it.

```ts
import { refuse, type Module } from '@luismlorenzana/uma-engine'

export const life: Module<LifeState, LifeCommand> = {
  id: 'life', version: 1,
  start: () => ({ day: 1, bonds: {} }),
  apply: (state, command, world) => {
    if (command.type === 'life/sleep') return { state: { ...state, day: state.day + 1 } }
    return refuse('Not something you can do here.')
  },
  hear: (state, event) => (event.type === 'battle/done' ? spend(state, event.report.barSpent) : state),
}
```

- A command that can't apply is **refused, with a reason in plain words,** and nothing changes. It's never half-applied.
- **A rule knows only its state, the command and `World`:** the player, the moment it was made, seeded rolls, and other
  modules' state to read. No clock, no storage.
- **Modules talk through events.** The engine sends `story/done` when a scene ends, with what it earned. An RPG sends
  `battle/done` with its report. Life hears both.
- **Two tabs or two phones can't both win.** A write names the revision it read. When two devices really differ, the player
  sees both, with the day and the time of each, and picks. The other one is kept.
- **`story/done` says `again`** when a scene has already given everything it gave this time. A "not yet" that becomes a yes another
  day still counts.
- **A running scene or battle finishes on the pack it started with.**
- **New saves have their own family** (`<game>-next`). Live saves are never read, moved or written by `/next`.
- **Changing your slice's shape?** Raise `version` and add `upgrade`. The old save is kept as a copy first.

## The bond half and the battle half

The Life track owns the left side. Each RPG owns the right. They meet at `BondView` and `BattleReport`, and nowhere else.

| Shape | Made by | Says |
|---|---|---|
| `BondView` | Life | Her tier, her bar (0 to 100: Spark, Vow or Morale), and which perks are earned and lit |
| `Battle<State, Move>` | Each RPG | `prepare(order)`, `step(state, move)`, `result(state)`: pure and seeded |
| `BattleReport` | Each RPG | Won or not, who fought, how much of each bar it used, and `moments` |

- **Which perks are lit is Life's,** the same in all three games: her bar is four lights, and each perk needs one more. Read
  `perks`, don't work them out. Life also adds `ties` and `lights` to `BondView`.
- **A night, a road or a mission in progress** lives in the RPG's own slice of the save. `Battle` covers one fight.
- `BattleReport` can also say what was `found` and which foes were `freed`.
- `moments` are things worth talking about later: `{ kind: 'covered', by, whom }`. Life turns them into scenes. No battle writes
  a bond.
- Perks have one meaning everywhere (UC34): **friend** follows up or covers, **trusted** hands on a turn, **dating** lifts her
  while the bar is full, **true love** is a finisher with the player. Each RPG names and tunes its own.
- Battles never cost a day, and the calendar never blocks one (UC32).

### Her page

One Heroine profile in all three games, from the Life track, with a slot each RPG fills:

| Tab | Owner |
|---|---|
| **Her** (portrait, tier, bar, what's next with her, stand-in mark) · **Road** · **Dates** · **Journal** | Life |
| **Battle** (her role, loadout, skills, perks as they work in this game) | That game's RPG |
| **Wardrobe** · **Ties** (her party, sisters and picks) | Life |

## How your track plugs in

The shell finds your screens by itself. You never edit its files. In a game, an RPG session adds one file:

```tsx
// apps/web/src/rpg/next.tsx
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'rpg',
  module: rpg,                                                          // your slice and rules
  screens: [{ path: 'rpg', title: 'The Hollow', load: () => import('./Hollow') }],   // opens at /next/rpg
  heroineTabs: [{ id: 'battle', title: 'Battle', load: () => import('./HeroineBattle') }],
  battle: { load: () => import('./StoryBattle'),                        // plays a scene's `battle` step
    fights: { opening: 'last-lift' } },                                 // the story's word for a fight, and yours
  earned: { load: () => import('./Earned') },                           // shows a new tier (Life's)
  layers: async (about) => ({ art: [...], sounds: [...] }),             // pictures and sounds made in code, loaded with /next
} satisfies Extension
```

Inside a screen, `useNext()` gives the save, `send(command)`, your slice (`state('rpg')`), the art resolver, sound and the names.
`path` is the address below `/next`, and `go('rpg/map')` moves there. The Life package exports the same `Extension`, and the
engine session adds it to all three games. A screen marked `home: true` becomes the main screen.

| Rule | Why |
|---|---|
| **Take nothing new from react-router.** `go` and `path` are enough | Anything a lazy screen adds from a library the live game already loads lands in the live game's first load |
| **`load` every screen on demand** | The same |
| **A screen with its own frame says `ownFrame: true`** | uma-stage's `TurnedStage` turns by itself. Otherwise the shell's frame does, and `useFrame()` has the size, turn and safe areas in uma-stage's own shape |
| **Style with the shell's variables** (`--ue-accent`, `--ue-panel`, `--ue-display`…) | One look per game |

## Where content is served

The same routes in all three games, signed in, from each game's own private bucket (or a local folder):

| Route | What |
|---|---|
| `/api/next/content/<layer>.json` | Which release a layer is on. `<layer>` is `stand-in` or `authored` |
| `/api/next/content/packs/<release>.<hash>.json` | A pack's manifest |
| `/api/next/content/files/<name>.<hash>.<json, webp, png or avif>` | A part or a picture |
| `/api/next/save` | `GET` and `PUT`, by revision |

The routes are `NextModule` in uma-server 0.3.0. In a bucket, everything sits under the game's `next/` folder, below. Locally, `writePack` puts a pack in
the game's git-ignored `content/next/`, and the game plays it on the next reload. With no stand-in published, `/next` plays a
small invented scene.

### Publishing a story to a live game

One command, on this Mac, from uma-platform:

```bash
pnpm next:publish              # builds, checks and says what would change; uploads nothing
pnpm next:publish --yes        # the same, then uploads
pnpm next:publish quest --yes  # one game
```

It builds the stand-in stories with the 200 names, refuses a pack where a Heroine has no opening or a friend (UC68) would be
courted, uploads the new files and writes the pointer last. The game plays it on the next reload, with no deploy. Files
from before stay, because a save may still be on them. Uma Life's list of friends and the story's have to agree, or nothing goes up.

| Game | Where |
|---|---|
| Uma Farm | `gs://uma-farm-content/next/` |
| Uma Quest | `gs://uma-quest-content/next/` |
| Uma Cyberpunk | `gs://uma-platform-content/campaign/cyberpunk/next/`: its account may read only its own folder in the shared bucket |

To go back to the release before, publish that release's folder again: `pnpm next:publish farm --from <folder> --yes`.

## What the player sees when two saves differ

Only one side moved: the newer one is taken, quietly. Both moved: a card for each, with the name, the day, the scenes finished
and when it was played. The one not picked is kept under **Saves**, with the save from before every new game and every update.

## Where code goes

```text
uma-platform/packages/engine          ids, packs, scenes, saves, art resolver, /next shell      (Uma Engine)
uma-platform/packages/life            calendar, bonds, dates, bar, perks, her page              (Uma Life)
uma-platform/packages/stand-in-story  the stand-in packs' source and compiler                   (Uma Stand-in Story)
uma-platform/packages/stand-in-art    the stand-in pictures' generator                          (Uma Stand-in Art)
<game>/apps/web/src/next              the new game: its look, words and settings                 (Uma Engine sets it up)
<game>/apps/web/src/rpg, packages/…   its RPG                                                   (that game's RPG session)
```
