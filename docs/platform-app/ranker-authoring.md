# Neutral roster for Art and Story

**Ranker authoring organizes the owner's original Uma characters.** Create every character, story, and artwork from scratch for our worlds. Use the [current authoring rule](http://127.0.0.1:4327/heroines.html#original-art-and-story) and canon roster as the source for creative facts.

Story and Art Authoring use canon names, neutral group labels, and soul IDs. The roster contains the Tier 1–4 placements, directed relationships, and game-specific party assignments.

Run `pnpm ranker:pull --neutral` in Platform. It refreshes the local read-only roster and release bindings under `content/authoring/ranker/neutral-roster/`. Check the roster and placement revisions before starting a packet or refreshing an art index.

Art albums use stable soul IDs and retain existing approvals. Resolve the installed release by its exact edition binding. Run `node scripts/ranker/sync-game-releases.mjs` for a local release refresh, or add `--game uma-quest` to refresh one game.

The private Ranker plan serves source catalog and placement work. Its source names, artwork, and identifiers stay within Ranker. Books, packets, and local release data stay under ignored content.
