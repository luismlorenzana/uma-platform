# Ranker roster identity cutover

UC73 and P278 define the first shared original Heroine roster. The coverage audit and neutral export validation are ready.
The cloud crosswalk and the first canon roster are pending.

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
| Name entries marked held in the Farm and Quest registers | 184 per register |

Held entries are authoring status. Confirm the in-world name and original characterization per soul before the identity
review. The coverage result verifies the legacy scope and does not attest to the new assignments.

## Private registry installation

1. Use a private Ranker storage project or an owner-controlled authorizer outside the agent principal's administrative
   control. The current principal is an owner of the Ranker project's IAM policy. The ordinary Ranker session and the
   platform runtime have their own access to the legacy board and need no crosswalk permission.
2. Give a dedicated cloud job a narrow identity for creating the registry object. Keep the object outside the mirrored
   `ranker/` prefix and the ordinary runtime's storage access. Verify against a synthetic canary under the same policy.
   Check that the agent and the ordinary runtime cannot read the object or grant themselves access, and that the owner's
   explicit approval authorizes a scoped server-side read. Check denial again after approval expires or is revoked.
3. In the cloud job, pin the Ranker snapshot, resolve aliases to their reviewed soul and generate random UUIDs once. For any
   disputed assignment, hold the identity review with the owner in Ranker. Keep brand, reference and alias data inside the
   job and the dedicated store. Check the neutral output against the source sets inside the job before returning it.
4. Create the complete registry as one object with `ifGenerationMatch=0`. A competing or repeated put returns `412` once
   the object exists. Treat this as an existing installation and leave it in place. Recover neutral output through the
   approved server-side flow so retrying never generates replacement IDs for an installed roster.
   [Cloud Storage request preconditions](https://docs.cloud.google.com/storage/docs/request-preconditions)

Only aggregate checks and validated neutral data leave the approved job. The ordinary Ranker API, plan, and downstream
feeds have no crosswalk field. Source references stay outside the checkout, caches, logs, fixtures, and PRs.

## Neutral export and reader switch

`node scripts/ranker/roster-coverage.mjs [story-content]` reads the existing Ranker plan on stdin and returns counts. Use the
legacy object from Ranker in memory, with a fixed generation. The coverage script needs no identity registry.

`node scripts/ranker/neutral-roster.mjs <roster> <placement>` validates the two neutral documents and emits one JSON export
for games, story and art. Use `--check` for counts and `--previous <roster>` for revised roster documents. Validate names
and traits against approved original writing before passing the documents to this tool. It checks the field contract and
coverage. It has no access to source records. Export revision pins identify the roster and placement documents separately.

| Active reader | Switch still pending |
|---|---|
| Ranker local mirrors and handoff producer | `scripts/ranker/src/pull.ts` feeds both the legacy mirror and tier plan. `scripts/ranker/authoring-handoff.mjs` and `scripts/art-groups.mjs` consume the legacy rankings. Replace downstream inputs with the neutral export, plus neutral party and relationship data. |
| Story Authoring and stand-in story builds | Move the `ranker-handoff` pointer and book cast readers by book. Change `packages/stand-in-story/scripts/roster.ts`, which reads the Farm cast for named builds. Preserve accepted scenes and receipts. |
| Art Authoring and Character Art | Switch `src/ranker-album-data.ts`, `src/ranker-albums.ts`, `src/franchise-tiers.ts`, `tools/check-shared-roster.ts`, the board index publishers and Platform's Character Art board reader to approved neutral group and soul keys. Bind approved assets without changing their bytes or approval hashes. Preserve existing media while testing consumers. |
| Uma Farm | Change `scripts/roster/snapshot.mjs`, `scripts/story/official-valley.mjs` and `scripts/story/umas.mjs`. |
| Uma Quest | Change `tools/story-delivery/import-ranker.mjs`, its model and `tools/story-delivery/stage-concord-art.mjs`. |
| Uma Cyberpunk | Change `scripts/story/import-cast.mjs` and the art readers that depend on the legacy board or actor keys. |
| Legacy Ranker tooling | The private authoring app still needs its source catalog. Remove source-bearing downstream paths after the reader switches. Historic decisions and already issued releases retain their own revision history. |

Verify old saves, accepted cast membership and approved art bindings against each game's installed release before promotion.
