# pixel-art

Draws the Uma games' original pixel art from code: no dependencies, no hand-edited image files (architecture §5, P35).

```bash
pnpm art:draw
```

It writes all 320 material icons (16 families × 10 raw + 10 refined, in `src/items/index.ts`), the Speed Ticket, ten tonics,
31 made items and uma-farm's four ranch goods,
as 32×32 PNGs to
`assets/items/<family>/<id>.png`, plus `assets/previews/items.png` (a 3× contact sheet) and
`assets/previews/items.html` (named cards at 3× and 1×). The same code always draws the same pixels.

## How an icon is made

| Module | Does |
|---|---|
| `png.ts` | A small PNG encoder (8-bit RGBA, `node:zlib`) |
| `color.ts` | Six-tone ramps: outline, deep shadow, shadow, base, light, highlight. Shadows turn cool and highlights warm |
| `shape.ts` | Masks (ellipse, circle, polygon, union, subtract). `shadeDome` lights any silhouette like a sphere, using a distance transform. `cutStone` + `shadeFacets` shade cut objects facet by facet, ranked so each one shows a full light-to-dark spread |
| `sprite.ts` | The grid of (ramp, tone) cells. Rendering adds the drop shadow, a selective outline (each edge takes the darkest tone of what it borders) and glints |
| `rng.ts` | Seeded randomness, so every run is identical |
| `items/*.ts`, `items/refined/*.ts` | One painter per item, in the order of uma-rpg's catalog (`docs/design/items.md`); `items/index.ts` lists the families |

**Shared rules:** light comes from the top left. Every object has a 1 px outline and a soft shadow. Legendary grades
(9–10) get glints.

The item catalog (names, families, grades) is uma-rpg game design and lives there. The art lives here so any game can
use it.

## The cabins' furniture, keepsakes and gifts (uma-cyberpunk CY14)

`cabins/` draws uma-cyberpunk's 48 cabin items (P164) as two new families, keyed by the game's item ids:
`cabin-icons` (all 48 at 64 px) and `cabin-room` (the 30 furniture pieces at room size for its 640 × 360 diorama).
`cabins/items.ts` copies the game's item table (ids, names, slots, styles, `DECOR_COLORS`) from uma-cyberpunk's
`packages/domain/src/cabins/items.ts` at 891e50e. Original prop art: no Uma, no person, no master data.

| Module | Draws |
|---|---|
| `kit.ts` | The **Pen**: one piece on a 64-unit box at any cell size, so the same geometry is native pixels at 64, 96 and 150 (never a resampled image). Snapped rectangles (equal widths stay equal), strokes and hairlines, a linear-time `dome`, `cylV`/`cylH`, a 3/4 `box`, `halo` (a soft ring of a light's colour: one pixel at 64, two at room size, fainter where it falls on a surface) and `wash` (beams, light pools, holograms; kept off the cell's outer ring) |
| `look.ts` | A style's materials: the body from its base colour (lifted for the night wall), the accent as paint (`trim`) and as light (`light`), tinted cloth and metal |
| `beds.ts`, `desks.ts`, `walls.ts`, `floors.ts`, `lights.ts` | One painter per style per slot (30) |
| `keepsakes.ts`, `gifts.ts` | Six keepsakes and twelve gifts, 64 px only |
| `atlas.ts`, `preview.ts`, `build.ts` | Packing and frames, the review sheets and mock cabins, the files |

**The look:** night and neon. Dark, cool shadows (the ramps turn blue as they darken); each style's accent glows only
where the piece is a light (tubes, LEDs, screens, a candle, lanterns, fireflies), with its halo; the shared selective
outline stays dark. Seen from the front and a little above, light from the top left, a soft contact shadow under
standing pieces; wall pieces face on; rugs lie flat as parallelograms whose back edge leans right. Each line reads as a
set by its `DECOR_COLORS` pair. The Quilted Bed is seen from its foot (a side-on headboard is only a sliver); the
other beds stand side on, head to the left.

