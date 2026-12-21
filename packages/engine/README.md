# @luismlorenzana/uma-engine

What the three Uma games are rebuilt on (uma-platform P260, P261, P263). [Contracts](../../docs/ecosystem/contracts.md) explains the
shapes, and this code is the truth. [Moving over](../../docs/ecosystem/moving-over.md) is how each game gets here.

| Subpath | What |
|---|---|
| `.` | Ids, the player and tokens, art and sound slots, scenes and their reader, packs and their checks, the art resolver, rules, battles, saves. Pure, no dependencies, ESM and CommonJS |
| `/device` | The save on the device (Dexie), the content reader, the online save, and the session that ties them together |
| `/react` | `NextApp` (the whole `/next` shell), `useNext()`, `Extension`, `Picture`, `Presenter` |
| `/engine.css`, `/themes/<game>.css` | The shared look, and each game's |
| `/sample` | An invented scene per game, played until a stand-in is published |
| `/node` | `writePack`, and the check for `versions.json` |
| `/testing` | `playFirstScene`: plays `/next` like a player |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.

## How a save works

- **A command is refused or it happens.** `rules.send(save, command, at)` gives the next save or throws a `Refusal` with words
  for the player. The old save is never touched.
- **`state` is always `checkpoint` with `journal` played on it.** Opening needs no replay; tests check the two agree. After 200
  entries the oldest hundred fold into the checkpoint.
- **A write names the save it was made from.** Another tab's newer one wins, and this tab opens it.
- **New rules:** raise the module's `version` and add `upgrade`. The save from before is kept, and its journal starts again.

## Looking at it

```bash
pnpm --filter @luismlorenzana/uma-engine review      # http://127.0.0.1:6200/next?game=farm, quest or cyberpunk
```

In a game's checkout, start its API and web app and open `/next`. To try a stand-in turning into the written scene:

```bash
pnpm --filter @luismlorenzana/uma-engine build
node packages/engine/review/try-swap.mjs farm ../uma-farm/content/next --authored
```
