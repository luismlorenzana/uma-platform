# Publishing v2 character art

The album writer and the storage browser use the keys in packages/art-library/src/art-address.ts. The selected catalog is the switch for the signed pack builder. An unselected game continues to use its legacy boards.

## Operator rehearsal

Build apps/api with its workspace dependencies. Use its compiled dist/apps/character-art/migrate-art.js from apps/api. Use the ordinary character art store only. Choose exactly one target via CHARACTER_ART_DIR (absolute local character-art folder) or CONTENT_BUCKET (the configured production bucket). The manifest stays outside Git. Output contains counts only.

The JSON manifest has game, expected (the observed selection generation or the string 0 for a first publish), approved (true only after operator review) and moves. For each selected rendition include objectKey, source, generation, bytes, width and height. Use a full character-art/v2 key with digest and extension for objectKey. Source is the exact current approved path relative to character-art/ with its pinned generation. A locally authored new selection can already be staged under its target key. Every splash also requires baseSha256 from the approved base. Reference and retirement lists remain in the ignored operator handoff. Keep complete expression frames and approval receipts associated by digest. Never include draft files. Review all selected subjects, duplicate or stale targets, missing pairs, unbound activity cards, sprite metadata and unsupported forms before switching.

```text
node dist/apps/character-art/migrate-art.js plan <game> <manifest> <expected>
node dist/apps/character-art/migrate-art.js stage <game> <manifest> <expected>
node dist/apps/character-art/migrate-art.js audit <game>
```

Plan reads without writing. Stage verifies source generation, bytes and SHA-256 then copies absent targets with a create-only precondition. Resume using the same manifest. The previous index stays active throughout. Rehearse activation in an isolated local store, build signed candidate packs and check all five slots against the exact approved pairs in all three clients. Check the relationship panel, an early visit, save and reload, the ceremony, old saves, expression pages and all animation directions. Inspect both phone orientations. Compare the authenticated browser to the candidate inventory.

## Cutover

After the art and game sessions have verified coverage, record readersVerified in the reviewed manifest and use the pinned expected generation. A stale index, conflicting content or incomplete selected date set stops the switch. Use an independent generation per game.

```text
node dist/apps/character-art/migrate-art.js activate <game> <manifest> <expected> --verified-readers
node dist/apps/character-art/migrate-art.js audit <game>
```

The browser reads the active selection and lists storage again on refresh. Unselected or missing keys have no preview. A lower-level download also checks membership and hash. The signed pack uses the v2 index as a complete replacement. A damaged index must fail the release. Review the release diff before promotion. Reload one old save and one new date on each game after publication.

Retire obsolete keys only after all references, cache lifetimes, authoring refresh, on-device readers and current and rollback releases have been checked. A surplus key alone never establishes deletion eligibility. This operator has no delete operation.
