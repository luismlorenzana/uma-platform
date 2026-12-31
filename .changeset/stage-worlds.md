---
"@luismlorenzana/uma-stage": minor
---

**Biomes, four seasons, weather and planets in the drawn kits** (uma-platform#519, the pillars' W2 and W3). `drawnKit(theme, { biome,
season, paint })` paints a kit in one of its theme's five biomes (`KIT_BIOMES`: the Farm's quarters for `city`, matched to Quest's
battle palettes for `kingdom`, and one for each of Cyberpunk's systems for the new `planet`) and in a season (`PLACE_SEASONS`), with
snow on the roofs in winter. Everything is a colour table, painted as the place loads, so nothing more is downloaded. With no biome and
no season a kit is exactly as it was.

- **The planet:** a fourth look, with the same floors and pieces as the rest: alien ground and moss, cap trees with glowing pods,
  crystal pines, a violet sea and domed colony buildings, and its own sky over the light.
- **Paint:** `paint: { front, roof }` tints a kit's fronts and roofs, as the Farm's quarter paints did; a city biome brings its own.
- **The place format** gains `biome`; `kits` is now asked for `(kit, { biome, season })`.
- **Light:** `SEASON_LIGHTS`, one for each season, mixed into every part of the day outdoors; `lightFor` takes `{ season, tint }`, and
  `tintLight` sees a light through a tint.
- **Weather in the walk:** `PlaceView`'s `weather` (`rain`, `snow`, `leaves`, `petals`), from `weatherFor(lifeWeather, season)`,
  falls about you on the stage's petals layer; `season` repaints the place and turns the light. `kitPalette` gives every colour, pure.