**Sizes and packing.** `cabin-icons` is 512 × 384: 64 px cells, eight across, in the item table's order (30 furniture,
6 keepsakes, 12 gifts). `cabin-room` is 900 × 642, one row per slot, styles left to right (Neon, Classic, Cozy,
Sporty, Tech, Wild): beds at y 0, desks at y 150 and floors at y 300 in 150 px cells; walls at y 450 and lights at
y 546 in 96 px cells (those two rows are 576 wide; the rest of them is empty).

**Mount and foot.** Beds, desks and floors are `floor`; wall pieces `wall`; the lights hang from the `ceiling` (their
wires or track reach two units from the cell's top, so hang one by its cell's top) except the Classic Brass Lamp, a
`wall` sconce. `foot` is the lowest solid row of a piece and the span of its two lowest rows, in cell pixels: where a
bed or a desk meets the floor (put `foot.y` on the floor line), and for a wall or ceiling piece its bottom edge. A rug
lies flat, so its foot is its whole cell: `{ x: 0, y: 149, w: 150 }`.

**Previews** (`pnpm art:draw` writes them): `cabin-icons-{night,light}-{1x,2x,4x}.png` (the six lines as sets, then the
keepsakes, then the gifts in two rows), `cabin-room-{1x,2x}.png` (each line at room size on a common baseline),
`cabin-diorama-<style>.png` (a plain code-drawn 640 × 360 cabin with that full line placed by `mount` and `foot`, and a
keepsake icon on a ledge) and `cabins.html`, which names every piece at both sizes.

`cabins.test.ts` checks every id once at its size in each atlas with its fields, both atlases against fresh draws,
determinism, every cell's outer pixel ring transparent (outline, halo, shadow and light included), each furniture
piece carrying its style's accent at both sizes, silhouettes at least 25% apart within each slot (at both sizes),
within each line and among the keepsakes and the gifts, each foot inside its cell on its lowest solid row (a rug's
the whole cell), the uma-art exports and the previews. Every other family's files are unchanged.

## Collections buildings (H156, 2.20.0)

`buildings/collections.ts` appends the Gallery, Trials and Drills after the 51 published places. The native 48px
kit, top-left light, selective 1px outline, soft contact shadows and ground line 44 stay. The **288×432** atlas does
not grow: the three last cells are `(144,384)`, `(192,384)` and `(240,384)`, with no smoke anchors.

The Gallery is a narrow stone chapel with a steep slate front gable, low buttresses, a dark arched door and a large
rose window. Eight lead-divided petals carry ruby, sapphire, topaz and amethyst; the static window glow is alpha 32.
Its narrow silhouette differs from the older Chapel's, rather than relying on the glass colour. Trials is an open
oval proving ring: a low stone wall around sand, two banners and a sword/spear rack beside a clear gate. Drills is
an open timber shed, two straw dummies, three wooden logs with end grain, and a hanging brass bell with a clapper.

`testing/legacy-h156-2.19.0.json`, captured before drawing and checked against the release tag, freezes all 51 older
records and cutouts, the whole sheet outside the three previously empty cells, all 18 other atlas files and 90
dedicated preview PNGs. Historical count guards advance to 54; H135's old empty-cell mask and H141's cross-family
freeze defer precisely these three cells and the two general overviews to H156's new baseline.

`collections-buildings-{1x,2x}.png` compare Gallery / Trials / Drills above Healer Sanctum / Scenario Gate / Rift,
on the places' own ground. `buildings.html#collections` names the rows; its cards keep every legacy frame, while
its review map places the Gallery where the Observatory stood. Only the general building PNGs/HTML update;
older dedicated comparisons stay exact. `collections-buildings.test.ts` checks native cells, glows at alpha ≤65
and two pixels clear of edges, no smoke, repeated pixels, motifs, and ≥25% silhouette difference against six
neighbours and each other. RPG H158 owns the pin and actual game placements.

## The Healer Sanctum (H135)

`buildings/sanctum.ts` appends a white-stone open temple after the trios: three wide steps, four columns, a sun
pediment and gold/violet braziers. Its side bays are transparent; the dark cella stays behind the middle columns.
Both static `glow()` fields use alpha 65 and remain two pixels clear of every edge. No smoke is returned.

