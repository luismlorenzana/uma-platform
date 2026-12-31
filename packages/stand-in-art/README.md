# @luismlorenzana/uma-stand-in-art

Stand-in pictures, music and sounds for Uma Farm, Uma Quest and Uma Cyberpunk, drawn by code (track 4 of
[the rebuild](../../docs/ecosystem/roadmap.md)). A Heroine, a foe or a place looks finished before her real art exists, and
the real picture takes the same slot when it lands.

- **Original and anonymous.** Nothing is traced or copied; a person is a figure in her own colours, never a likeness.
- **Light.** No image files: only code, made for the slot that's asked. Load it on demand, never in a first load.
- **Steady.** The same id gives the same picture on every device, every time.

**The page to look at:** [docs/stand-in-art/index.html](../../docs/stand-in-art/index.html), every slot in all three games, one
file. Made by `pnpm --filter @luismlorenzana/uma-stand-in-art review`; `review:serve` serves it live on port 6500.

## A picture for any slot

```ts
const { createStandIns } = await import('@luismlorenzana/uma-stand-in-art')
const layer = createStandIns({ game: 'farm', known: (id) => ({ theme: coloursOf(id) }) })   // the engine's stand-in ArtLayer
export default { id: 'stand-in-art', art: [layer] } satisfies Extension                     // or: artResolver([authored, layer])
```

`standIn({ game, kind, subject, look, mood })` is the same without a resolver. It always returns `{ url, width, height, focus }`
at once: no waiting, no network, never an error. The frames are the engine's `ART_FRAMES`, so nothing moves when real art lands.

| Kind | `subject` | `look` | Drawn as |
|---|---|---|---|
| `portrait`, `expression` | Anyone, or a foe slot | An outfit slot | Vector, in her colours. Sixteen moods, each with its own face, ears and mark |
| `splash` | Her | The moment: `date-1` to `date-8`, `date-3/night`, `true-love`, `festival`, `strike` … | A place, an hour, and her in it. After a date night there's only a closed door |
| `place` | A place's id; its words pick one of 45 kinds | An hour or a weather: `evening`, `starbell`, `hollow`, `rain` | Vector, five kinds of light a game |
| `map` | `city`, `world`, `arclight-system`, `ship-deck`, `dungeon` … | | No names, no pins |
| `sprite` | Anyone | An outfit slot | A sheet: `stand-` and `walk-` × four facings, six frames |
| `battle`, `foe` | Anyone; a foe slot or id | A pose, an outfit, or both: `awakened/hit` | One still from the animated set, at one size for every pose |
| `icon` | Any id: 156 things, found by their words | | On the game's token; `token: false` leaves it off. `party-3` or `coven-2` gives a crest |
| `fx` | `slash`, `burst-flame`, `rig-break`, `heal` … | | Eight frames in a strip |

| Option | What it does |
|---|---|
| `mark: false` | Hides the "stand-in" tag in the corner. Figures on nothing and effects never carry it |
| `known(id)` | Her two colours and peoples, asked once for everyone |
| `placeOf(id)` | A place's kind. One of `PLACE_KINDS` decides; a book's own word (`work`, `hollow`) is used when the id says nothing. `saysPlace(id)` tells you which ids don't |
| `foe: true` | A portrait or face of a named foe who isn't written as one of the 90 |
| `backdrop` | The layer gives portraits as cut-outs, to stand in a scene. `true` puts her on her game's card; `standIn` alone does that unless told `false` |
| `with: [ids]` | Others in a splash with her, up to four |

**Showing sprites and battle stills larger than they are?** Give the `<img>` `image-rendering: pixelated`.

## What's still a stand-in: the art queue

[`src/slots.ts`](src/slots.ts) lists every kind of picture, with its real size, framing and focus in each game, and who draws it.
`artQueue(game, roster, have, seen)` is that list minus the pictures that exist. As a page:

```bash
pnpm --filter @luismlorenzana/uma-stand-in-art queue farm --heroines ids.json --index art-index.json --seen wanted.json
```

`--index` is the authored layer's art part, `--seen` the resolver's `wanted()`: what players met most comes first.

