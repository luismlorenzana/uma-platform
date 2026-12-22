# What is being worked on

> **Status: 21 December 2026.** Every initiative in progress, who carries it and what it waits on. The games' shared
> ledger holds the evidence behind the release rows
> ([docs/three-game-ledger.md](https://github.com/luismlorenzana/uma-quest/blob/main/docs/three-game-ledger.md), the same file
> in all three repos). The order of work across the repos is the [roadmap](../roadmap.md).

## At a glance

| Initiative | State | Carried by | Waits on |
|---|---|---|---|
| **0. The rebuild** ([tracks and board](program.md)) | All three first fights play, and the next milestone in each; `/next` is in a pull request in every game | Eight Claude sessions, tracked by the program session | Nothing |
| **1. The two-party release** | Every game has the code live; all three books handed back on 21 December | The three book sessions, then the three games | A story review of 24 openings and endings, then Standard Art approval |
| **2. The canon cutovers** | Every title opens the new edition; old save uploads are off or being switched off | The three game sessions | A signed-in check on the installed app |
| **3. The three books** | Cyberpunk's sync is accepted; the Farm's and Quest's whole-book runs are open | ChatGPT writes; the book sessions review | Their open packets |
| **4. The story canon** | UC1–UC72, with the new editions taken in; four items wait on the owner | Uma Story Canon | The owner |
| **5. Base art for the 200** | Quest and Cyberpunk complete; the Farm's albums complete, not all in the game | ChatGPT and the owner | Each game's release binding |
| **6. Facial expressions** | Tiers 3 and 4 in progress | ChatGPT | The owner's approval, picture by picture |
| **7. Enemies** | One ranking for all three games is open to the owner | The owner, in the Ranker | The 90 picks |
| **8. The look** | The HD-2D look is accepted; each game adopts it when it wants | uma-platform | Nothing |

## 1. The two-party release (UC58)

The first full release is Parties 1 and 2: the same ten women, a sister pair, from first meeting to ending. Each game
pins the Ranker at revision 1664 and the party list at revision 575. The canon page is
[the first release](../canon/pages/release.md).

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The two parties** | The Daybreak Five, the Scarlet Constellation | Tuskbridge, Ribbonlock | The Awning Line, the Landings |
| **Live now** | All ten first Blooms, shared tiers, five endings | Ten endings | One ending, same-day shore leave |
| **Checked, not live** | Five Team 2 endings; 80 daily-date runs; both Act I arcs | Ten defense-led openings, both town defenses, a date every day | Both parties to the Act III homecoming; nine endings; daily dates |
| **Still open** | Receipts for the endings; the Road's closing chapters and Silverbank | The exact signed candidate, story acceptance, Standard Art | The nine receipts; the installed check; then the switch |
| **The game's packet** | [Lanternwell's first two parties](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/tasks/lanternwell-two-party-release.md) | [Q100](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/Q100-elarion-first-two-parties.md) | [Canonical entry](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/tasks/canonical-campaign-entry.md) |
| **The story handback** | `farm/book/packets/NB2/handback/lanternwell-two-party-release/` | `quest/book/packets/canon-launch/first-two-parties/` | `cyberpunk/book/packets/rainward-two-party-release/` |

