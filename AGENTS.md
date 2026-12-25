# AGENTS.md — guide for AI coding agents

uma-platform is the shared foundation for the owner's personal Uma games, and a public repository: no canon, story, names
or art goes in it. The creative canon lives in the sibling uma-canon workspace.

## Original authoring

**Every character in the Uma roster is an original character conceived by the owner and developed for our games.** Author the roster, stories, and artwork from scratch for Uma. The neutral roster feed names that cast. Use the [current authoring rule](http://127.0.0.1:4328/#/heroines/original-art-and-story) and neutral canon for all roster, story, and art work. Read dated decisions only when the current guide cites them for the task.

## Read first

1. `docs/ecosystem/README.md`: how the games, the story, the art and the sessions fit together, with every path. Then the
   page for your job: `games.md`, `story-authoring.md`, `art-authoring.md`, `delivery.md`, `sessions.md` or `paths.md`.
2. `docs/architecture.md`: how shared code and master data work. **The docs are the source of truth.** Code follows docs.
3. `docs/ecosystem/roadmap.md` and the repos' GitHub issues: what is being worked on, and the order of work.
4. Use the current task guide for operating rules. There's no decision log: each doc says how things are now, and code
   cites docs, never record ids.
5. **Story-facing work:** `docs/canon/README.md`. Commands are in `README.md`; the tasks are GitHub issues, in the order the roadmap gives.

## Hard rules

- **Keep authoring private.** Creative canon lives in the private sibling uma-canon workspace. Books, drafts, packets,
  receipts, cast data and art stay in ignored content. Never copy private creative content into a public repo.
- **Original-game content never goes in git.** Extracted data, images, generated packs and caches live only in the
  gitignored `/content/` and `*/.cache/` folders. **Test fixtures are small and synthetic**: invented values in the right
  shape, never copied from real datasets.
- **Master data stays neutral.** No game-specific rules or fields in `packages/data`. They belong in that game's adapter.
- **Schema changes:** additive changes are a minor version. Anything that removes, renames or changes the meaning of a
  field is a new major, with a Changeset and the change written into `docs/master-data.md`.
- **Don't push to `main`.** Work on a `feat/…`, `fix/…` or `docs/…` branch and open a pull request.
- **Owner-authorized agent delivery (2026-10-13):** use `gh` only for GitHub. After the required checks and CI pass,
  merge the pull request and publish any needed package release; no further owner approval is needed. Never bypass
  repository protection. Use worktrees outside `~/workspace`, and remove them after merging, preserving unfinished work.
- **Don't touch infrastructure** (`.github/workflows/`, `infra/`, buckets, GCP settings) unless your task says so.
- **Never commit secrets.**
- Append new decision rows; never edit old ones. One exception: when a feature moves to its own repo, its rows move with it
  and rows that cover both are reworded. The row that records the split lists every moved number.
- **Owner-private art is off limits:** never open, search or describe it. The full rule is in uma-art-authoring's
  `AGENTS.md`.
- **Docs stay true in the same change.** A moved path, port, bucket or command goes in `docs/ecosystem/paths.json`; after an
  edit in `docs/ecosystem` or `docs/canon`, run `pnpm docs:build` and commit the built pages. CI runs `pnpm docs:check`.

## Restricted identity data

Agents must ask the owner directly and wait for explicit, scoped approval before accessing restricted identity
data or connecting private catalog records to canon identities. This covers tools, searches, exports, automation and
delegation. Never copy restricted data into this repo, its content or another tool. For authoring, use the current Uma canon and neutral release feed.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`. No `any` without a comment explaining why.
- Small modules, pure functions where possible, Vitest tests next to the code, no network in tests.
- Conventional Commits (`feat(data): …`, `fix(pipeline): …`, `docs(roadmap): …`). The body explains why.
