---
'@luismlorenzana/uma-server': major
---

A game's whole API, the same in all three: `serveGame(process.env)` from `/game` answers `/api/save`, `/api/content/…` and
`/api/health` behind the owner's sign-in. A save is one object in the game's own bucket, and Cloud Storage itself refuses a
stale write. `/next` and its Firestore saves are gone.
