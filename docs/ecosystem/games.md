# The three games

> **Status: 1 January 2027.** All three games are restarting, on one cast and one canon. Since M5.1's stop on 1 January
> each site serves the bond half, the whole battle half and the four pillars with the audit's gameplay fixes, with the
> game's API and its golden story pack ([M5.1's closeout](roadmap.md#done-m51-fixed)). M5.2, the fight's new look, starts on
> the owner's word. From here on each site serves the new
> game as far as the [milestones](roadmap.md#milestones-where-every-session-stops) have taken it. What's being built, and in what order, is the [roadmap](roadmap.md).

## Side by side

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The game** | A life sim: run a city, court its women, fight at night | An RPG: lead parties of five through five kingdoms | A ship's life and tactical battles across five systems |
| **You are** | The Mayor by day, the Lamplighter by night | The Crownbearer | The Captain |
| **The bond half** | Home: a 120-day calendar, five passes a day, then the estate night | The Crownwheel: a six-day week with a rest day | The Captain's Calendar: seven days, Free, Duty and Night watches |
| **The battle half** | The Road and the Hollow: elemental turn battles, one to five a side | Districts, academies and castles: turn battles with shields, Breaks and Focus | Operations: ground tactics on a grid, and ship combat from the bridge |
| **The fight in one line** | Hit her weakness and go again; pass the light down the chain until they're all Dazzled | Save up, break her shield, then spend it all in one big turn | Where you stand is the part you hit |
| **Her romance bar** | Spark | Vow | Morale |
| **The hub and five homes** | Lanternwell, then Silverbank, Harbourlight, Amberdune, Whitepeak, Fernbrook | The Hub, then Aldenmark, Corvenna, Sunreach, the Northmarch, Sylvane | The Homestretch, then Arclight, Nacre, Cindervale, Far Meridian, Virelai |
| **The battle spec** | [The Hollow's definition](https://github.com/luismlorenzana/uma-farm/blob/main/docs/rpg/definition.md) | [The road's definition](https://github.com/luismlorenzana/uma-quest/blob/main/docs/rpg/definition.md) | [The board's definition](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/rpg/definition.md) |
| **Repo** | [uma-farm](https://github.com/luismlorenzana/uma-farm), public | [uma-quest](https://github.com/luismlorenzana/uma-quest), public | [uma-cyberpunk](https://github.com/luismlorenzana/uma-cyberpunk), public |
| **The site, live at each milestone's stop** | [uma-farm.web.app](https://uma-farm.web.app) | [uma-quest.web.app](https://uma-quest.web.app) | [uma-cyberpunk.web.app](https://uma-cyberpunk.web.app) |
| **Its packets** | [Its issues](https://github.com/luismlorenzana/uma-farm/issues) | [Its issues](https://github.com/luismlorenzana/uma-quest/issues) | [Its issues](https://github.com/luismlorenzana/uma-cyberpunk/issues) |

All three are Home Screen apps for the owner's iPhone, in landscape, tested at 844 × 390 and 667 × 375.

**The four pillars, whole:** [M5's spec](pillars.md), the owner's word of 31 December. **How their pillars line up:** [the pillars, side by side](alignment.md), M4's audit of the live builds: each game's four pillars, its
upkeep and gathering, progression and endgame in one table, with a verdict for every cell and a packet for every gap.

## What's left of the old games

On 25 December the owner wiped the live games: no support, nothing kept for players. Each site then served a placeholder
that cleared any old copy from a device until M1's stop, and each game's API, save database and saves are deleted.

The old code stays in each repo only until its wipe's **harvest** sorts it. A piece is kept only if all four hold: it
implements an accepted spec and still matches the canon, it doesn't depend on an old edition, its tests pass, and a later
packet will use it. Pure rules go to `packages/rules`, and screens and wiring that can't run without the old app go to
`harvest/<piece>/`, each with a README, which must be empty by launch. The rest is deleted.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **Its wipe** | [Farm #273](https://github.com/luismlorenzana/uma-farm/issues/273) | [Quest #79](https://github.com/luismlorenzana/uma-quest/issues/79) | [Cyberpunk #218](https://github.com/luismlorenzana/uma-cyberpunk/issues/218) |
| **Harvest sources, drafts never merged** | [Farm #241](https://github.com/luismlorenzana/uma-farm/pull/241) | [Quest #51](https://github.com/luismlorenzana/uma-quest/pull/51) | [Cyberpunk #185](https://github.com/luismlorenzana/uma-cyberpunk/pull/185) and [#192](https://github.com/luismlorenzana/uma-cyberpunk/pull/192) |
| **Its launch** | [Farm #286](https://github.com/luismlorenzana/uma-farm/issues/286) | [Quest #92](https://github.com/luismlorenzana/uma-quest/issues/92) | [Cyberpunk #231](https://github.com/luismlorenzana/uma-cyberpunk/issues/231) |

## What the new games share

| Shared | How |
|---|---|
| **The road with a heroine** | Met, Friend, Trusted, Dating, True Love, then her ending: the same five names and meanings ([her road](http://127.0.0.1:4328/#/bonds)) |
| **Her opening** | Her page opens when you meet her, the calendar when her chapter ends, and her party's chat opens Act I ([her opening](http://127.0.0.1:4328/#/bonds/her-opening)) |
| **Two entries to her chapter** | **Chapters → Party → Heroine**, and her own page under **Heroines** |
| **Two clocks** | Dates and nights spend the bond half's time; battles never do |
| **The story in the game** | Checked packs, built from the books and the golden roads and campaign, so every Heroine and every chapter plays from the first day ([packs](https://github.com/luismlorenzana/uma-platform/issues/276), [golden](https://github.com/luismlorenzana/uma-platform/issues/277)) |
| **A stand-in picture for every slot** | `packages/stand-in-art`, as the art library's fallback ([art](https://github.com/luismlorenzana/uma-platform/issues/280)) |
| **Relationships and the calendar** | [Uma Life's definition](../life/definition.md), [the canon's page](http://127.0.0.1:4328/#/duality/the-shape-of-a-day) |
| **Saves** | One save per game, on the device and in the cloud ([saves](https://github.com/luismlorenzana/uma-platform/issues/275)). A save keeps the release it started on, and takes up a new one only at an idle point |
| **Sign-in** | [The owner signs in before play](#a-clean-install-and-the-first-save). Every game API checks the account except health |
| **The shell and dialogue** | uma-kit and uma-stage, from this repo ([the shell](https://github.com/luismlorenzana/uma-platform/issues/278)) |
| **Where a request goes** | One game's rules or screens: that game's packet. Anything the kit draws: "Both apps:", here ([change protocol](../change-protocol.md)) |

## A clean install and the first save

A phone without a session used to open an invented first scene because the private pack needs a token. Each game's
sample has different choices. That difference came from how the app started. The shared entry is an M2 fix ([#397](https://github.com/luismlorenzana/uma-platform/issues/397)).

1. **Sign in with Google.** `packages/kit/src/game/GameShell.tsx` waits for Firebase, then asks this game's
   `GET /api/access` before mounting the game, a saved route or the shared record. An online check is required on
   every cold start. On return from the background check again. A sign-out or a refusal locks the game. Retry a
   connection failure or switch accounts. Health, a saved user id and a downloaded pack grant no access.
2. **One account.** `packages/server/src/game/module.ts` uses the same guard on access, saves and content. Verify the
   Google provider and verified address against the existing server-only allowlist. A missing allowlist admits nobody.
   Never send the address in a release, in a denial, or to a public page. Firebase's sign-in is separate from the
   in-game name.
3. **Title, profile, opening.** Show New game, Settings and Continue when there's a save. Use the engine's name and first companion picker. Choices come from the released roster. The first scene and fights follow each
   game's own pack and rules. `packages/engine/src/device/files.ts` requires a valid release in the hosted build.
   If it can't open, show Retry before a new save is made. Keep old saves intact and never upload a guest trial
   automatically. Local development and the phone check build alone may play an invented opening.
4. **One frame and menu.** Keep the shared reading defaults, profile controls, Settings, Back, and the phone turn hint.
   A game adds its own destinations and rules through extensions. A story instruction about speaking only in choices
   belongs to the writer. It doesn't change the speed of the text or the sign-in screen.

Check an empty browser and a returning one for every game. A guest, a denied account or a stale local id must never
reach the title. Verify the opening on a fresh pack, retry after a missing pack, and check sign-out and Back. The
game adapters pin the platform release after the API and web checks pass.

## Which pack a timed run played

A game can play its invented opening even when a timing report looks right. For [the first ten minutes](../ux.md#the-playthrough),
build the game's golden pack outside every repo. Run `pnpm --filter web play --packs <folder> --three` in that game.
Play three fresh saves in sequence. A local smoke test can still use the invented opening.

[Uma Kit's playthrough](../../packages/kit/src/checks/playthrough.ts) checks each run before it counts. Read the expected
SHA-256 from `stand-in.json` (`pack.sha256`). At the first fight, check the save's `packs.standIn`, the played first day
and first opening part, and the active second opening part. All four must carry that digest. Missing evidence, a mismatch,
a missing pack or a skipped browser fails the timed run. Test a wrong digest as well as a match.

Each game's `apps/web/scripts/check-play.mjs` supplies its fight and routes. Report the verified digest and each run's
times for the first choice, fight won, character page and calendar. Keep the text and saves local.

## The project they share

Every app here runs in one Google Cloud project, named `uma-rpg` after the first game. Never delete or rename it. The
first game's repo, uma-rpg, and uma-racer and uma-puzzle are dormant: nothing here depends on them.
