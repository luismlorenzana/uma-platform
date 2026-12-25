# Canon tooling and release data

The creative Uma Story Canon lives in the private sibling workspace **uma-canon**. Start at its README, or read it in the canon viewer: `node tools/canon-viewer/serve.mjs`, then http://127.0.0.1:4328.

Platform holds the neutral roster, identifiers, name and enemy slot registers, and tools used by the books. The existing story checkout link at `content/canon` continues to point to those tools and registers.

| Path | Purpose |
| --- | --- |
| [heroines.json](heroines.json) | Neutral soul IDs and display data for downstream releases |
| [roster.json](roster.json) | Shared enemy slot register |
| [names.json](names.json) | Book name ownership register |
| [pages/authoring.md](pages/authoring.md) | Book folder and publication workflow |
| [pages/sessions.md](pages/sessions.md) | Session routes and responsibilities |
| [pages/release.md](pages/release.md) | Release coordination record |

Run `pnpm docs:build` and `pnpm docs:check` after Platform documentation changes.
`node docs/canon/build.mjs` builds only these Platform pages. The canon viewer is the one reading view of the creative
canon ([tools/canon-viewer](../../tools/canon-viewer/README.md)).

The book commands remain `node docs/canon/names-check.mjs`, `node docs/canon/fronts.mjs`, `node docs/canon/slices.mjs`
and `node docs/canon/roster.mjs`. They find the books in the story home, `uma-story/books/` beside this checkout (pull it
with `node tools/story-viewer/sync.mjs pull`), or through `UMA_STORY_CONTENT`. The story's history is its bucket's
versions ([tools/story-viewer](../../tools/story-viewer/README.md)).
