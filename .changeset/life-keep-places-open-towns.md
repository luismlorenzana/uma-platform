---
'@luismlorenzana/uma-life': minor
---

A game can say where its people are, over Life's placement (uma-platform#513): `keepPlaces(game, (state, heroine, part) => Whereabouts | undefined)`, passed once as it starts, the way `keepCalendar` is. `placeOf` asks it after what Life keeps (home, stayed), and Life's own placement fills in wherever it answers `undefined`. Life's Visit, `life/visit`, `whoIsAt` and `datesWith` all follow it, and a port date needs her ashore where the game keeps her. While it's answering, `placeOf` is Life's own, so a game can start from Life's place. `keepPlaces(game)` with no function lets Life place everyone again. A game that passes none plays as before.

Uma Quest's morning board offers only the towns that are open, and starts on an open one (uma-platform#537): a game's own area that's still shut isn't listed until the save opens it.
