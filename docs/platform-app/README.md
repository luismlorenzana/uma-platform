# The Uma Platform app

> Uma Platform is live at https://uma-platform.web.app. Character Art and Enemy Art show approved original work for the authored casts. Follow the [original authoring rule](http://127.0.0.1:4328/#/heroines/original-art-and-story). See [infrastructure.md](infrastructure.md) and the [visual page](previews/platform-app.html).
>
> Its cast comes from the [neutral roster feed](neutral-roster.md).
>
> **Uma Design** at https://uma-platform.web.app/design: the three games' big definitions side by side, the four pillars
> from each game's review with their packets, and the reference shelf ([below](#uma-design)).
>
> **Uma Story** at https://uma-platform.web.app/story: the story viewer over the story's home, every book of the
> three games and their golden default stories, with the owner's verdicts. The same viewer runs locally at 4329
> ([story.md](story.md), [the viewer](../../tools/story-viewer/README.md)).

## The short answer

- **One site, `uma-platform.web.app`, signed in with the same Google account as the games.** The home page is a grid of
  tiles, one for each sub-app, each showing its own live numbers. Each sub-app has its own route, its own API routes and
  its own code folder. A sub-app never imports from another one.
- **It lives in this repo** (`apps/web`, `apps/api`), so it uses the workspace packages directly: uma-kit's shell and
  sign-in, uma-data's release client, uma-server's owner guard and master data proxy, and the album rules in `packages/art-library`.
