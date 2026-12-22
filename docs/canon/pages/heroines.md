# Heroine identities

UC73 establishes the shared roster for Uma Farm, Uma Quest and Uma Cyberpunk. [Revision 2](../heroines.json) covers all
200 active souls. UC74 replaces seven display names with original Uma names. Their soul IDs, personality keywords, and
placements carry forward from revision 1.

## Who belongs in the first roster

Use the occupied Tier 1–4 slots in the Ranker and compare the distinct souls with the approved canon and all three books'
active casts. The 200 slots in the verified plan hold 200 distinct souls. All three casts account for the same 200 across
40 parties. DLC tiers, excluded candidates, outfits and the 90 enemy slots each have their own scope.

## What follows her between worlds

| Field | Rule |
|---|---|
| Soul ID | Issue a random `soul-` UUID once. Use it for the same soul across worlds and outfits. Keep the ID if she leaves an active placement. |
| Display name | Use a name authored for Uma. Reuse an existing book name when its original authorship is established. A label carried in a working cast register can also be a source reference. Take disputed names or identities to the owner before assigning the ID in canon. |
| Personality keywords | Use two to five brief traits from original Uma characterization or write fresh ones in the canon's direction. |

A rerank changes placement. Story, art and saves use the soul ID for identity. Books keep authorship of their existing cast,
relationships and setting details. Original biographies, dialogue and story belong in the books.

## First edition and downstream data

The canon roster is `docs/canon/heroines.json`. It uses `schemaVersion`, `revision` and `souls`. Each soul row
has `id`, `displayName` and `keywords`. Keep the roster ordered by soul ID. The separate placement document holds the roster
revision and the soul's group, tier and slot. Its five groups appear as Group 1 through Group 5. The export checks the two
documents together before handing their data to a reader.

The crosswalk is stored in private Ranker cloud storage outside the mirrored prefix. An agent needs advance, explicit,
scope-specific owner approval to read its rows. This is an agent conduct rule. The
[cutover runbook](../../platform-app/roster-identity.md) records the audit and the active consumers.
