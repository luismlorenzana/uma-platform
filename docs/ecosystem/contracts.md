# Contracts · what the three games share

> **Status: 26 December 2026; uma-engine 1.0.0.** The shapes every packet of the new games ([roadmap](roadmap.md)) builds on.
> **The code is the truth:** `@luismlorenzana/uma-engine`, in [packages/engine](../../packages/engine/README.md). This page
> explains it. Want a change? It's a uma-platform packet, or an issue there with the reason. What each library is for is in
> [architecture](../architecture.md#32-the-libraries).

## Use it

```bash
NODE_AUTH_TOKEN=$(gh auth token) pnpm add -E @luismlorenzana/uma-engine
```

Inside uma-platform, a package depends on `"@luismlorenzana/uma-engine": "workspace:*"`. The main entry works in the browser,
in Node and in the games' CommonJS APIs.

| Import | For |
|---|---|
| `@luismlorenzana/uma-engine` | The shapes, the scene reader, packs and their checks, the art resolver, the rules runner. Pure |
| `…/react` | `GameApp`, `useGame()`, `Extension`, `Picture`, `Presenter`, `Sheet` |
| `…/device` | The save on the device, the content reader, the online save |
| `…/node` | `writePack(folder, files)` and the version check |
| `…/testing` | `playOpening`: plays the first scene like a player, for a game's own test |

## The decisions

| | All three games | Why |
|---|---|---|
| **Language** | TypeScript, strict, everywhere: client, API, tools | One set of tools and habits |
| **Client** | React 19, Vite 7, one state store (Zustand), React Router, Tailwind on the shared theme | The versions move together, from [one shared list](../../packages/engine/versions.json) that each game's own test checks |
| **Rules** | Pure functions with no input or output. Seeded randomness only | Tests, replays and undo come free |
| **Screens** | Menus in React. Places, dungeons and battles on `uma-stage` (HD-2D, Three.js), one version in all three | One look, one set of fixes. No more card-only places |
| **Dialogue** | One player and one full-frame presenter for every scene in every game | Three players became three sets of bugs |
| **Saves** | One model: a journal of commands with checkpoints, in Dexie, synced by revision. Never localStorage | Resume anywhere, replay, and safe updates |
| **Content** | One pack format for story, foes, dates and places, checked when it loads | One importer, one publisher, one set of tools |
| **Art** | One resolver: ask for a slot, get the best picture there is | A missing picture is never a broken screen |
| **API** | One set of routes on uma-server: content, art, saves, health | Three copies drift |
| **What stays apart** | Each game's worlds, rules, balance, combat and look | They must feel like three games |

## Ids

`HeroineId` is her stable actor id from the roster, the same in every game. `FoeSlot` is one of the canon's 90 slots, such as
`arclight.outer.queen`. A `PieceId` is a path: `heroine/<id>/friend-1`. Ids are lowercase letters and digits joined by dots,
dashes or underscores. An id never changes meaning and never holds a name. A save keeps ids only, so words and pictures can
be replaced freely.

## Content packs

Each game has two packs, one per layer. A pack is a manifest (`Pack`) and its parts, every file named by its hash.

- **Two layers.** The stand-in pack covers everything. The authored pack covers what's written. The loader takes the
  authored piece when there is one, piece by piece, and the stand-in otherwise.
- **The same piece ids in both layers.** `heroine/<id>/friend-1` is that scene, whoever wrote it. That's what makes the swap
  safe.
- **A swap never takes anything away**: tiers, perks, dates and endings stay earned. The Journal replays the version
  that was played.
- **Her page shows it:** a small "Stand-in story" mark while any of her road is a stand-in, gone when it isn't.

| Part | Holds |
|---|---|
| `person`, `place`, `foe` | Every name in the game: people, places, foes |
| `heroine/<id>` | Her whole road |
| `party/<n>`, `pair/<n>`, `home/<id>` | A party's pieces, a pair's and a home's |
| `art`, `sound` | This layer's index of pictures (`ArtIndex`) and of sounds (`SoundIndex`), not pieces |

**A road anyone can borrow.** A stand-in pack can hold one road, `heroine/anyone/<piece>`. Any Heroine without a piece of her own
gets it, made out to her: her id in the cast, the questions, the facts and the pictures, and her own four where it says `ally1` to
`ally4`. `heroine/anyone-<temper>/<piece>` is the same piece in another temperament, for whoever has it. Hers takes over piece by
piece. Everyone with a `person/<id>` piece and a `party` can then be met.

**Every Heroine has her whole road,** in all three games. Nothing opens it and nothing holds it back: the canon makes each of them a grown
woman (uma-canon `pages/roster.md` and `pages/heroines.md`, "The lines"), and her consent decides each scene (`pages/bonds.md`).

| Kind | Shape | Ids |
|---|---|---|
| `scene` | `Scene` | Everything played as dialogue |
| `line` | `Line`: one line in her voice | `heroine/<id>/perk/<friend, trusted, dating or true-love>` (`perkPiece` builds it) |
| `person`, `place`, `foe` | `Person`, `Place`, `Foe` | `person/<id>`, `place/<id>`, `foe/<slot>` |
| `date` | `DateCard`: what the calendar offers. A card, never a scene | `heroine/<id>/date/<n>` |
| `party` | `Party`: its five, the one who leads first, its pair and its sister, its wave, its home and its foe | `party/<n>` |
| `release` | `{ parties }`: whose stories a new game may start with | `release/parties` |
| `chapter` | `Chapter`: its steps, what has to be done first, its five, its foes and its journal line | `party/<n>/<chapter>` and the like |
| `calendar` | uma-life's `Calendar`: what the seasons, days and festivals are called, and the festivals' days, big and small | `calendar/year` |
| `fair` | uma-life's `Fairground`: a festival's own seven stalls, and what everybody does at dusk. Without one it has the game's | `fair/<festival>` |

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
| `opening-1`, `opening-2`, `gathering` | Her solo chapters, then her five | [Her opening](http://127.0.0.1:4328/#/bonds) |
| `met`, `friend-1..3`, `trusted`, `courtship`, `true-love` | The scenes that earn each tier. `friend-1` earns Friend, and `trusted` earns Trusted, in every game | [One ladder](http://127.0.0.1:4328/#/bonds) |
| `talk/<tier>/<n>`, `meal/<n>`, `gift/<n>` | Everyday scenes, at least 6 talks a tier | [Her road](http://127.0.0.1:4328/#/bonds) |
| `date/<n>`, with scenes `date/<n>/together` (the evening, if it isn't in the next one), `/invite`, `/night`, `/morning`, `/not-tonight` | 7 at least, one with `anyDay` | [Dates and nights](http://127.0.0.1:4328/#/bonds) |
| `season/<n>`, `birthday`, `festival/<id>` | The calendar's moments | [Her road](http://127.0.0.1:4328/#/bonds) |
| `perk/<friend, trusted, dating or true-love>` | One line in her voice, four in all | [One ladder](http://127.0.0.1:4328/#/bonds) |
| `ending`, `after/<n>` | Her ending, and life after it | [Her ending](http://127.0.0.1:4328/#/bonds) |

**Chapters** are pieces too: `party/<n>/<chapter>`, `pair/<n>/<chapter>`, `home/<id>/<chapter>` or `story/<chapter>`, of kind
`chapter`, with their scenes beside them. Each says its steps, what has to be done first (`after`), its five, its foes, and what
the journal says. A party's own replaces the golden one, and `source` says which it is. **Every piece a game reads from the
golden stories, with its id and its reader, is in [the pieces list](../../packages/stand-in-story/docs/pieces.md).**

### Shared bond rules

See `pages/bonds.md` and `pages/duality.md`. Join a stable source key to its owner. A receipt only releases its own files. Add talks, outings and daily cues separately. Keep the complete choice tree, including response order, flags and ids. A gap uses the existing fallback for its exact key. Changed accepted bytes stop the build. Date numbers are permanent assignments. Never infer them by sorting a menu.

- One road to Trusted in every game: only `trusted` grants it, and `friend-2` and `friend-3` give no tier. A save from before 29 December can hold a Farm Heroine Trusted at `friend-3`; she keeps it, and her `trusted` scene still counts as her step. One tier and one perk. An offer without an earned result gives nothing.
- She proposes, in every game. Before she asks, the engagement command refuses with "She hasn't asked yet." The answer is yes or "not yet".
- The menu and its command share an availability check. Keep one unrestricted offer visible. A job can host a date. Activity and invitation are separate choices. Either explicit reply counts once. Only staying schedules the matching morning.
- Five dates open a proposal. A deferral keeps the offer. Agreement, booking and ceremony have separate effects. Only a completed ceremony earns the last rank. A host can hold the ending for one world condition. Each partner keeps her own progress.
- Journal playback awards nothing. Battle reports preserve the day, plans and ranks. Only participants can contribute charge use or memories.

The rules live in `packages/life/src`. Test with `src/invitation.test.ts` in Life and `tools/packs/test/selections.test.ts` for accepted sources.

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
| `note`, `thread?` | A line for the journal once the scene ends, and one thread home: what's next, in the story's own words. A chapter's last scene writes its chapter's |
| `door` | The night closes at the threshold. The scene fades there, and nothing after it is shown, only given. `checkPieces` refuses anything written past it |

**A talk that waits.** A scene with `opens: { after, at? }` isn't played by the story. Once everything in `after` is done, it's
offered under **Talks** in the menu, with a mark until it's been heard, and at the place `at` names. Party chats and two-woman
chats are these (`party/<n>/chat/<kind>/<n>`). They're free: nothing about them costs a visit or a day. `useChats()` gives a
game's own places the ones that are open.

**Skip** stops at the first line nobody's read, at an answer, at a fight and at a door. The player can let it run to the next
answer in Settings.

Nobody needs placing: one person stands in the middle, two face each other, three share the frame. A `move` keeps someone
where you put them. A fourth takes the first one's place.

`*word*` leans on a word. A new game goes from `opening-1` straight into `opening-2`, with no menu before the first fight.

**Tokens:** The player has a name only. They always use they/them. `{name}`, `{they}`, `{them}`, `{their}`, `{theirs}`, `{themself}` and `{title}` for the player; `{her}` for
the Heroine's name; `{place}`, `{season}` and `{work}`. A capital starts a sentence: `{They}`. `{they|walk|walks}` always uses the first verb. Older saves keep their name and progress when the profile is rewritten. A check refuses a line with a token nobody can fill.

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

### Shared art addresses (v2 rollout)

The authoritative keys are in `packages/art-library/src/art-address.ts`. Authoring, the publisher, the storage
browser and the packer share that code or consume its generated fixtures. A screen still asks for a slot.
The adapter translates it once. Keep the current pack reader until all three clients can consume the new release.

| Section | Slots in display order | Forms |
|---|---|---|
| Seasonal | Spring, Summer, Fall, Winter | base, splash |
| Date | Pajama, Swimsuit, Work, Day Out, Night Out | base, splash |
| Combat | Combat, Combat Awakened | base, splash |
| Other | Registered specials such as Pilot | base, splash |
| Expression | Registered mood, with an explicit variant when required | face, sheet |
| Sprite | Registered motion and its applicable look, loadout and direction | frame, sheet |

Use the universe key, section, slot, opaque stable subject and form in that order. Join fields with
underscores. Inside each field use lowercase ASCII words separated by hyphens. Keep group, tier, display
name, rank, review status and content digest out of the ID. Route enemies, pairs and shared collections
through stable subject keys of their own. Register special slots before use. Keep unrelated collections
in their own namespaces. A sheet lists the source IDs and coordinates of its children.

Example pair for a synthetic album:

```text
uma-farm_date_day-out_demo-1_base
uma-farm_date_day-out_demo-1_splash
```

The approved local tree and published object share the relative path
`character-art/v2/<game>/<section>/<slot>/<subject>/<id>.<sha256>.<format>`.
Use the full digest of the actual file. A selection pins one revision per ID and carries the approved
source digest, crop or frame metadata, and approval reference. A splash pins its exact base ID and digest.
A changed base requires a new pairing check. Keep separately approved uses even if they share bytes.

**Migration.** Match source approval, subject, game and role before assigning a key. The two outing
positions can be reversed. Never infer from an ordinal, label alone or roster order. Reject ambiguous
matches and duplicate active IDs before writing. Check the full inventory and every inbound reference
before retiring an object. A gallery refresh must respect the retirement list even during mixed deployment.
Remove the wedding outfit and its dependents. Preserve ceremony, progress and save facts.

**Dates.** Use the five date labels as the first choice in the relationship pane. Each eligible activity
has one reviewed visual slot. Keep its story selector and activity kind. Selecting a type previews its
matching splash and shows eligible activities within that type. Preserve a partner's own invitation.
Do not start an activity or award progress on preview. Persist the chosen slot with the participant and
activity on confirmation. Render the same splash when resuming the date. An unanswered invitation grants
nothing. Only mutual stay schedules the matching morning. Keep ordinary seasonal bystanders and the existing
night and morning wardrobe. Read legacy saves by the reviewed card mapping. If ambiguous, use the ordinary
portrait and flag the gap. Never show the opposite outing. Gate new packs on all five approved pairs per
eligible subject and game. Verify the browser against the approved bucket listing and run the same five
selection and resume cases in all three clients.


### Dialogue wardrobe and expression pages (current reader)

The shared Life extension reads the saved day when rendering. The four 30-day seasons repeat each year.
An explicit scene or move look wins. Otherwise battle uses combat. The selected date card can specify a
`look`, including swimwear. A date at work uses workwear, other dates and outings use the outing outfit,
and overnight and morning visits use pajamas. Only the participants change. The same rule applies on the
date picker and in the scene. Special looks such as wedding, pilot and awakened need explicit direction.
Unknown or missing context uses the resolver above. Save files store the story state, never image URLs.

An outfit row may include `profileCrop: { baseSha256, left, top, size }` in original pixels. The hash must
match the selected outfit and the square must survive the delivered 3:4 crop. The speaker uses the resulting
normalized frame. Without a measurement the outfit stays visible in the speaker frame. A whole square
expression sits in the corner. A transparent patch on the figure would require separate registration per
outfit. Already painted moods, missing art and stand-ins continue to use the existing portrait alone.

The expressions board for each group carries the same roster and placement revisions as its base board.
`faceEmotes: { schemaVersion: 1, sets: { [subject]: { [mood]: sha256 } } }` selects eleven approved PNGs
per included speaker. Bind each selection to its own actor, world and group. Check the original bytes,
dimensions and digest. An unselected legacy board supplies no page. Never assign a mood by row order.

The packer puts neutral, happy, worried, pouting, tender, flustered, loving, determined, angry, relieved, thinking in row order on one
four-column WebP per speaker. Each 256 px square has four replicated edge pixels on every side.
Each expression slot carries its own source digest and `tile: { version: 1, x, y, size }` in page pixels,
excluding padding. The last cell is empty. Only neutral also has a separate small copy for lists.
Mood changes move the clipping window. Unsupported moods keep the outfit. Use the signed file cache for
the page and both outfit sizes. Ship tile-aware readers in all three games before activating these packs.
Check the full-roster counts in pack coverage independently of first-release coverage and the live pointer.

## Sound

**Switched off for now.** `SOUND_ON` in `packages/engine/src/react/audio.ts` is false, so nothing plays, no sound is
downloaded or made, and no control shows. The calls below still work and do nothing. If your track makes its own sounds or draws its
own mute button, check `useGame().hasSound` first; in an extension's `layers` it's `about.hasSound`. Turning sound on is that one
line and a release.

Ask for a moment, never a file: `music/title`, `place/rain`, `effect/hit-heavy`, `ui/choose`. `music/tender-night` falls back to
`music/tender`, and `light.1` and `light-1` are the same moment. A missing sound is silence, never an error.

```ts
const { sound } = useGame()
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
  sees both, with how far each has come, and picks. The other one is kept.
- **`story/done` says `again`** when a scene has already given everything it gave this time. A "not yet" that becomes a yes another
  day still counts.
- **A running scene or battle finishes on the pack it started with.**
- **A save names its family** (`<game>-v1`), and one of another family is never read as this one. On the device everything of a
  game's is under one name, `uma-<game>-v1`.
- **Changing your slice's shape?** Raise `version` by one and add that step to `upgrade`, from the version before to this one and
  no further. The old save is kept as a copy first ([how](../../packages/engine/README.md#how-a-save-works)).

## The bond half and the battle half

The Life track owns the left side. Each RPG owns the right. They meet at `BondView` and `BattleReport`, and nowhere else.

| Shape | Made by | Says |
|---|---|---|
| `BondView` | Life | Her tier, her romance bar (0 to 100), her lights, her perks earned and lit, and her ties |
| `Battle<State, Move>` | Each RPG | `prepare(order)`, `step(state, move)`, `result(state)`: pure and seeded |
| `BattleReport` | Each RPG | Won or not, who fought, how much of each bar it used, and `moments` |

**The romance bar** is one contract, in uma-engine (`bar.ts`), after the canon's `pages/duality.md`. A game tunes how much, never what:

| | The rule |
|---|---|
| **Reads** | `world.bond(her)` in a rule, `useGame().bond(her)` on a screen. A battle never imports Life. `battleOrder(party, encounter, seed, world.bond)` puts everybody's in a battle's order |
| **Lights** | Friend above 0, trusted above 25, dating above 50, true love above 75. `perks` is what works right now, so read it and don't work it out. `earned` is hers for good, for a screen that shows one waiting |
| **Drains** | By a battle she was in, through `barSpent`, after the fight: what she had at the door is what she fights with. Never by days, and never for a woman who stayed home |
| **Fills** | By time together, and her night fills it to full. A gift never does: there's no way to say it |
| **Empty** | Her base and no perks. Never below it |
| **Its name** | Each game's own, in `BAR_NAMES`, on a screen. No scene says it, or a number |

- **A night, a road or a mission in progress** lives in the RPG's own slice of the save. `Battle` covers one fight.
- `BattleReport` can also say what was `found` and which foes were `freed`.
- `moments` are things worth talking about later: `{ kind: 'covered', by, whom }`. Life turns them into scenes. No battle writes
  a bond.
- Perks have one meaning everywhere: **friend** follows up or covers, **trusted** hands on a turn, **dating** lifts her
  while the bar is full, **true love** is a finisher with the player. Each RPG names and tunes its own.
- Battles never cost a day, and the calendar never blocks one.

### Her page

One Heroine profile in all three games, from the Life track, with a slot each RPG fills:

| Tab | Owner |
|---|---|
| **Her** (portrait, the ladder, the tell of today, her bar, what's next with her, when you can see her) · **Perks** (each one, whether it's lit, and what she says of it) · **Road** (what you've shared, and her ending) | Life |
| **Battle** (her role, loadout, skills, perks as they work in this game) | That game's RPG |
| **Ties** (her party by name, and who she's close to) | Life |

**Everyone** in the menu opens the album: all two hundred, party by party, the one who leads first. A name is there once you've met
her, and everybody has a page.

**Who's released.** The pack's `release/parties` says whose stories a new game may start with, and `library.released()` has their
women. New game asks who comes first when there's more than one, then plays the game's own first scene and runs into hers. **Which
story is golden is never shown to a player:** open the game once with `?dev=1` and this device marks it, and `?dev=0` stops that.
`useGame().dev` says so to your own screens.

## How your track plugs in

The shell finds your screens by itself. You never edit its files. In a game, the battle adds one file:

```tsx
// apps/web/src/battle/extension.tsx
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'rpg',
  module: () => import('@farm/rules/battle').then((m) => m.rpg),        // your slice and rules, loaded as the game opens
  screens: [{ path: 'rpg', title: 'The board', load: () => import('./Board') }],     // opens at /rpg
  heroineTabs: [{ id: 'battle', title: 'Battle', load: () => import('./HeroineBattle') }],
  battle: { load: () => import('./StoryBattle'),                        // plays a scene's `battle` step
    fights: { opening: 'last-lift' } },                                 // the story's word for a fight, and yours
  earned: { load: () => import('./Earned') },                           // shows a new tier (Life's)
  layers: async (about) => ({ art: [...], sounds: [...] }),             // pictures and sounds made in code, loaded as the game opens
} satisfies Extension
```

Inside a screen, `useGame()` gives the save, `send(command)`, your slice (`state('rpg')`), the art resolver, sound and the names.
`path` is the address without its first slash, and `go('rpg/map')` moves there. The Life package exports the same `Extension`,
and each game mounts it beside its own. A screen marked `home: true` becomes the main screen. The shell draws the day and the
menu's button on it, and `menu` adds your places to that menu ([how](../../packages/engine/README.md#in-a-game)).

The shell reads your fight ahead of time, from her first chapter on, and keeps the scene on screen until it's ready. So
`battle.load` may be called before anybody fights, and only once.

**A place you walk** is uma-stage's `PlaceView`, in a screen you load on demand, or as Life's own day: `lifeWith({ place: () => import('./city/CityDay') })` ([how](../../packages/life/README.md#a-day-you-walk)). The place is data in your repo: its kit, ground,
buildings, doors and spots, checked by `parsePlace` and `placesProblems` in your tests. Life says who's where, you hand her in by id,
and her name comes from the pack ([how](../../packages/stage/README.md#a-place-you-walk-0120)).

| Rule | Why |
|---|---|
| **Take nothing new from react-router.** `go` and `path` are enough | Anything a lazy screen adds from a library the game already loads lands in its first load, which stays under 180 KB |
| **`load` every screen on demand,** and your rules with `module: () => import(…)` | The same. Nothing opens until they're here. If they don't come, the game says so and offers to try again, and the save isn't touched. After the first launch they're on the phone, so it opens with no signal |
| **A screen with its own frame says `ownFrame: true`** | uma-stage's `TurnedStage` turns by itself. Otherwise the shell's frame does (`PlaceView` is at home in it), and `useFrame()` has the size, turn and safe areas in uma-stage's own shape |
| **Hold every screen to [one feel](../ux.md)** | Your build plays the game in a real Chrome and fails on a button too small for a thumb, a word that's cut off, covered or hard to read, or a word of ours. Add your own screens to its walk |
| **Keep [the first ten minutes](../ux.md#the-playthrough)** | The same build is played as a person would, and fails when a scene, a fight, her page or the calendar comes too late, or when anything is gone once the app has been closed. Give it your fight and your screens as they land |
| **Style with the shell's variables** (`--ue-accent`, `--ue-panel`, `--ue-display`…) | One look per game |

## Where content is served

The same routes in all three games, signed in, from each game's own private bucket (or a local folder):

| Route | What |
|---|---|
| `/api/content/<layer>.json` | Which release a layer is on. `<layer>` is `stand-in` or `authored` |
| `/api/content/packs/<release>.<hash>.json` | A pack's manifest |
| `/api/content/files/<name>.<hash>.<json, webp, png or avif>` | A part or a picture |
| `/api/save` | `GET` and `PUT`, by revision: the mark of the save it replaces, which only the server sets |
| `/api/health` | The game and the build that answers, open to anyone |

The engine asks for these from 1.0.0, and uma-server answers them from 1.0.0 ([how](../../packages/server/README.md#game)). A
release is `release/<channel>/` in the game's content bucket, and a save is one object an account in its save bucket. The
channels are `dev` and `prod`, each with its own saves. `pnpm pack:release <game> dev` compiles, checks and releases a pack
([how](../../tools/packs/README.md)). Locally, `pnpm pack:build <game> --out <the game>/content/packs` puts one in the game's
git-ignored folder, and the game plays it from its second reload. With no stand-in published, a game plays a small invented scene.

A device plays the packs it kept last time. The newest story comes down in the background, all of its words, and plays from the
next launch, so it's there with no signal too. A build can say which packs it was made with (`GameConfig.packs`), for a new
device to open on.

## What the player sees when two saves differ

Only one side moved: the newer one is taken, quietly. Both moved: a card for each, with the name, the day, the chapter, whom they
know and how well, the scenes finished, and when it was played. The one not picked is kept under **Saves**, with the save from
before every new game, every update, every opened file and the first sign-in.

## The record the three games share

One record for each account, in the Platform's API and not a game's own, because all three write in it. The canon's page on it is
uma-canon `pages/soul.md`. Each game fills two sides: `heart`, from its bonds, and `deed`, from its battles.

| Piece | Where |
|---|---|
| **The rules:** a side is 0 to 1 and only ever fills, and once it's lit it stays lit | uma-engine's `record.ts`, for the API and the games alike |
| **The API:** `GET /api/prism` reads it, and `PUT /api/prism/<game>` with `{ heart, deed }` reports one game's two sides | `platform-api`. The three games' sites may ask it for this and nothing else |
| **Reporting, and the screen** in every game's menu | uma-kit's `GameShell`, with `record={() => import('./sides')}` ([how](../../packages/kit/README.md#the-record-the-three-games-share)) |
| **What lights a game's sides** | The game: its list is in its spec, and `apps/web/src/sides.ts` counts it. A side can fill in small steps, so say how far, not only when |
| **The scenes:** `record/heart` and `record/deed`, once each, when this game's side lights | The pack. A pack without one goes on without it |
| **The true ending:** `story/true-ending/scene`, once every side is lit and `story/ending/scene` has been played | The pack. The shell offers it, on the record's own screen, so leave it out of what your chapters offer |

- **Nobody inside a world names it.** The menu calls it "The light", and so does the screen.
- **It works offline.** What's sent is where the save stands, not what happened, so nothing queues, and a report that comes twice or
  late changes nothing.
- **A new game keeps the record.** It belongs to the player, and the scenes play again for the new save.

## Where code goes

```text
uma-platform/packages/engine          ids, packs, scenes, saves, the art resolver, the shell a scene plays in
uma-platform/packages/life            calendar, bonds, dates, bar, perks, her page
uma-platform/packages/stand-in-story  the golden packs' format, checker and compiler; the roads: uma-story/golden/ (private)
uma-platform/packages/stand-in-art    the stand-in pictures' generator
uma-platform/tools/packs              compiles, checks and releases each game's pack
uma-platform/templates/game           what a game's repo starts from (templates/game/apply.mjs)
<game>/packages/rules                 the game's own rules: its battle (@<game>/rules/battle), and its week's flavour
<game>/apps/web                       the game: its look, its words, its places and its battle's screens
<game>/apps/api                       uma-server, with the game's name in game.env (templates/game)
```
