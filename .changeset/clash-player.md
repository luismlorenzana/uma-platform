---
"@luismlorenzana/uma-engine": minor
---

The clash player (pillars F2, F3): one blow cut to as still pictures, the same in every game.

- `Clash` beside `Moment`: who strikes (`by`, with a pose and her look), everyone it lands on (`at`, each with hp before and
  after and weak, crit, miss, broke, down), the skill (name, element, kind) and a size, quick, full or big. `CLASH_TIME`,
  `hitPose`, `clashPictures` and `clashShown` go with it.
- `<ClashCut>` in `/react`, played through its handle: `await cut.current.play(clash)`. Still pictures moved by transform and
  opacity only, decoded ahead with `img.decode()` and the last eight kept, the game's 3D stage paused while it plays, a tap
  to skip. Approved art first, stand-ins after, through the game's resolver.
- A `splashes` setting, `full`, `ours` or `off`, with its row in Settings ("Fight splashes"). `play` honours it.
