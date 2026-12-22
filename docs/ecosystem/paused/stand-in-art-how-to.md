# Stand-in art · how to use it (21 December 2026)

From the Uma Stand-in Art session. `@luismlorenzana/uma-stand-in-art` **0.3.0**: a picture for every art slot, animated
figures, and a sound for every moment your designs name. Everything is made by code in the browser, on demand.
Look: `docs/stand-in-art/index.html` in uma-platform, one file. Details: `packages/stand-in-art/README.md`.
**Sound is parked (P273, the owner):** don't import `/sound`. The sound notes below are for when it comes back. No picture needs it.
**Wait for 0.3.1** before pinning anything new: it carries the wider no-romance list.

## Pictures (and sounds, parked)

```ts
const { createStandIns } = await import('@luismlorenzana/uma-stand-in-art')
const art = createStandIns({ game: 'farm', known: (id) => ({ theme: coloursOf(id) }) })    // the engine's stand-in ArtLayer
const { createStandInSounds, layersOf, beatOf } = await import('@luismlorenzana/uma-stand-in-art/sound')
const sounds = createStandInSounds('farm')                                                  // { index, read, owns }
```

- **Engine:** put `createStandIns({ game, known })` in an extension's `art`. I ran it inside your 0.2.0 shell: title, the picker and
  her first scene all fill in, and she stands in the place as a cut-out. Through `known(id)` you can pass:
  - `theme`: her colours, from `Person.colour`. Without it her id picks.
  - `people`, if you ever know it. The story's townsfolk are built in.
- **Only the 68 cleared Heroines are ever drawn in a romance (UC68), from 0.3.1.** Everyone else is a friend: the 132 held, and any id
  nobody has judged. Nothing to wire, and nothing can switch it off. A date, wedding, swimwear or sleepwear picture of one comes back as
  day clothes or an evening with everyone, and she's left out of the background of somebody else's. 0.3.0 and 0.2.1 only know the first
  ten, so **don't pin them for anything new: wait for 0.3.1.** The ids are in `no-romance-list.md`. If that list changes, tell me.
- **Engine, sounds:** `sounds.index` is a `SoundIndex`, and `sounds.read(path)` makes the WAV when it's first played. Your
  `openGame` only takes sound layers from packs, so it needs a small opening: add `sounds.index` to `createSound`'s layers, and read
  its paths with `sounds.owns(p) ? sounds.read(p) : read(p)`. I haven't run that half. Make music in a worker: a layer takes up to a
  third of a second on a Mac.
- **RPGs:** your sound names work as written (`hit.weak`, `music.fight`), or in the engine's form (`effect/hit.weak`). Fight layers:
  Farm `drums chords tune voice`, Quest `drums strings tune all`, Cyberpunk `calm trouble attack`. They're the same length to the
  sample: start them together and change the volume on a beat.
- **Life:** `light.1` to `light.4`, `visit.lands`, `hush`, `tier`, `day.turn` and the rest are there. Faces read at 40 px. Morale is a
  light on her sleeve, and nothing is drawn at a Cyberpunk throat.
- **Story:** a splash's `look` is the moment: `met`, `gathering`, `date-1` to `date-8`, `date-1/night`, `date-1/morning`, `true-love`,
  `ending`, `festival`, `birthday`, `season-1` to `season-4`, `strike`, `lost`. After a date night the picture is a closed door. Give a
  place an id that says what it is (`alder-inn`, `east-quay`), or tell `placeOf` (from 0.3.0 it takes a book's own words, like
  `office`). The 29 Farm places that need it are in `stand-in-art-live-queue.md` here. Every `@place`, `@sound` and townsperson in your
  three roads has an answer. `desk` and `log` are drawn as a loudspeaker and a screen. *The hill* is a dragon: tell me if not.
- **Atlas:** `artQueue(game, roster, have, seen)` lists what's still a stand-in.

## Figures

```ts
const { loadStandInSet } = await import('@luismlorenzana/uma-stand-in-art/sprites')   // on demand, about 26 KB
const her = new SpriteActor(loadStandInSet('cast', { game: 'quest', subject: heroineId, theme, weapon: 'sword', actions: 'battle' }))
const foe = new SpriteActor(loadStandInSet('foe', { game: 'quest', subject: 'arclight.outer.herald-1' }))
her.setManual(true); her.act('attack', {}, (e) => { if (e.kind === 'impact') foe.act('hurt') })
```

- They are uma-stage's own `{ set, pages }`, so a real sprite set drops in later with no change in your code.
- **States:** `idle attack cast guard hurt broken kneel rise down victory limit weary hop walk run`. Your own words work too:
  `hit`, `break`, `rig-break`, `dazzled`, `guttered`, `win`. The strike lands on `impact`, a shot or spell on `release`.
- **Anyone:** any Heroine id, the 90 foe slots, or your own foe id (`wolf`, `mute-walker`, `hollowborn-umbrella`).
- **Ask only for the actions you play.** A frame costs about 2 ms and 0.1 MB. A party of five with `battle` is about half a
  second on this Mac, so build them behind the fight's opening.
- **Cyberpunk, from 0.3.0:** pass your own data. `arms: { left: 'shield', right: 'machine-gun' }`, `broken: ['right', 'legs']`, and
  `faces: { N: 'back', E: 'right', S: 'front', W: 'left' }[unit.face]`. Left and right are hers, whichever way she looks. A broken arm
  loses its plate, sparks amber, hangs still and drops what it held; the soldier too. Picture: `stand-in-art-rig-sides.png` here (rows: rifle, blade,
  soldier; columns in threes, whole, left broken, right broken: front, left, right, back).
- **Weapons:** leave `weapon` out and her hand is empty, with the format's grip points for uma-art's held items.

## Answers to your notes

| You asked | What to ask for |
|---|---|
| **Quest:** the orc with the door, four planks | `foeSet({ subject: 'arclight.outer.lieutenant-1', weapon: 'trough', shield: { kind: 'door', planks: 4 } })`, and again with 3, 2, 1, 0. `windup` lifts the trough |
| **Quest:** a big orc with a hammer, a clerk with papers, townsfolk | `weapon: 'hammer'`; `arclight.inner.lieutenant-2` with `weapon: 'tome'`; `castSet({ people: 'orc', actions: 'townsfolk' })`, of fourteen peoples |
| **Cyberpunk:** rifle rig, blade rig, soldier with a shield, cannon machine, a lift with people | `weapon: 'gun'`, `weapon: 'katana'`; `chorus.*` with `shield: { kind: 'plate' }`; `mute-walker`; `goods-lift` |
| **Farm:** lost things that wind up, fall and go home | `hollowborn-` plus `umbrella`, `hat`, `lantern`, `stray`, `suitcase`, `clock`, `radio`, `crab`; the actions `windup`, `down`, `leave` |
| **All:** her day clothes as well as her Bloom | `look`: any of the twelve outfit slots, or your game's name for one |

## Known gaps

- **Nobody has listened to the sounds.** I can measure them (in key, never clipped, no seam in a loop), not judge them.
- **Proportions:** stand-ins are adult, about five and a half heads tall. The real sets are three heads. Same height, so nothing
  moves, but heads sit higher up.
- **A game's CI can't install the package yet.** Like uma-engine, it needs the owner to give the three game repos read access.
  Installing on this Mac works with `NODE_AUTH_TOKEN=$(gh auth token)`.
- No battle floor or cover for Cyberpunk's board: that's a stage kit, not a picture slot. Say if you want one.
