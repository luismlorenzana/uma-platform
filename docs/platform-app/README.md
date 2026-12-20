# The Uma Platform app

> **Status: 2026-11-11 (P127–P130): live at https://uma-platform.web.app** (SH1, SH2); the owner's two sign-in entries are in
> and Google accepts the redirect. **Uma Ranker is live (RK1, P131)**: Playable Umas per outfit on ten tiers, one art batch
> each, plus F for Umas not used, and 27 sisters ranked as Umas of their own (P131, P133, P138). **Uma Character Art is live (CA1, P135)**, laid out by the Ranker, with chibi sprites, support cards and source-art
> records (CA2, P136). **An Uma's page also shows her universe looks (CA4, P162):** the approved pictures of her in another
> world (Cyberpunk, Farm Life, High Fantasy), published from private authoring by `pnpm art:push`; 54 looks are live, 27
> each on Kitasan Black's and Almond Eye's pages (Cyberpunk 10, Farm Life 24, High Fantasy 20; P173), and Satono Diamond's 12 Farm Life looks with her 27 portrait pieces (P174). Farm Life's splash
> illustrations, 9 each for Kitasan Black, Almond Eye and Satono Diamond, show in a "Splash art" section on each one's page (P175, P182, P184). **Her dialogue portraits are published as pieces (CA5, P169):** each outfit's
> neutral crop and each expression's face, with a recipe for the games; her page shows the pieces, and the games compose the
> 384 Farm Life states. **Uma Enemy Art is live (EA1, P183):** the enemies' approved looks in a sub-app of their own,
> game by game (Uma Cyberpunk, then Uma Quest) and faction by faction; each faction's bosses under their own names (P186); Uma Cyberpunk's 20 approved looks of five bosses are published, each boss's pilot suit (the base of both enemy albums) and three armour looks (P186, P191). Every cloud value: [infrastructure.md](infrastructure.md). The owner's direction: an Uma Platform
> website in the `uma-rpg` project, with Google sign-in and the games' shell, where separate sub-apps open from tiles. It
> starts with the **Uma Ranker** (today's Studio boards) and **Uma Character Art** (uma-quest's Album, moved here).
> Visual page: [previews/platform-app.html](previews/platform-app.html).
>
> **Uma Cyberpunk's enemy casting is live in the Ranker (EC1, P192–P196, 2026-11-16)** at
> https://uma-platform.web.app/ranker/cyberpunk: each of the 100 Umas in the batches has one of five factions, a Boss
> from the boss boards' SS and three Sub-bosses from their S, nobody cast twice ([below](#uma-cyberpunks-enemy-casting)).
> The enemy boards now rank SS, S and F ("won't use"), Azur Lane's board holds every Azur Lane unit, Punishing: Gray Raven
> is gone and Honkai Impact 3rd keeps 67 battlesuits.
>
> It builds on the cloud plan's IN1–IN26 ([uma-rpg's plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md)),
> uma-quest's [infrastructure](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/infrastructure.md) and
> [Album](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game/album.md) (its Q52, Q53, D46, D47), and
> [authoring/tiers.md](../authoring/tiers.md) (P113–P125). It adds AP1–AP52, and AP73–AP92 for the universe looks and portraits.
>
> **Uma Story is live (US1, P149)** at https://uma-platform.web.app/story: the third sub-app, one Story App for
> uma-quest's and uma-farm's stories, with three books (Cast, Quest, Farm) on one shared cast. Its page is
> [story.md](story.md) (AP53–AP72, [visual page](previews/story.html)). **It stops there for now (P150, local first):** the
> owner authors and reviews in the games' local Story Sandboxes, so US2–US4 are parked.

## The short answer

- **One site, `uma-platform.web.app`, signed in with the same Google account as the games.** The home page is a grid of
  tiles, one for each sub-app, each showing its own live numbers. Each sub-app has its own route, its own API routes and
  its own code folder. A sub-app never imports from another one.
- **It lives in this repo** (`apps/web`, `apps/api`), so it uses the workspace packages directly: uma-kit's shell and
  sign-in, uma-data's release client, uma-server's owner guard and master data proxy, and the Studio's tier model.
