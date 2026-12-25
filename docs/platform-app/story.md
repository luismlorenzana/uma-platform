# Uma Story: the story viewer, local and in the app

> **Status: US5, 25 December 2026.** Uma Story is the story viewer over the story's home: every book of the three games,
> their golden default stories, the reports and the owner's verdicts. It replaces US1's review copies and the local
> Story Sandboxes. No story text is in git; the viewer reads it from the home.

## Where the story lives

| | |
|---|---|
| **On the owner's machine** | `../uma-story` beside this repo (not git): `books/<game>/`, `golden/<game>/`, `reports/`, `reviews.json` |
| **In the cloud** | `gs://uma-platform-content/uma-story/` (uma-rpg), versioned |
| **Kept in step** | `node tools/story-viewer/sync.mjs pull` before work, `push` after ([how](../../tools/story-viewer/README.md#the-cloud-copy)) |

## Reading it

| Where | How |
|---|---|
| **On the owner's machine** | `node tools/story-viewer/serve.mjs`, then http://127.0.0.1:4329. Reloads a file the moment it changes |
| **Anywhere, signed in** | https://uma-platform.web.app/story: the same viewer, framed by the app, reading the bucket through `/api/story` |

The viewer shows the three books, each with its Heroines, its folders and its golden story; a Heroine's page lists every
file that names her. Chapter files read as scripts (narration, lines, the Captain's and the player's choices with their
branches); other JSON reads as fields; Markdown renders. Every file has a verdict bar (Liked, Rework, Question, a note).

## How it's built

| Part | Where |
|---|---|
| The viewer | `tools/story-viewer/app/`, copied by the web build to `/story-viewer/` |
| The local server and the rules for a story file | `tools/story-viewer/serve.mjs`, `model.mjs` |
| The sync | `tools/story-viewer/sync.mjs`, on the shared engine `tools/sync/sync.mjs` |
| The page in the app | `apps/web/src/apps/story/`: frames the viewer, lends it the owner's token, follows its address (`/story#/books/farm`) |
| The API | `apps/api/src/apps/story/`: `manifest`, `file`, `reviews` (read and write), `summary`, all behind the owner guard |

## How a game gets its story

Games never read the home or this app. Each game compiles and checks a release from its book in the home and publishes
it to its own private content bucket, with its own command (the home's README lists them). A Heroine with no released
story of her own plays her game's golden story.
