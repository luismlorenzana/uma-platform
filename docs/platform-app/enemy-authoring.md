# Shared enemy authoring

Ranker organizes the [original Uma enemy roster](http://127.0.0.1:4327/heroines.html#original-art-and-story). Create each game's enemy characters, lore, and artwork from the owner's world brief and Uma canon.

The Enemies Authoring page at /ranker/enemies uses the story canon roster (UC28–UC30). It has 90 stable slots shared by Farm, Quest and Cyberpunk. Each slot has one shared pick across all three games. World labels let authors review each game’s own courts and enemy variants. Five courts each have an outer and inner group with one Queen, three Heralds, and five Lieutenants. The 15 DLC slots appear when Show DLC is on.

Select an open or filled slot to assign a candidate from the searchable shortlist. Open any portrait to inspect the full source art. Won’t Rank sets a candidate aside, and Restore returns them to Unranked. Slot changes and flags autosave.

The signed-in API reads and saves the shared ranking at /api/ranker/enemy-authoring. Saves include a board revision and reject stale edits with 409. The private plan exports the roster, sharedPicks, wontRank and referenced candidates under enemyAuthoring. The per-game picks fields project the same shared ranking for existing readers. Earlier split drafts read into the shared ranking with Cyberpunk, then Quest, then Farm placements taking priority on overlap. Existing enemy-ranks, enemyCasts and partyCasts carry the earlier authoring and game casts.

The private story roster is the input to the seed command. Run the script with Node and the workspace tsx loader. The seed writes a file with zero picks. Install it as enemy-authoring.json in the private Ranker root. Keep the input and generated data in ignored content.

After pulling Ranker, the albums command reads the private plan and creates empty sections at content/uma-<game>/enemies/authoring/<slot-id> in Art Authoring. Each section has its own active study and first empty manifest. Reruns preserve studies and approvals. The local gallery opens these albums at /enemy-art/uma-<game>/<slot-id>.
