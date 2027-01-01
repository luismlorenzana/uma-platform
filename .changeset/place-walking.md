---
"@luismlorenzana/uma-stage": minor
---

**Walking around in the place view** (uma-platform#538, for uma-quest#226). Every option is its own `PlaceView` prop, off unless it's
passed, so a game that passes none keeps today's view:

- `followers`: a party walking in line behind you on your trail, stopping when you do, coming through a door with you (`stage.line`).
- `bubble: { who, text }`: a short line over you or one of them, taking no tap, fading after three seconds or at the next.
- `stick: true`: a floating stick on the left half (tap-to-go stays) and one action button on the right for the nearest person or door
  within reach, named by `actionName` (her name or `doorName` by default), calling `onTalk` or `onDoor`; 44 pt, inside the safe areas.
- `pin: { spot } | { door }`: a pin on the screen's edge pointing at it while it's off the screen.
- `mapped: { places, seen, here }`: a Map button opening the places seen so far, laid out by their doors, with you on it.
- `onNear(id | null)`: you've come within reach of somebody, or left it.

`PlaceStage` gains `steer`, `target`, `faceTo`, `headOf`, `pinAt`, `setFollowers` and `line`; `edgePin`, `roadMap`, `REACH` and
`BUBBLE_MS` are exported.
