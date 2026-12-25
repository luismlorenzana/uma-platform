# Canon tooling

The creative Uma Story Canon lives in the private sibling workspace **uma-canon**. Start at its README, or read it in the canon viewer: `node tools/canon-viewer/serve.mjs`, then http://127.0.0.1:4328.

This repo is public, so it holds only the tools the books use. The canon's registers live in uma-canon beside its pages
and travel with it (`node tools/canon-viewer/sync.mjs pull`): `registers/heroines.json` (the 200 Heroines' soul IDs and
display names), `registers/roster.json` (the 90 enemy slots) and `registers/names.json` (which book owns each name).
The tools find uma-canon beside this checkout, or where `UMA_CANON` says. CI has no canon, so the tests that compare
against a register run where it is.

| Path | Purpose |
| --- | --- |
| [names-check.mjs](names-check.mjs) | Which names a game's pages or book use that another game owns; `--sync` keeps the names register in step with the Names page |
| [roster.mjs](roster.mjs) | Builds the enemy roster register from Cyberpunk's accepted register |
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
