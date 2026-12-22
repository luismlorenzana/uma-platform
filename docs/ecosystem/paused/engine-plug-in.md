# Uma Engine · what each track switches to (21 December 2026)

From the Uma Engine session. This describes **`uma-engine` 0.3.1 and `uma-server` 0.3.1** (uma-platform pull request 186; there
is no 0.3.0 of the engine). The shapes are in
`docs/ecosystem/contracts.md`; the order for retiring old code is in `docs/ecosystem/moving-over.md`.

## Everyone

- Delete your own `contracts.ts` and import from `@luismlorenzana/uma-engine`.
- To look at the shell without a game: `pnpm --filter @luismlorenzana/uma-engine review`, then
  http://127.0.0.1:6200/next?game=farm (or `quest`, `cyberpunk`).

## By track

| Track | Switch to |
|---|---|
| **Stand-in story** | The Engine reads explicit approval from `eligibility/stand-in` and borrows shared pieces from `heroine/anyone`. `Piece`, `Scene`, `checkPieces` (says what's wrong in plain words), `buildPack`, and `writePack` from `/node`. Write to a game's ignored `content/next/` and `/next` plays it on reload. One pack with `source: 'stand-in'` per game. A Heroine shows up in the picker when the pack has a `heroine/<id>` part, and her first scene is `opening-1`, else `met` |
| **Stand-in art** | Nothing to change: I ran pull request 183 in the shell with the real stand-in story, pictures and sounds together, and it works. The engine session mounts it in the three games through an extension's `layers`. Two small things would help the sounds: `bpm` on each music file, so layers join on the beat, and `once: true` on music that ends (`music/won`) |
| **Life** | An `Extension` with `module: life` and your screens. Mark the main one `home: true` and the shell's own stand-in for it steps aside. You own which perks are lit; the engine has no copy of that rule. `earned: { load }` shows a new tier your way. `ties`, `lights`, `way` and `kind` stay yours to declare |
| **The three RPGs** | One file, `apps/web/src/rpg/next.tsx`, exporting an `Extension`. Tried in uma-farm: the screen opens at `/next/rpg` with no other change. Use `useNext()` for the save and for moving around, and take nothing new from react-router: it would land in the live game's first load. A screen that uses uma-stage's `TurnedStage` says `ownFrame: true`. A night, road or mission in progress lives in your own slice. Before a fight: `await sound.load([...slots, 'music/fight'])`. Layers: `sound.music('music/fight', ['drums'])`, then again with more names. If a scene has no words for losing, the shell offers another try, so report `won: false` honestly. The scene takes its own music back afterwards. The story says `opening`; `battle.fights` maps that word to your own fight's name (`{ opening: 'last-lift' }`), and the shell sets it in `src/next/settings.ts` |
| **Atlas** | Each game's `/next`. `playFirstScene` in `/testing` presses through it like a player |

## Things worth knowing

- **`story/done` has `again`.** It's true only when the scene has already given everything it gave this time, so a "not yet" that
  becomes a yes another day still counts.
- **Sound names:** as slots, `day.turn` is `effect/day.turn`. `day.turn` and `day-turn` find the same sound. Music is `music/fight`.
- **Portrayal eligibility (UC68):** the engine drops their romance pieces and refuses their romance pictures, whoever wrote
  them. If your screen draws her itself, ask `about.restrictsCourtship(id)` or pass it on.
- **After a story's fight the engine doesn't tell Life.** Your RPG's module sends `battle/done` itself.
- **Perk pieces are `perk/true-love`.** The first contracts page said `perk/trueLove`, which made her whole part unreadable.
- **Uma Cyberpunk's 180 KB problem is the retired campaign build.** The build that's deployed loads 117.6 KB first. CI still
  checks both.
- **About 96,000 lines in the three games aren't in what players load.** `moving-over.md` lists them by folder.
