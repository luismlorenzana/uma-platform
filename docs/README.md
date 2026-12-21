# uma-platform's docs

Start with what you need. The visual sets are served at http://127.0.0.1:4401 (the launch configuration `docs`).

| You want | Open |
|---|---|
| **How everything fits together**: games, story, art, sessions, releases, every path | [ecosystem](ecosystem/README.md) · [pages](ecosystem/site/index.html) |
| **The story canon** the three books share | [canon](canon/README.md) · [pages](canon/site/index.html) · http://127.0.0.1:4327 |
| **How relationships and the calendar will play** in all three games | [life](life/definition.md) · [pages](life/site/index.html) |
| **What is being worked on** | [initiatives](ecosystem/initiatives.md), then the [roadmap](roadmap.md) |
| **A path, port, bucket or command** | [paths](ecosystem/paths.md), built from [paths.json](ecosystem/paths.json) |
| **What was decided, and why** | [decisions](decisions.md) (P1 onward, append-only) |

## Everything else, by topic

| Topic | Docs |
|---|---|
| **The shared foundation** | [architecture](architecture.md), [master data](master-data.md), [racer mapping](racer-mapping.md), [new Umas](new-umas.md) |
| **Shared app and stage** | [sibling plan](sibling/README.md), [kit](sibling/kit.md), [full-frame dialogue](stage/full-frame-dialogue.md), [change protocol](change-protocol.md) |
| **The Uma Platform app** | [design](platform-app/README.md), [infrastructure](platform-app/infrastructure.md), [Ranker tiers](platform-app/ranker-tiers.md), [Ranker authoring](platform-app/ranker-authoring.md), [parties](platform-app/party-casting.md), [enemies](platform-app/enemy-authoring.md), [enemy ranking](platform-app/enemy-ranking.md), [art layout](platform-app/art-layout.md), [storage](platform-app/storage.md), [Uma Story](platform-app/story.md) |
| **Older character art guides** | Kept as a record, each with a note on what replaced it: [Cyberpunk characters](authoring/cyberpunk-characters/README.md), [enemies](authoring/cyberpunk-enemies/README.md), [casual looks](authoring/cyberpunk-enemies-casual/README.md), [lieutenants](authoring/cyberpunk-enemies-lieutenants/README.md), [Farm characters](authoring/farm-life-characters/README.md) and [Farm splashes](authoring/farm-life-splash-art/README.md). The current workflow is in uma-art-authoring ([art authoring](ecosystem/art-authoring.md)) |
| **Sprites and portraits** | [format](sprites/format.md), [pipeline](sprites/pipeline.md), [portraits](sprites/dialogue-portraits.md), [illustrations](sprites/illustrations.md), [enemy keys](sprites/enemy-keys.md), [identities](sprites/character-art-identities.md) |
| **The look** | [look bible](look/bible.md), [HD-2D quality](look/hd2d-quality.md) |
| **Tier authoring** | [tiers](authoring/tiers.md), [franchises](authoring/franchises.md) |
| **Packets** | [handoff](handoff/README.md), [new apps](new-apps/README.md) |

## Editing

- A page in `ecosystem/` or `canon/` has a built page in `site/`. After an edit: `pnpm docs:build`, and commit both.
- `pnpm docs:check` finds a stale page, a dead link or a bad path; CI runs the same check. Add `--local` to check the sibling
  repos on this machine too.
