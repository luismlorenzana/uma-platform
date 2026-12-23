# Uma Games — Roadmap

The order of work across all the repos (P16). Each phase lists its exit check. Architecture is in
[architecture.md](architecture.md); decisions are in [decisions.md](decisions.md); how everything fits together is in
[ecosystem](ecosystem/README.md).

## Now (21 December 2026)

Three games are live on one canon and one cast, and they're all working on the same release: **Parties 1 and 2, from
first meeting to ending** (UC58). The detail is in [initiatives](ecosystem/initiatives.md); the evidence is in the games'
shared [ledger](https://github.com/luismlorenzana/uma-quest/blob/main/docs/three-game-ledger.md).

| Order | What | Exit |
|---|---|---|
| **1** | Uma Quest's two parties go live | Ten openings, both town defenses, a date every day and ten endings on the installed app |
| **2** | Uma Farm's two parties, side by side with Cyberpunk's | The same, with the Road's closing chapters and Silverbank |
| **2** | Uma Cyberpunk's two parties | The same, through the Act III homecoming |
| **3** | The old editions retire | Each game's old saves inventoried, then removed only on the owner's yes |
| **4** | The next parties | The owner picks them ([the canon's open questions](canon/pages/calls.md#next-to-settle-with-the-owner)) |

## The phases

| Phase | Repo | Goal | Can overlap with | Status |
|---|---|---|---|---|
| 0 | uma-platform | Master data pipeline, first release, `uma-data` package | Phase 1 design spec | Done (2026-10-10) |
| 1 | uma-rpg | Design spec, then slice S1: foundation and the four-page Hub on master data | Phase 0 | Done (deployed, 2026-10-10) |
| 2 | uma-rpg | Slices S2–S8: collection, battles, passive layer, Learning District, cooking, equipment, Tier Finale | | Dormant since November 2026 (S2–S7 deployed). Its cloud project hosts every live app |
| 3 | uma-racer, uma-platform | Switch to platform data, extract shared kit, strip RPG and puzzles, rework the game | | Dormant since November 2026; the shared kit, work and server packages came out of it |
| 4 | uma-puzzle | Design spec, scaffold from the kit, puzzle core ported | | Not started; dormant |
| 5 | uma-quest | Uma Quest. First the travelers RPG, Concord (P88, P90); now **Elarion**, the canon's second pillar: five kingdoms, sister districts, the Crownwheel ([Elarion](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/elarion.md), UC1, UC42) | Phases 6, 10, 12 | Live: Mirrorgate and Aldenmark, on the canon entry (Q99). Next: the first two parties ([Q100](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/Q100-elarion-first-two-parties.md)) |
| 6 | uma-farm | Uma Farm. First the Valley, a five-town farm life sim ([mechanics](https://github.com/luismlorenzana/uma-farm/blob/main/docs/game-mechanics.md), P88, P89); now **Lanternwell**, the canon's first pillar: the Mayor's city, the Road and the Hollow ([build plan](https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/lanternwell-build.md)) | Phases 5, 10, 12 | Live: Lanternwell's first release, ten teams (W134). Next: the first two parties ([packet](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/tasks/lanternwell-two-party-release.md)) |
| 7 | uma-platform | Uma sprites: the format, the pipeline and the release family, then batches as a game asks ([pipeline](sprites/pipeline.md), P91) | Phases 5 and 6 | Format, pipeline and first batches published (UA1–UA8, UA10, UA12; P100, P108, P110, P111, P152). No batch is open here; the Farm's and Cyberpunk's sprites are made in uma-art-authoring |
| 8 | uma-platform | Tier authoring: one local Studio with eleven boards on one scale (Umas per character in plain tier rows, with SSS on top, NPCs, seven boss boards, Key and Regular enemies), then the sprite queue, uma-quest's careers and Q39 read its plan ([tiers](authoring/tiers.md), [franchises](authoring/franchises.md), P113–P124) | Phases 5 and 7 | Moved online as the Uma Ranker (P131, Phase 9); TA2 reads its plan after RK2; TA3 is uma-quest's |
| 9 | uma-platform | The Uma Platform app: one signed-in site in the `uma-rpg` project with sub-apps behind tiles ([platform-app](platform-app/README.md), P127–P137) | Phases 7 and 8 | Live at https://uma-platform.web.app: the Uma Ranker with four official and four DLC tiers (P251), the 40 parties (P252) and one enemy ranking for all three games (P253, P254); Uma Character Art by canon group and Uma Enemy Art by world ([art authoring](ecosystem/art-authoring.md)); the daily storage report; Uma Story, parked (P150). Next: the owner's 90 enemy picks |
| 10 | uma-cyberpunk | Uma Cyberpunk, the canon's third pillar: the Homestretch, tactics on the ground and from the bridge ([the edition](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/design/campaign-edition.md), P144) | Phases 5, 6, 12 | Live: the synced Campaign Edition, 40 parties (UC43). The four-act ranked campaign stays playable. Next: the first two parties ([canonical entry](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/tasks/canonical-campaign-entry.md)) |
| 11 | uma-platform, then each game | The look: AAA HD-2D quality. Research ([hd2d-quality](look/hd2d-quality.md), P157), then the target (LK0), a measured look slice (LK1), the pipeline (LK2) and each game's opt-in roll-out (LK3) | Phases 5, 6 and 10 | Research done; LK0 done (P158, P159); **LK1's look accepted (P166, 2026-11-14), the phone run pending; LK2 started** ([review](look/previews/lk1-slice.html)) |
| 12 | uma-platform, uma-story-authoring, the three games | One story canon and three books on one cast ([canon](canon/README.md), UC1–UC75; [story authoring](ecosystem/story-authoring.md)) | Phases 5, 6 and 10 | The canon is in git here since 21 December (UC59, P255). Cyberpunk's sync accepted; the Farm's and Quest's whole-book runs open; four questions wait on the owner |
| 13 | uma-art-authoring, then each game | One art roster: the official 200 in every game's shared outfit slots, then faces, splashes and sprites ([art authoring](ecosystem/art-authoring.md), P251) | Phase 12 | Base art complete in all three albums. Expressions in progress (Tiers 3 and 4). Each game binds what it uses |
| 14 | uma-platform, then each game | **The rebuild** (P260): the three games on one engine, playable everywhere on stand-in story and art, with full relationships and calendar and a real RPG each ([tracks and board](ecosystem/program.md), [contracts](ecosystem/contracts.md)) | Phases 5, 6, 10, 12, 13 | Started 2026-12-21: eight sessions. Paused 2026-12-22 on the owner's word (P276): [where it stopped](ecosystem/paused/README.md) |

## Earlier phases, for the record

Everything below is history: how the shared foundation, uma-rpg and uma-racer got here.

**Before Phases 5 and 6 create any cloud piece, uma-rpg's H169 hardens the shared project** (its D308, the
[cloud plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md)). uma-rpg freezes, bug fixes only, when uma-quest's engine work (its Phase 2) starts.

Until Phase 3, **uma-racer gets no new RPG or puzzle features** (P17), so the port isn't chasing a moving target.

**Sibling apps, approved 2026-10-16 (P48): [docs/sibling](sibling/README.md).** uma-rpg and uma-racer share one
shell, one Hub and one Uma album through `@luismlorenzana/uma-kit`; only the games differ.
- **Phase 0:** done in both games (uma-rpg H30, D146; uma-racer A03, its D368).
- **Phase A:** done (2026-10-16). Both games run on `@luismlorenzana/uma-kit` (theme, primitives, shell, Hub map;
  0.2.0 fixed the iPhone's bottom band and docked the bar, 0.3.0 added the plaza crowd), with H31's art in uma-art
  2.9.0. Neither game forks the kit; changes go through a kit release.
- **Phase B:** done (2026-10-18). SB1 shipped the `outfit-faces` art family in uma-data 1.1.0 (P52), SB2
  `uma-kit/roster` in uma-kit 0.4.0 (P55) and SB3 `uma-kit/album` in uma-kit 0.7.0 (P58). Both games run every Uma
  list and picker on the kit album (uma-rpg SB4, uma-racer SB6), and both fight or race with busts (SB5, SB6).
- **Phase C:** done (2026-10-21). SC1 shipped `@luismlorenzana/uma-work` 0.1.0, the one work engine (P53), and SC2
  `uma-kit/work`'s screens in uma-kit 0.8.0 (P61; fixes in 0.9.1, P64). uma-rpg runs on both (SC3, SC4), and so does
  uma-racer (SC5).
- **Phase D:** done (2026-10-17). SD1 shipped `@luismlorenzana/uma-server` 0.1.0 with the shared auth guard (P54),
  and SD2 uma-kit 0.5.0 with `/auth` and `/places` (P56); both games get in, and draw Account, Warehouse, Exchange and
  the profile, through them (SD3, SD4).
- **Phase E:** done (2026-10-21). SE2 shipped shared content loading, uma-kit 0.6.0 and uma-server 0.2.0
  `/content` (P57, hardened in P63), adopted by uma-racer (SE4) and uma-rpg (SE3,
  [production green](https://github.com/luismlorenzana/uma-rpg/actions/runs/39633132807)). SE1 migrated Racer onto
  uma-data and its art families, then retired its old generated content with live overlays preserved
  ([production verified green](https://github.com/luismlorenzana/uma-racer/actions/runs/39636290115)). SE5 (shared push)
  stays parked.
- **Phases B to E:** briefed in [phases.md](sibling/phases.md), and broken into 21 self-contained packets with parallel
  tracks in [docs/handoff/](handoff/README.md) (P51). Ready when they were queued:
  - SA7, the plaza crowd in uma-racer;
  - SB1, face crops;
  - SB2, the album engine;
  - SB5, busts in uma-rpg's battles;
  - SC1, the shared work engine;
  - SD1, the server package;
  - SD2, the places frames;
  - SE1, uma-racer's phase 5.
- The racer's phases 5–7 fold into Phases A and E: its phase 5 is SE1.

## Phase 0 — uma-platform foundation

**Status:** done 2026-10-10. Exit check passed from a fresh clone of `6c7f691` (with the private inputs of P31):
`pnpm data:import && pnpm assets:import && pnpm release:publish` published release `d9bbb52a9cd7` (2,299 files,
72.5 MB) to `gs://uma-platform-master-data` and moved `channels/v1/latest.json`; a throwaway consumer installed
`@luismlorenzana/uma-data@1.0.0` from GitHub Packages and loaded `latest` with every hash, set and the art index
validating and no dangling references. Republishing the same release uploads nothing.

- Scaffold the monorepo: pnpm, Turbo, TypeScript, Vitest, CI for lint, test and build.
- Lift `scripts/data` and `scripts/assets` from uma-racer `origin/main`. Leave the game-only normalizers behind (flair,
  card focus, Spark Rivals, RPG, puzzles and legacy art).
- Define neutral master types in `packages/data` (schema major 1) with runtime validators and synthetic fixtures. Keep
  every field the import has today and add what's missing for full Uma stats.
- Create the GCP project and private bucket. Add `pnpm release:publish` with the bucket layout from architecture §2.2.
- Publish `@luismlorenzana/uma-data` to GitHub Packages with Changesets.
- Optional: one-time loads from uma-planner where it holds owner-authored facts the upstream import lacks.

**Exit:** from a fresh clone, `pnpm data:import && pnpm assets:import && pnpm release:publish` produces a release in
the bucket, and a throwaway consumer installs `uma-data` and loads `latest` with validation passing.

## Phase 1 — uma-rpg foundation

**Status:** the design is drafted (uma-rpg `docs/design/`: game design v0.4 and the item catalog), and the owner moved
the Hub first: uma-rpg's [build plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/plan.md) makes **S1 the
foundation plus the four-page Hub**, specified with tasks T001–T009. The RPG rules port moves to S3. Item icons are
drawn here by `scripts/pixel-art` (P35).

- **Design spec with the owner:** core loop, goals, passive farm, per-Uma leveling, Hub. Today the RPG only produces
  tokens for uma-racer; it needs its own reason to play.
- Scaffold from uma-racer's skeleton: web, API, domain, login allowlist, Firebase/GCP project, deploy workflow, PWA.
- Port the RPG rules and tests from uma-racer `packages/domain/src/rpg/`. Replace Inspiration token rewards with the
  RPG's own rewards.
- Write the master data adapter and serve master data through the API. Starts from `@luismlorenzana/uma-data@1.0.0`
  (README "Use `@luismlorenzana/uma-data` in a game") and release `d9bbb52a9cd7`; a uma-platform session grants the
  API's service account read access (infra/README.md).

**Exit:** a deployed, logged-in app on the iPhone that lists Umas from master data, and the ported battle and campaign
tests pass.

## Phase 2 — uma-rpg Hub, Farm and leveling

- Phaser scenes for the Hub, chapter map and battle. React for menus and HUD.
- Original art in `uma-platform/assets/`: tiles, maps, UI frames, effects, farm props.
- Passive generators with offline accrual, and per-Uma leveling.
- Keep the generic parts (scene host, idle math, content loading) in separate folders, ready to extract.

**Exit:** the full loop is playable on the iPhone (Hub → farm → party → chapter → battle → rewards → leveling).

## Phase 3 — uma-racer refactor

**Status:** in progress. Planned 2026-10-12 in uma-racer's [`docs/rearchitecture/`](https://github.com/luismlorenzana/uma-racer/blob/main/docs/rearchitecture/README.md)
(its D321–D325) and redirected 2026-10-13 by the owner's game rework, [`docs/rework/`](https://github.com/luismlorenzana/uma-racer/blob/main/docs/rework/README.md)
(D326–D338): Race, Farm, Train, three tiers of five scenarios and World Expeditions. The racer's order of work is its
[`08-phases.md`](https://github.com/luismlorenzana/uma-racer/blob/main/docs/rearchitecture/08-phases.md):
1. **A sound base:** done 2026-10-14 (racer D337). The racer's API imports its own domain package, CI enforces a
   180 KB startup budget, `@luismlorenzana/uma-data` installs from GitHub Packages, and a live manual renders from code.
2. **The rework's rules and `sim:loop`** in the racer's domain, before any wipe (racer M033): next.
3. **The generation-2 cutover:** one wipe, 20 starting Uma Tickets, and the RPG, the Puzzles, Spark Rivals,
   Friendship Training, Constellation Level, card stars and tokens deleted.
4. Push notifications, only if the owner asks (a port of uma-rpg's).
5. **Platform master data and the shared kit** (the steps below).
6. The Hub · 7. the Farm and Training scenes · 8. the race on Phaser · 9. World Expeditions.

Changes from the outline below, by the owner's direction:
- **A full data wipe** (save generation 2) with 20 starting Uma Tickets.
- **The RPG is deleted completely**, and **so are the Puzzles** (racer D326): the rework replaces their
  Constellation Level loop with timed Training Hub unlocks. uma-puzzle can still port from `pre-split`.
- **The Farm becomes uma-rpg's farming half** (racer D330): 8 families × 10 grades, the Pantry and the Kitchen, with
  uma-art's items, dishes and `farmlands` buildings. The racer needs a small `racer` buildings family for its Hub
  places (racer `docs/rework/11-hub-and-places.md` §10.3).
- **The shared kit to extract:** `uma-auth`, `uma-ui`, `uma-content`, `uma-scene` (with `hub`) and `uma-idle`, in
  the racer's phases 5–7. `uma-idle` takes one-after-another production with queues, which both games now use. Save
  sync stays per game (a P-decision is due when the kit is extracted).

- **Farm rework spec with the owner:** done, as the racer's `docs/rework/` (D326–D338).
- Tag uma-racer before stripping (`pre-split`), so uma-puzzle can port from that point.
- Switch to uma-platform master data and delete uma-racer's own upstream import pipeline. Game-only overlays (flair and card
  focus) stay in uma-racer; Spark Rivals are deleted with their mode.
- Extract shared packages from uma-rpg now that there's a second user (P11).
- Remove the RPG and puzzles: code, API routes, save fields, content packs. No save carry-over (P4).
- Align the Hub with the shared pattern.

**Exit:** uma-racer deploys on platform data and shared packages, with no RPG or puzzle code left.

## Phase 4 — uma-puzzle

- Design spec with the owner.
- Scaffold from the shared kit (the third user, so the kit gets a real test).
- Port the puzzle core from uma-racer's `pre-split` tag: rules, campaign, `PuzzleBattleScene`.

**Exit:** a deployed puzzle game with its own Hub, farm and leveling.
