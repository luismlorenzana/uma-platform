---
'@luismlorenzana/uma-life': minor
---

The place you run: stores take what there is and settle at a game's own beat (uma-platform#509).

- `stores/take { amounts }` takes what there is of each store, never below nothing, and never refuses a store the game keeps. A store
  that can't pay in full counts one more short, as settling does; paid in full, its count goes. `last` says what changed.
- `StoresConfig.beat: true` pays the standing order only at `stores/settle`, never at the day's end. Sources and runs still move on
  game days only.
- `stores/settle { order? }` pays the standing order now, or the named one once, with `last` noting it.
- `stores/take`, `stores/add` and `stores/settle` are events too, so another rule can send them in the same step; `take()`, `add()`
  and `settleOrder()` are the same as functions.
- `last` gathers what changed on the day until `stores/seen`. The save's shape is unchanged (version 1), and a game that sends none
  of these plays as before.