```ts
const { loadStandInSet } = await import('@luismlorenzana/uma-stand-in-art/sprites')
```

## Fighters and walkers: `/sprites`

A set is the stage's real [sprite format](../../docs/sprites/format.md): the same cell, foot, anchors, events and field names.
A game plays a stand-in and a real Heroine through one path.

```ts
import { SpriteActor } from '@luismlorenzana/uma-stage'
import { loadStandInSet } from '@luismlorenzana/uma-stand-in-art/sprites'

const her = new SpriteActor(loadStandInSet('cast', { game: 'farm', subject: heroineId, theme: { main: 'D94F6B' }, look: 'combat', weapon: 'katana', actions: 'battle' }))
const foe = new SpriteActor(loadStandInSet('foe', { game: 'farm', subject: 'arclight.outer.lieutenant-1' }))
her.setManual(true)
her.act('attack', {}, (e) => { if (e.kind === 'impact') foe.act('hurt') })
```

`castSet` and `foeSet` return the same without a browser: `{ set, pages }`, each page plain RGBA.

| Option | What it does |
|---|---|
| `subject` | A Heroine's id, a townsperson's, one of the 90 foe slots, or your own foe id (`mute-drone`, `wolf`, `hollowborn-stray.nacre`). Any id gets an answer |
| `look` | An outfit slot (`spring` … `pilot`), or your game's own name for it (`farm-work`, `knight-armor`). `combat` when a battler asks for none |
| `theme` | Her two colours from master data. Without them, her id picks |
| `actions` | `battle`, `field`, `emotes`, `townsfolk`, `all`, or a list of names. **Ask for only what you play:** about 2 ms and 0.1 MB of texture a frame |
| `weapon` | Drawn in her hand: `sword greatsword katana axe hammer lance bow staff tome gun cannon wand fan trough`. Leave it out and her hand is empty with the format's `grip` anchors, ready for uma-art's held items. Real sets work that way |
| `faces` | `left` for the party, `right` for foes, or say. `front` and `back` are a board's other two |
| `from` | `rear` turns `left` and `right` away from the viewer |
| `shield` | `{ kind: 'plate' }`, or `{ kind: 'door', planks: 4 }` down to 0 |
| `arms` | Cyberpunk: what each of **her own** arms carries, `{ left: 'shield', right: 'machine-gun' }`. Takes the fight's own words (`rifle machine-gun blade shield plate`) and every `weapon`. The right hand fights unless only the left is armed; `hand` says otherwise |
| `broken` | Cyberpunk: rig parts already gone, of `core left right legs visor`. Plate off, scorched, with an amber spark that stays; a broken arm hangs and drops what it held. `left` and `right` are her own, whichever way she looks. `nearArm` and `farArm` are the viewer's |
| `people` | `human elf devil angel orc fox wolf cat dragon dryad siren rabbit harpy`, for anyone who isn't an Uma |

On a board seen from the south, her facing is `{ N: 'back', E: 'right', S: 'front', W: 'left' }`:

```ts
castSet({ game: 'cyberpunk', subject: id, theme, arms: unit.arms, broken: [...unit.broken], faces: FACES[unit.face], actions: ['idle', 'walk', 'attack', 'hurt', 'kneel'] })
```

**The states.** Every battler has these, and answers to each game's own word for them:

