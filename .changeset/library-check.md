---
"@luismlorenzana/uma-engine": major
"@luismlorenzana/uma-life": major
"@luismlorenzana/uma-kit": major
"@luismlorenzana/uma-stage": minor
---

Every shared library, checked against what the new games need.

**uma-engine:** `NextApp`, `useNext()`, `NextScreen`, `NextDatabase` and `playFirstScene` are now `GameApp`, `useGame()`,
`GameScreen`, `GameDatabase` and `playOpening`. A game mounts `GameApp` at the root of its site, asks its API for `/api/content/…`
and `/api/save`, and keeps its save on the device under `uma-<game>-v1`. The fight is read from her first chapter on, and the
scene stays on screen until it's ready. The picker and her page say where she works only when it's hers (`workOf`).
`playOpening` finishes with Life's own screen for a new tier. `versions.json` has no list of games allowed to be behind, so
`versionProblems(files)` takes no game.

**uma-kit:** `/work`, `/hub`, `/album` and `/roster` are gone, with `BottomBar`, `PlaceMenu`, `PeekPanel`, `FloatingPill`,
`AccountPage`, `ShelfView`, `ExchangeRows`, `ProfileFrame` and `UnlockConfirm`. `VirtualGrid` moved to `/ui`. Phaser and uma-work
are no longer peers.

**uma-life** needs uma-engine 1, and **uma-stage** needs uma-kit 1.
