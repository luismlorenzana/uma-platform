# Heroine identities

The [shared roster](../heroines.json) gives the 200 active Heroines of Uma Farm, Uma Quest and Uma Cyberpunk their own Uma identities, display names and personality keywords.

## Original art and story

**Every character in the Uma roster is an original character conceived by the owner and developed together for our games.** This includes Heroines, enemies, and supporting characters in Uma Farm, Uma Quest, and Uma Cyberpunk. Create their identities, personalities, histories, and visual designs from scratch for Uma. Their stories, dialogue, and artwork are original Uma work.

Work from the owner's original Uma briefs and canon (UC75). Apply the rule to new work, revisions, stand-ins, and existing pieces considered for reuse.

- Build characters, dialogue, scenes, settings and plots from Uma's own worlds and the owner's Uma brief.
- Design faces, silhouettes, outfits, motifs, settings and compositions from original Uma concepts. Use only independently conceived Uma material as a creative reference.
- Apply the same standard to briefs, prompts, references, drafts and reviews. Before reusing a piece, confirm that it meets the rule. Set it aside until its originality is established or author an original replacement.

Canon supplies each character's identity and authored facts. Ranker organizes the original roster through tiers, placements, relationships, party casts, and enemy slots. Develop unfilled character details from the owner's brief and current world canon. Story and Art Authoring use the neutral canon handoff.

## Who belongs in the first roster

Use the occupied Tier 1–4 slots in the Ranker and compare the distinct souls with the approved canon and all three books'
active casts. The 200 slots in the verified plan hold 200 distinct souls. All three casts account for the same 200 across
40 parties. DLC tiers, excluded candidates, outfits and the 90 enemy slots each have their own scope.

## What follows her between worlds

| Field | Rule |
|---|---|
| Soul ID | Issue a random `soul-` UUID once. Use it for the same soul across worlds and outfits. Keep the ID if she leaves an active placement. |
| Display name | Use the owner's current canon display name. Author any new name for Uma and record it in canon. |
| Personality keywords | Use two to five brief traits from original Uma characterization or write fresh ones in the canon's direction. |

A rerank changes placement. Story, art and saves use the soul ID for identity. Books keep authorship of their existing cast,
relationships and setting details. Original biographies, dialogue and story belong in the books.

## First edition and downstream data

The canon roster is `docs/canon/heroines.json`. It uses `schemaVersion`, `revision` and `souls`. Each soul row
has `id`, `displayName` and `keywords`. Keep the roster ordered by soul ID. The separate placement document holds the roster
revision and the soul's group, tier and slot. Its five groups appear as Group 1 through Group 5. The export checks the two
documents together before handing their data to a reader.

Story and Art Authoring take names, soul IDs and placements from the neutral canon feed. Use the canon and the book's original creative material to develop each Heroine.
