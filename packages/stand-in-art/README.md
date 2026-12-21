# @luismlorenzana/uma-stand-in-art

Stand-in pictures for Uma Farm, Uma Quest and Uma Cyberpunk, drawn by code (uma-platform P260, track 4 of
[the rebuild](../../docs/ecosystem/program.md)). A Heroine, a foe or a place looks finished before her real art exists, and
the real picture takes the same slot when it lands.

- **Original and anonymous.** Nothing is traced or copied; a person is a figure in her own colours, never a likeness.
- **Light.** No image files: only code, made for the slot that's asked. Load it on demand, never in a first load.
- **Steady.** The same id gives the same picture on every device, every time.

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
| `actions` | `battle`, `field`, `emotes`, `townsfolk`, `all`, or a list of names. **Ask for only what you play:** about 2.5 ms and 0.1 MB of texture a frame |
| `weapon` | Drawn in her hand: `sword greatsword katana axe lance bow staff tome gun cannon wand fan`. Leave it out and her hand is empty with the format's `grip` anchors, ready for uma-art's held items. Real sets work that way |
| `faces` | `left` for the party, `right` for foes, or say |
| `from` | `rear` for the near side of a tactical board |
| `broken` | Cyberpunk: rig parts already gone, of `core nearArm farArm legs visor`. Plate off, scorched, sparking |
| `people` | `human`, `elf`, `devil` or `angel`, for anyone without an Uma's ears and tail |

**The states.** Every battler has these, and answers to each game's own word for them:

| State | Also called | Loops |
|---|---|---|
| `idle` | | Yes |
| `attack` (her weapon's own: `swing`, `thrust`, `shoot` or `cast`) | `act` | No; `impact` or `release` marks the hit |
| `cast`, `guard`, `hop`, `limit` | `phase` | They hold where the format says |
| `hurt` | `hit` | No |
| `broken`, down on one knee | `break`, `rig-break`, `dazzled` | Yes |
| `kneel`, out of the fight | `guttered` | Yes |
| `rise` | `settle`, `reboot-rise` | No |
| `down`, `victory`, `weary` | `win` | `weary` loops |

**Cells.** A Heroine with her hand empty is on the format's 256 cell. With a weapon drawn, and for every foe, the cell is 384,
and 512 for a boss-sized creature. Read `set.cell` and `set.foot`; uma-stage already does.

## Foes: `/foes`

`FOE_SLOTS` is the canon's 90, `foeLook(game, id)` says what a slot looks like, and `RANK_AND_FILE` lists plain ids for each
game's small fry. Ten peoples a game, told apart by silhouette; queens are crowned and larger, Heralds caped.

## Making it

```bash
pnpm --filter @luismlorenzana/uma-stand-in-art test
```

`src/sprites` is a small renderer: a posed 3D mannequin, lit in steps onto a 3-pixel grid, so one pose gives every facing.
`poses.ts` holds the actions, `wardrobe.ts` the outfits, `creatures.ts` the beasts and machines.
