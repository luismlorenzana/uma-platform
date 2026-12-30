# Unified art folders

Character Art uses the canon placement groups `group-1` through `group-5` and stable soul IDs in all three games.
The game IDs are `uma-farm`, `uma-cyberpunk`, and `uma-quest`. Group catalogs use
`character-art/<game>/<group>/<category>/board-index.json`, and media uses
`character-art/<game>/<group>/<soul-id>/<category>/`. The gallery can resolve older approved media through its
compatibility reader while canonical catalogs are staged.
Base Art, Expressions, Splash Art, and Sprites appear in that order. Duos and named collections can follow.
Farm's regular Night outfit and matching scene use Base Art and Splash Art. The former numbered Pajama and
Wedding Anniversary categories are retired from Character Art and the board-catalog publisher. Cyberpunk
base-art slot 06 is retired. Combat sprites use their own format and category.
The [neutral roster](neutral-roster.md) supplies the placement groups and identities used by Story and Art Authoring.

The old folders `human`, `elf`, `devil`, and `angel` are retired. Nothing writes there. Readers still accept them until
their copies are deleted. The move to groups is finished, and the copies are deleted only with the owner's yes.

Enemy Art uses `enemy-art/<game>/<category>/` for Uma Cyberpunk and Uma Quest. Its membership is
the 90 ranked enemies. It never holds a Heroine.

Uma Farm's board opens with [uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69), in the same
catalog at `enemy-art/uma-farm/base-art/index.json`. Each picture there also says its `subject`, the foe a fight asks for:
a coven woman's slot, `<coven>-coven-<rank>` for one with no name yet, or `hollowborn-<kind>` for a lost thing. The Farm's pack
carries each one as `foe/<subject>` ([the packs](../../tools/packs/README.md#pictures)): full length, facing the player, on a
transparent background.

## Local and hosted rollout

- Local galleries add the canonical world and group routes. Existing review links and native authoring workspaces
  are still resolvable. Canonical URLs may select a section by path; the legacy query parameters still open it.
- The hosted landing tiles open the canonical libraries. Existing art is also reachable through `/art`. The signed-in reader validates per-category `index.json` entries and serves
  hash-named normal images under the allowed folders.
- Keep each immutable image at one canonical path once every reader can resolve it. Preserve exact bytes,
  source approvals, cast identity and recipe inputs. Never migrate private variants, prompts or draft studies as
  current gallery images.

## The finished move

Every published look was moved into these folders in December 2026, and the move's tools are gone. Two records remain in use:

- Each game's `character-art/<game>/source-layout.json` holds the exact old and new image paths with their approved SHA-256
  and byte count. The Platform's media routes and the Farm's portrait and splash packers resolve older records
  through it.
- Each Expressions album's `recipe` keeps the original outfits, states, approved hashes and layers. The signed-in recipe
  route ends in `/expressions/recipe`.

New work is published from [uma-art-authoring](../ecosystem/art-authoring.md), straight into the group folders.
`node scripts/retire-legacy-character-art.mjs` counts the superseded published documents and, with `--apply`, archives each
exact old copy before it leaves its former route.
