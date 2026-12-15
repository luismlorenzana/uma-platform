# Author ten Farm outfit-date splashes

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

After the dialogue artist approves neutral crops from these exact bases, put their source pins in ordinary ignored
content as an array of \`{ storyId, outfit, cropSha256, sourceBaseSha256 }\`. Pass that file to
\`pnpm portraits:pack farm-life --wardrobe-sources <file>\`. The portrait packer verifies the supplied crop
digests against the published feed and emits \`master-portrait-sources.json\`. Use both packing receipts to
fill the source hashes in the approved regional game receipt.