`testing/legacy-h135-2.16.0.json` freezes the 50 older records and whole sheet (the newly occupied empty cell zeroed),
both healer halls' cutouts and older building comparisons. The sheet remains 288×432, 51 frames; older trios use
their fixed 42–50 slice. `sanctum.test.ts` checks legacy pixels, native geometry, smoke, edge/glow clearance,
determinism and ≥25% silhouette difference from six neighbouring halls. `sanctum-preview.ts` writes the dedicated
keep/temple/chapel comparison at 2×; all other old previews except the general buildings sheets/HTML stay exact.

## Wilds trios (H113)

`src/buildings/trios.ts` appends five open timber trade sheds and three enclosed forges after every older frame.
The sheds share their roof, awning, bench and sign construction; each trade paints its own tools, materials and
sign pictogram. Weapon Forge carries a sword/axe/lance rack, Tome Forge a slate gable and open-book lectern,
and Charm Forge a warm brick kiln and pendant rail. Only Mine Workbench and the three forges return smoke.

`legacy-h113-2.13.0.json` freezes all 42 older frame records and individual RGBA cutouts before the sheet grows
to 288×432 (50 frames). `trios.test.ts` checks the baseline, append coordinates, painters, smoke, edges and
colour-independent silhouettes. No old painter changes.

`trios-preview.ts` composes fifteen buildings in the five requested gather/refine/make rows on a 17×30 review
grid, reusing the Wilds' ground/path painters. Roads connect all doors and bypass the middle sheds without entering
footprints or closing 2×2 road blocks. The existing buildings PNG/HTML previews use this Wilds mock; standalone
`wilds-trios-{1x,1.5x,3x}.png` and `buildings-contact-3x.png` aid review. HTML labels are 112px wide at 1.5×.
This composition ships only as a preview, never as game layout or production rules.

## Racer buildings and Racing terrain (A01)

`src/buildings/racer.ts` appends Card Library, Gym, Racecourse and Trophy Hall after every existing place, using the
48px kit and ground line 44. `racing` is appended to the terrain pages: four striped turf variants, sixteen raked
dirt/white-edge paths, and `props/racing.ts`'s rail, furlong post, pennant and flower box. Existing pages do not change.
No new building returns smoke (none has a chimney). `buildings/legacy-2.5.0.json` freezes old frame metadata and pixels.

`racer-buildings-2x.png` compares new places (top) to Stable, Observatory, Brawler Dojo and Scenario Gate (bottom).
`racing-tiles-2x.png` is a terrain sample; `racing-hub-2x.png` adds the Racing page's four buildings. The review-only
`tiles/racing-map.ts` reserves 3×3 footprints and connects their doors without any closed 2×2 path block.

## Racer marks and utility ticket (A02)

`src/ui/racer.ts` adds three 16px currency marks and three 12px tier crests after the original UI rows. The coin,
horizontal teal stub and vertical gold punched ticket differ in shape, and shield pips are distinct connected
clusters at native size. `src/ticket.ts` paints the lightning stub directly at 16px and 32px; `items/tickets.ts`
supplies the ungraded item, appended after all material families. Do not give utility art fake material grades.

`racer-marks-{1x,2x,4x}.png` shows all six on white/dark panels; `racer-ticket-items-2x.png` compares Speed Ticket,
Wheat and Apple. Existing H11 contact sheets stay byte-identical. `ui/legacy-2.6.0.json` guards all prior UI/item
bounds and metadata/pixel hashes; UI and ticket tests check the saved output, silhouettes, punched hole and pip counts.

## The ranch goods (uma-farm F83, 2.30.0)

