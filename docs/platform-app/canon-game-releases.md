# Canon releases for the three games

The active games use the canon soul ID in their story and artwork records. The starter art and authored
story keep their reviewed image hashes, scenes, and cast assignments. The first cutover uses the pinned
edition positions once. The Ranker identity registry is outside this workflow.

The cutover runs in this order.

1. Install and verify the source-free albums in Art Authoring with `pnpm roster:check`.
2. Stage the approved Character Art objects with `node scripts/stage-canon-art.mjs --copy-only`.
   Publish the canon board indexes with `--apply` and verify the normal Platform deployment.
3. Use `scripts/ranker/prepare-soul-game-releases.mjs --ranker <ranker-content-root> --stage` to stage
   the current game candidates. Run the installed game's normal parser over each candidate and check every
   opening and approved media pin before selection.

`scripts/ranker/select-soul-game-release.mjs --stage <candidate-root> --game <game> --stage-only`
uploads only immutable content. `--apply` updates the active selector after those objects read back.
`scripts/ranker/cache-soul-game-release.mjs --ranker <ranker-content-root> --stage <candidate-directory> --game <game>`
similarly stages local content. Add `--select` after the hosted selection is verified.

Once all three games report their new releases, `scripts/ranker/bind-native-game-editions.mjs` verifies
the actual cloud selectors before promoting the shared Ranker binding. Story and art work read the same
neutral authoring feed and the verified edition receipts.

The old release tools each check the selected canon revision before moving superseded published documents
to Ranker storage. Run `scripts/retire-legacy-character-art.mjs` or
`scripts/ranker/retire-legacy-game-releases.mjs --candidate <cutover.json>` to see counts first.
`--apply` archives the exact old object generations before removing them from the former routes.
Quest also archives the former aliases for approved media after verifying the selected presentation and the replacement checksums. The games start from fresh save slots for the soul roster. Previous save records are left in their former slots.
The Quest Wardrobes gallery uses its own `wardrobe/canon-index.json` and exact approved
outfit pins under `concord-art/files/`. Run `scripts/ranker/stage-quest-soul-wardrobes.mjs
--ranker <ranker-content-root> --stage --cache` to verify and stage the gallery in Quest storage
and in the local release cache. Run the same command with `--retire` after the Quest build is
live to archive the former index in Ranker.