| State | Also called | Loops |
|---|---|---|
| `idle` | | Yes |
| `attack` (her weapon's own: `swing`, `thrust`, `shoot` or `cast`) | `act` | No; `impact` or `release` marks the hit |
| `cast`, `guard`, `hop`, `limit` | `phase` | They hold where the format says |
| `windup`, before she strikes | | Yes |
| `hurt` | `hit` | No |
| `broken`, down on one knee | `break`, `rig-break`, `dazzled` | Yes |
| `kneel`, out of the fight | `guttered` | Yes |
| `rise` | `settle`, `reboot-rise` | No |
| `down`, `victory`, `weary` | `win` | `weary` loops |
| `leave`, turned round and walking off | | Yes; the game moves and fades her |

**Cells.** A Heroine with her hand empty is on the format's 256 cell. With a weapon drawn, and for every foe, the cell is 384,
and 512 for a boss-sized creature. Read `set.cell` and `set.foot`; uma-stage already does.

## Foes: `/foes`

`FOE_SLOTS` is the canon's 90, `foeLook(game, id)` says what a slot looks like, and `RANK_AND_FILE` lists plain ids for each
game's small fry. Ten peoples a game, told apart by silhouette; queens are crowned and larger, Heralds caped.

**Every foe each game fights** is in `FOES[game]`: the 90, then its own rank and file, by the ids its fight asks for
([pillars F5](../../docs/ecosystem/pillars.md#f5-placeholders-everywhere)). Each has a stand-in in every pose.

| Game | Its own ids | Foes in all |
|---|---|---|
| Farm | `hollowborn-<kind>` for the sixteen kinds, `hollowborn-umbrella`, `-suitcase`, `-clock`, and `<element>-coven-<rank>` for a coven woman with no slot | 139 |
| Quest | `soldier-<n>.<court>.<position>` (n 1 to 5, ten peoples) and `dimmed-1` to `dimmed-5`; its officers are the 90 | 145 |
| Cyberpunk | `chorus.<court>.<position>` and `voice.<court>.<position>` for each people's rank and file and lead voice, and `mute-walker`, `mute-turret`, `mute-gate`, `goods-lift` | 114 |

`test/fixtures/<game>-foes.json` is each list as read from the game's code, with where it was read; the tests hold `FOES` to it.
A game can hold its own ids to it the same way: `expect(FOES.farm).toEqual(expect.arrayContaining(idsMyFightAsksFor))`.

**The clash's poses** (uma-engine's `ClashCut`) are `CLASH_POSES`: `attack`, `hit` and `limit` for her, asked as
`battle/<id>/combat/<pose>` (`awakened/limit` for a Bloom), and `attack`, `hit`, `broken` and `down` for a foe. Every id in every
fixture is drawn in each, each pose its own picture. A miss or a heal shows `idle`, and she kneels in `kneel`.

## Music and sounds: `/sound`

Every moment the three RPGs and the relationships design name, made on the spot: about 100 a game, plus music in layers.

```ts
const { createStandInSounds, layersOf, beatOf } = await import('@luismlorenzana/uma-stand-in-art/sound')
const sounds = createStandInSounds('quest')                       // { index, read, owns }: the engine's SoundIndex, and its reader
const layers = layersOf('quest', 'fight')                         // ['music/fight.drums', '….strings', '….tune', '….all']
```

- **Names:** `effect/hit.weak`, `music/fight`, `place/rain`, `ui/choose`; the definitions' own `hit.weak` and `music.fight` work
  too. A name nobody wrote down gets a small chime.
- **Layers** are the same length to the sample. Start them together, silent or not, and change their volume on a beat
  (`beatOf` gives the tempo).
- **In key:** the Farm is in D minor, Quest in E minor and G major, Cyberpunk in F minor. Numbered sounds (`dazzle.1` to
  `dazzle.5`) climb that game's scale, so they always fit the music.
- **Make music in a worker.** An effect takes a few milliseconds. A layer of music takes up to a third of a second on a Mac and
  longer on a phone. Everything here is plain arithmetic, so it runs in a worker as it is.
- `standInSound(slot, game)` gives bare samples for an `AudioBuffer`; `standInWav` gives a file.

## Making it

```bash
pnpm --filter @luismlorenzana/uma-stand-in-art test
```

`src/sprites` is a small renderer: a posed 3D mannequin, lit in steps onto a 3-pixel grid, so one pose gives every facing.
`poses.ts` holds the actions, `wardrobe.ts` the outfits, `creatures.ts` the beasts and machines. `src/draw` is the vector half:
`person.ts` and `face.ts`, `place.ts`, `splash.ts`, `map.ts`, `icon.ts`, `fx.ts`. `src/sound` is a small synthesiser, one tune a
game in `music.ts`, and a recipe for each moment in `effects.ts`.
