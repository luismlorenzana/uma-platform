# Unified art folders

Character Art uses `character-art/<game>/<people>/<category>/`. The game IDs are
`uma-farm`, `uma-cyberpunk`, and `uma-quest`. The people are `uma`, `human`, `elf`, `devil`, and `angel`.
Base Art, Expressions, Splash Art, and Sprites appear in that order. Duos and named collections can follow.
Farm's regular Night outfit and matching scene use Base Art and Splash Art. The former numbered Pajama and
Wedding Anniversary categories are retired from Character Art and the board-catalog publisher. Cyberpunk
base-art slot 06 is retired. Combat sprites use their own format and category.
The Ranker exports the public vocabulary as `artTaxonomy` while retaining the legacy stored slot and cast IDs.
Devil uses the existing Tiefling lane and Angel uses the existing Aasimar lane.

Enemy Art uses `enemy-art/<game>/<category>/` for Uma Cyberpunk and Uma Quest. Its membership is the
game's separate `enemyRanks` board. Cyberpunk's former Bosses, including their combat looks, are Humans.
Its three former lieutenant groups are Elf, Devil, and Angel in Character Art.

## Local and hosted rollout

- Local galleries add the canonical world and role routes. Existing review links and native authoring workspaces
  are still resolvable. Canonical URLs may select a section by path; the legacy query parameters still open it.
- The hosted landing tiles open the canonical libraries. Existing art is also reachable through `/art`
  and `/enemy-art/legacy`. The signed-in reader validates per-category `index.json` entries and serves
  hash-named normal images under the allowed folders.
- Keep each immutable image at one canonical path once every reader can resolve it. Preserve exact bytes,
  source approvals, cast identity, recipe inputs, and the previous release needed for rollback. Never migrate
  private variants, prompts, draft studies, or legacy retired Quest material as current gallery images.

## Move inventory

Snapshot the normal Platform indexes and the current Ranker plan into an ignored directory. Run:

```text
node scripts/plan-art-move.mjs <index-snapshot-dir> <ignored-output-dir>
```

It writes the original and proposed object keys with approved hashes and sizes. Entries that do not resolve by
stable identity, fit the expected media path, or have an unambiguous destination remain on the hold list.
The inventory covers current Farm and Cyberpunk looks, dialogue media, and profiles. It skips the retired
Farm categories and Cyberpunk helmet bases. Quest publishes directly from its current approved catalogs.
The inventory has no storage mutation or deletion code.

Each migrating world has a `character-art/<game>/source-layout.json` with the exact old and new image paths,
approved SHA-256 and byte count. The legacy indexes stay useful as publication records and keep their IDs.
The Platform and Ranker media endpoints, Farm portrait and splash packers, and Cyberpunk's campaign publisher
can resolve those records through the layout. The new album endpoints can read the same bytes at their old keys
until the relocation completes. Each Expressions album's `recipe` preserves the original outfits, states,
approved hashes and corresponding layers. The signed-in recipe route ends in `/expressions/recipe`.
Farm's profile publisher verifies the same source hashes and updates the canonical catalog and the legacy
profile record by generation. It keeps older source aliases available to clients with cached records.

```text
node scripts/verify-art-move.mjs <migration-plan.json> <published-mirror-dir> <ignored-.cache-receipt.json>
```

The verifier records the current source generation and checks the approved SHA-256. It uses a mirrored file
only when its MD5 and length also match the cloud object. If needed, it reads the bytes with a generation
precondition. A Farm profile that already returns 404 can be recovered from the exact file hash and size in its
pinned master-data manifest. Comparing the source and destination bytes preserves the approval of an unchanged recipe.

Before changing live object keys, deploy and verify the updated readers and writers, then stage the layouts
and album indexes. Check recipe references and media on both routes. A physically relocated object must be
proven at its destination before retiring its exact live source generation. Independently released bundles
have their own indexes and require separate cutover checks. Keep archived legacy entries and unresolved
assets outside the move.

Run `node scripts/stage-art-layout.mjs <verified-.cache-dir> --check` to compare the inventory to the live
inputs and candidate indexes. Use `--stage` to create and read back the indexes with a no-overwrite precondition.
Verify the current Platform, Ranker, Farm and Cyberpunk entry points before `--move-one` and validate both URLs
after the first rename. Then `--move` renames the remaining objects by verified generation and checks every
destination. If the bucket cannot rename objects atomically, `--copy` transfers the verified generations and
`--retire` checks every destination again before archiving the verified live source generation. Neither path
changes independent game release bundles.

The normal approved Art Authoring and Cyberpunk scene splash commands can run
`node scripts/refresh-art-layout.mjs` from the Platform checkout after publishing their metadata. It checks newly
approved media, updates canonical albums by generation, and moves those new objects to their library folders.
A retry resumes any pending renames, and `--dry-run` validates the current plan without writing to the bucket.
A scoped Farm Base Art selection can include the stable actor ID from each approved album next to the exact artwork ID and SHA-256. Their stable actor IDs override the shared role lookup and resolve the images to Farm's Uma catalog. The planner checks each pinned identity against the current Ranker franchise boards.

For a standalone Base Art delivery, use `--base-art=uma-farm` or `--base-art=uma-cyberpunk`. The refresh validates
the chosen world's Base Art data and retains its existing non-Base Art catalogs and source mappings.