`items/ranch.ts` paints the Coop's and the Barn's goods in uma-farm's grade order: Egg (G1), Milk (G2), Duck Egg (G3)
and Goat Milk (G4). `build.ts` appends them on one raw row at y=1216, G1–G4 from the left, so the farm's
`x = (grade − 1) × 32` finds them; the sheet grows to **320×1248**, 366 frames, with `kind: 'ranch'` and
`line: 'eggs-milk'`. Four silhouettes, so they tell apart in a 16 px chip: an upright egg, a slim bottle (kept apart
from a tonic's flask), an egg lying in a nest, a jug with a handle.

`testing/legacy-f83-2.29.0.json` freezes all 362 earlier item records and the whole old 320×1216 sheet, the 48 other
atlas files and the 126 other preview PNGs (`items.png`, the general contact sheet, grows a row). Older guards
delegate the items sheet and `items.png` to it (`F83_ITEMS`). `items/ranch.test.ts` checks the append, the painters
against the atlas and the standalones, clear borders, real shading, the silhouettes and the review sheets
(`ranch-goods-{1x,2x,4x}.png`, `ranch-goods.html`).

## The romance core's marks and places (uma-farm F55, 2.26.0)

`ui/romance.ts` paints sixteen native marks: the homestead's two houses at 24px (drawn natively, not reduced from the
48px frames), the ring bench (an anvil on a stump with a ring), the three stage hearts (one outline, so only the colour
changes stage), banked, ready (a gold notice dot, unlike F25's affinity sparkle), evening, invitation, the 48px Memory
frame and the five plays' icons. The Memory frame's border runs to the frame's edge on purpose: it's a 12px nine-slice
whose straight runs are identical row by row, and `romance-preview.ts`'s `nineSlice` stretches it. `buildings/farm.ts`
adds the Farmhouse (terracotta hip roof) and the homestead house (slate-blue gable) in the Dorm's row's free cells.

`testing/legacy-f55-2.25.0.json` freezes the 71 UI and 56 building records with their cutouts, the whole old UI region,
the whole buildings sheet with the two new cells blanked, the 24 other atlas files and 106 of 108 previews. Older guards
advance to 87 UI frames and 58 places. `farm-romance.test.ts` adds 9 checks: the appends, determinism, clear borders (the
frame excepted), one outline for the three stage hearts, every play and Hearts status pair apart by more than 25% in
silhouette, and the nine-slice. `ui/build.ts` writes `farm-romance-marks-{1x,2x,4x}.png` and `farm-romance.html`;
`buildings/build.ts` writes `farm-romance-buildings-{1x,2x}.png` with one house dimmed as a locked lot.

## The farm's M4 marks and places (uma-farm F25 part A, 2.25.0)

The first packet drawn by Claude under P126. `ui/farm.ts` paints ten native 16px marks: the farm's gold (a coin stack
with a loose coin, so its silhouette differs from Prize Money's coin face), a seed-packet badge sized to sit on a 32px
crop icon's bottom-right quarter, a quality star, the bond (two hearts parted by a dark seam) and affinity (one heart with
a sparkle) hearts, the Farm Rank rosette, and the four seasons (a notched five-petal blossom, a sun, a tilted maple
leaf, a snowflake). `spec.ts` appends `currency/gold`, five `farm/*` and four `season/*` after A05's 61 records; they
take two new rows at y=244 and y=260, so the sheet grows only down to **120×276**. `buildings/farm.ts` appends the Dorm
(green shingles, two dormers, a porch, a chimney with smoke) and the shipping bin (lid propped open, a crate of turnips)
on a new row at y=432; the buildings sheet grows to **288×480**. The farmlands review mock places them on its middle path.

`testing/legacy-f25-2.24.0.json`, captured before drawing, freezes all 61 older UI records and 54 places with their
cutouts, both whole old regions including gaps, the 24 other atlas files and 101 of the 103 earlier preview PNGs (the two
general buildings previews grow, as in H156). Older tests' count guards advance to 71 UI frames and 56 places, and A05
hands the buildings sheet to this baseline. `farm-m4.test.ts` checks the append metadata, determinism, clear borders,
shape distinctions (gold against Prize Money, the two hearts, affinity against `stat/hp`, the four seasons pairwise, all
above 25% silhouette difference) and that the badge leaves a crop's other three quarters untouched. Racer's currency
previews exclude the farm's gold, so they stay byte-identical.

`ui/farm-preview.ts` writes `farm-m4-marks-{1x,2x,4x}.png`; `buildings/build.ts` writes `farm-m4-buildings-{1x,2x}.png`
on farmlands ground; `ui/build.ts` writes the labelled `farm-m4.html` and a `ui.html#farm-m4` section.

## Card Ticket and Training Yard marks (A05, 2.21.0)

