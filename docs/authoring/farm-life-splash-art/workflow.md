# Author ten Farm outfit-date splashes

> **Kept as a record since 21 December 2026. Don't start new work from this page.**
> Use the art repo's [Uma Farm](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/uma-farm.md) and
> [splash art](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/farm-character-authoring.md#shared-farm-art-after-the-base) steps, which win wherever this page
> differs. For publishing, follow the [Farm publishing runbook](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/farm-life-publishing.md).

1. Resolve the character and use her selected fresh approved full-body base for the slot in [scene-set.json](scene-set.json). Mark the exact approved base manifest row with `wardrobeRevision: "farm-outfit-dates-v1"`. Use her expression reference to guide acting.
2. Agree on the date variant, activity, venue, time and story cue. Compose one 16:9 landscape painting across the scene's key beats. For the Kimono confession, stage the question and Yes around the same image. Reference scenes can supply composition ideas. Use fresh generation with the exact selected base.
3. Save the original PNG, exact prompt and generation record under `<slot>/<vNNN>/` using `image.png`, `prompt.txt` and `generation.json`. The record names the output SHA-256 and actual reference paths and hashes. Give the matching fresh full-body PNG the role `fresh-outfit-base`. Use paths under standard `content/`.
4. Set the slot's `selected` entry in `study.json` with `revision`, `width`, `height`, `sha256` and `sourceBaseSha256`. After owner review, record `approval` with `status: "approved"`, `by: "owner"`, `on`, `imageSha256` and `basis`. Select the version the owner actually reviewed.
5. Run `pnpm study check <character-key> --approved` on a complete set. Promote the exact approved art with `id: "date-look-<outfit>"`, `outfit`, `sourceBaseSha256` and the splash's exact image approval into the standard album manifest. Keep only one selected row per outfit. Record the story cue with the date variant for game integration.

Keep past versions for reference and published editions. The numbered night and duo collections use their existing reviews and delivery paths.

## Standard wardrobe delivery

Use the ranked actor ID and the fixed order `BASE01` Spring, `BASE02` Summer, `BASE03` Fall, `BASE04` Winter,
`BASE05` Farm Work, `BASE06` Garden Party, `BASE07` Kimono, `BASE08` Dinner, `BASE09` Swimsuit and `BASE10` Wedding.

The wardrobe staging command reads the local approved selection and writes `wardrobe.json` beside
`characters/<actor-id>/<base-slot>-<outfit>/`. Each folder holds the base and its selected `date-look-<outfit>`
painting. PNG names include their content hashes. The catalog pins an approved scene to the current base hash.
It records the rendering input and provenance hashes when a painting used an approved fitted reference.

An approved continuity closeout keeps the selected splash and records the exact historical and current base digests.
A revised splash can identify its approved earlier edit target. The wardrobe catalog records both cases explicitly
and verifies the approved image, outfit and recorded source hashes before staging.

Run `node scripts/publish-farm-wardrobe.mjs <staged-directory> --dry-run` to verify the candidate.
Add `--from=<published digest>` to reuse images from an earlier wardrobe catalog. The publisher checks the earlier
catalog digest and the exact stored image checksums before copying matching images in Cloud Storage. Both the dry run and
publish perform the same source checks. A completed edition has its own immutable catalog.

With `--apply`, the publisher reads back each image before writing the catalog in
`character-art/uma-farm/wardrobe-releases/<catalog-sha256>/`. A snapshot can be inspected independently from
the game edition. Its receipt reports required paintings still awaiting intake.

For a local Farm master build, pass the verified directory as `--wardrobe-dir <staged-directory>` to
`illustrations:pack` and use the standard release and numbered wardrobe inputs. The packer keys scenes by
story ID, writes the full art and Library previews, and records the approved PNG used by each output in
`master-illustration-sources.json` in the staged wardrobe directory.

## Neutral dialogue portraits

Run the local crop review from the Platform checkout.

    pnpm --filter @uma-platform/data-pipeline exec tsx src/farm-neutral-review-cli.ts <staged-wardrobe-dir> <frames.json> <review-dir>

Keep the recipe and review under ordinary ignored content. The recipe pins the exact wardrobe catalog and
one native 525 x 700 crop rectangle and 224 x 224 face-window placement for every actor and outfit.
An existing approved crop can pin its original pixels as well. The review command reads back each
lossless WebP, records the output hashes and supports a small pilot with the optional final `--limit=N`.
Review framing from those exact WebPs.

After approval, record the framing review as JSON with `kind: "farm-neutral-framing-approval"`,
`status: "approved"`, `by: "owner"`, `recipeSha256` and `approvedOn`. Build against a staged local master.

    pnpm portraits:pack farm-life --release-dir <staged-master> --wardrobe-dir <staged-wardrobe-dir> --neutral-frames <frames.json> --neutral-approval <approval.json>

The release verifies the wardrobe source and regenerates the Neutral WebP at its original scale. It also
makes seasonal profile thumbnails. The game downloads the small portrait and does no cropping on the
phone. Face layers for unchanged crops keep their existing placement. A changed crop uses its Neutral
portrait until a matching face layer is available. Numbered night outfits retain their current art.
The crop packer emits `master-portrait-sources.json` beside the recipe. Use it with
`master-illustration-sources.json` to fill the source hashes in the approved regional game receipt.

A release with portraits already in the published feed can still use
`pnpm portraits:pack farm-life --wardrobe-sources <file>` with
`{ storyId, outfit, cropSha256, sourceBaseSha256 }` per approved crop.
