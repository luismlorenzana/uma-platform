# The neutral roster feed

**The feed names the owner's original Uma characters.** Create every character, story, and artwork from scratch for our worlds. Use the [current authoring rule](http://127.0.0.1:4327/heroines.html#original-art-and-story) and canon roster as the source for creative facts.

The feed is the one roster every game, book and album reads. It holds canon names, neutral group labels, soul IDs, the Tier 1–4 placements, directed relationships and each game's party assignments. It never holds catalog names, source pictures or their identifiers.

| File | What | In the cloud | On this computer |
|---|---|---|---|
| `v2.json` | The roster, with its roster and placement revisions | `gs://uma-platform-content/neutral-roster/` | `content/authoring/neutral-roster/` |
| `editions-v2.json` | The story and art release each game has installed | the same folder | the same folder |

- **Refresh it** with `pnpm roster:pull`. Check the roster and placement revisions before starting a packet or refreshing an art index.
- **Who reads it:** Character Art and Uma Story in this app, Story Authoring, Art Authoring and the three games' importers. Readers pin the revision they took, so a new placement changes nothing live by itself.
- **Who writes it:** the owner's private roster tool, which lives outside this repo. `node scripts/roster/neutral-roster.mjs <roster> <placement>` validates the two source files and prints the feed.
- **Game releases:** albums use stable soul IDs and keep their approvals. `node scripts/roster/sync-game-releases.mjs` refreshes the local releases under `content/authoring/game-releases/`; add `--game uma-quest` for one game. The release steps are in [canon releases](canon-game-releases.md).
