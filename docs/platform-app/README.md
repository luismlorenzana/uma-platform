# The Uma Platform app

> Uma Platform is live at https://uma-platform.web.app. Character Art and Enemy Art show approved original work for the authored casts. Follow the [original authoring rule](http://127.0.0.1:4328/#/heroines/original-art-and-story). See [infrastructure.md](infrastructure.md) and the [visual page](previews/platform-app.html).
>
> It builds on the cloud plan's IN1–IN26 ([uma-rpg's plan](https://github.com/luismlorenzana/uma-rpg/blob/main/docs/design/cloud/plan.md)),
> uma-quest's [infrastructure](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/infrastructure.md) and
> [Album](https://github.com/luismlorenzana/uma-quest/blob/main/docs/game/album.md) (its Q52, Q53, D46, D47), and
> the [neutral roster feed](neutral-roster.md). It adds AP1–AP52, and AP73–AP92 for the universe looks and portraits.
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
  sign-in, uma-data's release client, uma-server's owner guard and master data proxy, and the album rules in `packages/art-library`.
- **The cloud is the games' pattern,** named `platform`: a Hosting site, a Cloud Run API, a runtime account, a deployer
  and one private bucket. There's no database: the app's records are small JSON files in the bucket, and the bucket's
  versioning keeps every old save. **About $0.01 a month** ([the bill](#what-it-costs)).
- **The sub-apps, in order:**

  | Sub-app | What | Packets |
  |---|---|---|
  | **Uma Character Art** | uma-quest's Album, moved here; then every Uma's chibi sprite sets, support card art and authoring inputs; then her approved looks in other universes, on her own page | CA1–CA3 ✓, CA4 ✓ |
  | **Uma Enemy Art** | The 90 ranked enemies' albums, game by game, apart from Character Art; never a Heroine (AP165) | EA1 ✓ |
  | **Uma Story** | uma-quest's and uma-farm's Story Sandboxes, moved here as three books on one cast: Cast, Quest, Farm ([story.md](story.md)) | US1 ✓ (live); US2–US4 parked, local first (P150) |
  | **Uma Canon** | The creative canon for all three games, read in the canon viewer, from the canon's bucket folder ([the viewer](../../tools/canon-viewer/README.md#the-hosted-page-uma-canon)) | CN1 ✓ |
  | Uma Quest Art, Uma Farm Art, Uma Platform Art | Each game's and the platform's original assets, drawn from their releases | Later (GA1–GA3) |
  | Publish | Publish from your private authoring | Later (PB1) |

- **Your steps:** the go for the cloud (one word); then two entries in the Google Cloud console for sign-in, the same
  as uma-quest's (done).

## What it looks like

```text
uma-platform.web.app   (Google sign-in, owner only)
┌──────────────────────────────────────────────────────────────┐
│  Uma Platform                                  [account]      │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐           │
│  │ Character Art│ │ Enemy Art    │ │ Uma Story    │  later…   │
│  │ 200 Heroines │ │ 90 slots     │ │ three books  │           │
│  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘           │
└─────────┼────────────────┼────────────────┼───────────────────┘
          │ /character-art │ /enemy-art     │ /story
          ▼                ▼                ▼
   platform-api /api/art/…  /api/character-art/…  /api/enemy-art/…  /api/story/…  /api/master/…
                (owner guard on every route but health)
          │                          │                 │
          ▼                          ▼                 ▼
 gs://uma-platform-content   gs://uma-quest-content         gs://uma-platform-master-data
 neutral-roster/v2.json      traveler-keys/ (read only)     files/, manifests/, channels/
 character-art/<world>/<group>/<category>/                  source-art/ (read only)
 art/universes/<universe>/   (CA4: index.json, images/<look>.<hash>.png)
   portraits/                (CA5: index.json, bases/ and faces/<piece>.<hash>.png)
 enemy-art/<game>/           (index.json, images/<look>.<hash>.png)
 story/<book>/               (US1: text drafts and verdicts)
```

## The app

| Id | Call |
|---|---|
| AP1 | **One site, sub-apps inside it.** Each sub-app is a lazy route (`/art`, `/story`, …) with its own folder (`apps/web/src/apps/<id>/`), and a NestJS module under `/api/<id>/…` (`apps/api/src/<id>/`). A sub-app imports only the shell, sign-in and the content client, never another sub-app; a test checks the imports. It can be split into its own site later without a rewrite |
| AP2 | **In uma-platform's monorepo,** not a new repo: `apps/web` and `apps/api` read uma-kit, uma-data, uma-server and the album rules as workspace packages, with no release step in between, and the later Publish sub-app can call the release scripts in the same repo. The repo is already private |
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
| AP9 | **One private bucket, `gs://uma-platform-content`** (us-central1, uniform access, public access prevented, versioned): `neutral-roster/`, `character-art/`, `enemy-art/`, `art/` and `story/`. The runtime account is object admin on it, and nothing else is |
| AP10 | **No Firestore database.** A record is about 10 KB; a write uses the object's generation as its precondition (`ifGenerationMatch`), which refuses a stale save, and versioning keeps every older copy. A named database would cost a few cents a month for nothing more (Google's free Firestore quota covers only `(default)`) |
| AP11 | **What it reads:** master data, like the games (the runtime account is a reader on `gs://uma-platform-master-data`, which covers `source-art/`), and **uma-quest's key pack, read only:** a reader grant on `gs://uma-quest-content` limited by an IAM condition to `traveler-keys/`. This is a deliberate exception to IN2: the platform reads what the games publish. It never writes to a game's bucket, and never touches a game's database or saves |
| AP12 | **Sign-in:** the bootstrap adds `uma-platform.web.app` to Auth's authorized domains through the API. You add `https://uma-platform.web.app/__/auth/handler` to the OAuth client's redirect URIs and `https://uma-platform.web.app` to its JavaScript origins (IN13; the console has no API for it) |
| AP13 | **Isolation is checked, as IN21 says:** Policy Troubleshooter confirms `platform-api-runtime` can reach its own bucket and read master data and `traveler-keys/`, and is refused on every database, `gs://uma-rpg-content` and the rest of `gs://uma-quest-content`. It also confirms `platform-deploy` can deploy only `platform-api` and its own images |

### What it costs

| Piece | Size | Free tier | Cost a month |
|---|---|---|---|
| Hosting site | ~2 MB of app | 10 GB stored, 360 MB a day transferred | $0 |
| `platform-api` (owner only, min 0) | a few thousand requests | 2M requests, 180,000 vCPU-s, 360,000 GiB-s | $0 |
| Image repository, last 3 images | ~0.15 GB | 0.5 GB, shared with the games' three repositories (0.37 GB today) | ≤$0.01 |
| `gs://uma-platform-content` | ~0.43 GB (universe looks since CA4 with 68 MB of splash art since P175, 17 MB of portrait pieces since CA5, 40 MB of enemy looks since EA1) | 5 GB-months in us-central1, shared by every bucket on the billing account | $0 to $0.004 |
| Bucket operations | a few thousand reads, a few hundred writes | 50,000 Class B, 5,000 Class A | $0 |
| Pictures to your phone | first visit ~0.3 GB, then cached on the device | 1 GB from Cloud Run in North America | $0 |
| **Total** | | | **$0 to about $0.01**, under the project's $5 budget alert |

## One roster in the albums

The 200 Heroines are the five canon groups, 40 each, and none of them is a boss, a lieutenant or guest cast (UC60, P258).
These calls make the app and the published art say so (P271).

| Id | Call |
|---|---|
| AP164 | **Published character art is filed by group:** `character-art/<world>/<group-1…group-5>/<category>/`. The roster feed decides the group ([layout](art-layout.md)). Human, Elf, Devil and Angel folders are only read, until their old copies are deleted with the owner's yes |
| AP165 | **Uma Enemy Art shows the ranked enemies' albums only.** Its gallery by faction (EA1, EA3, EA4, AP93–AP102) had no picture left and is removed with `/api/enemy-art/games` |
| AP166 | **A published picture keeps its owner.** Two characters can share a name, so a refresh reads the live albums first, then the name, then the id a file starts with. A picture that a later one replaced isn't listed again |
| AP167 | **A published picture whose character is in no group is parked.** It moves to `character-art/<world>/parked/<category>/`, which no album reads, and comes back when the roster places her. Nothing is deleted for being in no group. |

**Retired calls:** AP103–AP116 and AP127–AP133 describe pages that no longer exist. AP15–AP18, AP25–AP40, AP51–AP52,
AP119–AP163 and the tier boards' other calls left with them (P288).

## Uma Character Art

Current gallery (P218): Farm and Cyberpunk universe pictures appear beside master-data references. Support-card art, RPG/Quest universes (including high-fantasy), legacy battle keys, baselines, chibi animation views, source records and Adult labels are retired from this gallery. Private originals, published image files and game releases remain available to their existing consumers. The reference badge is `master-data`.

| Id | Call |
|---|---|
| AP20 | **CA1 moves uma-quest's Album here**: **Adult travelers** (each one's standing baseline stills, all twelve battle keys put together as the fight draws them, and her ten faces) and **Every Uma** (272 outfits by name, searchable, each with her portrait, bust, face, glass window, chibis A and B, and her character's face and four dresses). The code is copied from uma-quest at a recorded commit; the art is read at run time, hash-checked and kept on the device |
| AP21 | **The stands are full size, but waist up** (corrected by AP49): `outfit-portraits` and `character-dresses` and the chibis come from the upstream catalog and the wiki at 512 px, the size of the originals (`scripts/assets/.cache`, 272 stands, 540 dresses, 536 chibis). The stand is a waist-up 3D render, so no picture showed an outfit head to toe until CA3 |
| AP22 | **CA2 adds what the Album doesn't show:** each outfit's chibi sprite set (`outfit-sprites`, played by action and facing, frame by frame); each character's support card art (`support-card-art`, by the card's `characterId`); and, for an adult traveler, her authoring inputs (the master data portrait and chibi, her approved chibi sprite, the shared references) with her source-art release (batch, date, approval, file count and hashes, from its manifest). The tar archives themselves aren't unpacked |
| AP41 | **Every Uma by name** (P135, amended by P288): each outfit in one list, by its master data name; Every Uma is the first tab. It has no tiers and no sister profiles |
| AP43 | **The Album's code is copied from uma-quest at `6c572e6`;** its key pack is read at `/api/art/content/…` with uma-quest's allowlist |
| AP44 | **Names and titles come from master data,** the Global text first |
| AP45 | **Chibi sprites** (CA2, P136): each outfit with a master data sprite set plays every action at its own timings, with play, pause and frame steps |
| AP46 | **Support cards:** her character's cards, SSR first, with their art; a sister's page lists her sister's |
| AP47 | **Source art:** an adult set's release record from the master bucket's `source-art/` (release, approval, revision, personality, files, archive); archives never unpacked |
| AP48 | **The inputs:** her master data portrait and chibis, her approved chibi sprite, and the shared references (counted, inside the archive) |
| AP49 | **Full body** (CA3, P137): the upstream catalog's full-body 3D render, head to toe, joins master data as `outfit-renders` (uma-data 1.5.0): 768×1024, transparent, lossless, every outfit. It's the first picture on an outfit's page. The still only: the idle animation stays out (your call) |
| AP50 | **No game reads it:** older uma-data parsers skip an unknown family, so the games stay pinned where they are; uma-quest's adult travelers take it as an authoring input |
| AP73 | **CA4 puts an Uma's universe looks on her own page** (P162): a "Universes" section under her full-body render, universe by universe (its style, count, revision and publish date), each look a card that opens full size. Never on a sister's page, and her tiles count her looks. There is no separate tab (the owner: "visible on a per-uma basis, on the same menu that shows the full uma input data") |
| AP74 | **The looks live in the app's own bucket,** `gs://uma-platform-content/art/universes/<universe>/`: an `index.json` and `images/<look>.<16 hex>.png`, the approved PNG byte for byte, so the published hash is the approved hash. Not master data (it stays neutral), not uma-art, not git |
| AP75 | **`pnpm art:push <universe>… \| --all [--dry-run]`** reads `content/authoring/character-universes/<universe>/approved/manifest.json` and sends only a look whose entry says the owner approved it and whose PNG still has the approved hash and size. It reads each upload back (size and MD5) before the index, which goes last under a generation check. Nothing is ever deleted: a look that leaves the approved set leaves the index, and its file stays |
| AP76 | **The API:** `GET /api/art/universes` reads every index on each request, so a push shows on the next load; the PNGs come through the art pack route (`/api/art/content/universes/…`), hash-named files only, owner only, checked against their hash and kept on the device |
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
| AP92 | **Splash art is published with the looks, as its own kind** (P175): `<universe>/splash-art/manifest.json` lists approved scene illustrations (owner approval, SHA-256, size, an `order`). The universe index lists them as `kind: "splash"` under each character. Her page shows them after her looks, and her tile counts looks only. The splash folder has its own publication record in `window.UMA_PUBLICATIONS`. |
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
| AP96 | **Names stay out of git:** the enemies' names come from the private manifest, the faction titles and look captions from the enemy album's local `album.json`; they reach only the bucket and the signed-in page. Keep those names and captions in the local authoring records |
| AP97 | **The flags:** `enemies/approved/publication.json` and `publication.js` (`kind: enemy-art-publication`, `app: Uma Enemy Art`); the enemy album's badges and line name Uma Enemy Art (the shared flag script reads a record's `app`), the Local Art Gallery's front page counts them, and `pnpm art:status` refreshes them. Local dev: a push also fills `content/published/enemy-art/` (`ENEMY_ART_DIR`), which the local app reads |
| AP98 | **Who pushes:** Claude, on the owner's word, naming the looks that go up, as for the universe looks (P168); an authoring session only approves |
| AP99 | **Each boss under her own name** (P186): in a faction, one group per enemy, titled with her name and her look count, in the order her looks first appear; each card names the look only. The game's line counts looks, bosses and factions |
| AP100 | **EA3, casual looks in the same push and index:** `art:push <universe> --enemies` also reads `enemies/casual/approved/` (P185); its looks are marked `kind: "casual"` in the index and in `/api/enemy-art/games`, shown first in her group with a "Casual" label; an id both collections use is refused the second time. Each album keeps its own flags (`enemies/approved/` and `enemies/casual/approved/publication.json`) |
| AP102 | **Lieutenants in Uma Enemy Art** (EA4, P201): a lieutenant's looks show in her faction after its bosses, under her own name, labelled Lieutenant; the game's line counts bosses and lieutenants apart. Each lieutenant with the boss she serves waits for the cast view (EA5) |
| AP101 | **The pilot suits are the base of both enemy albums** (P186, amended by P191): each boss's pilot suit is in the enemy album and the casual album alike, with the same id, picture and approval, since every armour look and every casual look starts from it (the owner: "the … suit should appear in both galleries for enemies as it will be the base for authoring for both"). `art:push --enemies` publishes it once, marked `kind: "base"`, flags it in both albums, and Uma Enemy Art shows it first in her group, labelled Base. An id both albums hold with different pictures is still refused |
| AP102 | **A push changes only the selected characters** (P189). The current Art Authoring publisher accepts the canon soul ID with `--only`. See [art authoring](../ecosystem/art-authoring.md) for the current workflow. |

## Later

| Id | Call |
|---|---|
| AP24 | **Later sub-apps, written as packets when you ask:** **GA1–GA3**, Uma Quest Art, Uma Farm Art and Uma Platform Art (every original asset each one uses, from the uma-art release and each game's private pack: kits, props, bubbles, icons, foes); **PB1**, Publish from your private authoring. Publishing needs the files on this Mac, so PB1 will read them from the authoring backup (`gs://uma-platform-authoring`) or through a local helper; it decides which, and it moves the Studio's approval pages online |

## The packets

| Id | What | Who | Size | Needs | State |
|---|---|---|---|---|---|
| SH1 | The app, local: `apps/web` and `apps/api`, the home tiles, sign-in (off locally), the master data proxy, the private-content check, `packages/art-library` | Claude | M | — | **Done** (P130) |
| SH2 | The cloud and the deploy: `infra/bootstrap.sh`, `deploy-app.yml`, the isolation checks, live | Claude | M | SH1 ✓, your go ✓, your console entries ✓ | **Done** (P130) |
| CA1 | Uma Character Art: uma-quest's Album moved here | Claude | M | SH2 ✓ | **Done** (P135) |
| CA2 | Chibi sprite sets, support card art, authoring inputs and source-art releases | Claude | M | CA1 ✓ | **Done** (P136) |
| CA3 | Full body: the 3D render as master data's `outfit-renders`, shown in Character Art | Claude | S | CA2 ✓, your ask ✓ | **Done** (P137) |
| CA4 | The universe looks: `pnpm art:push`, `art:status` and `art:gallery`, the looks on each Uma's page, the published flag in the local galleries; 30 looks published | Claude | M | CA3 ✓, your ask ✓ | **Done** (P162) |
| CA5 | Dialogue portraits as pieces: `art:push --portraits`, the recipe route for the games, the pieces on each Uma's page, the flag in the local galleries; Farm Life's 54 pieces (384 states) published | Claude | M | CA4 ✓, your ask ✓ | **Done** (P169) |
| EA1 | Uma Enemy Art: the sub-app, its API and pack route, `art:push --enemies`, the flags in the enemy album and the gallery; Uma Cyberpunk's five approved looks published (P184) | Claude | M | P182 ✓, your ask ✓ | **Done** (P183) |
| EA3 | Casual enemy looks in Uma Enemy Art: `art:push <universe> --enemies` also reads `enemies/casual/approved/` (P185), each casual look shown first in her group with a "Casual" label, with its own flags in the casual album; each boss grouped under her name | Claude | S | P185 ✓, your word ✓ | **Done** (P186) |
| EA4 | Lieutenant looks in Uma Enemy Art: `art:push <universe> --enemies` also reads `enemies/lieutenants/approved/` (P200), marks them `kind: "lieutenant"`, and the page shows each lieutenant in her faction after its bosses, under her own name, labelled Lieutenant, with her own flags in the lieutenants' album | Claude | S | P200 ✓, your word ✓ | **Done** (P201) |
| EA5 | Uma Enemy Art follows the cast: a view by tier and Uma, each Uma's boss with the three lieutenants who serve her, beside today's view by faction | Claude | M | EA4 ✓, more lieutenant looks approved | When the lieutenants' looks fill in |
| EA2 | Uma Quest's enemies: follow the [current art workflow](../ecosystem/art-authoring.md) for authoring and publication | Claude | S | Uma Quest's enemy authoring | When it starts |
| — | uma-quest: `/album` becomes a link here, and its Album code goes | uma-quest's session | S | CA1 live | Requested when CA1 lands |
| US1 | Uma Story's shell: the tile, the cast by batch, a plain reader for both games' drafts, your verdicts, `story:push` and `story:pull` ([story.md](story.md)) | Claude | L | Your go ✓ | **Done** (P149) |
| US2–US4 | The Cast book, the Quest book, the Farm book ([story.md](story.md)) | Claude | L each | Your ask | **Parked** (P150): local first |
| GA1–GA3, PB1 | The art sub-apps and Publish | Claude | — | Your ask | Later |

**Order:** SH1, SH2 and CA1–CA5 are done; US1 is done and Uma Story is parked there (P150); GA1–GA3 and PB1 when you ask.

## Your steps

| When | What |
|---|---|
| ~~Now~~ Done 2026-11-11 | ~~The go for the cloud~~: "Go, start SH1" |
| ~~Now~~ Done 2026-11-11 | Two entries on the OAuth client in [the Google Cloud console](https://console.cloud.google.com/apis/credentials?project=uma-rpg): the redirect URI `https://uma-platform.web.app/__/auth/handler` and the JavaScript origin `https://uma-platform.web.app` |
| When each lands | A look at Character Art on your phone |

Farm's additional art collections (P208) are Pajama Outfits, Wedding Anniversary Outfits, Pajama Splash, and Wedding Anniversary Splash. The art-authoring publisher adds a category key to their universe index entries. Each category has a heading on the character's published page and can be published independently using --category. Category splash art remains in Character Art for authoring review. The game's standard illustration release selects the standard scene set.

Character Art identity (P212, amended by P288): a published look on the older album is matched to an outfit by its master data name. Looks filed under a soul ID show in the canon albums at `/character-art`. A name master data doesn't know stays unassigned. Existing published files need no republishing.

Character card counts (P217, updated by P218): individual cards show separate `uma-farm`, `uma-cyberpunk` and `master-data` badges wherever that identity has images. Each world counts unique published image paths across looks, splashes, category art, dialogue pieces and profiles. Shared duo art counts once for each character participant; composed portrait states and animation frames add no images. `master-data` counts the full-body render and the other master-data reference pictures on that identity's page, excluding support-card art. The badges sit below the character's name, with a responsive grid that keeps their labels readable. The landing summary also drops the retired adult-set count.

## Storage Report

The signed-in [Storage Report](https://uma-platform.web.app/storage) separates live bytes, retained versions and soft-deleted data across the Uma buckets, with universe/purpose filters and daily growth. Its dedicated collector reads metadata without source contents and publishes immutable private snapshots. [Operations and retention rules](storage.md) cover the daily workflow, protected prefixes, recovery and gallery catalog optimization (P220–P222).
