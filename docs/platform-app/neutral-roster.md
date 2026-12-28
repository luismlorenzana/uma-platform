# The neutral roster feed

**The feed names the owner's original Uma characters.** Create every character, story, and artwork from scratch for our worlds. Use the [current authoring rule](http://127.0.0.1:4328/#/heroines/original-art-and-story) and canon roster as the source for creative facts.

The feed is the one roster every game, book and album reads. It holds canon names, neutral group labels, soul IDs, the Tier 1–4 placements, directed relationships and each game's party assignments. It never holds catalog names, source pictures or their identifiers.

| File | What | In the cloud | On this computer |
|---|---|---|---|
| `v2.json` | The roster, with its roster and placement revisions | `gs://uma-platform-content/neutral-roster/` | `content/authoring/neutral-roster/` |
| `editions-v2.json` | The albums' groups at the same revisions, which Art Authoring checks its albums against | the same folder | the same folder |

- **Refresh it** with `pnpm roster:pull`. Check the roster and placement revisions before starting a packet or refreshing an art index.
- **Who reads it:** Character Art and Uma Story in this app, Story Authoring, Art Authoring and the games' packs. Readers pin the revision they took, so a new placement changes nothing live by itself.
- **Who writes it:** Platform writes the pair from a fresh canon pull. Preview changes first with `pnpm roster:build --out <fresh-directory>` outside every repository. The preview reads both live files and the local canon, verifies the matching 200 IDs and preserves all placement and edition data. Keep the preview and its change list local. The preview is read-only. For #400 run `pnpm roster:build --publish` on the approved 2/1 pair. This writes and verifies both originals under `neutral-roster/revisions/r2-p1/` before updating the edition file and then the base file. Each write checks the prior generation. Storage commits one object at a time. If the second write fails, the publisher checks for a lost success response, then restores its own staged generation if the base is untouched. If a writer intervened, reconcile both heads against the archive before retrying. A completed 3/1 release cannot be bumped again by this command. Run `pnpm roster:pull` here and `pnpm roster:check` in Art Authoring afterwards. The owner decided on 28 December:
  - the names are the canon's (`uma-canon/registers/heroines.json`), and `pnpm roster:build` ([#400](https://github.com/luismlorenzana/uma-platform/issues/400)) carries them into the feed;
  - the placements, parties, game casts and relationships stay as they stood at roster revision 2, on 23 December.

  `node scripts/roster/neutral-roster.mjs <roster> <placement>` validates a roster file and a placement file, and prints the feed.
- **A book's copy:** `node scripts/roster/import-canon-book.mjs --game uma-farm` checks a game's forty parties in the feed
  and writes them beside its book (`--check` writes nothing).
