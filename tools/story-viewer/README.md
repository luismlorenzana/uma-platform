# The story viewer and the story's cloud copy

The three games' story lives in one private home: a folder, `../uma-story` beside this repo (not git), and its copy in
the cloud, `gs://uma-platform-content/uma-story/` (project uma-rpg). This folder holds what reads and syncs it: the
viewer, the same app locally and inside Uma Platform, and the sync. No story text is ever in this repo.

| What | Where |
|---|---|
| Every book | `books/<farm\|quest\|cyberpunk>/`: `BOOK.json`, `README.md`, `CANON.md`, `book/…`, `canon/` |
| The golden default stories | `golden/<game>/` |
| Shared gate and lane packets | `kit/`, `packets/` (up to four subfolders), and root `CLAUDE.md` |
| Reviews of the books | `reports/`, including `.html` reports displayed in a sandboxed frame without scripts or network resources |
| The owner's verdicts | `reviews.json` |

What counts as a story file is in [model.mjs](model.mjs): HTML only under `reports/`, otherwise text (`.md .json .mjs .ts .txt .log .env .road .lines`),
never an owner-private folder or a `*.private.*` file.

## Read it

```bash
node tools/story-viewer/serve.mjs          # http://127.0.0.1:4329, reading ../uma-story (or --story <folder>)
```

Signed in anywhere: **Uma Story** in the Uma Platform app, https://uma-platform.web.app/story.

The viewer opens on the three books. Each has its Heroines (from `book/registers/heroines.json`), every folder and file,
and its golden story. Chapter files with scenes read as scripts: narration, lines with the speaker's name, the
Captain's and the player's choices with each branch, conditions and cues. Other JSON reads as fields and lists;
Markdown is rendered; `.road` files read as scripts too. **Show the file as written** gives the raw text. Search (`/`)
finds Heroines by name and files by title or path. Locally the page reloads a file the moment it changes on disk.

Every file has a verdict bar: Liked, Rework or Question, with a note. Locally a verdict is written to the folder's
`reviews.json`; in the app, to the bucket's.

## The cloud copy

| When | Command |
|---|---|
| Before you start (makes the folder if it's missing) | `node tools/story-viewer/sync.mjs pull` |
| What differs | `node tools/story-viewer/sync.mjs status` |
| After a change | `node tools/story-viewer/sync.mjs push` |
| Look before you send | `… push --dry-run`, or `… push --to <folder>` to write what would be sent |

The folder keeps `.story-sync.json`, each file's MD5 as of the last sync, so a sync never overwrites anybody's work: push
refuses while the bucket has changes the folder doesn't, and pull keeps unpushed edits and refuses when a file changed
on both sides. Verdicts are the exception: changed on both sides, they merge item by item on pull (each side's own
change wins; both changed, the newer one), and the next push sends the merge. `--force` lets the side you sync from win.
The bucket keeps every earlier version of every file, and deleted files for seven days; that's the history.

The engine is [tools/sync/sync.mjs](../sync/sync.mjs), shared with the canon's sync. gcloud is scoped with
environment variables and never changes the active account or project. If a command says gcloud failed, run
`gcloud auth list` and sign in with the owner's account in a terminal.

## The hosted page: Uma Story

`/story` in the Uma Platform app frames the same viewer, which the web build copies to `/story-viewer/`. The API reads the
bucket's `uma-story/` behind the owner's sign-in (`apps/api/src/apps/story/`):

| Route | What |
|---|---|
| `GET /api/story/manifest` | The books, their Heroines and every file with its title (written by push) |
| `GET /api/story/file?path=` | One story file's text |
| `GET /api/story/reviews` | Every verdict |
| `PUT /api/story/reviews` | One verdict, `{ item, status, note }`, saved over the version it read |
| `GET /api/story/summary` | The tile's numbers |

Run locally, the API reads `STORY_DIR` (default `content/story-published`, git-ignored), which
`node tools/story-viewer/sync.mjs push --to content/story-published` fills.

## How a game gets its story

Games never read the home. Each compiles and checks a release from its book and publishes it to its own private content
bucket, with its own command; the home's README lists them. A Heroine with no released story of her own plays her
game's golden story.
