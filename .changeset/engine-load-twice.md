---
"@luismlorenzana/uma-engine": patch
---

A part of the game loaded on demand (a track's rules, a screen, the fight, the earned screen) is asked for once more after 400 ms when the first try fails, before the failure screen shows (`loadTwice`). A network blip recovers by itself, and a page that's leaving, cutting off what it was fetching, no longer reports a failure it never shows. A chunk that's gone after a deploy still fails to the screen that reloads.
