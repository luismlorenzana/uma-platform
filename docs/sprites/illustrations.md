# Illustrations (`illustrations`)

Outfit-specific identities can coexist with the original character since 1.10.0; see [identity keys and authoring aliases](character-art-identities.md).

> **Historical F84 release, 2026-11-14: master data `e7cdecde7c15`, uma-data 1.8.0.** uma-farm's F84 opens its big
> moments onto these. The first Uma is character 1068: her 9 Farm Life splash scenes, 1672 × 941. Private: they show
> franchise characters, so they live in master data's private release only, never in git or uma-art.
> [Desktop page](previews/illustrations.html).

## What a character has

Her full-screen scenes, in the art pipeline's order (the order a gallery shows them). Each has:

| Field | Example | Notes |
|---|---|---|
| `id` | `confession-loving` | Hers, unique among hers: the universe's id without its `<her key>-splash-` prefix. A story names it to show this scene. |
| `title` | The art's own title | As Uma Character Art shows it. |
| `outfit` | `kimono` | Named as the dialogue portraits name outfits. |
| `moment` | `confession-yes` | The story moment it opens onto. |
| `approvedOn` | `2026-11-14` | The owner's approval. |
| `path`, `width`, `height`, `bytes`, `sha256` | | The release file, an opaque WebP at the art's own size. |
| `thumbnail` (optional, uma-data 1.12.0) | | A second WebP with its own path, size, bytes and SHA-256. The packer derives it from the full picture at up to 320 pixels wide, quality 82, preserving aspect ratio. |

The moments, in story order: `meeting`, `beach`, `confession`, `confession-yes`, `wedding`, `wedding-night`,
`wedding-night-end`, `night-in`, `companion` (`ILLUSTRATION_MOMENTS`). The parser accepts new names in the same form
(lowercase words joined by hyphens), for moments and outfits, so a new one needs no uma-data release.

Legacy event mapping in retained Farm releases:

| Moment | Outfit | Her scene |
|---|---|---|
| `meeting` | spring | Greeting at the farm |
| `beach` | swimsuit | A day at the beach, sunbathing |
| `confession` | kimono | The confession, flustered |
| `confession-yes` | kimono | The confession, loving |
| `wedding` | wedding | The wedding, tearful joy |

## Reading one

- `illustrationFor(ills, moment)`: her scene for a moment, the first in her order with it, or null.
- `illustrationById(ills, id)`: her scene by id, or null.
- `illustrationPaths(ills)`: every full image and thumbnail release path.

## In master data

- The art index's `illustrations` map: character id → her manifest, `art/illustrations/<id>.<hash16>.json`.
- The manifest (`Illustrations`): `characterId`, `universe` (`farm-life`) and `scenes` (above), in order.
- The pictures: `art/illustrations/<id>-<scene>.<hash16>.webp`, **lossy WebP at quality 92**, with no alpha. A scene is
  only ever shown whole, never drawn over another picture, so lossless buys nothing visible: q92 is about a fifth of
  lossless's bytes (1068's 9: 3.1 MB against 15.2 MB, 296–412 KB each), and the pack refuses any scene that
  comes back under **38 dB** colour PSNR against its approved PNG (hers: 38.7–41.0 dB).
- `client.illustrations(manifest, art, characterId)` returns her manifest checked against the release (every picture
  listed, its bytes and SHA-256 as listed), or null. Each picture is then fetched and cached by hash through
  `client.file` (uma-kit's content client does it for the apps). Older clients ignore the map.
- Tests: `syntheticIllustrations(characterId, moments)` and `buildMemoryRelease(undefined, { illustrations })`.

## How illustrations get there

1. The art pipeline publishes a universe's approved splash art to the platform app's bucket with `pnpm art:push` (P175):
   each scene joins the universe's index, `art/universes/<universe>/index.json`, as `kind: "splash"`, its PNG under
   `images/`.
2. Farm's standard splash authoring uses one `date-look-<outfit>` slot per fresh base from
   the [outfit-date scene set](../authoring/farm-life-splash-art/scene-set.json). The slot is both the scene ID and
   its moment. The packer requires a `sourceBaseSha256` that matches the same character's approved full-body base
   marked `wardrobeRevision: "farm-outfit-dates-v1"`. The older event pictures stay with their retained editions.
   Farm's game maps the older confession, swimsuit and wedding cues onto matching outfit-date paintings.

   For other universes, each scene's moment comes from the universe's splash brief,
   [`docs/authoring/<universe>-splash-art/scene-set.json`](../authoring/farm-life-splash-art/scene-set.json) (P203): the
   slot whose id is her scene's own id (`greeting`, `confession-loving`…), else the next slot of its outfit, in the set's
   order, whose moment she hasn't used. The private moments map, `content/authoring/illustrations/<universe>.json`
   (`{ universe, moments: { <the universe's id>: <moment> } }`), overrides a scene when the game asks for another moment
   to a different story moment. A scene with no mapped moment stops the pack.
   Farm's numbered wardrobe splashes use the approved album slot as their scene ID and moment. A pajama slot has
   `night-pajamas-<slot>-bed`, and each anniversary slot has `night-anniversary-<slot>-bed`. AN01 covers Wedding Night.
   PJM01 covers A Quiet Evening In and the companion morning.
   The packer checks that the approved garment in the same character's album matches the slot and outfit of the scene.
3. `pnpm illustrations:pack [universe]` (default `farm-life`) fetches the universe's index and the splash PNGs it lacks
   (`content/published/art/universes/<universe>/`), matches each character to master data by name, checks every file
   against the index's SHA-256 and size and that it is opaque, encodes it, decodes it back at its size within the floor,
   and writes the family into the local release. A scene under the 38 dB floor at quality 92 steps up to 94, 96 and 98,
   then lossless, which lossy WebP's subsampled colour sometimes can't reach on a detailed scene (P203); the pack prints
   the quality each one took.
4. `pnpm release:publish -- --illustrations-only` publishes latest plus the family to the `candidate` channel (with
   `--portraits-only` too, both families go in one release); `pnpm release:check -- --channel candidate --against latest`
   reads it back; `--promote <version>` moves latest.

Routine `pnpm art:release farm-life` publishes portraits and profile pictures and carries forward latest's illustration
family. For the outfit-date edition, pack the illustrations into its working release, verify the new slot and fallback
coverage, and use the existing Farm edition candidate and promotion steps. Use the
[Farm outfit-date packet](../authoring/farm-life-splash-art/README.md) to prepare each local set.

### Farm duo night illustrations

The packer takes the approved `duo-splash` PJM01 couch and bedside scenes from Farm Life and checks both participants' cast identities.
Each shared WebP appears under `duo-<partner cast ID>-<pose>` in both illustration manifests. The five pose IDs are
`couch`, `recline`, `kiss`, `kneel` and `crawl-kiss`. The installed master-data format stays the same.
To update only these images, seed a working release from live and run
`pnpm illustrations:pack farm-life --duos-only --release-dir <working release>`. It preserves the individual scenes.
The candidate still needs release read-back before promotion.

### Backfilling gallery previews

The normal illustration and duo packers both write previews. To add previews to a live release without re-encoding
its full-size files, mirror the release manifest, art index, illustration indexes and their full-size WebPs under an
ignored working release folder. Run `pnpm illustrations:pack farm-life --thumbnails-only --release-dir <working release>`,
then use the illustrations-only candidate and promotion steps above. Verify that full-size hashes still match the
base, and that both participants in a duo reference the same preview. Older releases still open in the games.
