# AGENTS.md — guide for AI coding agents

uma-platform is the shared foundation for the owner's personal Uma games, and the home of the story canon they share
(`docs/canon`). **It is a private repo and stays private while the canon is in it** (P255). Read this before changing
anything.

## Original authoring

**Every character in the Uma roster is an original character conceived by the owner and developed for our games.** Author the roster, stories, and artwork from scratch for Uma. Ranker organizes that cast. Use the [current authoring rule](docs/canon/pages/heroines.md#original-art-and-story) and neutral canon for all roster, story, and art work. Read dated decisions only when the current guide cites them for the task.

## Read first

1. `docs/ecosystem/README.md`: how the games, the story, the art and the sessions fit together, with every path. Then the
   page for your job: `games.md`, `story-authoring.md`, `art-authoring.md`, `delivery.md`, `sessions.md` or `paths.md`.
2. `docs/architecture.md`: how shared code and master data work. **The docs are the source of truth.** Code follows docs.
3. `docs/ecosystem/initiatives.md` and `docs/roadmap.md`: what is being worked on, and the order of work.
4. Use the current task guide for operating rules. Consult `docs/decisions.md` for the history of a specific current decision.
5. **Story-facing work:** `docs/canon/README.md`. Commands are in `README.md`; the packet queue is `docs/handoff/README.md`.

## Hard rules

- **The one exception to "private content stays out of git" is `docs/canon`** (UC59, P255): the canon the owner wrote for
  the three stories. Books, drafts, packets, receipts, cast data and art stay in the git-ignored `content/` folders.
  Only the Uma Story Canon session changes `docs/canon`. Never copy its text into a public repo.
- **Original-game content never goes in git.** Extracted data, images, generated packs and caches live only in the
  gitignored `/content/` and `*/.cache/` folders. **Test fixtures are small and synthetic**: invented values in the right
  shape, never copied from real datasets.
- **Master data stays neutral.** No game-specific rules or fields in `packages/data`. They belong in that game's adapter.
- **Schema changes:** additive changes are a minor version. Anything that removes, renames or changes the meaning of a
  field is a new major, with a Changeset and a `docs/decisions.md` entry.
- **Don't push to `main`.** Work on a `feat/…`, `fix/…` or `docs/…` branch and open a pull request.
- **Owner-authorized agent delivery (2026-10-13):** use `gh` only for GitHub. After the required checks and CI pass,
  merge the pull request and publish any needed package release; no further owner approval is needed. Never bypass
  repository protection. Use worktrees outside `~/workspace`, and remove them after merging, preserving unfinished work.
- **Don't touch infrastructure** (`.github/workflows/`, `infra/`, buckets, GCP settings) unless your task says so.
- **Never commit secrets.**
- Append new decision rows; never edit old ones.
- **Owner-private art is off limits:** never open, search or describe it. The full rule is in uma-art-authoring's
  `AGENTS.md`.
- **Docs stay true in the same change.** A moved path, port, bucket or command goes in `docs/ecosystem/paths.json`; after an
  edit in `docs/ecosystem` or `docs/canon`, run `pnpm docs:build` and commit the built pages. CI runs `pnpm docs:check`.

## Ranker crosswalk permission

**Before reading the stored mapping from source identities to canon character IDs, Claude, ChatGPT, and any agent they
delegate to must ask the owner directly and wait for explicit approval.** Name the task, the smallest set of rows or
fields needed, and what the task will return. Approval covers the stated task and scope. Cloud credentials and prior
approval for a different task do not grant permission.

Apply the rule before a direct lookup or any command, search, export, automation or delegated task that would expose
the rows. It also applies to copies of the mapping. Keep raw rows in private Ranker cloud storage and out of downstream
exports, local files, Git, logs and messages. After approval, use only the requested data and return only the approved
result. The source-free canon, neutral roster IDs and object metadata such as existence or generation can be used
without a crosswalk read. This is a rule for agents. Cloud IAM permissions are managed separately.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`. No `any` without a comment explaining why.
- Small modules, pure functions where possible, Vitest tests next to the code, no network in tests.
- Conventional Commits (`feat(data): …`, `fix(pipeline): …`, `docs(roadmap): …`). The body explains why.