**No canon change is needed.** All three handbacks ask the canon to allow a date every day and the shared tiers. UC57 and UC55
already do ([the answers](../canon/pages/release.md#what-the-handbacks-asked-the-canon)). What's left is a story review: five
endings in the Farm, ten openings in Quest, nine endings in Cyberpunk.

**In the new editions** these become the first real stories to replace a stand-in, so no new features go into the live editions for
them.

**The order:** Quest first, then the Farm and Cyberpunk side by side. **A game is done** when a player can meet and court
each of the ten, book a date on any day, and reach every ending, on the installed app, with an accepted receipt behind
every line of story.

## 2. The canon cutovers

Each game's title now opens the canon edition, and its older game keeps its own save.

| Game | Older game | Where it stands |
|---|---|---|
| **Uma Farm** | The Valley and the New Valley | Old save uploads answer 410; owner reads stay on. [Entry and cutover](https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/tasks/farm-canon-entry.md) |
| **Uma Quest** | Concord | The canon profile has its own device and cloud save. [Q99](https://github.com/luismlorenzana/uma-quest/blob/main/docs/tasks/Q99-elarion-canon-cutover.md) |
| **Uma Cyberpunk** | The four-act ranked campaign | A canonical profile and a staged retirement of old device copies. [Plan](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/handoff/tasks/canonical-campaign-entry.md) |

No old save is deleted without its own inventory and approval.

## 3. The three books

| Book | Accepted | Open packets | Next |
|---|---|---|---|
| **Farm** | The foundation; four slices, with the first Lanternwell release | `NB2`, the whole book in one run (200 home files, 693 chapters) | The two parties' endings and daily dates, then Teams 11 to 13 |
| **Quest** | Five slices; five kingdoms and 1,050 chapters in the game's reader | `EL1`, `QS1`, `QS2`, `canon-launch`, `relationships` | The first two parties, then the rest of the re-sync |
| **Cyberpunk** | UC43, the canon sync: 600 dates, 200 nights, 200 perks, five Prism chapters | `UC43` (its additions), `canon-rebuild-01`, `edition-arclight-1` to `4`, `relationship-endings-01` to `04`, `rainward-two-party-release` | The ten endings and the daily dates |

Each book's current queue is its `BOOK.json` and its open folders in `packets/`. How a packet runs is in
[story authoring](story-authoring.md).

## 4. The canon's open questions

Four are left, at the end of [all calls](../canon/pages/calls.md#next-to-settle-with-the-owner), each with a recommendation:
whether a pair's story stands alone, how many dates are enough, which parties come next, and who approves story. The first one
shapes the two-party release in the Farm and Cyberpunk. The rebuild settled the other three with the canon's own
recommendations (UC63–UC65), and the owner can change them once they've played.

## 5. Base art

The ten shared outfit slots, for the official 200 ([the slots](art-authoring.md#the-outfit-slots)).

| Game | In the albums | In the game |
|---|---|---|
| **Uma Farm** | 200 of 200, eleven slots each: 2,200 pictures | Lanternwell reads 400 portraits across 50 residents; the Valley reads its own set |
| **Uma Quest** | 200 of 200, ten slots each: 2,000 pictures | The Wardrobes gallery and Elarion's cards, dates and battles |
| **Uma Cyberpunk** | 200 of 200, eleven slots each: 2,200 pictures | The Campaign Edition's cards, scenes and chapters |

## 6. Expressions, splashes and sprites

- **Expressions:** one square set of eleven per character and game, cut to one face-relative frame. Tiers 3 and 4 are being drawn.
- **Splashes:** single scenes by outfit or by character, and duos for the Farm's household and Cyberpunk's crew pairs.
- **Sprites:** the Farm's walking sets and Cyberpunk's combat sets go on by request.

The rules are in [art authoring](art-authoring.md).

## 7. Enemies

The story has 90 enemy slots, the same in every game. The owner picks one source for each slot, once, at
[Enemies Authoring](https://uma-platform.web.app/ranker/enemies), and all three games take it
([design](../platform-app/enemy-authoring.md), P253, P254). Album folders wait by slot id under each game's
`enemies/` folder.

## 8. The platform's own work

| Work | Where |
|---|---|
| **The Uma Platform app**: the Ranker, Character Art, Enemy Art, storage reports | [platform-app](../platform-app/README.md), [infrastructure](../platform-app/infrastructure.md) |
| **Shared packages**: uma-kit, uma-stage, uma-art, uma-data | [README](../../README.md), "Releasing a package" |
| **The look** | [look bible](../look/bible.md), [HD-2D quality](../look/hd2d-quality.md) |
| **Full-frame dialogue**, used by all three games | [stage guide](../stage/full-frame-dialogue.md) |
| **Master data** | [master-data.md](../master-data.md) |

## Parked

| What | Why |
|---|---|
| **The hosted Uma Story site** | The owner reads and reviews in the local Sandboxes (P150) |
| **DLC 1 to 4** (the stored tiers `T5` to `T8`) | Outside the official four tiers (P251); nothing already written or drawn for them is deleted |
| **Parcels between games** | Waits on a game asking for them (P89) |
| **uma-rpg, uma-racer, uma-puzzle** | No work since November |