`ui/yard.ts` draws a native 16px violet fanned-card ticket with a pale star, distinct from the older gold punched
Uma Ticket in both colour and silhouette. The native 24px Fatigue mark is a leaning light-blue sweat drop with a
white upper-left reflection; Rest is a pale folded towel in 3/4 view, with two blue woven stripes and folded seams.
Both use the shared six-tone ramps and selective 1px outline; only the cards and towel have contact shadows.

`spec.ts` appends `currency/card-ticket`, `yard/fatigue` and `yard/rest` after all 58 older UI records. They occupy
(0,220), (16,220), (40,220), growing the sheet only down to **120×244**. `testing/legacy-a05-2.20.0.json` was captured
before editing: it freezes all old records, RGBA cutouts and the complete old region including gaps, every other
atlas file (18), and all 94 earlier preview PNGs. Older cross-family guards delegate only the two UI atlas files to
this new baseline; their own historical frame/pixel guards remain. Historical preview filters retain their old sets.

`racer-yard-marks-{1x,2x,4x}.png` compares all five currencies on white and stage navy, with the two tickets adjacent;
then Fatigue / Rest on stage `#101a24`, light sunken `#e4eaf2` and dark sunken `#0b1118`. `ui.html#racer-yard` labels
all rows and shows native examples. At 2× the Yard art is the game's 48pt size. Tests cover exact append metadata,
determinism, transparent borders, colour-independent ticket distinction, the drop's taper/highlight, towel stripes,
folds and contrast on both sunken tiles. This packet publishes art only; Racer owns pinning and replacing stand-ins.

## Racer tonics (A04)

`src/items/tonics.ts` paints ten native 32px stoppered herbal/sports flasks with a paper stride label, a grade-colour
ladder and lower-body ribs. Ribbon, wax seal, bronze/silver/gold cap and final raised trim add structural progression;
`drawIcon` supplies the same G9–10 glints as the other items. There are no potion auras or copied source images.

The item builder appends a complete row after the Speed Ticket, never reuses the old row's empty cells, and writes
`tonic-1` … `tonic-10` with `kind: tonic`, `grade`, `w` and `h`, alongside standalone PNGs in `assets/items/tonics/`.
`items/legacy-2.9.0.json` freezes every prior frame's exact metadata and the full old sheet's RGBA hash.

`items/tonic-previews.ts` writes `racer-tonics-{16,24,32,64,128}px.png` and labelled `racer-tonics.html`. Each sheet
shows white above dark, G1–5, G6–10, then two existing dishes and the Speed Ticket. The HTML also uses real CSS
16/24/32px images. Previews are original art and safe in git. Tests cover the old sheet, every new frame/painter/file,
ten colour-independent structural variants, glint clearance, borders and repeatable comparison sheets.

## Made items (H73)

`src/items/made.ts` paints the RPG's three ten-grade slot components and Branch Gem. It reuses the refined material
ladders and gear-fitting helpers, but gives each line its own readable construction: pointed stone and clasp for
Weapon Gem, strapped curved plate for Armor Fittings, and an intentionally empty face-on bezel for Accessory
Setting. Branch Gem is one teal-and-violet Y crystal with the Weapon Gem's gold clasp at its fork. Grade progression
changes the actual construction, not only its colours; G9–10 keep the shared glints clear.

The item builder appends four rows after the tonics, writes standalone originals to `assets/items/made/`, and emits
`kind: made`, `line` and `grade` metadata. `items/legacy-h73-2.12.0.json` freezes the old 320×1088 sheet and all 331
records. `items/made-previews.ts` generates labelled HTML and native/2×/4× white-and-dark sheets with eight familiar
gear, gem and material silhouettes for comparison. Tests cover exact append order, every generated byte, ten
colour-independent grade structures, transparent borders/accent corners and deterministic review sheets.

## Laurel and Battle terrain (H31)

`src/laurel.ts` paints an open green wreath directly at the target grid. Its native 16px `currency/laurel` occupies
the empty UI slot (84, 36) without moving any old mark or tier crest. `laurel-marks-{1x,2x,4x}.png` compares all four
currencies on white/dark chips; the older A02 sheets remain byte-identical.

