# Uma Studio

Run `pnpm studio` at the workspace root and open **http://127.0.0.1:4318**.
It binds only to loopback. `UMA_CONTENT_DIR` selects another private content folder; `UMA_STUDIO_PORT` is available
for isolated verification. The client builds before startup; the server loads private data at runtime.

Pages:

- **Home** (`/`): the local authoring tools and a link to the Uma Ranker.
- **Farm Duos** (`/farm-duos`): choose a character from the local Farm story cast, preview the openings of
  authored bond scenes, and assign up to three reciprocal True Love partners per Uma. Both search lists
  put Umas with the fewest assigned partners first. Uncheck **With authored scenes** to choose from the
  whole cast. **Save changes** updates only the duo assignments in
  the private Farm story's `household.json`. A pairing with an attached visit script stays assigned while
  that script references it. The game's story release workflow publishes these defaults.
  The page opens the sibling `uma-story-authoring/content/farm/story` directory. Set `UMA_FARM_STORY_DIR`
  to use another copy of the Farm story.
- **Tier boards: moved online (P131).** The boards are the Uma Ranker in the Uma Platform app,
  https://uma-platform.web.app/ranker ([design](../../docs/platform-app/README.md), AP25–AP36). `/tiers/<board>` opens the
  same board there, and `/api/tiers` answers 410. `pnpm ranker:pull` brings the live plan to
  `content/authoring/ranker/plan.json`; `pnpm tiers:import <catalog-key>` still runs here, then `pnpm ranker:push` uploads it.
- **Queue** (`/queue`, with `/authoring` retained): travelers and townsfolk, tier/Way/stage filters, next batch,
  drag ordering and accessible up/down buttons. Reset clears that profile's override.
- **Animation desk** (`/sprites/`): stepping, speeds, holds/repeats/revive, face patches, held layers, anchors,
  backdrops, formations and the phone frame. **Field and scene** (`/field/`) show four drawn facings and front emotes.
- **Gates** (`/gates`): keys/turnarounds/checklists beside original portraits, busts and both chibis; key and batch
  set decisions with notes. A set approval requires a current key approval and fourteen verified checks.

The desk, previews and gates accept `?profile=traveler&batch=1` or `?profile=townsfolk&batch=1`.
`ids=<id>,<id>` selects a subset for inspection. Outfits and names come from the private roster/release, never a
bundled character list. Empty selections display a useful empty state.

`content/authoring/sprites/batches.json` preserves assigned batches as
`{ schemaVersion: 1, traveler: [{ batch: 1, outfits: [<id>, ...] }], townsfolk: [] }`.
Assign a batch there when authoring begins, so later ranking or queue edits cannot silently change an existing
wave's review group. Unassigned batches follow the tier/Way rule and `queue.json` overrides. Batch 1's original
assignment is preserved locally. The queue's next batch excludes complete profiles.

Reviews are atomic and serialized, with optimistic concurrency checks. Each decision stores a UTC time, note and
SHA-256 of every covered file; prior decisions remain in history. Keys cover the key, four stills and identity.md;
sets cover all runtime art and atlas. Older five-still key receipts remain valid as historical approvals.
Every load re-hashes; a changed file displays **Changed since approval** and loses publish eligibility.
A saved decision queues `sprites:backup` in the background; the gate page shows completion/failure. Backups serialize.

The Studio serves allowlisted release images and validated paths inside the authoring root, never arbitrary local
files. Writes require JSON, the loopback Host and a same-origin request. Realpath checks reject symlink escapes.
No original art, names, private configs or reviews are bundled or committed. The old app remains in `content/` as
history. Tests use invented records/bytes only; the sprite pipeline's local name/privacy guard covers this package.

## Tier board inputs

- **Umas:** the local master release (characters, outfits, art), grouped by character. The old outfit roster
  `content/authoring/uma-art-roster.json` is frozen (P114): the sprite queue still reads it until TA2, and each
  outfit's card shows its old tier.
- **Enemy catalog:** `content/authoring/enemies/catalog.json` is the private schema-1 catalog imported from
  the existing enemy release. Preserve its release-relative image paths and stable unit IDs.
- **Catalog imports:** `pnpm tiers:import <catalog-key>` refreshes the selected source using its configured
  selection rules. Some catalogs are reviewed after import. The private removed list keeps exclusions
  in effect across refreshes. Portraits and references live under `content/authoring/enemies/`, with raw
  downloads in the ignored `.cache/` folder. `--offline` re-cuts from that cache.
  Owner-supplied references use `inbox/<catalog-key>.json` with a `units` array. Restart the Studio after
  an import. See [private source catalogs](../../docs/authoring/franchises.md) for intake guidance.

The Studio serves only catalog images and release art, never arbitrary files. No tier, name or image is committed.

UA8 adds `/props`, the package gallery for 16 held textures and eight emote bubbles. The desk reads uma-art's atlas rectangles, grips, display scale and drawn-bow nock; the scene uses the tail anchors overhead. Hold an emote to inspect a bubble without timing the animation. The old private placeholders remain historical inputs only.

The field preview’s **Direction check** (`#directions`) plays left and right walk/run cycles on one clock, with pause, frame stepping and native/2× zoom. Townsfolk offer walking only. In a townsfolk batch, its character picker also offers batch 1’s key-approved travelers; the scene’s companion picker includes them while extended sets await their set gate. NPC desks hide combat equipment and the combat formation, and expression choices follow each set’s actual patches.