- **The cloud is the games' pattern,** named `platform`: a Hosting site, a Cloud Run API, a runtime account, a deployer
  and one private bucket. There's no database: the app's records are small JSON files in the bucket, and the bucket's
  versioning keeps every old save. **About $0.01 a month** ([the bill](#what-it-costs)).
- **The sub-apps:**

  | Sub-app | What |
  |---|---|
  | **Uma Character Art** | The canon roster's albums, game by game, and each character's approved looks, splash art and dialogue pieces on her own page |
  | **Uma Enemy Art** | The 90 ranked enemies' albums, game by game, apart from Character Art; never a Heroine |
  | **Uma Story** | The three books and the golden default stories, read in the story viewer from the story's bucket folder, with verdicts ([story.md](story.md)) |
  | **Uma Canon** | The creative canon for all three games, read in the canon viewer, from the canon's bucket folder ([the viewer](../../tools/canon-viewer/README.md#the-hosted-page-uma-canon)) |
  | **Uma Design** | The three games' big definitions side by side: the four pillars as a matrix, their packets, the reference shelf ([below](#uma-design)) |
  | **Look** | The HD-2D look slice on this device, and its phone test ([the look](../look/hd2d-quality.md)) |
  | **Storage Report** | What each bucket holds, day by day ([storage](storage.md)) |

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
 art/universes/<universe>/   (index.json, images/<look>.<hash>.png)
   portraits/                (index.json, bases/ and faces/<piece>.<hash>.png)
 enemy-art/<game>/           (index.json, images/<look>.<hash>.png)
 canon/                      (the creative canon and its page list)
 design/                     (Uma Design's bundle.json, and <game>/screens/<route>.<hash>.webp, from tools/design/sync.mjs)
 uma-story/                  (the books, the golden stories, the reports, the verdicts, manifest.json)
```

## The app

- **One site, sub-apps inside it.** Each sub-app is a lazy route (`/character-art`, `/story`, …) with its own folder
  (`apps/web/src/apps/<id>/`), and a NestJS module under `/api/<id>/…` (`apps/api/src/apps/<id>/`). A sub-app imports
  only the shell, sign-in and the content client, never another sub-app; a test checks the imports. It can be split into
  its own site later without a rewrite.
- **It's in uma-platform's monorepo:** `apps/web` and `apps/api` read uma-kit, uma-data, uma-server and the album rules
  as workspace packages, with no release step in between.
- **The games' stack:** Vite, React 19, react-router 7, Firebase web sign-in, uma-kit's `AuthProvider`, `AppFrame`,
  `AccountBar` and `ContentProvider`; NestJS with uma-server's `/auth` (the owner guard) and `/content` (the master data
  proxy). Local ports: API 8111, web 5204.
- **The home page is tiles,** one per sub-app, each with a few live numbers from its own API (`GET /api/<id>/summary`). A
  sub-app that isn't built yet isn't shown. A wide layout for desktop; phones get one column.
- **Owner only:** the same Firebase Auth and allowed email as the games, uma-server's guard on every route but
  `/api/health`.
- **Nothing private in git:** names, art and boards are read at run time from the buckets. A private-content check covers
  `apps/`, and the Studio's tests use invented records.
- **It deploys on a push to `main`** when `apps/` or a package they use changes: `deploy-app.yml` signs in keylessly as
  `platform-deploy`, deploys `platform-api` and then `hosting:uma-platform`, and checks health against the commit.
  Package releases and master data are unchanged.

## The cloud

All in project `uma-rpg`, every piece named and labelled `platform`.

- **The pieces:** Hosting site `uma-platform` (20 versions kept); Firebase web app "Uma Platform web"; Cloud Run
  `platform-api` (us-central1, min 0, max 1, 512 MiB, 1 CPU, public at the edge, guarded); runtime account
  `platform-api-runtime`; deployer `platform-deploy`; image repository `platform` (keeps 3); deploy sign-in provider
  `uma-platform` (only `main` of `luismlorenzana/uma-platform`); label `app=platform` on everything. An idempotent
  `infra/bootstrap.sh` creates them, every command scoped with
  `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`.
- **One private bucket, `gs://uma-platform-content`** (us-central1, uniform access, public access prevented, versioned):
  `neutral-roster/`, `character-art/`, `enemy-art/`, `art/`, `canon/`, `uma-story/` and `design/`. The runtime account is object admin
  on it, and nothing else is.
- **No Firestore database.** A record is about 10 KB; a write uses the object's generation as its precondition
  (`ifGenerationMatch`), which refuses a stale save, and versioning keeps every older copy. A named database would cost a
  few cents a month for nothing more (Google's free Firestore quota covers only `(default)`).
- **What it reads:** master data, like the games (the runtime account is a reader on `gs://uma-platform-master-data`,
  which covers `source-art/`), and **uma-quest's key pack, read only:** a reader grant on `gs://uma-quest-content` limited
  by an IAM condition to `traveler-keys/`. The platform reads what the games publish. It never writes to a game's bucket,
  and never touches a game's saves.
- **Sign-in:** the bootstrap adds `uma-platform.web.app` to Auth's authorized domains through the API. The OAuth client's
  redirect URI `https://uma-platform.web.app/__/auth/handler` and JavaScript origin `https://uma-platform.web.app` are
  added by hand in the console, which has no API for it (done).
- **Isolation is checked:** Policy Troubleshooter confirms `platform-api-runtime` can reach its own bucket and read master
  data and `traveler-keys/`, and is refused on every database, `gs://uma-rpg-content` and the rest of
  `gs://uma-quest-content`. It also confirms `platform-deploy` can deploy only `platform-api` and its own images.

### What it costs

| Piece | Size | Free tier | Cost a month |
|---|---|---|---|
| Hosting site | ~2 MB of app | 10 GB stored, 360 MB a day transferred | $0 |
| `platform-api` (owner only, min 0) | a few thousand requests | 2M requests, 180,000 vCPU-s, 360,000 GiB-s | $0 |
| Image repository, last 3 images | ~0.15 GB | 0.5 GB, shared with the games' three repositories (0.37 GB today) | ≤$0.01 |
| `gs://uma-platform-content` | ~0.43 GB (the universe looks with 68 MB of splash art, 17 MB of portrait pieces, 40 MB of enemy looks) | 5 GB-months in us-central1, shared by every bucket on the billing account | $0 to $0.004 |
| Bucket operations | a few thousand reads, a few hundred writes | 50,000 Class B, 5,000 Class A | $0 |
| Pictures to your phone | first visit ~0.3 GB, then cached on the device | 1 GB from Cloud Run in North America | $0 |
| **Total** | | | **$0 to about $0.01**, under the project's $5 budget alert |

## One roster in the albums

The 200 Heroines are the five canon groups, 40 each, and none of them is a boss, a lieutenant or guest cast.
The app and the published art say so:

- **Published character art is filed by group:** `character-art/<world>/<group-1…group-5>/<category>/`. The roster feed decides the group ([layout](art-layout.md)). Human, Elf, Devil and Angel folders are only read, until their old copies are deleted with the owner's yes
- **Uma Enemy Art shows the ranked enemies' albums only.** Its gallery by faction had no picture left and is removed with `/api/enemy-art/games`
- **A published picture keeps its owner.** Two characters can share a name, so a refresh reads the live albums first, then the name, then the id a file starts with. A picture that a later one replaced isn't listed again
- **A published picture whose character is in no group is parked.** It moves to `character-art/<world>/parked/<category>/`, which no album reads, and comes back when the roster places her. Nothing is deleted for being in no group.


## Uma Character Art

**The albums** (`/character-art`) show the canon roster by game, group and category, read from each category's index
([layout](art-layout.md)). The older gallery (`/art`) still opens each character's page: Farm and Cyberpunk universe
pictures beside the master-data references. Support-card art, the Quest and high-fantasy universes, battle keys,
baselines and chibi animation views aren't in it. Published files stay for the readers that use them.

**Her page**

- **Every Uma by name,** each outfit in one list, by its master data name, with no tiers. Names and titles come from
  master data, the Global text first.
- **The full body comes first:** the 3D render, head to toe, is master data's `outfit-renders` (uma-data 1.5.0):
  768×1024, transparent, lossless, every outfit, the still only. The stands (`outfit-portraits`, `character-dresses`) and
  the chibis are 512 px, the size of the originals, and show her waist up.
- **Her universe looks follow,** universe by universe (its style, count, revision and publish date), each look a card that
  opens full size. There's no separate tab (the owner: "visible on a per-uma basis, on the same menu that shows the full
  uma input data").
- **Splash art is its own kind:** the index lists scene illustrations as `kind: "splash"` under each character. Her page
  shows them after her looks, and her tile counts looks only.
- **Her dialogue portraits show as pieces, never a composed state:** her outfit crops, then her faces on a checkerboard,
  each opening full size.

**Where the looks live**

- **In the app's own bucket,** `gs://uma-platform-content/art/universes/<universe>/`: an `index.json` and
  `images/<look>.<16 hex>.png`, the approved PNG byte for byte, so the published hash is the approved hash. They're not in
  master data (it stays neutral), uma-art or git.
- **The API:** `GET /api/art/universes` reads every index on each request, so a publish shows on the next load. The PNGs
  come through the art pack route (`/api/art/content/universes/…`), hash-named files only, owner only, checked against
  their hash and kept on the device.
- **Dialogue portraits are published as pieces:** each outfit's neutral crop and each expression's face, byte for byte
  under hash names, and a recipe, at `art/universes/<universe>/portraits/`. Farm Life's 24 crops and 30 faces (17.4 MB)
  make 384 states, where the flattened portraits would be 205 MB. A new outfit adds one crop per Uma, a new expression one
  face, instead of multiplying.
- **The recipe is for the games:** `GET /api/art/portraits/<universe>` returns every piece at its pack path, the characters
  with their master data ids, every state (crop, face or none, and where the face goes) and the blend rule
  (`round(base × (1 − a) + face × a)` per channel inside the face). The pieces come through the art pack route, hash-named
  only; the recipe never does.
- **Local dev** reads `content/published/art/` in uma-art-authoring (`ART_DIR`), which a publish also fills.

**Publishing** is [uma-art-authoring's](../ecosystem/art-authoring.md): `pnpm run publish <game>`, with `pnpm status` and
`pnpm gallery` beside it. Its rules:

- **The owner's approval in the manifest is the go.** A look goes up only when its entry says the owner approved it and its
  PNG still has the approved hash and size. A portrait piece goes up only when its file still has the hash its approved
  states name, and a collection with any problem sends nothing.
- **Nothing is ever deleted.** Each upload is read back (size and MD5) before the index, which goes last under a
  generation check. A look that leaves the approved set leaves the index, and its file stays.
- **`--only` changes only what it names,** by the canon soul ID; every other look stays exactly as the bucket has it. A
  name that matches nothing stops the publish.
- **`--portraits`** sends the approved crops, faces and recipe, and leaves the looks alone; a looks publish never touches
  the portraits.
- **The published flag is a record beside the manifest,** `publication.json`: every look is `published`, `changed`
  (approved again with another picture), `unpublished` or `refused` (with the reason), with its date and bucket path. The
  local gallery shows it.
- **A failed gcloud call stops the tool.** Only "not found" (and a guarded write's lost race) is an answer, so no gcloud,
  no sign-in or no network can never read as "not published".
- **ChatGPT publishes** as the last step of an approval; Claude does it on the owner's word.

## Uma Enemy Art

At https://uma-platform.web.app/enemy-art: the ranked enemies' albums, for Uma Cyberpunk and Uma Quest. Uma Farm has no
enemy authoring.

- **Enemy looks have a sub-app of their own** (`/enemy-art`, `/api/enemy-art/…`), never an Uma's page or Character Art's
  index.
- **They live in the app's own bucket,** `enemy-art/<game>/<category>/`: an index and the approved PNGs, byte for byte,
  under hash names. The API reads the index on each request and drops any entry that isn't a hash-named PNG of its own
  game. The PNGs come through the sub-app's own pack route, owner only, hash-checked on the device.
- **Names stay out of git:** the enemies' names come from the private manifest, and reach only the bucket and the
  signed-in page.
- **Each enemy is shown under her own name,** her looks in the order they first appear.
- **The pilot suits are the base of an enemy's looks:** every armour look and every casual look starts from hers, so it's
  published once and shown first.
- **Publishing** follows the same rules as Character Art: only an owner-approved look with its approved hash, read back,
  the index last, nothing deleted.

## Later

**Written as packets when the owner asks:** Uma Quest Art, Uma Farm Art and Uma Platform Art (every original asset each one
uses: kits, props, bubbles, icons, foes), and Publish, from the private authoring. Publishing needs the files on the
owner's machine, so that packet reads them from the authoring backup (`gs://uma-platform-authoring`) or through a local
helper, and moves the Studio's approval pages online.

## Counts and categories

Farm's additional art collections are Pajama Outfits, Wedding Anniversary Outfits, Pajama Splash, and Wedding Anniversary Splash. The art-authoring publisher adds a category key to their universe index entries. Each category has a heading on the character's published page and can be published independently using --category. Category splash art remains in Character Art for authoring review. The game's standard illustration release selects the standard scene set.

Character Art identity: a published look on the older album is matched to an outfit by its master data name. Looks filed under a soul ID show in the canon albums at `/character-art`. A name master data doesn't know stays unassigned. Existing published files need no republishing.

Character card counts: individual cards show separate `uma-farm`, `uma-cyberpunk` and `master-data` badges wherever that identity has images. Each world counts unique published image paths across looks, splashes, category art, dialogue pieces and profiles. Shared duo art counts once for each character participant; composed portrait states and animation frames add no images. `master-data` counts the full-body render and the other master-data reference pictures on that identity's page, excluding support-card art. The badges sit below the character's name, with a responsive grid that keeps their labels readable. The landing summary also drops the retired adult-set count.

## Uma Design

At https://uma-platform.web.app/design: the owner's place to check the three games' big definitions, how they line up and
their mechanics, very visually. Owner only, like every route. It shows the games' own words, so it lives in the bucket
and on the signed-in page only, never in git.

- **The pillars** (`/design`): the games across, the canon's four pillars down (bonds, the place you run, the fight, the
  bigger mode). Each cell gives how deep the game's docs go (the review's own word: thin, precise or deep), what plays,
  the biggest gap, and the milestone's packets filed under it with how many are done. **Colour by** switches the cells
  between docs depth and packets done, on one blue ramp with a key; a cell the review doesn't rate, or with no packets,
  is grey and dashed. A cell opens into the review's full words, its ranked gaps, whether it plays like another game's,
  its packets with links, and the same pillar in the other two games; its address (`/design?cell=farm.bonds`) links
  straight to it. Under the matrix: each game's packets filed under no pillar, and the shared packages' packets. On a
  phone the pillars stack, each with the three games under it.
- **The mechanics** (`/design/mechanics`): each game's mechanics as charts, from numbers it exports and from Life's simulator,
  never typed by hand. Pick a game (`?game=farm`) for its loop between the place, bonds and the fight, drawn from the place
  research (each box opens into its full words), then its charts by pillar: the fight and growing, the bigger mode, bonds
  (its own costs, and Life's charts for it alone), and the place (its stores' season once it has them; until then the packet
  that brings them). **Side by side** (`?game=all`) sets Life's charts with the three games as series, and each chart more than
  one game exports (win rates, costs, what the fight spends of the bond) in a row. Every chart names and links the spec page
  its numbers come from, has a tooltip on every mark, and opens into its numbers as a table.
- **The screens** (`/design/screens`): each game's own screens at a phone's size, beside what each is for. Every route of
  [the atlas](../atlas/README.md) (the same 26 for all three games, each with what it should do and the pillar it serves) sits
  beside the picture each game's playthrough took of it, with the minute it got there, whether it did what it's for and was
  still there after the app was closed, and a link to that game's pillar cell. Filter by area; a picture opens large, with any
  more the run kept of that route (each turn of a fight, how it ended). The pictures show Uma art, so they're served to the
  signed-in owner only (`GET /api/design/screens/<game>/<route>.<hash>.webp`, fetched with the owner's token and kept on the
  device), and live in the bucket's `design/<game>/screens/`, never in git.
- **How old it is** (on every page, above the view): when the page was built, and for each game its latest merge into main,
  how many merged after the page was built, and which merge (and commit) its charts and its screens came from, with how many
  merges each is behind. A page built before a game's latest work reads **Out of date** with a mark and words, never colour
  alone. The latest merges come straight from GitHub's public API in the owner's browser (the games' repos are public; up
  to the last 30 pull requests each), so the strip is true even when nobody has refreshed the page; when GitHub can't be
  read, it shows the latest merge the bundle saw when it was built.
- **The shelf** (`/design/shelf`): [the place research](../ecosystem/place.md) as cards: its short answer, each game's
  loop side by side (stores, upkeep, gathering, and what they give bonds, the fight and the bigger mode), the patterns
  by kind, the pitfalls, the ten rules and what the shared packages give. Every other game is only its name and a link
  to look it up on Wikipedia; nothing of theirs is hosted.
- **The colours are computed, not judged:** `apps/web/src/apps/design/colour.ts` holds the ramp, each game's colour and five
  series slots (for a chart with several series inside one game) for light and dark, and its test checks every neighbour on
  the ramp, and every pair of game colours and of slots, stays apart (OKLab distance, for normal vision and the three
  colour-vision deficiencies) and stands out from the surface (3:1). The words always say what the colour says. Colour follows
  the entity: a game's own colour wherever the series are games; slots in a fixed order otherwise; more than five series, or
  series measured in different things, become small multiples.

**The bundle** is one file, `gs://uma-platform-content/design/bundle.json`, built on this machine and pushed:

```sh
node tools/design/sync.mjs push --export --screens   # the refresh: each game's main, exported and played, then sent
node tools/design/sync.mjs build    # build it into content/design, where the local API reads it (DESIGN_DIR)
node tools/design/sync.mjs push     # build it, send it to the bucket and read its checksum back
node tools/design/sync.mjs status   # what the bucket holds now
```

- **Each game's main, never a session's checkout:** `--export` and `--screens` make a clean worktree of each game at
  `origin/main`, `.claude/worktrees/design-main` inside its repo folder (which git ignores there), or fetch and reset the one
  already there, install it, and run the export and the playthrough in it. The game's own checkout, which another session
  has on its own branch, is never touched. Each part records the commit it came from (`.cache/design/from.json` in the
  worktree), and the bundle names it and the merge that made it beside each game's latest merge (`gh pr list --state
  merged`). The repo folders are found beside this repo's main checkout, even from one of its worktrees (`--workspace`, or
  `--farm`/`--quest`/`--cyberpunk <folder>`).
- **A refresh never loses what the page has:** every build reads the bundle in the bucket first (a push stops if it can't;
  a build falls back on its folder's own copy), and keeps any game's export, any game's screens and Life's charts that this
  run has none newer of, by their dates, with the commit they came from. A plain `push` from any checkout, with no game
  worktree at all, rebuilds the reviews, the packets and the shelf and keeps every chart and screen; kept pictures are in the
  bucket already, so only new ones are sent. `tools/design/bundle.test.mjs` shows it.

- **What it reads:** each game's `docs/pillars.md` from GitHub at `main` (never the checkouts beside this repo, which other
  sessions have on their own branches), or for a game whose review is in the roadmap, the roadmap's "What <Game>'s review
  found" table; this checkout's `docs/ecosystem/roadmap.md` and `place.md`; and the current milestone's issues in the four
  repos, read with `gh` (`--milestone` picks another, `--ref` another branch of the games' docs).
- **Where each packet goes:** under the pillars its own `**Pillar:**` line names, else where the game's review files it.
- **Each game's numbers:** `pnpm design:export` in the game writes `.cache/design/design.json` (ignored by git), and the sync
  reads it from the game's clean worktree (`--export` runs the export there first). The export is schema 1: `{ schema, game, builtAt, charts, life: { tuning, spec }, stores }`, each chart
  `{ id, pillar, title, kind: bar | line, spec: { path, label }, x: { label, values }, y: { label, unit? }, series: [{ id, label,
  values }], facet?, note? }`, with one number or null for every x. The builder refuses a chart without a stable id, a pillar,
  a spec page under `docs/` or its numbers in shape. Charts more than one game exports under one id (`fight.winrate`,
  `fight.costs`, `bonds.spend`) are set side by side. Numbers and the rules' words only: no story text and no names.
- **The screens:** each game's own phone playthrough (`apps/web/scripts/check-play.mjs`, the one its CI runs, from the title
  with a new save) keeps `run.json` and a picture of every route it reaches with `--record`; `--screens` runs it in each game's
  clean worktree into a fresh `.cache/design/screens` (ignored there), and every sync reads what's there. It plays each game as
  its CI does, so the Farm runs with `CI=1`, on paper (in 3D its streets can't be walked by the run), and passes `--fight`
  (five pictures of the first fight, where a game takes them). A game whose playthrough has a week pass of its own (`--week`;
  the Farm plays its week inside the run) then plays it into `.cache/design/screens-week`, since a playthrough clears the
  folder it's given; its pictures join the run's, and the run's own picture of a route and its `run.json` stay. A run that keeps
  its record and then fails a later check (the Farm's week) still gives the screens it reached. Every picture whose name is
  neither an atlas route nor one of a route's extras (`fight-won`) is named as the bundle drops it. The sync names each picture by its
  route and the first 16 hex of its SHA-256 in this repo's ignored `content/design/<game>/screens/`, and a push sends them to
  `design/<game>/screens/` (never deleting) before the bundle, which says by route which picture, when the run was, and what
  it did. The definitions are `docs/atlas/routes.json`'s.
- **Life's charts:** `packages/life/scripts/design-series.ts` plays each game's bond half on the tuning its export gives
  (`life.tuning`, or the shared table when null): the median day each tier comes for each kind of player, and her five's bar
  before each big outing. The bundle draws what time together fills, her road's pace, the tier days for a devoted and a
  social player, and the bar before each outing, the three games as series. `--no-life` leaves it out.
- **Never edited by hand:** a push sends a whole new copy, and the bucket's versioning keeps every earlier one. Nothing is
  deleted. gcloud is scoped with `CLOUDSDK_ACTIVE_CONFIG_NAME=default` and `CLOUDSDK_CORE_PROJECT=uma-rpg`.
- **The API:** `GET /api/design/bundle` (the bundle, schema 1; `mechanics` and `screens` are added beside the pillars and the
  shelf), `GET /api/design/screens/<game>/<file>` (a hash-named picture, refused unless it is one) and `GET /api/design/summary` (the tile: packets done of all,
  and the build date). No new cloud resource: the bucket, Hosting and the API are the app's own.
- **Refresh it** with `push --export --screens` from this repo's `main` after each game's review round lands (the coordinating
  session runs it), after packets close, and after a game's numbers or screens change: about ten minutes for the three
  (longer the first time, while each worktree installs). The page then shows when it was built, each game's export and run
  with the merge it came from, and how far each is behind that game's main now.

## Storage Report

The signed-in [Storage Report](https://uma-platform.web.app/storage) separates live bytes, retained versions and soft-deleted data across the Uma buckets, with universe/purpose filters and daily growth. Its dedicated collector reads metadata without source contents and publishes immutable private snapshots. [Operations and retention rules](storage.md) cover the daily workflow, protected prefixes, recovery and gallery catalog optimization.
