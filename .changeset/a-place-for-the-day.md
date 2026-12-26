---
'@luismlorenzana/uma-life': minor
'@luismlorenzana/uma-stage': minor
'@luismlorenzana/uma-kit': minor
---

**The day can be a place you walk.** `lifeWith({ place: () => import('./city/CityDay') })` puts a game's own place where Life draws its street,
its people and its tram. It's told who's about and where (`DayPlaceProps`), it opens a visit when you walk up to somebody, and it stays as it
was while one is open. The day's page folds away under its ribbon. If the place can't load, the day draws its own street.

A visit has an address, `life/visit/<heroine>`, in every game: a map or a message can open one, and the phone's own way back closes it. Meeting
somebody new can be left too.

In uma-stage's `PlaceView`, every mark has room or waits: never under something the game has put over its place, never on top of a nearer
one, and never half off the screen. `checkPlaythrough` walks up to her when the day is a place.