- **The cloud is the games' pattern,** named `platform`: a Hosting site, a Cloud Run API, a runtime account, a deployer
  and one private bucket. There's no database: boards are small JSON files in the bucket, and the bucket's versioning
  keeps every old save. **About $0.01 a month** ([the bill](#what-it-costs)).
- **The sub-apps, in order:**

  | Sub-app | What | Packets |
  |---|---|---|
  | **Uma Ranker** | Every tier board online; Playable Umas per outfit on ten tiers, one art batch each, with sisters ranked as themselves (live); Uma Cyberpunk's enemy casting (live) | RK1 ✓, EC1 ✓, then RK2, the pass after your ranking |
  | **Uma Character Art** | uma-quest's Album, moved here; then every Uma's chibi sprite sets, support card art and authoring inputs; then her approved looks in other universes, on her own page | CA1–CA3 ✓, CA4 ✓ |
  | **Uma Enemy Art** | The enemies' approved looks, apart from Character Art: a tab per game with enemies (Uma Cyberpunk, then Uma Quest; Uma Farm has none), faction by faction | EA1 ✓, EA2 when Uma Quest's enemy authoring starts |
  | **Uma Story** | uma-quest's and uma-farm's Story Sandboxes, moved here as three books on one cast: Cast, Quest, Farm ([story.md](story.md)) | US1 ✓ (live); US2–US4 parked, local first (P150) |
  | Uma Quest Art, Uma Farm Art, Uma Platform Art | Each game's and the platform's original assets, drawn from their releases | Later (GA1–GA3) |
  | Publish | Publish from your private authoring | Later (PB1) |

- **Your steps:** the go for the cloud (one word); then two entries in the Google Cloud console for sign-in, the same
  as uma-quest's (done); then the ranking itself, on the Ranker.

## What it looks like

```text
uma-platform.web.app   (Google sign-in, owner only)
┌──────────────────────────────────────────────────────────────┐
│  Uma Platform                                  [account]      │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐           │
│  │ Uma Ranker   │ │ Character Art│ │ Quest Art    │  later…   │
│  │ 135 Umas     │ │ 272 outfits  │ │ (GA1)        │           │
│  │ 60 in cast   │ │ 10 adult sets│ │              │           │
│  └──────┬───────┘ └──────┬───────┘ └──────────────┘           │
└─────────┼────────────────┼────────────────────────────────────┘
          │ /ranker/…      │ /art/…
          ▼                ▼
   platform-api /api/ranker/…   /api/art/…   /api/master/…   (owner guard on every route but health)
          │                │                 │
          ▼                ▼                 ▼
 gs://uma-platform-content   gs://uma-quest-content         gs://uma-platform-master-data
 ranker/boards/*.json        traveler-keys/ (read only)     files/, manifests/, channels/
 ranker/plan.json                                           source-art/ (read only)
 ranker/assets/ (enemy art)
 art/universes/<universe>/   (CA4: index.json, images/<look>.<hash>.png)
   portraits/                (CA5: index.json, bases/ and faces/<piece>.<hash>.png)
 enemy-art/<game>/           (EA1: index.json, images/<look>.<hash>.png; /api/enemy-art/…)
```

## The app

| Id | Call |
|---|---|
| AP1 | **One site, sub-apps inside it.** Each sub-app is a lazy route (`/ranker`, `/art`, …) with its own folder (`apps/web/src/apps/<id>/`), and a NestJS module under `/api/<id>/…` (`apps/api/src/<id>/`). A sub-app imports only the shell, sign-in and the content client, never another sub-app; a test checks the imports. It can be split into its own site later without a rewrite |
| AP2 | **In uma-platform's monorepo,** not a new repo: `apps/web` and `apps/api` read uma-kit, uma-data, uma-server and the tier model as workspace packages, with no release step in between, and the later Publish sub-app can call the release scripts in the same repo. The repo is already private |
| AP3 | **The games' stack, copied from uma-quest at a recorded commit** (as its Q8 copied the fight engine): Vite, React 19, react-router 7, Firebase web sign-in, uma-kit's `AuthProvider`, `AppFrame`, `AccountBar` and `ContentProvider`; NestJS with uma-server's `/auth` (the owner guard) and `/content` (the master data proxy). Local ports: API 8111, web 5204 (after uma-farm's 8101 and 5194) |
| AP4 | **The home page is tiles,** one per sub-app, each with a few live numbers from its own API (`GET /api/<id>/summary`). A sub-app that isn't built yet isn't shown. A wide layout for desktop; phones get one column |
| AP5 | **Owner only:** the same Firebase Auth and allowed email as the games (IN3), uma-server's guard on every route but `/api/health` |
| AP6 | **Nothing private in git:** names, art, boards and imports are read at run time from the buckets. uma-quest's private-content check is copied for `apps/`, and the Studio's tests keep using invented records |
| AP7 | **Deploys on push to `main`** when `apps/` or a package they use changes: a new `deploy-app.yml` signs in keylessly as `platform-deploy`, deploys `platform-api` and then `hosting:uma-platform`, and checks health against the commit. Package releases and master data are unchanged |

## The cloud

All in project `uma-rpg`, following IN1–IN26, with app id `platform` (IN4's names).

| Id | Call |
|---|---|
| AP8 | **The pieces:** Hosting site `uma-platform` (`uma-platform-lm` if taken, 20 versions kept); Firebase web app "Uma Platform web"; Cloud Run `platform-api` (us-central1, min 0, max 1, 512 MiB, 1 CPU, public at the edge, guarded); runtime account `platform-api-runtime`; deployer `platform-deploy` (scoped like `quest-deploy`); image repository `platform` (keeps 3); deploy sign-in provider `uma-platform` (only `main` of `luismlorenzana/uma-platform`); label `app=platform` on everything. An idempotent `infra/bootstrap.sh` creates them, every command scoped with `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg` |
| AP9 | **One private bucket, `gs://uma-platform-content`** (us-central1, uniform access, public access prevented, versioned): `ranker/boards/<board>.json`, `ranker/plan.json`, `ranker/assets/` and `ranker/imports/` (the franchise art and lists). The runtime account is object admin on it, and nothing else is |
| AP10 | **No Firestore database.** A board is about 10 KB; a write uses the object's generation as its precondition (`ifGenerationMatch`), which is the Studio's revision check, and versioning keeps every older board. A named database would cost a few cents a month for nothing more (Google's free Firestore quota covers only `(default)`) |
| AP11 | **What it reads:** master data, like the games (the runtime account is a reader on `gs://uma-platform-master-data`, which covers `source-art/`), and **uma-quest's key pack, read only:** a reader grant on `gs://uma-quest-content` limited by an IAM condition to `traveler-keys/`. This is a deliberate exception to IN2: the platform reads what the games publish. It never writes to a game's bucket, and never touches a game's database or saves |
| AP12 | **Sign-in:** the bootstrap adds `uma-platform.web.app` to Auth's authorized domains through the API. You add `https://uma-platform.web.app/__/auth/handler` to the OAuth client's redirect URIs and `https://uma-platform.web.app` to its JavaScript origins (IN13; the console has no API for it) |
| AP13 | **Isolation is checked, as IN21 says:** Policy Troubleshooter confirms `platform-api-runtime` can reach its own bucket and read master data and `traveler-keys/`, and is refused on every database, `gs://uma-rpg-content` and the rest of `gs://uma-quest-content`. It also confirms `platform-deploy` can deploy only `platform-api` and its own images |

### What it costs

| Piece | Size | Free tier | Cost a month |
|---|---|---|---|
| Hosting site | ~2 MB of app | 10 GB stored, 360 MB a day transferred | $0 |
| `platform-api` (owner only, min 0) | a few thousand requests | 2M requests, 180,000 vCPU-s, 360,000 GiB-s | $0 |
| Image repository, last 3 images | ~0.15 GB | 0.5 GB, shared with the games' three repositories (0.37 GB today) | ≤$0.01 |
| `gs://uma-platform-content` | ~0.43 GB (boards, 169 MB of franchise art, universe looks since CA4 with 68 MB of splash art since P175, 17 MB of portrait pieces since CA5, 40 MB of enemy looks since EA1) | 5 GB-months in us-central1, shared by every bucket on the billing account | $0 to $0.004 |
| Bucket operations | a few thousand reads, a few hundred writes | 50,000 Class B, 5,000 Class A | $0 |
| Pictures to your phone | first visit ~0.3 GB, then cached on the device | 1 GB from Cloud Run in North America | $0 |
| **Total** | | | **$0 to about $0.01**, under the project's $5 budget alert |

## Uma Ranker

| Id | Call |
|---|---|
| AP14 | **RK1 moves the boards online as they are:** the eleven boards, one scale (SSS on the two Uma boards only), keys `1`–`6`, notes, undo, drag and drop, the filtered bulk B or F, Left out, default outfits, import and export, the flow-down, the home's numbers and the plan (P113–P125). The pages are rewritten in React on uma-kit, with taps on a phone; the keyboard keys stay on desktop |
| AP15 | **The tier model becomes a workspace package,** `packages/tiers` (`@uma-platform/tiers`, private, not published): `tier-model.ts` and its tests move there unchanged, and the web app, the API, the local Studio and the sprite queue (TA2) all import it. It has no Node imports, so the browser and the server run the same code |
| AP16 | **The bucket becomes the source of truth.** RK1 uploads the eleven local boards at their current revisions once, then each save writes `ranker/boards/<board>.json` and rewrites `ranker/plan.json`. A rejected precondition returns 409, the same conflict the Studio raises today |
| AP17 | **Local tools keep their copy.** `pnpm ranker:pull` writes the online boards and plan to `content/authoring/tiers/` (the sprite queue, uma-quest's story sandbox and its `enemies:candidates` read them there), and the authoring backup keeps them. After RK1, the local Studio's board pages show a read-only notice with a link to the Ranker; its sprite tools (desk, field, queue, gates) stay local until the Publish sub-app. **Since P155 the pull mirrors the whole `ranker/` folder** (boards, profiles, plan, the enemy catalog, imports, hints, pictures and archive) into `content/authoring/ranker/`, additively, so the local app and every session on the computer read the live Ranker |
| AP18 | **Franchise imports stay local, then upload:** `pnpm tiers:import <franchise>` still downloads and cuts the images on this Mac, and `pnpm ranker:push` uploads the new images and lists to `ranker/assets/` and `ranker/imports/`, never overwriting an existing file. Uma art comes from master data |
| AP19 | **Amended by AP25 (P131):** the outfit split and the new ranking came into RK1 at the owner's word; RK2 is the pass after the ranking (AP36) |
| AP25 | **Playable Umas ranks every outfit on ten straight tiers, T1 to T10, each an art batch** (P131): schema 2, keys `1`–`9` and `0` for T1–T10, Backspace unranks |
| AP26 | **Up and down:** one place up or down crosses into the next tier at its edge (`[` `]`, ▲ ▼); a whole-tier step lands next to the boundary (Shift+`[` `]`, ⇈ ⇊) |
| AP27 | **Uma NPCs stays per character** on SSS to F; a character comes down when none of her own outfits is ranked; a sister has no NPC card |
| AP28 | **Sisters:** an outfit that is really another Uma, her sister running the same career in a fictional age, written by Claude in the private `ranker/profiles.json` (name, relation, age, profile). Eleven to start: 106802, 106803, 106702, 106703, 101003, 110802, 109402 (the owner's names) and 107702, 107703, 107602, 110502 (Claude's). The main Taiki Shuttle's default is her camping outfit, 101002 |
| AP29 | **The picks move to the profiles:** her default outfit (P125, `D`) and her playstyle pick (P117), one per character for every board |
| AP30 | **The move:** the old cast of 60, in its order, became each Uma's default outfit spread evenly, six a tier; everything else starts unranked with its old tiers as hints; the old board is archived; every lettered board moved unchanged |
| AP31 | **Careers:** every ranked Uma, sisters included, is a career of at least three bosses, counted as one pool |
| AP32 | **The plan, schema 2:** each outfit with its Uma and batch, `identities` in ranking order, and the ten `batches`. Character Art lays its album out by it |
| AP33 | **Store and tools as built:** `ranker/boards/`, `profiles.json`, `plan.json`, `legacy.json`, `catalog/enemies.json`, `imports/`, `assets/`; `pnpm ranker:seed`, `ranker:push`, `ranker:pull`, and `ranker:plan` (P138) |
| AP34 | **The Studio's boards retire:** its board links open the Ranker; the sprite tools and `pnpm tiers:import` stay |
| AP35 | **The plan is live while you rank;** a batch whose art has started is locked and never moves |
| AP37 | **Umas per tier** (P133): a strip of every tier's Uma count on the board, a count on each row, and Umas per tier first on the home; an Uma counts once per tier, and unranked means nothing ranked |
| AP38 | **F on Playable Umas** (P133): Umas not used, after T10, in no batch and not the cast; key `F`; its row starts collapsed |
| AP39 | **Eleven more sisters** (P133), named by Claude: 110602, 103103, 102602, 104002, 104003, 101602, 100402, 100602, 100603, 104502, 104503. Locked-in defaults stay the main Uma's; Royce and Royce has one outfit, so none; outfits keep their ranks |
| AP40 | **Landing pages show numbers, not explanations** (P133); the little to know sits behind the (i) |
| AP51 | **Five more sisters** (P138, P139), named by Claude: the alternates 100403, 103102, 101803, 109302, 107802, so every Uma in the ten batches is one card (100 Umas: 76 characters, 24 sisters; 27 sisters in all). **The base outfit is always the real Uma** (P139): a sister is an alternate outfit, so an owner's default-outfit lock on that outfit goes with it (Maruzensky's, Ines Fujin's); outfits keep their ranks |
| AP52 | **`pnpm ranker:plan`** (P138) rebuilds the bucket's plan as the Ranker does, for a change that went around the API (Claude's profile pushes); the Ranker's scripts run on Windows too |
| AP36 | **RK2, the pass after your ranking:** lock the ten batches as the art queue, revisit the sisters, point the sprite queue (TA2) at the plan. A later re-rank or a bigger change is a manual pass with Claude |

## Uma Cyberpunk's enemy casting

The owner, 2026-11-16: "a single Enemy ranking and authoring page specifically for Uma Cyberpunk", with the Uma rankings
by tier as read-only data, each Uma fighting one of five factions given "sequentially" first, and four slots each: one
Boss from every franchise's SS and three Sub-bosses from their S, where an enemy once cast "will not show" again; stored
"per rank/tier and also per faction". Live at https://uma-platform.web.app/ranker/cyberpunk (EC1, P193).

```text
 T1  ┌───────────────────────────────┐ ┌───────────────────────────────┐
     ┃ [face] Almond Eye   Faction 1 ▾│ ┃ [face] Kitasan Black Faction 2 ▾│   ← her faction's colour on the edge
     ┃ ┌──────┐ ┌────┐┌────┐┌────┐    │ ┃ ┌──────┐ ┌────┐┌────┐┌────┐     │
     ┃ │♛ Boss│ │◆Sub││◆Sub││◆Sub│    │ ┃ │♛     │ │◆   ││◆   ││◆   │     │   ← crimson Boss (SS), teal Subs (S);
     ┃ └──────┘ └────┘└────┘└────┘    │ ┃ └──────┘ └────┘└────┘└────┘     │     dashed while open
 T2  …                                                     picker: every boss board's SS (or S), franchise by
                                                           franchise, in board order, minus anyone cast
```

| Id | Call |
|---|---|
| AP103 | **One page in the Ranker** (`/ranker/cyberpunk`, a tile "Enemy casting" on its home with ♛ and ◆ counts): T1 to T10 as rows, the Umas of the ten batches in ranking order, read only (their tiers come from Playable Umas). Each card: her default outfit's face, her name, her place, her faction (a colour on the card's edge and a menu to change it), and four slots |
| AP104 | **The slots tell themselves apart:** the Boss is a larger crimson frame with a gold ♛, each Sub-boss a smaller teal frame with a ◆; an open slot is dashed and says Boss or Sub; a filled one shows the enemy's face; a pick whose tier changed on its board since shows a "!" |
| AP105 | **The picker:** a slot opens the boss boards' candidates, beside the rows on desktop and as a sheet on a phone: SS for a Boss, S for a Sub-boss, every franchise (Azur Lane, Genshin Impact, Wuthering Waves, Honkai: Star Rail, Zenless Zone Zero, Honkai Impact 3rd), each in its board's authoring order, searchable; never Key or Regular enemies, never a left-out unit, never anyone already cast in any slot. A pick moves on to her next open slot; Clear frees a slot |
| AP106 | **Five factions, neutral to start:** Faction 1 to 5, each with a colour, renamed on the page. Each Uma in ranking order took the next one (1, 2, 3, 4, 5, 1, …), 20 each; an Uma who joins the batches later gets hers the same way; one who leaves keeps her picks in "No longer in a batch" until freed. Uma Cyberpunk's story follows these factions later (the owner) |
| AP107 | **The data:** `ranker/casts/cyberpunk.json` (`kind: enemy-cast`): `factions` (id, name, colour) and `umas` (`uma`, `faction`, `boss`, `subBosses` ×3), saved like a board (`PUT /api/ranker/casts/cyberpunk`, revision-checked, 409 on a stale save), refused when it names an unknown enemy or casts one twice. Private: the bucket, the local mirror (`ranker:pull`) and the backup only |
| AP108 | **The plan carries it** (`enemyCasts.cyberpunk`): `tiers` (T1–T10, each Uma with her faction and her four picks, each pick's name, franchise, tier and fit), `byFaction` (the same Umas by faction, with Boss and Sub-boss counts), `outside`, and `counts` (cast, open, misfits, and SS and S left to cast) |
| AP109 | **The enemy boards it reads** (P192, P194): SS, S and F on every enemy board, F "won't use" and never flowing down; the Azur Lane board holds every Azur Lane unit |

## Uma Quest casting

[Quest casting](https://uma-platform.web.app/ranker/quest) sits under the signed-in Ranker. Its story uses **Party
peoples** and **Antagonist powers**. Source boards and franchises describe where a candidate came from. Every
candidate has one Quest category, independent of her source rank and Cyberpunk role.

| Call | Behavior |
|---|---|
| AP110 | The Ranker home tile shows filled ally and antagonist slots. The Quest page has **Parties** and **Quest categories** views. |
| AP111 | Party peoples are Human, Elf, Tiefling and Aasimar, with 50 candidates targeted for each. Antagonist powers target 25 each. **Not for Quest** is explicit. **Uncategorized** means no assignment yet. Filter by source board, franchise, tier and Quest category. Assign one card or a selection using the board's portraits and source art. |
| AP112 | The first ten identities in each of T1–T5 anchor the parties. Each group of five is a wave. Within the wave the kingdoms are Aldenmark, Sunreach, Sylvane, The Northmarch and Corvenna. T6–T10 are shown as parked. Additional identities in an active tier are parked, and an underfilled tier keeps its own wave numbers. |
| AP113 | A group's **Human** starts as its Cyberpunk Boss. Sub-bosses in source order start as Elf, Tiefling and Aasimar. Quest swaps carry the members' personal antagonists along and update their categories. Quest owns a separate cast. |
| AP114 | The four ally and five antagonist slots use portrait pickers. An antagonist picker starts with the kingdom's powers and can show any power. A changed source tier or a different kingdom displays a warning. Each candidate can fill only one Quest slot. |
| AP115 | The private file is `ranker/casts/quest.json` with `kind: "party-cast"` and `schemaVersion: 1`. It stores `categories` by candidate ID, `parties` by Uma ID and a revision. An ally or antagonist pick stores its ID, source board and source tier when picked. `PUT /api/ranker/casts/quest` rejects unknown IDs and returns HTTP 409 for a stale revision. `pnpm ranker:plan --seed-quest` initializes the file only when absent. |
| AP116 | `pnpm ranker:pull` mirrors the private cast file and plan. Story authoring reads `partyCasts.quest` as documented below. The existing `enemyCasts.cyberpunk` contract stays on its own path. |

| Kingdom | Outer power | Inner power |
|---|---|---|
| Aldenmark | Orc amazons · `orc-amazons` | Succubi · `succubi` |
| Sunreach | Dragon girls · `dragon-girls` | Vampires · `vampires` |
| Sylvane | Beastgirls · `beastgirls` | Thorn Court · `thorn-court` |
| The Northmarch | Dark elves · `dark-elves` | Frost brides · `frost-brides` |
| Corvenna | Lamia and sirens · `lamia-sirens` | Kitsune · `kitsune` |

`partyCasts.quest` is additive to tier plan schema 2 and has its own schema version 1.

| Field | Contract |
|---|---|
| `game`, `schemaVersion`, `revision`, `updatedAt` | `quest`, 1, and the private cast revision and timestamp. A Cyberpunk suggestion before the first save has revision 0. |
| `tiers[]` | `tier`, `parties[]` in ranking order, and `parked[]` with `id`, `name`, `defaultOutfit` and `order`. |
| `tiers[].parties[]` | Uma pick fields, `characterId`, `defaultOutfit`, `order`, `wave`, `kingdom`, the Uma's `antagonist`, and `members` keyed by `human`, `elf`, `tiefling`, `aasimar`. Each member is `{ pick, antagonist }`. Open picks are `null`. |
| Pick fields | `id`, `name`, `franchise`, `board`, `boardTier`, `category`, `tierChanged`, and `outsideKingdom`. `boardTier` is current and can be `null`. The Uma anchor uses category `uma`. |
| `byPeople[]`, `byPower[]` | Each entry holds `id`, `name`, `target`, `categorized`, `filled` and `picks[]`. Pick entries identify the owning `uma`, `member` slot, `role` and resolved `pick`. |
| `counts` | `parties`, `allies`, and `antagonists`, each with `filled`, `open`, and `target`. Targets are 50, 200 and 250. |

The Quest story casts every character as an adult. Character names and their art come from the private Ranker records.
[Desktop page](previews/platform-app.html#quest-casting)

## Published Ranker canon

[Uma Ranker](https://uma-platform.web.app/ranker) opens the authored boards. The private `ranker/canon.json` stores the
rankings by slot, candidate lists, Not using lists, directed links and original art batches. The initial browser
snapshot is archived under `ranker/archive/canon/`. Publish changes writes a new revision with a stale-write check.

| Call | Behavior |
|---|---|
| AP117 | Uma, Human, Elves, Tieflings, Aasimar and Enemies each have Tiers 1–5, DLC 1–5, the shortlist and Not using. A tier and a spot identify the same party position across the five shared lanes. |
| AP118 | Both relationship portrait pickers and the selected character's saved list follow the board's Tier 1–5 order, then numeric spot order within each tier. Authored links are retained when an endpoint changes tier. |
| AP119 | `plan.json` keeps schema 2. `rankerCanon` schema 1 exports `revision`, `publishedAt`, `lanes`, `relationships` and `artBatches`. Lane IDs are `uma`, `human`, `elf`, `tiefling`, `aasimar`, `enemies`. |
| AP120 | Each lane has all ten `tiers`, ordered `slots` with 1-based `spot` and a resolved `pick` or null, plus `shortlist` and `notUsing`. Pick IDs resolve to the source catalog. Relationships carry section and endpoint identities with an `active` flag. |
| AP121 | The export and Character Art read the canon's Uma order. The original art batches and Cyberpunk casting remain separately addressable. The Quest cast is aligned at cutover to the same-slot Human, Elf, Tiefling and Aasimar roles. |
| AP122 | Downstream tools pull the private canon and plan via `pnpm ranker:pull`. The source-board and casting tools remain accessible from the Ranker. |
| AP123 | Portraits switch between Original source, Uma Cyberpunk, Uma Quest and Uma Farm. The Ranker remembers the selection in the browser. Cyberpunk uses the approved Evangelion-style pilot-suit base. A missing world portrait falls back to the original source on the boards; the approved art strip still shows missing art. |
| AP124 | The signed-in Ranker serves cached, face-focused square WebP thumbnails, up to 384 pixels from the original images. The large reference stays available on the character card. |
| AP125 | The original editor allowed five same-franchise picks per Tier 1–5 character. AP134 defines the current rules. The directed export retains its original shape for existing readers. |
| AP126 | Uma Quest portraits use the active, owner-approved neutral villager bases from the five current Quest authoring albums. The Ranker matches the stable cast identity, serves an approved face crop through its private pack, and uses the original source for a missing Quest portrait. |
| AP127 | [Enemy-ranking intake](enemy-ranking.md) defines the two game-specific boards, the Quest powers and story-slot targets, and the relationship between ranking and personal casting. |
| AP128–AP130 | The [local enemy ranking review](enemy-ranking.md#local-review) has independent editable Cyberpunk and Quest tabs, fixed Quest story spots, and revision-checked draft saves. |
| AP131 | The local enemy ranking Art button shows the original image in a side panel. Quest has 13 ranking slots per power. |
| AP132–AP133 | [Hosted enemy ranking](enemy-ranking.md#hosted-authoring) adds signed-in publishing for both boards and an additive `enemyRanks` section in the downstream plan. |
| AP134 | Relationships uses the fixed spot in Tiers 1–5. Elf maps to Uma, Human and Devil. Devil maps to Uma, Human and Angel. Angel maps to Uma, Human and Elf. Vacant ranking spots show as open. Uma and Human each have three editable picks on their own board, including any franchise on the Human board. Each pair has one direction. |
| AP135 | Use `rankerCanon.relationshipMap.links` (schema 1) for the current graph. Links include `fromSection`, `toSection`, `from`, `to` and a `kind` of `manual` or `same-slot`. Same-slot links include the `slot` key. Use the stable section IDs `elf`, `tiefling` and `aasimar` for Elf, Devil and Angel. Existing links remain in `rankerCanon.relationships`. Previous picks beyond the new rules remain available under **Previous picks**. |
| AP136 | The Ranker removes the read-only Art Batches tab and count. The private canon snapshot, `plan.batches` and `rankerCanon.artBatches` continue to carry the existing batch data for art workflows and plan readers. |
| AP137 | **Add relationship** and **Remove** save to the signed-in canon automatically. The browser keeps a draft until the revision-checked write succeeds. A relationship that depends on a pending ranking waits for **Publish changes**. |
| AP138 | The portrait switcher reads the published Base Art albums by stable actor ID, including all five Cyberpunk and Quest lanes. It prefers Cyberpunk pilot suits, Quest villager bases, and Farm Work. Older approved portraits and the original source fill gaps. The Ranker refreshes its catalog on load without a separate portrait pack publication. |
| AP139 | UMA, GEN, HSR, WUWA and ZZZ are the Ranker's primary tabs. Each keeps the five main tiers and five DLC tiers. The four new boards start empty, and UMA opens with its existing outfit placements. All five draw from the shared Honkai Impact 3rd and Azur Lane pools. Small portraits carry an origin tag. **Role rankings** opens the existing cast-aligned boards. |
| AP140 | **Not Using** is a separate view beside Tiers and DLC on each franchise board. Flag individual characters from their cards. An HI3 or AZL flag applies across all five franchise boards and clears only that character's ranked slots. Restoring the character makes them Unranked on all five. Primary-franchise flags apply on the home board. |
| AP141 | Not Using flags and restores save automatically in the signed-in Ranker. The toolbar confirms the cloud save and offers a retry on failure. |
| AP142 | **Expand source art** opens the original reference in a large viewer on franchise, role and enemy ranking pages. Uma outfits use their full-body render when available. Use **2× zoom** for detail and scroll to inspect the full image. |
| AP143 | Ranking moves auto-save on UMA, GEN, HSR, WUWA and ZZZ. The browser keeps pending moves until the cloud confirms. A move waits for review when its expected source or destination changed elsewhere, and other franchise boards can continue saving. Role ranking moves use **Publish changes**. |
| AP144 | HI3 and AZL character lists on all five franchise boards show candidates with a published Uma Farm portrait first. Each group is alphabetical. The order is independent of the portrait source switcher. |
| AP145 | Each HI3 and AZL character can hold one ranked slot across the five franchise boards. A pick drops out of every Unranked pool until it is moved to Unranked again. The saved plan uses the same availability rule. |
| AP147 | Each character in Tiers 1–5 can choose any three other eligible characters across the franchise and role boards. A pair has one direction, and any number of characters can pick the same target. Both portrait lists update the **Picked by** count from the current active graph. Existing manual and same-slot picks are editable starting picks. A ranking change can park a pick outside the current tiers while the saved identity stays attached. |
| AP148 | Relationships uses Tiers 1–5 on UMA, GEN, HSR, WUWA and ZZZ. Both endpoints must be eligible. Saves remove links when either character leaves those tiers. The picker puts the selected character's board first, then the other boards together. Each section sorts by descending **Picked by** count, then by tier and spot. The current graph exports the franchise board IDs as its sections. |
| AP149–AP152 | [Cyberpunk Parties](party-casting.md) adds hand-authored parties in five writing waves, one ranked character per franchise board, home systems, leader flags and balance warnings. The private autosave feeds the Story plan's `partyCasts.cyberpunk` section. |
| AP153–AP155 | [Four official tiers and four DLC tiers](ranker-tiers.md) define the Ranker roster, the relationship and Cyberpunk party cutover, and the Farm Spring portrait source. |
| AP156–AP158 | [Official authoring handoff](ranker-authoring.md) publishes the Tier 1–4 roster, 40 Cyberpunk parties, and revisioned folders for Art and Story sessions. |
| AP159 | [Enemies Authoring](enemy-authoring.md) shares the canon 90 enemy slots across Farm, Quest and Cyberpunk, with local albums. |
| AP160 | Author one Nikke enemy ranking for all three games, with a searchable shortlist, full source art and autosaving Won’t Rank flags. |

The Franchises view gives each crossover pool its own page. Open a character there to choose a rank on UMA, GEN,
HSR, WUWA or ZZZ, or to mark her Not Using. The source pages use the same revisioned placements, flags and restore
controls as those boards. Honkai Impact 3rd and Azur Lane also retain their older enemy source boards.
Granblue Fantasy includes Relink. Arknights includes Endfield. Princess Connect! Re:Dive follows the Japanese playable
roster. The three new pools contain one entry per verified female identity, with an original portrait and art reference.
On franchise pages, Original rarity sorts the visible list highest first and Name sorts alphabetically.
Verified base rarity comes from the optional private `catalog/source-rarities.json` index by stable Ranker ID.
Entries with no verified rarity appear last in the rarity sort. Endfield compact lists keep the portrait while the
character card and expanded art viewer start with the larger operator illustration.

Use `pnpm ranker:push-crossovers` to verify the source catalogs and exact image bytes, then run it with `--apply`
to send images before publishing their three private catalogs and the optional source rarity index. Read the sources from the ignored Ranker mirror’s
`source-rosters` directory and use the Studio’s `crossover-import.ts` to build the local catalogs. The uploader preserves
existing IDs and uploads only crossover image and import objects. Rebuild the downstream plan from the live canon
and imports with `pnpm ranker:plan`. The deployed API loads the new catalog on start or on a signed-in catalog reload.

Publishing a franchise edit updates the revisioned private canon and refreshes `plan.json`. Consumers get it via `pnpm ranker:pull`. The additive `rankerCanon.franchiseRankings` array lists boards in tab order. Each board has `id`, `label`, `franchise`, `tiers`, `shortlist` and `notUsing`. Tier entries have `tier` and `slots`, ordered by numeric `spot` with a resolved `pick`. The shortlist groups `candidates` by `franchise` in primary and crossover source order. Each board's `notUsing` list includes shared crossover flags. Empty slots keep their spot numbers available. Existing readers keep using `rankerCanon.lanes`, `rankerCanon.relationshipMap`, `partyCasts`, `enemyCasts`, `enemyRanks` and the art batches.

Relationship autosave records `state.relationshipPicks` in the private canon, with `from` and `to` identity IDs. Downstream readers continue to use `rankerCanon.relationshipMap.links`. Active authored picks have `kind: manual`, and both endpoints use their franchise board IDs for the sections.

[Desktop page](previews/platform-app.html#ranker-canon)

## Uma Character Art

Current gallery (P218): Farm and Cyberpunk universe pictures appear beside master-data references. Support-card art, RPG/Quest universes (including high-fantasy), legacy battle keys, baselines, chibi animation views, source records and Adult labels are retired from this gallery. Private originals, published image files and game releases remain available to their existing consumers. The reference badge is `master-data`.

| Id | Call |
|---|---|
| AP20 | **CA1 moves uma-quest's Album here, laid out by the Ranker** (AP32: the ten batches in order, each Uma and sister in ranking order, then the unranked): **Adult travelers** (each one's standing baseline stills, all twelve battle keys put together as the fight draws them, and her ten faces) and **Every Uma** (272 outfits by name, searchable, each with her portrait, bust, face, glass window, chibis A and B, and her character's face and four dresses). The code is copied from uma-quest at a recorded commit; the art is read at run time, hash-checked and kept on the device |
| AP21 | **The stands are full size, but waist up** (corrected by AP49): `outfit-portraits` and `character-dresses` and the chibis come from GameTora and the wiki at 512 px, the size of the originals (`scripts/assets/.cache`, 272 stands, 540 dresses, 536 chibis). The stand is a waist-up 3D render, so no picture showed an outfit head to toe until CA3 |
| AP22 | **CA2 adds what the Album doesn't show:** each outfit's chibi sprite set (`outfit-sprites`, played by action and facing, frame by frame); each character's support card art (`support-card-art`, by the card's `characterId`); and, for an adult traveler, her authoring inputs (the master data portrait and chibi, her approved chibi sprite, the shared references) with her source-art release (batch, date, approval, file count and hashes, from its manifest). The tar archives themselves aren't unpacked |
| AP41 | **Every Uma in the Ranker's order** (P135): T1 to T10, each outfit by her place, then the unranked, then F collapsed; a sister by her own name and profile; Every Uma is the first tab |
| AP42 | **The order is fresh on every load:** `/api/art/order` reads the Ranker's files in the bucket and master data, through the shared tier model |
| AP43 | **The Album's code is copied from uma-quest at `6c572e6`;** its key pack is read at `/api/art/content/…` with uma-quest's allowlist |
| AP44 | **Names and titles as the Ranker shows them,** the Global text first |
| AP45 | **Chibi sprites** (CA2, P136): each outfit with a master data sprite set plays every action at its own timings, with play, pause and frame steps |
| AP46 | **Support cards:** her character's cards, SSR first, with their art; a sister's page lists her sister's |
| AP47 | **Source art:** an adult set's release record from the master bucket's `source-art/` (release, approval, revision, personality, files, archive); archives never unpacked |
| AP48 | **The inputs:** her master data portrait and chibis, her approved chibi sprite, and the shared references (counted, inside the archive) |
| AP49 | **Full body** (CA3, P137): GameTora's full-body 3D render, head to toe, joins master data as `outfit-renders` (uma-data 1.5.0): 768×1024, transparent, lossless, every outfit. It's the first picture on an outfit's page. The still only: the idle animation stays out (your call) |
| AP50 | **No game reads it:** older uma-data parsers skip an unknown family, so the games stay pinned where they are; uma-quest's adult travelers take it as an authoring input |
| AP73 | **CA4 puts an Uma's universe looks on her own page** (P162): a "Universes" section under her full-body render, universe by universe (its style, count, revision and publish date), each look a card that opens full size. Never on a sister's page, and her tiles count her looks. There is no separate tab (the owner: "visible on a per-uma basis, on the same menu that shows the full uma input data") |
| AP74 | **The looks live in the app's own bucket,** `gs://uma-platform-content/art/universes/<universe>/`: an `index.json` and `images/<look>.<16 hex>.png`, the approved PNG byte for byte, so the published hash is the approved hash. Not master data (it stays neutral), not uma-art, not git |
| AP75 | **`pnpm art:push <universe>… \| --all [--dry-run]`** reads `content/authoring/character-universes/<universe>/approved/manifest.json` and sends only a look whose entry says the owner approved it and whose PNG still has the approved hash and size. It reads each upload back (size and MD5) before the index, which goes last under a generation check. Nothing is ever deleted: a look that leaves the approved set leaves the index, and its file stays |
| AP76 | **The API:** `GET /api/art/universes` reads every index on each request, so a push shows on the next load; the PNGs come through the art pack route (`/api/art/content/universes/…`), hash-named files only, owner only, checked against their hash and kept on the device |
| AP77 | **A look finds her Uma by name:** the manifest says "Kitasan Black"; the API matches it against master data's names (Global, English, Japanese), so the authoring files carry no game ids, and a name nobody has is simply shown on no page |
| AP78 | **The published flag is a record beside the manifest,** `approved/publication.json`, written by each push and by `pnpm art:status`: every look is `published`, `changed` (approved again with another picture), `unpublished` or `refused` (with the reason), with its date and bucket path. The manifest and the pictures are never touched |
| AP79 | **The local galleries show the flag:** `publication.js` and one shared `publication-flag.js` add a Published badge beside each look's Approved and a line under the page's header. The pages still open from the file system; the tool puts its two script tags back when a gallery is regenerated |
| AP80 | **The Local Art Gallery has a front page:** `pnpm art:gallery` (http://127.0.0.1:4323, launch config `art-gallery`) lists each universe with its approved and published counts and its study pages; this machine only, read only |
| AP81 | **Who pushes:** the owner's approval in the manifest is the go. ChatGPT runs the push as the last step of an approval (P147); Claude runs it on the owner's word, as for the first 30 ("help me by publishing all already approved images") |
| AP83 | **`--only <id|outfit>,…` changes only the named looks** (P168): a named approved look is published, a named published look no longer approved leaves the index, and every other look stays exactly as the bucket has it, published or not, at its published picture. A name that matches nothing stops the push. The owner's pajamas swap was the first: `pnpm art:push farm-life --only pajamas,pajamas-playful` |
| AP84 | **A failed gcloud call stops the tool** (P168): only "not found" (and a guarded write's lost race) is an answer; no gcloud, no sign-in or no network throws with gcloud's words, so `art:status` can never flag published looks as "not published" again |
| AP85 | **CA5 publishes a universe's dialogue portraits as pieces** (P169): each outfit's neutral crop and each expression's face, byte for byte under hash names, and a recipe, at `art/universes/<universe>/portraits/`. Farm Life: 24 crops and 30 faces (17.4 MB) make 384 states, where the flattened portraits would be 205 MB; a new outfit adds one crop per Uma, a new expression one face, instead of multiplying |
| AP86 | **The gate is the owner's approval record:** `dialogue-portraits/approval.json` binds each approved state to its crop's hash, its face's hash and its position; a piece goes up only when its file still has that hash, and a collection with any problem (a changed file, a retired or unknown outfit, a face off the crop, no owner approval) sends nothing |
| AP87 | **`pnpm art:push <universe> --portraits [--only <character>,…]`** sends the approved collection, its shared folder's and each character's own (P174, P189), reads every piece back by size and MD5, writes the recipe last under a generation check and deletes nothing. The looks are untouched by it, and a looks push never touches the portraits |
| AP88 | **The recipe is for the games:** `GET /api/art/portraits/<universe>` returns every piece at its pack path, the characters with their master data ids, every state (crop, face or none, and where the face goes) and the blend rule (`round(base × (1 − a) + face × a)` per channel inside the face). The pieces come through the art pack route, hash-named only; the recipe never does |
| AP89 | **The flag:** `dialogue-portraits/publication.json` (published, changed, unpublished or refused), written by each push and by `pnpm art:status`; the approved gallery and the portraits gallery each show a "Dialogue portraits" line, and the Local Art Gallery's front page counts the states |
| AP90 | **Her page shows her pieces, never a composed state** (the owner: "just wiring and uploading the pieces is good enough", then "the pieces are visible in the page though right?"): under each universe, her outfit crops, then her faces on a checkerboard, each opening full size |
| AP91 | **A character's own collection is read like the shared ones** (P174): `<universe>/characters/<key>/active-study.json` names her active version (with the owner's approval of it), whose `manifest.json` holds her approved full-body looks (`fullBodyAssets`) and her portraits (`assets`, `faces`, each state approved). `art:push` adds her looks to the universe's index and `--portraits` her crops and faces to its recipe, under the same hash gate; a path that leaves her folder is refused. Her flags sit beside her active study (`publication.json`, `portraits-publication.json`), her album shows the badges, and the Local Art Gallery's front page lists her |
| AP92 | **Splash art is published with the looks, as its own kind** (P175): `<universe>/splash-art/manifest.json` lists approved scene illustrations (owner approval, SHA-256, size, an `order`); `art:push` adds them to the universe's index as `kind: "splash"` with ids prefixed by the character (`kitasan-black-splash-<scene>`), and her page shows them in a "Splash art" section after her looks; her tile still counts looks only. The splash folder keeps its own published record, and each record's script now adds itself, with its own address, to `window.UMA_PUBLICATIONS`, so one gallery page can show the looks', the splash art's and the portraits' lines and badge every picture where it really is |
| AP82 | **Local dev:** a push also fills `content/published/art/`, the same files at the same paths, which the local app reads (`ART_DIR`) |
| AP23 | **uma-quest's Album moves here once CA1 is live:** a uma-quest packet (its next Q number, written by its session) replaces `/album` with a link to the platform's Character Art and removes its Album code; its key pack and baseline stills stay, since the game plays them. Its infrastructure doc's "See it all" row points here |

## Uma Enemy Art

Current gallery (P219): only Uma Cyberpunk is listed. The API, gallery tabs and landing-summary counts exclude Quest and other games. Old Quest links open Cyberpunk. Published files and private originals remain available to their existing consumers.

The owner, 2026-11-15: "approved enemy looks should go into a completely new section in the platform maps, maybe you
build out a new Uma Enemy Art, and then we start by adding the Cyberpunk ones first. Uma Farm won't have enemy authoring,
both Uma Cyberpunk and Uma quest will have though." Live at https://uma-platform.web.app/enemy-art (EA1, P183).

| Id | Call |
|---|---|
| AP93 | **Enemy looks get a sub-app of their own, Uma Enemy Art** (`/enemy-art`, `/api/enemy-art/…`), never an Uma's page or Character Art's index. A tab for each game with enemies, Uma Cyberpunk then Uma Quest (shown empty until its first look is published); Uma Farm has no enemy authoring. In a game, its factions in their published order, each enemy's looks as cards (name, look, approved and published dates) that open full size. Its tile counts games, factions and looks |
| AP94 | **They live in the app's own bucket,** `enemy-art/<game>/`: an `index.json` (`kind: enemy-art`: the game, its factions in order with their titles, each look with its enemy, faction, unit id, look, caption, size, hash and dates) and the approved PNGs, byte for byte, as `images/<id>.<16 hex>.png`. `/api/enemy-art/games` reads the indexes on each request and drops any entry that isn't a hash-named PNG of its own game; the PNGs come through the sub-app's own pack route, owner only, hash-checked on the device. No new cloud resource: a folder of the existing bucket, which the runtime account already reads |
| AP95 | **`pnpm art:push <universe> --enemies [--only <id\|faction\|name>,…] [--dry-run]`** reads `<universe>/enemies/approved/manifest.json` (P182): only a look the owner approved whose PNG still has its approved hash and size goes up; each upload is read back (size and MD5), the index is written last over the generation read, and nothing is deleted (a look no longer approved leaves the index, its file stays). The game is the universe's name (`cyberpunk` is Uma Cyberpunk), or the album's `game` words |
| AP96 | **Names stay out of git:** the enemies' names come from the private manifest, the faction titles and look captions from the enemy album's local `album.json`; they reach only the bucket and the signed-in page. The code, its tests and the docs name no enemy, faction or franchise |
| AP97 | **The flags:** `enemies/approved/publication.json` and `publication.js` (`kind: enemy-art-publication`, `app: Uma Enemy Art`); the enemy album's badges and line name Uma Enemy Art (the shared flag script reads a record's `app`), the Local Art Gallery's front page counts them, and `pnpm art:status` refreshes them. Local dev: a push also fills `content/published/enemy-art/` (`ENEMY_ART_DIR`), which the local app reads |
| AP98 | **Who pushes:** Claude, on the owner's word, naming the looks that go up, as for the universe looks (P168); an authoring session only approves |
| AP99 | **Each boss under her own name** (P186): in a faction, one group per enemy, titled with her name and her look count, in the order her looks first appear; each card names the look only. The game's line counts looks, bosses and factions |
| AP100 | **EA3, casual looks in the same push and index:** `art:push <universe> --enemies` also reads `enemies/casual/approved/` (P185); its looks are marked `kind: "casual"` in the index and in `/api/enemy-art/games`, shown first in her group with a "Casual" label; an id both collections use is refused the second time. Each album keeps its own flags (`enemies/approved/` and `enemies/casual/approved/publication.json`) |
| AP102 | **Lieutenants in Uma Enemy Art** (EA4, P201): a lieutenant's looks show in her faction after its bosses, under her own name, labelled Lieutenant; the game's line counts bosses and lieutenants apart. Each lieutenant with the boss she serves waits for the cast view (EA5) |
| AP101 | **The pilot suits are the base of both enemy albums** (P186, amended by P191): each boss's pilot suit is in the enemy album and the casual album alike, with the same id, picture and approval, since every armour look and every casual look starts from it (the owner: "the … suit should appear in both galleries for enemies as it will be the base for authoring for both"). `art:push --enemies` publishes it once, marked `kind: "base"`, flags it in both albums, and Uma Enemy Art shows it first in her group, labelled Base. An id both albums hold with different pictures is still refused |
| AP102 | **A push changes only the characters it reads** (P189): `--only` also names a character by key for her whole set (looks, splash art, or with `--portraits` her pieces and states); a published look or recipe entry of a character this machine doesn't hold stays as the bucket has it unless `--only` names her; the revision never goes back. Gentildonna and Orfevre went up this way: `art:push farm-life --only gentildonna,orfevre`, then the same with `--portraits` |

## Later

| Id | Call |
|---|---|
| AP24 | **Later sub-apps, written as packets when you ask:** **GA1–GA3**, Uma Quest Art, Uma Farm Art and Uma Platform Art (every original asset each one uses, from the uma-art release and each game's private pack: kits, props, bubbles, icons, foes); **PB1**, Publish from your private authoring. Publishing needs the files on this Mac, so PB1 will read them from the authoring backup (`gs://uma-platform-authoring`) or through a local helper; it decides which, and it moves the Studio's approval pages online |

## The packets

| Id | What | Who | Size | Needs | State |
|---|---|---|---|---|---|
| SH1 | The app, local: `apps/web` and `apps/api`, the home tiles, sign-in (off locally), the master data proxy, the private-content check, `packages/tiers` | Claude | M | — | **Done** (P130) |
| SH2 | The cloud and the deploy: `infra/bootstrap.sh`, `deploy-app.yml`, the isolation checks, live | Claude | M | SH1 ✓, your go ✓, your console entries ✓ | **Done** (P130) |
| RK1 | Uma Ranker: every board online, Playable Umas per outfit on ten tiers, sisters, the bucket store, `ranker:seed`, `ranker:push`, `ranker:pull`, the Studio's boards retired | Claude | L | SH2 ✓ | **Done** (P131) |
| RK2 | The pass after your ranking: lock the ten batches as the art queue, revisit the sisters, TA2 reads the plan | Claude | M | RK1 ✓, your ranking | After your ranking |
| EC1 | Uma Cyberpunk's enemy casting: the page, the casting file and route, the plan's `enemyCasts`; with the enemy boards on SS, S and F, Azur Lane's whole roster, Punishing: Gray Raven removed and Honkai Impact 3rd cleaned up | Claude | M | RK1 ✓, your ask ✓ | **Done** (P192–P196) |
| CA1 | Uma Character Art: uma-quest's Album moved here, laid out by the Ranker | Claude | M | SH2 ✓, RK1 ✓ | **Done** (P135) |
| CA2 | Chibi sprite sets, support card art, authoring inputs and source-art releases | Claude | M | CA1 ✓ | **Done** (P136) |
| CA3 | Full body: the 3D render as master data's `outfit-renders`, shown in Character Art | Claude | S | CA2 ✓, your ask ✓ | **Done** (P137) |
| CA4 | The universe looks: `pnpm art:push`, `art:status` and `art:gallery`, the looks on each Uma's page, the published flag in the local galleries; 30 looks published | Claude | M | CA3 ✓, your ask ✓ | **Done** (P162) |
| CA5 | Dialogue portraits as pieces: `art:push --portraits`, the recipe route for the games, the pieces on each Uma's page, the flag in the local galleries; Farm Life's 54 pieces (384 states) published | Claude | M | CA4 ✓, your ask ✓ | **Done** (P169) |
| EA1 | Uma Enemy Art: the sub-app, its API and pack route, `art:push --enemies`, the flags in the enemy album and the gallery; Uma Cyberpunk's five approved looks published (P184) | Claude | M | P182 ✓, your ask ✓ | **Done** (P183) |
| EA3 | Casual enemy looks in Uma Enemy Art: `art:push <universe> --enemies` also reads `enemies/casual/approved/` (P185), each casual look shown first in her group with a "Casual" label, with its own flags in the casual album; each boss grouped under her name | Claude | S | P185 ✓, your word ✓ | **Done** (P186) |
| EA4 | Lieutenant looks in Uma Enemy Art: `art:push <universe> --enemies` also reads `enemies/lieutenants/approved/` (P200), marks them `kind: "lieutenant"`, and the page shows each lieutenant in her faction after its bosses, under her own name, labelled Lieutenant, with her own flags in the lieutenants' album | Claude | S | P200 ✓, your word ✓ | **Done** (P201) |
| EA5 | Uma Enemy Art follows the Ranker's cast: a view by tier and Uma, each Uma's boss with the three lieutenants who serve her, beside today's view by faction | Claude | M | EA4 ✓, more lieutenant looks approved | When the lieutenants' looks fill in |
| EA2 | Uma Quest's enemies: their authoring folder and packet (as `docs/authoring/cyberpunk-enemies`), then the first push | Claude | S | Uma Quest's enemy authoring | When it starts |
| — | uma-quest: `/album` becomes a link here, and its Album code goes | uma-quest's session | S | CA1 live | Requested when CA1 lands |
| US1 | Uma Story's shell: the tile, the cast by batch, a plain reader for both games' drafts, your verdicts, `story:push` and `story:pull` ([story.md](story.md)) | Claude | L | Your go ✓ | **Done** (P149) |
| US2–US4 | The Cast book, the Quest book, the Farm book ([story.md](story.md)) | Claude | L each | Your ask | **Parked** (P150): local first |
| GA1–GA3, PB1 | The art sub-apps and Publish | Claude | — | Your ask | Later |

**Order:** SH1, SH2, RK1 and CA1–CA5 are done; RK2 follows your ranking; US1 is done and Uma Story is parked there (P150); GA1–GA3 and PB1 when you ask.

## Your steps

| When | What |
|---|---|
| ~~Now~~ Done 2026-11-11 | ~~The go for the cloud~~: "Go, start SH1" |
| ~~Now~~ Done 2026-11-11 | Two entries on the OAuth client in [the Google Cloud console](https://console.cloud.google.com/apis/credentials?project=uma-rpg): the redirect URI `https://uma-platform.web.app/__/auth/handler` and the JavaScript origin `https://uma-platform.web.app` |
| **Now** | **Rank** on [the Ranker](https://uma-platform.web.app/ranker): Playable Umas per outfit, T1–T10, and read the sisters on their cards |
| When each lands | A look at the Ranker and at Character Art on your phone |

Farm's additional art collections (P208) are Pajama Outfits, Wedding Anniversary Outfits, Pajama Splash, and Wedding Anniversary Splash. The art-authoring publisher adds a category key to their universe index entries. Each category has a heading on the character's published page and can be published independently using --category. Category splash art remains in Character Art for authoring review. The game's standard illustration release selects the standard scene set.

Character Art identity (P212, extending AP73/AP77): each Ranker sister can have her own published universe looks, splash art, dialogue pieces and profile pictures. Authored names resolve through master data and the current Ranker sister profiles. API rows retain the real character ID plus an optional outfit ID; pages and image-count badges select the complete identity. A sister's art appears on her own outfit page, separately from the original character and other sisters. Existing published files need no republishing.

Character card counts (P217, updated by P218): individual cards show separate `uma-farm`, `uma-cyberpunk` and `master-data` badges wherever that identity has images. Each world counts unique published image paths across looks, splashes, category art, dialogue pieces and profiles. Shared duo art counts once for each character participant; composed portrait states and animation frames add no images. `master-data` counts the full-body render and the other master-data reference pictures on that identity's page, excluding support-card art. The badges sit below the character's name, with a responsive grid that keeps their labels readable. The landing summary also drops the retired adult-set count.

## Storage Report

The signed-in [Storage Report](https://uma-platform.web.app/storage) separates live bytes, retained versions and soft-deleted data across the Uma buckets, with universe/purpose filters and daily growth. Its dedicated collector reads metadata without source contents and publishes immutable private snapshots. [Operations and retention rules](storage.md) cover the daily workflow, protected prefixes, recovery and gallery catalog optimization (P220–P222).
