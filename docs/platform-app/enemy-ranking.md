# Enemy ranking intake

The Ranker needs separate **Uma Cyberpunk Enemies** and **Uma Quest Enemies** boards with **Queens**, **Generals**, and **Lieutenants** rows. The Cyberpunk ranking starts with empty rows. Its current Boss and Sub-boss casting remains available at `/ranker/cyberpunk`. Quest's ranking assigns a power and a rank to each candidate. The Quest casting page continues to pair a specific antagonist with a party member.

## Local review

- **AP128.** Open the two enemy tabs on the local Ranker preview. Cyberpunk starts with three empty rows and can add slots as needed. Every Quest power has one Queen, three Generals and nine Lieutenants.
- **AP129.** The unranked portraits appear below each board. Select a slot and a portrait in either order, filter by franchise or old Enemies placement, and optionally record a subtype for the mixed Quest powers. Clearing a slot keeps its number and leaves its neighbors in place.
- **AP130.** Save each preview board to its own revision-checked JSON file under ignored `content/ranker-preview/enemy-ranks/`. The review boards read the existing casts and the catalog.
- **AP131.** Use the Art button on an unranked or ranked card to see the uncropped source image beside the list. The ranking controls stay available while the art is open.

## Hosted authoring

- **AP132.** Open [Uma Ranker](https://uma-platform.web.app/ranker) while signed in and choose either enemy tab. **Publish rankings** saves the current board and refreshes the downstream plan. If another editor saved first, the board reports a revision conflict. Reload the saved rankings before applying your changes again.
- **AP133.** The signed-in API reads and saves `/api/ranker/enemy-ranks/:game`. Each game has its own schema 1 document and revision. A new save checks candidate eligibility and rejects a stale revision with HTTP 409. The plan publishes both ranking boards with their fixed spot keys and existing cast sections.

## Quest powers and targets

Each power has 13 ranking slots. The Ranker uses slot 01 for Queens, slots 02–04 for Generals and slots 05–13 for Lieutenants. Across ten powers, that gives **10 Queens, 30 Generals and 90 Lieutenants**. Saved picks in retained spots keep their numbers. Earlier picks in slots 14–25 are available in Unranked and keep their previous slot records until placed again.

The first preview's 10 Queens, 47 Generals and 193 Lieutenants came from grouping the ten story tables' Crowns, Great Ladies, Captains, Agents and Rivals. Those 25 story slots per power remain the reference for personal casting.

| Kingdom | Position | Power | Stable ID |
|---|---|---|---|
| Aldenmark | Border | Orc amazons · Iron Horde | `orc-amazons` |
| Aldenmark | Court | Succubi · Brass Covenant | `succubi` |
| Sunreach | Border | Dragon girls · Ember Throne | `dragon-girls` |
| Sunreach | Court | Vampires · Velvet Houses | `vampires` |
| Sylvane | Border | Beastgirls · Fang Thrones | `beastgirls` |
| Sylvane | Court | Dryads and fairy queens · Thorn Court | `thorn-court` |
| The Northmarch | Border | Dark elves · Umbral Court | `dark-elves` |
| The Northmarch | Court | Frost brides · Rime Court | `frost-brides` |
| Corvenna | Border | Lamia and sirens · Coral Dominion | `lamia-sirens` |
| Corvenna | Court | Kitsune · Gilded Tails | `kitsune` |

The Northmarch uses Frost brides and Corvenna uses Kitsune. The existing Quest IDs already reflect both replacements. Use kingdom and border/court for navigation. Offer subtype labels in mixed powers, including Beastgirl clan, dryad or fairy, and lamia or siren. A subtype leaves the power's ranking target at 13.

## Authoring flow

1. Open Quest Enemies and choose a kingdom and power. See its numbered slots and filled counts by rank. The unranked portraits and source filters sit below the board.
2. Browse existing Ranker enemy candidates, including the 35 ranked picks on the preserved Enemies board. Keep their original ranks visible as reference data. Start the ten Quest powers with empty story slots and no automatic casting.
3. Pick a candidate for a story slot. Use her stable catalog ID and a stable slot key such as `orc-amazons/01`. Keep empty spots visible and leave neighboring slots in place when a pick is removed. A candidate may hold one slot per game and may rank independently in both games. A Quest ally is ineligible for an antagonist slot in Quest.
4. Use Quest casting to make individual antagonist assignments. Quest's 130 hierarchy spots and 250 personal antagonist slots each have their own authoring controls and save. Publishing a ranking preserves the existing Quest casting categories, assignments and warnings.

## Storage and consumers

- The hosted app stores revisions at private `ranker/enemy-ranks/quest.json` and `ranker/enemy-ranks/cyberpunk.json`.
- Pull `plan.json` with `pnpm ranker:pull`. `enemyRanks.quest` contains `schemaVersion`, `revision`, `target` and kingdoms with powers and rank rows. `enemyRanks.cyberpunk` contains `schemaVersion`, `revision` and rank rows. Each row has an ID, label, filled and open counts, and slots. A slot includes its key, spot and rank, plus the original story rank and power for Quest. Picks carry an ID, optional subtype, name, franchise, source board and tier, and art references. Open spots have a null pick. `partyCasts.quest`, `enemyCasts.cyberpunk` and `rankerCanon` retain their published shapes.
- Keep story dossiers and original character content in their private stores. An export consumer can join a Quest antagonist ID to its ranked story slot when it needs hierarchy or role information.
- Validate the 130 ranking keys against the ten power tables. Test a duplicate, an ally collision, an empty Cyberpunk ranking, a stale save, slot removal, and existing plan consumers against synthetic fixtures.

[Desktop page](previews/platform-app.html#enemy-ranking)
