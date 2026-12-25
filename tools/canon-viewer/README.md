# Canon viewer

One page that reads the canon. The canon stays plain Markdown (a README, a `pages/` folder of shared pages, a `games/`
folder with each game's own canon, and a `proposals/` folder):
no HTML copy is kept, because the viewer renders each page in the browser with the docs' own renderer
(`scripts/docs/render.mjs`) and the canon's own look (`docs/canon/canon.css`). The same app works whether the Markdown
comes from a folder on this machine or from the canon's bucket, signed in, in the Uma Platform app.

## Run it here

```
node tools/canon-viewer/serve.mjs                    # reads ../uma-canon, at http://127.0.0.1:4328
node tools/canon-viewer/serve.mjs --canon <folder> --port <port>
```

It is the `canon-viewer` launch entry too. It is read only, listens on this machine only, and serves nothing from the
canon folder but `README.md`, `pages/*.md`, `games/<farm|quest|cyberpunk>/*.md` and `proposals/*.md`.

## What it does

The pages read like a series bible, from what holds everywhere to how each game plays it.

- **Groups.** "Start here" (the README) comes first. Then the pages, in the order and under the groups of the README's
  "The pages" section: each `###` heading there is a group, and each table row under it a page. A page that isn't
  listed follows under "More".
- **Each game's own canon.** A game's folder in `games/` (`farm`, `quest`, `cyberpunk`) holds the canon only that game
  has: its hub, its peoples, its powers, its secret. Each game has a group in the nav, after the shared pages: its
  `index.md` first as "Overview", then its pages in the order of the table in that index (rows that start
  `| [Label](name.md) |`), then any others by name. Every game folder has the same nine pages under the same names
  (`index`, `player`, `hub`, `homes`, `peoples`, `power`, `battle`, `foes`, `secret`), so a game's own page opens with a
  strip linking the same page in the other two games. A game's own page is whole under any lens, and says so.
  `#/games/farm/power` opens one.
- **From the shared pages.** The last row of each game's group is its sheet, `#/game/farm`, `#/game/quest` and
  `#/game/cyber`: every part of every shared page that belongs to that game, page by page, each part linking back to
  where it comes from, with links to the game's own pages at the top.
- **Proposals.** `proposals/*.md` are drafts, listed apart and shown with a banner. When the owner agrees one, the pages
  say it and the proposal goes.
- **The lens.** All three, Shared only, or one game (keys `0`, `s`, `1`, `2`, `3`). One game hides the other games'
  columns, rows, cards and sections; Shared only hides everything that belongs to one game. A note at the top of the
  page says what's hidden. The lens follows any route as `?lens=farm`.
- **How a part is found to be one game's.** A table column whose heading names one game, a table row that starts with a
  game's name (or holds only its pill), a game's card, and a heading that names one game, with everything under it.
  Writers keep a page lens-friendly by naming the game in such headings, as in "Uma Cyberpunk · before the ship arrives".
- **Search** across every page, game page and proposal, by section, words in any order, through the lens, and in one group if you
  pick it (`/` to focus it, Esc to clear).
- **Links** between pages and to a heading work: `#/world/the-five-homes`, `#/games/farm/battle/the-regions`. Relative
  Markdown links work from any folder (`../games/farm/foes.md`, `../../pages/soul.md`). Each page ends with the
  previous and next.
- **Live.** Edit a page in any editor and every open viewer reloads it in place, keeping your place, and says so.

## What the app reads

| Route | What |
|---|---|
| `/canon/manifest.json` | The title, the groups, the page list (name, label, group, one line about it, when it last changed), each game's own pages (`games`: name, label, one line, when it last changed) and the proposals |
| `/canon/README.md` | The orientation page |
| `/canon/pages/<name>.md` | One shared page |
| `/canon/games/<game>/<name>.md` | One page of a game's own canon (`farm`, `quest` or `cyberpunk`) |
| `/canon/proposals/<name>.md` | One proposal |
| `/canon/events` | Here only: a stream that names each page as it changes |

Those routes are the whole contract. Here `serve.mjs` answers them from the folder; in the Uma Platform app
`/api/canon` answers the same files from the bucket ([the hosted page](#the-hosted-page-uma-canon)).

## The cloud copy

The canon has one copy in the cloud, **`gs://uma-platform-content/canon/`** (project `uma-rpg`): the Uma Platform app's
private bucket, with uniform access, public access prevention, object versioning (every earlier version of every file)
and seven days of soft delete. It holds the canon's own files and `manifest.json`, the page list `serve.mjs` builds.
Nothing else in the bucket reads it, and nothing outside the owner's sign-in can.

```
node tools/canon-viewer/sync.mjs status   # what differs between ../uma-canon and the bucket
node tools/canon-viewer/sync.mjs pull     # bring the bucket's changes in; makes ../uma-canon if it's missing
node tools/canon-viewer/sync.mjs push     # send this folder's changes, and a fresh page list
```

`--canon <folder>` picks another folder, `--dry-run` shows what would move, and `push --to <folder>` writes what push
would send into a local folder (the Platform API reads one in dev, `CANON_DIR`, default `content/canon-published`).

**A sync never quietly overwrites work.** The folder keeps `.canon-sync.json`, each file's MD5 as of the last push or
pull, so the sync can tell a file changed here from one changed in the bucket since:

| | Changed here | Changed in the bucket | Changed on both sides |
|---|---|---|---|
| **push** | Sent | Stops: pull first | Stops |
| **pull** | Kept, for the next push | Brought in | Stops |
| **with `--force`** | | | The side you sync from wins |

**Signing in.** The sync uses the owner's gcloud sign-in on this machine, scoped with `CLOUDSDK_ACTIVE_CONFIG_NAME` and
`CLOUDSDK_CORE_PROJECT`; it never changes the active account or project. If gcloud asks for a sign-in, the owner signs
in. A cloud session has no canon.

## The hosted page: Uma Canon

**https://uma-platform.web.app/canon**, a tile of the Uma Platform app (CN1), behind its Google sign-in for the owner's
email. The app's build copies this viewer (`app/`, `render.mjs`, `canon.css`) to `/canon-viewer/`, and its `/canon`
page frames it full screen. In there the viewer reads `/api/canon/manifest` and `/api/canon/file?path=<file>` with the
owner's token, which the framing page lends it, and the address follows the page (`/canon#/games/farm/hub`). Opened on
its own, `/canon-viewer/` goes to `/canon`. There's no live reload in the app: a push shows on the next page load.

The API is `apps/api/src/apps/canon/`. It answers only the canon's own files, read only, and the deploy checks that both
routes answer 401 without a sign-in. A change to `app/`, `scripts/docs/render.mjs` or `docs/canon/canon.css` deploys
the app.

Later, if wanted: an edit mode that saves a page straight to the bucket, and a page's history from the bucket's
versions.
