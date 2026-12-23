# Cyberpunk Parties

[Open Cyberpunk Parties](https://uma-platform.web.app/ranker?tab=cyberpunk-parties) in the signed-in Ranker. The tab shows 40 parties in four writing waves. Each party has one seat from each of the five roster groups.

## Authoring

Cast the [original Uma roster](http://127.0.0.1:4327/heroines.html#original-art-and-story). Use the canon names and character facts for party writing and use Ranker for seats and leaders.

- **AP149.** Choose a seat to see the unplaced Tier 1–4 characters on that board. The list follows tier and spot order. Filter by tier or marked leaders. Crossover candidates count for the board that ranks them. Seats combine tiers freely. A character can sit in one party.
- **AP150.** Star favourites in the picker or the row. Arrows show the saved directed relationships among members. The picker marks candidates with a relationship in either direction to someone who would stay in the party. Move or swap seated characters within their board, clear a seat, or drag its portrait to another party. Use the row arrows to change writing order. Each successive ten party numbers make a wave.
- **AP151.** Assign a home system and read the balance strip as you work. The targets are 200 seats, 40 from each board, one leader in each party, and eight parties per system. Open seats, missing or extra leaders and uneven system totals are warnings. When a character leaves the eligible ranks, the seat opens.
- **AP152.** Changes save automatically against the latest revision. A 409 reloads the current revision and discards the conflicting draft. Retry a failed save while the tab still has its draft. A successful hosted save updates the private Ranker plan.

The home system IDs are `arclight`, `nacre`, `cindervale`, `far-meridian` and `virelai`. An unset home is null. Active party numbers are consecutive from 1 to 40. Reordering swaps whole rows and updates their numbers and waves.

## Local review

Build the API with its workspace dependencies. Run the preview against an existing shared Ranker mirror and master release, then open [the local Cyberpunk Parties tab](http://127.0.0.1:5205/ranker/preview?tab=cyberpunk-parties).

```sh
pnpm turbo run build --filter=@uma-platform/api...
node scripts/ranker/local-preview.mjs C:/Users/luism/workspace/uma-platform
```

Local edits save to ignored `content/ranker-preview/parties/cyberpunk.json`. Eligible candidates come from saved franchise ranks. The local preview keeps its writes on disk.

## Storage and Story export

- Signed-in GET and PUT use `/api/ranker/parties/cyberpunk`. The schema 1 document has `kind: "parties"`, `game: "cyberpunk"`, `revision`, `updatedAt`, leader IDs and the numbered parties. Legacy snapshots keep the archived rows 41–50 and their home-system metadata. Seat IDs match the Ranker board, including the UMA outfit ID where the board holds an outfit. A stale revision returns 409. New seats must match the character's current board and its first four tiers on parties 1–40.
- The hosted file is `gs://uma-platform-content/ranker/parties/cyberpunk.json`. `pnpm ranker:pull` mirrors it to `content/authoring/ranker/parties/cyberpunk.json`. It copies the current plan to `content/authoring/tiers/plan.json`.
- `pnpm ranker:plan` and hosted saves export `partyCasts.cyberpunk` with `schemaVersion`, `revision`, `updatedAt`, `parties` and `counts`. The export has 40 rows and records its `rankerRevision`. Each row has `number`, `wave`, `system`, `seats` and directed `relationships` by stable actor ID. An occupied seat has `id`, `identity`, `name`, `board`, source `franchise`, `tier`, `spot`, `leader` and `stale`. The tier is null if the character has no rank on that board. An open seat is null.
- `counts` reports `placed`, `open`, `leaders`, `exactlyOneLeader`, `withoutSystem`, `stale`, `byBoard`, `bySystem` and `targets`. A board counts its placed seats, leaders and stale seats. An unplaced eligible leader counts for her board. System counts include assigned parties and the leaders seated in them.

The earlier Cyberpunk casting and the Quest parties left the plan (AP162). Keep authored story, picks and original assets in the private stores.

[Authoring handoff](ranker-authoring.md) · [Desktop page](previews/platform-app.html#cyberpunk-parties)
