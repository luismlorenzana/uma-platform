# Ranker roster identity cutover

UC73 and P278 established the shared Heroine roster. [Roster revision 2](../canon/heroines.json) covers 200 souls.
UC74 and P280 define original Uma display names. Story and Art sessions follow the [original work rule](../canon/pages/heroines.md#original-art-and-story).

## Coverage

Ranker revision 1664 and party revision 575 were checked from the live plan. The plan generation stayed fixed during the
audit. The Farm and Quest registers, the three books' party registers and Ranker's 40 active parties each covered all 200
identities, with zero unmatched, ambiguous or repeated legacy references in those casts. Ranker had zero stale seats.

| Scope | Count |
|---|---:|
| Official Tier 1–4 slots and distinct souls | 200 each |
| Groups and slots per group | 5 and 40 |
| Slots per group in each official tier | 10 |
| Slots per official tier across all groups | 50 |
| DLC slots and distinct identities outside the official roster | 111 each |
| Excluded identities | 708, including 702 outside the official roster |
| Additional outfits of currently placed souls | 9 |
| Shared enemy slots and populated picks | 90 and 1 |
| Original display names in the current roster | 200 |
| Display names revised by UC74 | 7 |
| Disputed identities or names in the approved cast check | 0 |
| Directed relationships carried into the neutral feed | 480 |

The original characterizations use short temperament cues for shared story authoring. Existing books retain their
authored scenes, cast assignments and world-specific characterization.

## Retired private crosswalk

The first-install crosswalk was retired after the neutral roster was published. Existing neutral soul IDs,
placements and release bindings are the records used by downstream readers.

## Installed releases

The release binding matches roster revision 2, placement revision 1, Ranker revision 1664 and party revision 575. The canon party seat order and tier positions establish a unique group correspondence. The check includes all four party registers, their leaders and all 480 directed relationships.

The private `ranker/neutral-roster/editions-v2.json` object holds the verified roster and installed release positions. The three game readers add canon names and soul IDs only to the exact matching release. Stable native save references, original release bytes and approved media hashes are still used by the games. Build a new audited binding when publishing an edition with a different release digest.

Run `node scripts/ranker/neutral-cutover.mjs --story-content <content> --out <ignored-path>` to verify and stage the initial snapshot. Add `--publish` to create the private Platform and game bindings. Each destination verifies the stored checksum and refuses to overwrite a different object. Downstream sessions can read the signed-in feed at `/api/character-art/canon-roster`.

Character Art lists the five canon groups and serves their approved art using canon soul IDs. Its same-origin media route streams the already approved bytes. The gallery uses the neutral roster and its published soul-keyed art indexes. Source-keyed album links are retired. Story Authoring's Canon Roster view and JSON endpoint use the neutral roster's game-specific party lists. The exact count of present actors in a released story can differ from the full 200-soul editorial roster.

## Source cleanup and local game releases

The retired Quest and Cyberpunk import commands now write revisioned neutral cast handoffs. Farm's `pnpm stories:import-canon` uses the same handoff. The imports preserve accepted story files and include no source labels, original art URLs, or legacy aliases. The old Valley scaffold accepts an explicit compatibility input for maintenance.

`pnpm ranker:pull --neutral` fetches the two canon feeds for authoring. The full Ranker mirror and retired duplicate import snapshots stay under `content/authoring/ranker/`.

Run `node scripts/ranker/sync-game-releases.mjs` from the Platform checkout to verify and sync the three current game releases. Add `--game uma-quest` to sync one game. The content cache is in `content/authoring/ranker/game-releases/`. Each game uses that cache during local development when its own current selector is present. An explicit Quest content directory or Cyberpunk edition directory still selects the requested preview. The cache links only normal approved content, includes the published archive descriptors and replacement media, and does not mount or copy save storage.

Published legacy releases are immutable. Cyberpunk's stored catalog board keys and wardrobe scopes participate in old release digests and art selection. Retire those archived keys only after a neutral replacement reader validates every old release pin and art binding. The archived snapshots can be loaded through their original save paths meanwhile.

## Neutral export and reader switch

`node scripts/ranker/roster-coverage.mjs [story-content]` reads the existing Ranker plan on stdin and returns counts. Use the
legacy object from Ranker in memory, with a fixed generation. The coverage script needs no identity registry.

`node scripts/ranker/neutral-roster.mjs <roster> <placement>` validates the two neutral documents and emits one JSON export
for games, story and art. Use `--check` for counts and `--previous <roster>` for revised roster documents. Validate names
and traits against approved original writing before passing the documents to this tool. It checks the field contract and
coverage. It has no access to source records. Export revision pins identify the roster and placement documents separately.

The current feed is `gs://uma-platform-content/ranker/neutral-roster/v2.json`. `ranker:pull` mirrors it at
`content/authoring/ranker/neutral-roster/v2.json`. Use roster revision 2 and placement revision 1. The correction changed
seven display names from the prior neutral feed and carried forward the IDs, placements, party memberships, and directed
relationships.

| Active reader | Switch still pending |
|---|---|
| Ranker local mirrors and authoring feeds | The private Ranker mirror supports source catalog work. Story and Art Authoring use `pnpm ranker:pull --neutral` for roster and release bindings. `scripts/art-groups.mjs` still reads legacy placement keys to resolve existing approved media. |
| Story Authoring and stand-in story builds | Named stand-in builds support the neutral feed through `UMA_NEUTRAL_ROSTER` and take each game's cast from it. The installed book handoff and legacy preview input still need their reader switches. Preserve accepted scenes and receipts. |
| Authoring and art publication tools | Switch `src/ranker-album-data.ts`, `src/ranker-albums.ts`, `src/franchise-tiers.ts`, `tools/check-shared-roster.ts`, the and board index publishers to approved neutral group and soul keys. Platform Character Art already uses those keys. Bind approved assets without changing their bytes or approval hashes. Preserve existing media while testing consumers. |
| Uma Farm | Change `scripts/roster/snapshot.mjs`, `scripts/story/official-valley.mjs` and `scripts/story/umas.mjs`. |
| Uma Quest | Change `tools/story-delivery/import-ranker.mjs`, its model and `tools/story-delivery/stage-concord-art.mjs`. |
| Uma Cyberpunk | Change `scripts/story/import-cast.mjs` and the art readers that depend on the legacy board or actor keys. |
| Legacy Ranker tooling | The private authoring app still needs its source catalog. Remove source-bearing downstream paths after the reader switches. Historic decisions and already issued releases retain their own revision history. |

Verify old saves, accepted cast membership and approved art bindings against each game's installed release before promotion.

## Canon Character Art storage

The canon gallery reads `neutral-roster/v2.json` for placements. Its content is indexed at
`character-art/<game>/<group>/<category>/board-index.json`, and images use
`character-art/<game>/<group>/<soul-id>/<category>/<sha256>.<ext>`. The authenticated media route
checks the selected group's catalog and the soul's exact media pin before serving it.
Run `node scripts/stage-canon-art.mjs` for a read-only coverage check. With `--apply`, it verifies
the copied approved objects and records source and destination object generations during the write.
