# @luismlorenzana/uma-engine

What the three Uma games are built on. [Contracts](../../docs/ecosystem/contracts.md) explains the
shapes, and this code is the truth. Each new game builds on it from its scaffold packet ([the roadmap](../../docs/ecosystem/roadmap.md)).

| Subpath | What |
|---|---|
| `.` | Ids, the player and tokens, art and sound slots, scenes and their reader, packs and their checks, the art resolver, rules, battles, saves. Pure, no dependencies, ESM and CommonJS |
| `/device` | The save on the device (Dexie), the content reader, the online save, and the session that ties them together |
| `/react` | `GameApp` (the whole app, from the title), `useGame()`, `Extension`, `Picture`, `Presenter` |
| `/engine.css`, `/themes/<game>.css` | The shared look, and each game's |
| `/sample` | An invented scene per game, played until a stand-in is published |
| `/node` | `writePack`, and the check for `versions.json` |
| `/testing` | `playOpening`: plays the first scene like a player, whichever track draws the card at its end |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.

## In a game

```tsx
<BrowserRouter><Routes><Route path="/*" element={
  <GameApp game="farm" words={words} owner={uid} headers={signedIn} sample={sample} extensions={[lifeExtension, battle]} />
} /></Routes></BrowserRouter>
```

`GameApp` owns every address of the site, and an extension's screens open at their own `path`. It asks the game's API for
`/api/content/…` and `/api/save`, and keeps everything on the device under `uma-<game>-v1`.

**From 0.3 to 1.0:** `NextApp` is `GameApp`, `useNext()` is `useGame()`, `playFirstScene` is `playOpening`, `NextScreen` is
`GameScreen` and `NextDatabase` is `GameDatabase`. A pack's `hold` is an `eligibility` piece, and `friendsOnly` is
`restrictsCourtship`: a pack without one approves nobody. `versionProblems(files)` takes no game.

## How a save works

- **A command is refused or it happens.** `rules.send(save, command, at)` gives the next save or throws a `Refusal` with words
  for the player. The old save is never touched.
- **`state` is always `checkpoint` with `journal` played on it.** Opening needs no replay; tests check the two agree. After 200
  entries the oldest hundred fold into the checkpoint.
- **A write names the save it was made from.** Another tab's newer one wins, and this tab opens it.
- **New rules:** raise the module's `version` and add `upgrade`. The save from before is kept, and its journal starts again.

## Looking at it

```bash
pnpm --filter @luismlorenzana/uma-engine review      # http://127.0.0.1:6200/?game=farm, quest or cyberpunk
```

In a game's checkout, start its API and web app. To try a stand-in turning into the written scene:

```bash
pnpm --filter @luismlorenzana/uma-engine build
node packages/engine/review/try-swap.mjs farm ../uma-farm/content/packs --authored
```
