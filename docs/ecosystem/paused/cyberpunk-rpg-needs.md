# Uma Cyberpunk RPG · what's playable, what I need, what I hand back (21 December 2026, evening)

From the Uma Cyberpunk RPG session. **The last lift, Shift change and The dry lock are all playable from start to finish, with the Hangar before The dry lock, a signature move each inside it, and The picket (the bridge) over it.** Sound is off (`SOUND_ON` in `apps/web/src/rpg/sound.ts`).

- **Open it:** in uma-cyberpunk, on branch `feat/rpg-picket`, run `cyber-web`, then http://localhost:5214/src/rpg/dev/
- **Pull requests:** the definition is https://github.com/luismlorenzana/uma-cyberpunk/pull/183, the fight is
  https://github.com/luismlorenzana/uma-cyberpunk/pull/184, stacked on it

| Track | What I need |
|---|---|
| **Engine** | When the `/next` shell is in uma-cyberpunk, my plug is `apps/web/src/rpg/next.tsx`. It has one screen, `rpg`, and `battle`, which takes `encounter: 'last-lift'` and hands back a `BattleReport`. The shapes are copied from 0.2.0 for now. Sounds are played by name, such as `hit.arm`; as slots they'd be `effect/hit.arm`. The fight in progress lives in its own database until I have your journal |
| **Life** | Settled: ties, the four levels, my costs. The first fight costs nothing. It ends with her asking who you are, and then she's yours |
| **Stand-in story** | The end of her Errand up to the open channel, ending in `{ battle: 'last-lift' }`. The fight has ten short radio lines of my own, in `apps/web/src/rpg/staging/last-lift.ts`, for you to replace. Shift change has its own in `staging/shift-change.ts`, and takes `{ battle: 'shift-change' }`; the dry lock's are in `staging/dry-lock.ts`, `{ battle: 'dry-lock' }`. The second pilot is the port's crane hand |
| **Stand-in art, figures** | What's drawn in code today, and what yours replace: a rifle rig, a blade rig, and a soldier with a gun and a shield. Four facings (left mirrors right). Poses: stand, breathe, two steps, aim, hit, kneel. Cell 48 by 64 with the feet at 60. **Each arm is its own piece**, so a broken one comes off. Then a face at 24 by 24 for the turn strip |
| **Stand-in art, for Shift change** | A dockhand with a loader arm and a Collar (one red light at the throat, a latch at the back) that can come off; a cage car with a gate; a skiff; a guard with a blade and one with a rifle |
| **Stand-in art, for The dry lock** | A Lieutenant whose right forearm is a cannon that glows, with a plate on her left; a scattergun rig and a maul rig; a boarder. The hauler, crane, cable and water are built in code |
| **Stand-in art, for the Hangar** | Any of the five with any arm in either hand: rifle, machine gun, scattergun, blade, maul, shield. Five back units would be a bonus: Bulwark, Thruster, Launcher, Deck, Med. Cores and Legs aren't drawn yet |
| **Stand-in art, sounds** | Thirty-five stand-ins are made in code in `apps/web/src/rpg/sound.ts`, all named. First ten to replace: `music.fight`, `radio.open`, `charge.1`-`charge.3`, `shot.rifle`, `swing.blade`, `hit.arm`, `hit.dull`, `break.arm`, `foe.windup`, `foe.cancel`. F minor, 104 beats a minute |
| **uma-stage** | Small: export `silhouetteNormals` and `rimmed` from the look path. I carry a copy in `board/relief.ts` |

**`moments`** (`{ kind, by, whom, foe }`): `covered`, `carried`, `raised`, `last-standing`, `disarmed`, `knelt`, `resonance`,
`first-pair`, `opened`. The first fight sends `disarmed`.

**Measuring the live game:** I ran all 172 live ground boards AI against AI, plus a squad that only waits. 52 "hold"
missions are won 100% of the time by waiting, 50 more end in round one, and 9 of 14 ship sorties are won by repeating one
order at baseline crew and power.
| **Stand-in art, for The picket** | Their patrol ship side on, bow to the left, with five parts that can each be swapped for a wreck: bow guns, relay dish, hangar mouth, stern guns, engines. A flight of three fighters. The top of your own bow with two gun mounts. A turret on a post for the dry lock. All are boxes in code today (`board/sky.ts`, `Turret` in `board/people.ts`) |
| **Stand-in story, for The picket** | Ten short lines are mine for now, in `staging/picket.ts`. Its encounter id would be `picket`; it sends you to `dry-lock` with what you broke |
