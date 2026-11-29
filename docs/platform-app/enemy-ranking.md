# Enemy ranking intake

The Ranker needs separate **Uma Cyberpunk Enemies** and **Uma Quest Enemies** boards with **Queens**, **Generals**, and **Lieutenants** rows. The Cyberpunk ranking starts with empty rows. Its current Boss and Sub-boss casting remains available at `/ranker/cyberpunk`. Quest's ranking assigns a power and a rank to each candidate. The Quest casting page continues to pair a specific antagonist with a party member.

## Quest powers and targets

Story authoring has 25 slots for each power. For the ranking UI, map each story **Crown** to Queens, **Great lady** to Generals, and **Captain**, **Agent**, or **Rival** to Lieutenants. Preserve the original story rank and slot number. Queens covers the ruling seat, including a chancellor, matriarch or empress where that is the story's title.

| Kingdom | Position | Power | Stable ID | Queens | Generals | Lieutenants |
|---|---|---|---|---:|---:|---:|
| Aldenmark | Border | Orc amazons · Iron Horde | `orc-amazons` | 1 | 3 | 21 |
| Aldenmark | Court | Succubi · Brass Covenant | `succubi` | 1 | 4 | 20 |
| Sunreach | Border | Dragon girls · Ember Throne | `dragon-girls` | 1 | 6 | 18 |
| Sunreach | Court | Vampires · Velvet Houses | `vampires` | 1 | 5 | 19 |
| Sylvane | Border | Beastgirls · Fang Thrones | `beastgirls` | 1 | 5 | 19 |
| Sylvane | Court | Dryads and fairy queens · Thorn Court | `thorn-court` | 1 | 6 | 18 |
| The Northmarch | Border | Dark elves · Umbral Court | `dark-elves` | 1 | 4 | 20 |
| The Northmarch | Court | Frost brides · Rime Court | `frost-brides` | 1 | 7 | 17 |
| Corvenna | Border | Lamia and sirens · Coral Dominion | `lamia-sirens` | 1 | 4 | 20 |
| Corvenna | Court | Kitsune · Gilded Tails | `kitsune` | 1 | 3 | 21 |
| **Total** | | | | **10** | **47** | **193** |

The Northmarch uses Frost brides and Corvenna uses Kitsune. The existing Quest IDs already reflect both replacements. Use kingdom and border/court for navigation. Offer subtype labels in mixed powers, including Beastgirl clan, dryad or fairy, and lamia or siren. A subtype leaves the power's target at 25.

## Authoring flow

1. Open Quest Enemies and choose a kingdom and power. See its reserved story slots, filled counts by rank and a portrait picker with source franchise filters.
2. Browse existing Ranker enemy candidates, including the 35 ranked picks on the preserved Enemies board. Keep their original ranks visible as reference data. Start the ten Quest powers with empty story slots and no automatic casting.
3. Pick a candidate for a story slot. Use her stable catalog ID and a stable slot key such as `orc-amazons/01`. Keep empty spots visible and leave neighboring slots in place when a pick is removed. A candidate may hold one slot per game and may rank independently in both games. A Quest ally is ineligible for an antagonist slot in Quest.
4. On Quest casting, surface the ranked candidates from the party's two kingdom powers first. Keep the existing personal antagonist assignments and cross-kingdom warnings. Ranking and casting each require an explicit save.

The current Quest cast has 50 parties, 200 allies and 250 open personal antagonist slots. The ten power groups already exist in Quest categories. Those categories should stay in sync with the ranking power through one save path. A cast candidate with an edited power should be visible for review before she is removed or moved.

## Storage and consumers

- Use private, revision-checked files such as `ranker/enemy-ranks/quest.json` and `ranker/enemy-ranks/cyberpunk.json`. Keep captured source placements and prior authored revisions available for migration.
- Add `enemyRanks.quest` and `enemyRanks.cyberpunk` to the existing plan. Quest groups slots by kingdom, power and rank. Each slot includes its story key, original rank, ordering and a resolved pick or an empty value. Keep `partyCasts.quest`, `enemyCasts.cyberpunk`, and the existing `rankerCanon` placements readable through the regular Ranker pull.
- Keep story dossiers and original character content in their private stores. An export consumer can join a Quest antagonist ID to its ranked story slot when it needs hierarchy or role information.
- Validate the 250 story-slot keys against the ten power tables. Test a duplicate, an ally collision, an empty Cyberpunk ranking, a stale save, slot removal, and existing plan consumers against synthetic fixtures.

[Desktop page](previews/platform-app.html#enemy-ranking)
