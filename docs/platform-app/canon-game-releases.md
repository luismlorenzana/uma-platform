# Canon releases for the three games

The active games use the canon soul ID in their story and artwork records. The starter art and authored
story keep their reviewed image hashes, scenes, and cast assignments. The first cutover uses the pinned
edition positions once.

The cutover runs in this order.

1. Install and verify the source-free albums in Art Authoring with `pnpm roster:check`.
2. Publish the approved Character Art from Art Authoring and verify the canon albums on the Platform app.
3. Use `node scripts/roster/prepare-soul-game-releases.mjs --stage` to stage
   the current game candidates. Run the installed game's normal parser over each candidate and check every
   opening and approved media pin before selection.

`scripts/roster/select-soul-game-release.mjs --stage <candidate-root> --game <game> --stage-only`
uploads only immutable content. `--apply` updates the active selector after those objects read back.
`scripts/roster/cache-soul-game-release.mjs --stage <candidate-directory> --game <game>`
similarly stages local content. Add `--select` after the hosted selection is verified.

Once all three games report their new releases, `scripts/roster/bind-native-game-editions.mjs` verifies
the actual cloud selectors before promoting the shared release binding. Story and art work read the same
neutral authoring feed and the verified edition receipts.

The old release tools each check the selected canon revision before moving superseded published documents
to `archive/` in the app's bucket. Run `scripts/retire-legacy-character-art.mjs` or
`scripts/roster/retire-legacy-game-releases.mjs --candidate <cutover.json>` to see counts first.
`--apply` archives the exact old object generations before removing them from the former routes.
Quest also archives the former aliases for approved media after verifying the selected presentation and the replacement checksums. The games start from fresh save slots for the soul roster. Previous save records are left in their former slots.
The Quest Wardrobes gallery uses its own `wardrobe/canon-index.json` and exact approved outfit pins under
`concord-art/files/`. It is live, and its former index is archived.

The tools read `content/authoring/`; `--content <folder>` names another copy.
