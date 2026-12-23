# Canon tooling and release data

The creative Uma Story Canon lives in the private sibling workspace **uma-canon**. Start at its README or [open the local reading view](http://127.0.0.1:4327/).

Platform holds the neutral roster, identifiers, name and enemy slot registers, and tools used by the books. The existing story checkout link at `content/canon` continues to point to those tools and registers.

| Path | Purpose |
| --- | --- |
| [heroines.json](heroines.json) | Neutral soul IDs and display data for downstream releases |
| [roster.json](roster.json) | Shared enemy slot register |
| [names.json](names.json) | Book name ownership register |
| [pages/authoring.md](pages/authoring.md) | Book folder and publication workflow |
| [pages/sessions.md](pages/sessions.md) | Session routes and responsibilities |
| [pages/release.md](pages/release.md) | Release coordination record |
| [pages/calls.md](pages/calls.md) | Dated decision record |

Run `pnpm docs:build` and `pnpm docs:check` after Platform documentation changes.
Build the creative view with `node docs/canon/build.mjs --workspace ../uma-canon`.
From this checkout, `node scripts/docs/serve.mjs ../uma-canon/site 4327` starts the local preview.

The book commands remain `node docs/canon/names-check.mjs`, `node docs/canon/fronts.mjs`, `node docs/canon/slices.mjs`,
`node docs/canon/snapshot.mjs <game> <what>` and `node docs/canon/roster.mjs`. They find the book tree through
`UMA_STORY_CONTENT` or the sibling checkout.
