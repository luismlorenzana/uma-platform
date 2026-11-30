# Unified art folders

Character Art uses `character-art/<game>/<people>/<category>/`. The game IDs are
`uma-farm`, `uma-cyberpunk`, and `uma-quest`. The people are `uma`, `human`, `elf`, `devil`, and `angel`.
Base Art, Expressions, Splash Art, and Sprites appear in that order. Duos and named collections can follow.
The Ranker exports the public vocabulary as `artTaxonomy` while retaining the legacy stored slot and cast IDs.
Devil uses the existing Tiefling lane and Angel uses the existing Aasimar lane.

Enemy Art uses `enemy-art/<game>/<category>/` for Uma Cyberpunk and Uma Quest. Its membership is the
game's separate `enemyRanks` board. Cyberpunk's former Bosses, including their combat looks, are Humans.
Its three former lieutenant groups are Elf, Devil, and Angel in Character Art.

## Local and hosted rollout

- Local galleries add the canonical world and role routes. Existing review links and native authoring workspaces
  are still resolvable. Canonical URLs may select a section by path; the legacy query parameters still open it.
- Hosted preview uses `VITE_ART_LAYOUT=1` to switch the landing tiles. Existing routes and API contracts
  stay available during conversion. The new signed-in reader validates per-category `index.json` entries
  and serves only hash-named normal images under the allowed folders.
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
The inventory covers published looks, dialogue media, and profiles. It has no storage mutation or deletion code.

Each migrating world has a `character-art/<game>/source-layout.json` with the exact old and new image paths,
approved SHA-256 and byte count. The legacy indexes stay useful as publication records and keep their IDs.
The Platform and Ranker media endpoints, Farm portrait and splash packers, and Cyberpunk's campaign publisher
can resolve those records through the layout. The new album endpoints can read the same bytes at their old keys
until the relocation completes. Each Expressions album's `recipe` preserves the original outfits, states,
approved hashes and corresponding layers. The signed-in recipe route ends in `/expressions/recipe`.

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
Use `--copy` to transfer and verify the exact source generations on this versioned bucket. Verify the current
Platform, Ranker, Farm and Cyberpunk entry points against the staged paths before using `--retire`. That phase
checks every destination again and archives only the verified live source generation. It leaves older generations
available for rollback and does not touch independent game release bundles.
