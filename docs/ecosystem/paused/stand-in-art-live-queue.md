# The art queue on the live books, and the places with no kind (21 December 2026)

From the Uma Stand-in Art session. Read from the story files on this Mac: ids and counts only. Nothing here goes in a public repo.

## What’s still a stand-in

| Game | Pictures wanted | Real today | Portraits left | Faces | Fighters and walkers | Moments | Foes | Places in the book | Icons, effects, maps | Places with no kind | Scenes set in one |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Uma Farm | 11,800 | 354 | 1450 | 2936 | 2400 | 3152 | 1111 | 194 | 68 | 29 of 194 | 329 of 13127 |
| Uma Quest | 11,519 | 350 | 1386 | 2936 | 2400 | 3152 | 1078 | 22 | 60 | 0 of 22 | 0 of 257 |
| Uma Cyberpunk | 11,760 | 110 | 1826 | 2936 | 2400 | 3152 | 1078 | 65 | 58 | 0 of 65 | 0 of 7557 |

- **Real today** counts the portraits each live book already ships. The rebuilt games haven’t met any of this yet, so the queue can’t rank by what players see; the engine’s `wanted()` will do that.
- **The queue asks for all 200 women in all three games,** which is why it’s so long. Portraits and faces matter first.
- **Uma Farm:** its book already gives every place a kind, so one line settles all of these: `placeOf: (id) => book.places.find((p) => p.id === id)?.kind`. From 0.3.0 the book’s own words work as they are.
- **Uma Quest:** every place says what it is. Nothing to do.
- **Uma Cyberpunk:** its book gives no kinds. Eleven ids said nothing, and the story session read each one’s scenes and gave it a kind. They’re built in from 0.3.1, with nothing to wire.

## Uma Farm: 29 places

| Place | Scenes | Drawn today as | The book’s own kind |
|---|---|---|---|
| `brakewater-depot` | 115 | square | work → workshop |
| `lantern-step` | 71 | park | hollow → well |
| `dulse-window` | 47 | street | cafe → cafe |
| `dropped-drawer` | 44 | square | hollow → well |
| `belt-shed` | 22 | square | work → workshop |
| `transfer-counter` | 21 | square | office → office |
| `amber-ledger` | 9 | park | office → office |
| `abandoned-relay` | 0 | street | hollow → well |
| `blank-shutter` | 0 | park | hollow → well |
| `drowned-soundstage` | 0 | park | hollow → well |
| `dry-pantry` | 0 | square | room → bedroom |
| `evening-glass` | 0 | street | club → lounge |
| `flooded-booth` | 0 | square | hollow → well |
| `guarantor-gallery` | 0 | park | hollow → well |
| `headlamp-cut` | 0 | square | hollow → well |
| `long-grass-courts` | 0 | square | venue → lounge |
| `lower-bell-junction` | 0 | park | station → station |
| `ochre-foundry` | 0 | square | work → workshop |
| `overgrown-kiosk` | 0 | street | hollow → well |
| `pillion-ramp` | 0 | square | hollow → well |
| `plough-shadow` | 0 | park | hollow → well |
| `refuge-stair` | 0 | street | hollow → well |
| `root-turnstiles` | 0 | park | hollow → well |
| `salt-apron` | 0 | street | street → street |
| `season-rotunda` | 0 | street | hollow → well |
| `seed-registry` | 0 | square | office → office |
| `unclaimed-desk` | 0 | street | hollow → well |
| `vacant-marquee` | 0 | street | hollow → well |
| `witness-shelf` | 0 | street | hollow → well |