`battle` appends to the tile pages: packed earth and trampled grass, sixteen flagstone masks, and six original
`tiles/props/battle.ts` furniture painters. Banner, training dummy and torch are tall; rack, crate and shield stand
are short. The native sheet grows to 256×304, 170 frames. `tiles/battle-map.ts` lays both existing Battle buildings
and all six props on a review-only 12×22 page, with a connected road, no 2×2 blocks and reserved footprints/name rows.
`battle-hub-2x.png` shows this composition; `battle-tiles-2x.png` scatters props across a terrain sample.

`testing/legacy-h31-2.8.0.json` freezes every prior UI/tile entry and pixel (excluding only the previously blank
Laurel rectangle). Tests also check native sizes, unique masks/props, seam continuity, open wreath, saved pixels,
deterministic painters and review-layout clearance. No game-specific layout or rules are shipped in the art package.

## The Rift (H38)

`src/buildings/rift.ts` appends `rift` after the Lapidary on a new `battle` buildings page: a torn lens of light,
near-white lilac at the core and indigo at its torn edges, over a two-step cracked dais with leaning obsidian shards
and four rim stones in the fronts' colours. It reuses the `rift` biome palette, paints its `glow()` two pixels clear
of every edge and returns no smoke. `rift-2x.png` compares it to the Scenario Gate and Tier Finale on Battle ground;
`battleHubMap` takes optional lots, and `rift-battle-hub-2x.png` puts the Rift in the Tier Finale's lot while
`battle-hub-2x.png` keeps its default.

`src/ui/rift.ts` paints the 16px `front/*` crests and 24px `achievement/*` badges at their own grids: wax seals with a
pressed crest, the crown, and one shared banner whose six 12×12 pictograms tell the titles apart. They append below
the A02 row (y=52, then 68/92/116), keeping the sheet 120 wide. `rift-marks-{1x,2x,4x}.png` shows them on white and
dark chips. `testing/legacy-h38-2.10.0.json` and `rift.test.ts` freeze every older frame (the Rift's empty cell
zeroed), check ids, positions, deterministic painters, edge clearance, crest silhouettes and distinct pictograms.

## The Paladin (H54)

`classEmblem`'s `paladin` branch draws the sixth class on the five's kit (the shared dome, steel and wood ramps, the
contact shadow and outline) in the Knight's Bastion banner's blue and gold: a tall tower shield with a star boss and a
sword's hilt rising behind it. `Class` gains `paladin`, but `CLASSES` keeps the five that place the y=0 row by index;
the Paladin's spec appends last and `packUi` puts her in the free cell at (24, 116). `ui.png` and `ui-1x.png` still show
H11's five; `paladin-emblems-{1x,2x,4x}.png` shows all six on white and dark chips, and the buildings build writes
`paladin-bastion-2x.png`, the emblem beside `knights-bastion`. `testing/legacy-h54-2.11.0.json` and `paladin.test.ts`
freeze every 2.11.0 `ui` frame (the new cell zeroed) and `knights-bastion`, and check the new frame's place, painter,
corners, and a silhouette that differs from each of the five in at least a quarter of their combined pixels.

## D103 armor (H27)

`src/gear/armor-pieces.ts` adds paired head/body/legs/arms pieces to rows 26–33, after `orb-dark`. Do not edit or
remove the first 26 rows. `legacy-2.0.0.json` pins their exact RGBA and frame metadata hashes from the published
2.0.0 tag, independent of zlib compression; the saved atlas is checked against all 340 fresh painters.

The 2× `gear-armor-d103.png` comparison places new rows at left, retained Garb/Leather/Mail/Plate/Ring/Charm at right.
`gear-armor-d103-1x.png` checks all eighty additions at native size. Full `gear.png` / `gear-1x.png` / `gear.html`
also include them. Material ladders and shared lighting/outline/shadow helpers are unchanged.

## D124 feet and defensive accessories (H28)

`src/gear/d124.ts` appends rows 34–45: Boots, Slippers, five Talismans and five Amulets, ten grades each. Boots are
plated sabatons; Slippers use the same staggered pair footprint in cloth with grade-gem trim. Every defensive
pendant has its own silhouette (heart, fang, shield, anvil, thorned vine; drop, swirl, veiled crescent, rune circle,
hand mirror), not a new symbol pasted onto the same disk. Construction changes at grades 4 and 7; glow starts at 8.

