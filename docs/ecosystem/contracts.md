# Contracts · what the three games share

> **Status: version 1, 21 December 2026 (P260, P261).** The shapes every track of [the rebuild](program.md) builds against.
> **The code is the truth:** `@luismlorenzana/uma-engine`, in [packages/engine](../../packages/engine/README.md). This page
> explains it. The Uma Engine session owns both. Want a change? Message that session with the reason.

## Use it

```bash
NODE_AUTH_TOKEN=$(gh auth token) pnpm add -E @luismlorenzana/uma-engine
```

Inside uma-platform, a package depends on `"@luismlorenzana/uma-engine": "workspace:*"`. It works in the browser, in Node and
in the games' CommonJS APIs. If you copied shapes from version 0 into your own `contracts.ts`, delete that file and import.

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
| **Scene steps** | 8 | 9, all settled: `place` is new, `battle` can branch on won and lost, `earn` has fixed words | See [scenes](#scenes) |
| **Where a scene is up to** | Not said | One number: how many lines in, given the answers so far | From Uma Quest. It survives a reload and drives the log and replay |
| **A save's journal** | Commands only, replayed on load | Commands, their checkpoint **and** the current state, kept together | Opens at once, and an old journal can't break on new rules |
| **`revision`** | Inside the save | Beside it, in `CloudSave` | It belongs to the server's copy |
| **Rules** | `(state, command) → state` | A `Module` per track, with events between them | Life and each RPG share a save without touching each other's state |
| **`moments`** | Sentences | `{ kind, by, whom }` | A battle has no names or words to write one with |

## The decisions

| | All three games | Why |
|---|---|---|
| **Language** | TypeScript, strict, everywhere: client, API, tools | Already true |
| **Client** | React 19, Vite 7, one state store (Zustand), React Router, Tailwind on the shared theme | Already true; the versions move together from one shared list |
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
| `art` | This layer's picture index (`ArtIndex`), not pieces |

| Kind | Shape | Ids |
|---|---|---|
| `scene` | `Scene` | Everything played as dialogue |
| `line` | `Line`: one line in her voice | `heroine/<id>/perk/<friend, trusted, dating or trueLove>` |
| `person`, `place`, `foe` | `Person`, `Place`, `Foe` | `person/<id>`, `place/<id>`, `foe/<slot>` |
| `date` | `DateCard`: what the calendar offers | `heroine/<id>/date/<n>` |

Need another kind? Declare it, and it's checked and typed like the rest:

```ts
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { festival: { day: number; title: string } }
}
```

### The pieces of a Heroine's road

| Piece | How many | Canon |
|---|---|---|
| `opening-1`, `opening-2`, `gathering` | Her solo chapters, then her five | UC54 |
| `met`, `friend-1..3`, `trusted`, `courtship`, `true-love` | The scenes that earn each tier. `friend-1` earns Friend | UC55 |
| `talk/<tier>/<n>`, `meal/<n>`, `gift/<n>` | Everyday scenes, at least 6 talks a tier | UC32 |
| `date/<n>`, with scenes `date/<n>/invite`, `/night`, `/morning`, `/not-tonight` | 7 at least, one with `anyDay` | UC46, UC48, UC57 |
| `season/<n>`, `birthday`, `festival/<id>` | The calendar's moments | UC33 |
| `perk/<name>` | One line in her voice, four in all | UC34 |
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
| `when`, `is?`, `then`, `else?` | Branches on a choice in this scene, on `<piece id>#<choice>` from an earlier one, or on `fact/<id>` |
| `show` | A full picture over the place. `null` takes it down |
| `move`, `to`, `look?` | Someone comes to the `left`, `center` or `right`, or goes `away` |
| `place`, `time?` | The scene goes on somewhere else |
| `battle`, `won?`, `lost?` | Hands over to the game's battle and waits for its report |
| `earn` | `tier/<tier>`, `perk/<name>`, `ending` or `fact/<id>`. Counted when the scene ends, and only if it was reached |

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
- The resolver counts the stand-ins it served. That list is the art queue.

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
import type { Extension } from '@luismlorenzana/uma-engine/react'      // from 0.2.0

export default {
  id: 'rpg',
  module: rpg,                                                          // your slice and rules
  screens: [{ path: 'rpg', title: 'The Hollow', load: () => import('./Hollow') }],   // opens at /next/rpg
  heroineTabs: [{ id: 'battle', title: 'Battle', load: () => import('./HeroineBattle') }],
  battle: { load: () => import('./StoryBattle') },                      // plays a scene's `battle` step
} satisfies Extension
```

Inside a screen, `useNext()` gives the save, `send(command)`, the art resolver and the names. The Life package exports the same
`Extension`, and the engine session adds it to all three games.

## Where content is served

The same routes in all three games, signed in, from each game's own private bucket (or a local folder):

| Route | What |
|---|---|
| `/api/next/content/<layer>.json` | Which release a layer is on. `<layer>` is `stand-in` or `authored` |
| `/api/next/content/packs/<release>.<hash>.json` | A pack's manifest |
| `/api/next/content/files/<name>.<hash>.<json, webp, png or avif>` | A part or a picture |
| `/api/next/save` | `GET` and `PUT`, by revision |

Locally, put a built pack in the game's git-ignored `content/next/`. The engine's pack builder writes that layout.

## Where code goes

```text
uma-platform/packages/engine          ids, packs, scenes, saves, art resolver, /next shell      (Uma Engine)
uma-platform/packages/life            calendar, bonds, dates, bar, perks, her page              (Uma Life)
uma-platform/packages/stand-in-story  the stand-in packs' source and compiler                   (Uma Stand-in Story)
uma-platform/packages/stand-in-art    the stand-in pictures' generator                          (Uma Stand-in Art)
<game>/apps/web/src/next              the new game: its look, words and settings                 (Uma Engine sets it up)
<game>/apps/web/src/rpg, packages/…   its RPG                                                   (that game's RPG session)
```
