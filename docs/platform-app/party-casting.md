# Cyberpunk Parties

[Open Cyberpunk Parties](https://uma-platform.web.app/ranker?tab=cyberpunk-parties) in the signed-in Ranker. The tab starts with 50 open parties. Each party has one seat from UMA, GEN, HSR, WUWA and ZZZ.

## Authoring

- **AP149.** Choose a seat to see the unplaced Tier 1–5 characters on that board. The list follows tier and spot order. Filter by tier or marked leaders. HI3 and AZL count for the board that ranks them. Seats combine tiers freely. A character can sit in one party.
- **AP150.** Star favourites in the picker or the row. Arrows show the saved directed relationships among members. The picker marks candidates with a relationship in either direction to someone who would stay in the party. Move or swap seated characters within their board, clear a seat, or drag its portrait to another party. Use the row arrows to change writing order. Each successive ten party numbers make a wave.
- **AP151.** Assign a home system and read the balance strip as you work. The targets are 250 seats, 50 from each board, one leader in each party, and ten parties per system. Open seats, missing or extra leaders and uneven system totals are warnings. Saved characters who leave the eligible ranks keep their seats with a stale warning. Choose an eligible replacement or clear the seat.
- **AP152.** Changes save automatically against the latest revision. A 409 reloads the current revision and discards the conflicting draft. Retry a failed save while the tab still has its draft. A successful hosted save updates the private Ranker plan.

The home system IDs are `arclight`, `nacre`, `cindervale`, `far-meridian` and `virelai`. An unset home is null. Party numbers are consecutive from 1 to 50. Reordering swaps whole rows and updates their numbers and waves.

## Local review

Build the API with its workspace dependencies. Run the preview against an existing shared Ranker mirror and master release, then open [the local Cyberpunk Parties tab](http://127.0.0.1:5205/ranker/preview?tab=cyberpunk-parties).

```sh
pnpm turbo run build --filter=@uma-platform/api...
node scripts/ranker/local-preview.mjs C:/Users/luism/workspace/uma-platform
```

Local edits save to ignored `content/ranker-preview/parties/cyberpunk.json`. Eligible candidates come from saved franchise ranks. The local preview keeps its writes on disk.

## Storage and Story export

- Signed-in GET and PUT use `/api/ranker/parties/cyberpunk`. The schema 1 document has `kind: "parties"`, `game: "cyberpunk"`, `revision`, `updatedAt`, leader IDs and the 50 numbered parties. Seat IDs match the Ranker board, including the UMA outfit ID where the board holds an outfit. A stale revision returns 409. New seats must match the character's current board and its first five tiers.
- The hosted file is `gs://uma-platform-content/ranker/parties/cyberpunk.json`. `pnpm ranker:pull` mirrors it to `content/authoring/ranker/parties/cyberpunk.json`. It copies the current plan to `content/authoring/tiers/plan.json`.
- `pnpm ranker:plan` and hosted saves export `partyCasts.cyberpunk` with `schemaVersion`, `revision`, `updatedAt`, `parties` and `counts`. Each row has `number`, `wave`, `system` and `seats`. An occupied seat has `id`, `name`, `board`, source `franchise`, `tier`, `leader` and `stale`. The tier is null if the character has no rank on that board. An open seat is null.
- `counts` reports `placed`, `open`, `leaders`, `exactlyOneLeader`, `withoutSystem`, `stale`, `byBoard`, `bySystem` and `targets`. A board counts its placed seats, leaders and stale seats. An unplaced eligible leader counts for her board. System counts include assigned parties and the leaders seated in them.

The legacy Cyberpunk Boss and Sub-boss cast still reads `enemyCasts.cyberpunk`. Quest parties use `partyCasts.quest`. Keep authored story, picks and original assets in the private stores.

[Desktop page](previews/platform-app.html#cyberpunk-parties)