`gear-d124-2x.png` / `gear-d124-1x.png` show these twelve rows, grades 1–10 across, in the order above. Labelled 1×/3×
cards are in `gear.html`. Existing H27 previews stay byte-identical. `legacy-2.4.0.json` pins all 340 preceding frame
metadata and pixel hashes; the same saved-atlas, deterministic-grade and clear 9×9 corner checks cover all 460 icons.
Art's primary material metadata follows the existing Arms metal / Arcana gem ladders, with cloth and stone details;
it is not a game recipe table.

## World art

`src/world/build.ts` writes the `world` atlas and previews from the RPG's `docs/design/world/map-art.md` contract.
H06 milestone 1 is the approved five-biome visual gate; `worldFrameSpecs()` retains its 194-frame contract, and
`worldFrameSpecs(BIOME_IDS, true)` emits the complete 310-frame family in milestone 2. `maps-full.ts` adds the ten-band continent and five-island world in milestone 3 (H08 backdrops are separate).

Ground/road helpers and the road `closesBlock` guard are shared with the Hub. Roads use edge-neighbour masks;
liquids use **corner** masks and filled vertex blobs, not the Hub's thin stream bands. Never compose the two with the
same mask function. `world.html` provides 2× phone plots and labelled 3× frames; `pnpm art:draw` regenerates it.

## Stage buildings (owner map feedback)

`src/world/stage-buildings.ts` paints native 64×64 barracks, elite towers and boss strongholds for all nineteen
biomes, with locked/open/cleared states and two large frontier rings. Cleared sprites are completely grayscale.
`worldFrames(BIOME_IDS, true, true, true)` appends these 173 frames after 2.2.0's 329, preserving every old position
and pixel. The build emits `stage-buildings-{1x,2x,sample}.png` and labelled `stage-buildings.html`.

## Compact stage towers

`src/world/compact-stages.ts` authors native 32px regular chess towers, elite towers and castles with the same
biome palette as the retained 64px set. `compact-build.ts` writes the separate `world/stages-compact.{png,json}`
sheet (173 frames, 256×704) and `stage-compact-{1x,2x,sample}.png` / labelled HTML. The old world sheet and all
4×4 painters/previews remain unchanged; tests freeze their published 2.3.0 bytes alongside the new native contract.

## Battle horizons (H08)

`src/world/backdrops.ts` draws transparent-sky 128×48 strips with two periodic depth layers and the biome's original
landmarks. The last eight rows blend into actual ground tiles. `worldFrames(BIOME_IDS, true, true)` appends these
nineteen frames after H06's 310, preserving every original frame. The build checks sizes and exact horizontal seams;
`backdrops.png` / `backdrops.html` show two adjacent repeats per biome at 2×.

## Battle effects

`src/fx/build.ts` adds the `fx` family: four 32 px hit poses and two familiar poses for each of the ten D86 kinds.
The frame list in `src/fx/spec.ts` is the build contract. Impacts keep their object pixels inside the cutout; the
last pose is readable without motion. Familiars use two bob/flap/tail poses and bounded glow, in the same house style.

`fx.html` shows animated 1×/2×/4× previews, a reduced-motion final-pose toggle, and static 3×/1× cards. The package
ships only the atlas/index; playback and summon lifetimes belong to the game.

## UI emblems and status badges

`src/ui/` draws thirteen 24×24 class emblems (Classes v3 since H127) and ten 12×12 status glyphs into `packages/art/ui/atlas.{png,json}`.
`spec.ts` pins the class/status keys; `atlas.ts` checks completeness, ids and native sizes before packing.
`pnpm art:draw` also writes `assets/previews/ui.png` (3×), `ui-1x.png` and `ui.html`, with named cards and native-size
class/stack examples. `pnpm test` checks glyph uniqueness, deterministic bytes and the saved atlas contract.

## Star crests and stat marks (H141, 2.19.0)

