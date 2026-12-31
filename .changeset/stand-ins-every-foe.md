---
"@luismlorenzana/uma-stand-in-art": minor
---

Stand-ins for every foe of every game, in the clash's poses (pillars F5).

- `FOES[game]`: every foe id each game fights, the 90 and its own rank and file. `RANK_AND_FILE` now lists exactly the ids the
  games ask for: the Farm's sixteen kinds and three lost things as `hollowborn-<id>` and its slotless coven women as
  `<element>-coven-<rank>` (139 in all); Quest's soldiers as `soldier-<n>.<court>.<position>` and the Dimmed as `dimmed-<n>`
  (145); Cyberpunk's rank and file and lead voices as `chorus.` and `voice.<court>.<position>`, and `mute-walker`,
  `mute-turret`, `mute-gate` and `goods-lift` (114). The ids no game asked for (`hollowborn-hat`, `shade-1`, `wolf`,
  `mute-drone` and the like) are gone from the list; any id still draws.
- `CLASH_POSES`: `attack`, `hit`, `limit` for her and `attack`, `hit`, `broken`, `down` for a foe, the poses uma-engine's clash
  player asks for. A `voice` id draws as one of her people.
- A fixture per game of its foe ids, and tests that every one has a stand-in in every clash pose, each its own picture.