`ui/stars.ts` adds five native 24×24 crests and eight native 16×16 stat marks, each drawn on its own grid with the
shared masks, six-tone ramps, selective 1px outline and top-left light. Planet is a gold globe crossed by a tilted
pale-gold ring, with a contact seam below its front arc; Prowess an ember upright blade and small spark; Vigor a rose
heart; Guard a sky heater shield; her moon an orchid crescent holding a separate star. Floating crests have no
ground shadow. The smaller marks are a rose heart, blue drop, ember diagonal sword, blue-violet four-point spark,
steel shield, the same shield with an incised blue-violet spark, sky wing and gold eight-ray burst. Tiny sparks meet
on a pixel centre so their rays read at native size. No palette uses green, reserved for Ready in the game.

`spec.ts` appends `star` and `stat` after all 45 earlier records. `packUi` keeps the width 120 and grows the sheet to
**120×220**: crests at y=164 (x=0,24,48,72,96), seven marks at y=188 (x=0,16,…96), `stat/limit` at (0,204).
`testing/legacy-h141-2.18.0.json`, captured before editing, freezes every earlier UI record and cutout, the entire
old 120×164 region including gaps, all 89 earlier preview PNGs and the other 18 published atlas files.

`star-crests-{1x,2x,4x}.png` show five rows: crests / marks on white; crests / marks on `#17202b`; crests on the
chart's `#101a24` sky. Columns follow `STAR_BODIES` / `STAT_MARKS`. `ui.html#star-crests` names every icon beside
its native image. `star-crests.test.ts` guards the frozen artwork, exact cells, unclipped edges, distinct deterministic
pixels, absence of green, the two shield variants, heart/crescent anatomy and regenerated preview pixels.
RPG H144 owns the pin and replacement of its vector stand-ins; H141 makes no game change.

## Classes v3 (H127)

`ui/classes.ts` shares the Spellblade and Summoner geometry between each mirrored pair before dome shading; the
original six retain their exact pixels. H127's five plain hollow beginners are superseded by H138 below.
The Tome Spellblade's steel ring has a blue-grey outline so the two channel palettes stay distinct at 24px.
`ui/spec.ts` keeps the original `CLASSES` row and appends `HYBRIDS` then `TIER0`; `packUi` fills (48,116)/(72,116)
and a five-cell row at y=140, keeping the old width and positions. The sheet becomes 120×164, 45 frames.

`ui/classes-v3-preview.ts` lays out Tier 0 above Tier 1 in tree order on white and dark chips at 1×/2×/4×.
`testing/legacy-h127-2.15.0.json` freezes the complete old sheet and every record, with the two previously empty
hybrid cells zeroed for comparison, plus all older UI preview PNGs. Tests require distinct Tier 1 silhouettes,
at least 90% mirrored silhouette overlap and 60% visibly recoloured opaque pixels for each hybrid.

## Base class families (H138, 2.18.0)

RPG D259 retires CV33's plain hollow rule. `baseClassEmblem` redraws exactly the five Tier 0 cells at y=140:
Warrior's orange Greatsword, purple Axe and green Lance fan from one foot; Spellblade's upright blade carries a
small pale familiar and violet guard; Healer's rose-white heart sits under a gold halo; Summoner's open tome
carries the same familiar as the Tier 1 Summoners; Mage's Fire / Ice / Lightning triangle uses the shared 7px glyphs
and a small connecting spark. The heart omits wings to keep its shape readable at 24px. Neither familiar uses a
rune ring. The shared `familiar` geometry preserves the older Summoners' exact pixels, including their mirrored eyes.

All ids, metadata and positions stay, on the 120×164 sheet with 45 frames. `testing/legacy-h138-2.17.0.json`, captured
before drawing, and `base-classes.test.ts` freeze the other forty frames and every pixel above the five-cell row.
The retired hollow checks and their 25% Tier 0 silhouette constraint give way to the five family motifs, colour
placement, heart anatomy, shared familiar and distinct silhouettes. The older hybrid mirror/contrast checks remain.
`classes-v3-emblems-{1x,2x,4x}.png` compares the new names' families with their Tier 1s on white and dark chips;
`ui.html#classes-v3` supplies the labels. Judge the native sheet first. No other atlas or preview PNG changes.
