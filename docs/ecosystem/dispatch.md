# The dispatch guide

> **Status: 29 December 2026.** How a session on any machine sets up, takes a packet from [the roadmap](roadmap.md), and
> works beside the other sessions without stepping on them.

## The short answer

- **A packet is a GitHub issue** with a goal, what to build, a "done when" and what it needs. The roadmap gives the order
  and the lanes that run side by side.
- **Set a machine up once:** the seven Uma folders side by side, Node 22 (22.18 or later), pnpm, `gh` and gcloud signed in as the
  owner, the canon and story pulled, and the read guard installed.
- **Take a packet** in the roadmap's [current milestone](roadmap.md#milestones-where-every-session-stops) whose needs are
  closed, say so on the issue before starting, work on a branch named for it, and close it with your pull request. When
  the milestone has nothing left for you, stop and report. uma-platform's session keeps going past a stop, the current
  slice's packets first.
- **Two lanes.** Code sessions take every packet except those labelled `lane:story`. The story lane, on the story
  machine, takes those: ChatGPT writes, and a Claude review session accepts ([below](#two-lanes-code-and-story)).
- **Code sessions read the canon and the story; they never edit them.** Pull both before work. A canon question goes to
  the owner, and a missing line of story becomes a `lane:story` issue.

## Setting up a machine

1. **The workspace:** one folder (`~/workspace`) holding the seven Uma folders side by side, and nothing else that a
   session reads.

   ```sh
   cd ~/workspace
   for r in uma-platform uma-farm uma-quest uma-cyberpunk uma-art-authoring; do gh repo clone luismlorenzana/$r; done
   mkdir uma-canon uma-story                                                     # not git: pulled from the cloud below
   ```

2. **Tools:** Node 22, at 22.18 or later: TypeScript type stripping needs it, CI runs that line, and some tests fail on a
   newer major. Each repo's `.nvmrc` names it, for nvm or fnm. Without either, pnpm brings its own, a command at a time:
   `pnpm --config.use-node-version=22.24.0 run test`. Then pnpm through `corepack enable`, and `gh auth login` as the
   owner. The shared packages install from GitHub Packages:

   ```sh
   cd uma-platform && NODE_AUTH_TOKEN=$(gh auth token) pnpm install --frozen-lockfile
   ```

   Do the same in each game repo.

3. **gcloud:** the owner signs in on the machine (`gcloud auth login`). A session never types or handles a credential,
   never changes the active account, and never runs `gcloud config set`. Every command is scoped:

   ```sh
   CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg gcloud storage ls gs://uma-platform-content/canon/
   ```

4. **The canon and the story,** from uma-platform:

   ```sh
   node tools/canon-viewer/sync.mjs pull
   node tools/story-viewer/sync.mjs pull
   ```

   They land in `../uma-canon` and `../uma-story`. `status` says whether either side has changed since.

5. **The read guard,** into all seven folders: `node tools/claude-guard/install.mjs`, then `--check` to confirm. Start
   every session inside one of the seven folders, so its guard runs.

6. **Check:** `pnpm run doctor` in uma-platform checks all of the above and says how to fix whatever is missing. (`pnpm
   doctor` alone is pnpm's own command.) Then `pnpm test` in uma-platform and in the game repo you'll work in must pass.

## Taking a packet

1. **Find one:** take only packets in the roadmap's
   [current milestone](roadmap.md#milestones-where-every-session-stops); when it has none left for your repo, say so and
   stop. Every open code issue is in a GitHub milestone, so
   `gh issue list -R luismlorenzana/<repo> --milestone "M4 · The story" --state open` lists the next one's. M3 stopped
   and went live on 30 December, and M4 starts on the owner's word: until then only uma-platform's session takes its
   packets. Inside the milestone, keep the roadmap's order. Never take a `lane:story` packet: it's the story lane's. `--search "-label:lane:story"`
   leaves those out. No packet waits on the owner.
2. **Check that it's free and ready:** every packet under **Needs** is closed, no comment says it's taken, and no remote
   branch carries its number (`git ls-remote --heads origin '*/<n>-*'`).
3. **Claim it** before writing anything, with one comment: `Taking this: <machine>, branch feat/<n>-<slug>`. Push the
   empty branch at once, so the other machine sees it.
4. **Read:** the repo's CLAUDE.md and AGENTS.md, the roadmap's rules, the packet, the packets it needs, and the canon
   pages it names, pulled fresh.
5. **Spec first:** if the packet names a spec page (`docs/<system>.md`), write it first, from the canon pages, citing them
   by path. Code and tests cite the spec, never record ids.
6. **Build and test:** the tests for what you changed, then the full suite.
7. **The pull request:** small and whole, with `Closes luismlorenzana/<repo>#<n>`. Watch one CI run
   (`gh pr checks <pr> --watch --interval 60`), merge your own once it passes (`gh pr merge <pr> --squash`), delete the
   branch, and go back to an up-to-date `main`.
8. **Blocked?** Comment on the packet with exactly what's missing. Decide what you can, with the reason in the spec page.
   A clash with the canon goes to the canon session. A deletion, a take-down or making something public goes to the
   coordinating session, which asks the owner in one line. Then move to another packet. Never wait in a loop.

**Work nobody planned,** like a fix you notice or a follow-up, goes in a new issue, in the current milestone, labelled
`unplanned` ([where unplanned work goes](roadmap.md#where-unplanned-work-goes)). Never leave it as a pull request
with no issue, or an issue with no milestone.

A packet that turns out too big for one pull request becomes several: open an issue for each part, link them from the
packet, and keep the packet open until the last one lands.

## Working side by side

- **One session per packet,** and one claim comment per packet.
- **One writer per package at a time.** Packets that change the same shared library (uma-engine, uma-kit, uma-life,
  uma-server, uma-stage) go one after another, or as small pull requests rebased often. The roadmap names the groups.
- **In a game repo,** a slice's packets run side by side where the roadmap says so, and one after another where they
  change the same screens.
- **Releases:** a shared library's version changes only through Changesets, and `packages/engine/versions.json` stays the
  one list. A game takes a new version in its own pull request.
- **Before every push:** `git fetch` and rebase on `main`. If someone else's merge changed your files, rerun the suite.

## Two lanes: code and story

| | The code lane | The story lane |
|---|---|---|
| **Where** | The code machine | The story machine, beside the story home |
| **Who** | Claude Code sessions, one per packet | ChatGPT writes; **Uma Story Review**, a Claude session, reviews and accepts; the owner leaves verdicts |
| **Takes** | Every open packet without `lane:story` | Only `lane:story` packets, in the order `uma-story/AUTHORING.md` gives |
| **Writes in** | The repos, through pull requests | `uma-story/books/` and `uma-story/golden/`, each book's own kit and gates included, through the story sync |
| **Reads** | The canon and the story, pulled fresh | The canon, and the code lane's contracts |
| **Never** | Writes in uma-story or uma-canon, or pushes either sync | Writes the games' code or the canon, or story text on GitHub |

**Where they meet:** the pack ([#276](https://github.com/luismlorenzana/uma-platform/issues/276)) compiles accepted text as each book writes it; the pieces
list ([pieces.md](../../packages/stand-in-story/docs/pieces.md)) names every kind of piece a game reads; and each book's format is in its `kit/`. A
code packet that needs a line it doesn't have opens a `lane:story` issue naming the kind of piece and its id pattern,
never the words, and builds on the golden stand-in until it's accepted. Neither lane waits for the other.

## Starting a code session

On the code machine, open Claude Code in `~/workspace/uma-platform` and paste this. Several sessions can run it side
by side: the claim comments keep them apart.

```text
You're a code session for the Uma games, on the code machine. Read uma-platform/docs/ecosystem/dispatch.md and
the roadmap beside it, and follow them exactly. If this machine isn't set up yet, do "Setting up a machine" first,
and stop at anything that needs my sign-in. Then take the earliest open packet in the roadmap's current milestone
that's free and ready, and never one labelled lane:story or owner: claim it, build it on its branch with its tests,
open the pull request, watch its CI, merge it once it passes, and take the next. When the milestone has nothing
left for you, stop and tell me. You read the canon and the story; you never
write in uma-canon or uma-story, and never push either sync. When a packet needs a line of story it doesn't have,
open a lane:story issue naming the kind of piece, never the words, and build on the golden stand-in. Tell me only
what needs my hands or my word.
```

## Two machines and the private folders

- **uma-canon and uma-story aren't git.** Their one copy is the bucket, and the sync is three-way: `pull` brings the other
  side's changes and keeps yours, and `push` refuses a conflict until it's settled.
- **Code sessions pull and read.** They don't edit the canon or the story. When a packet finds a gap or a conflict in the
  canon, comment on the packet citing the page by path, tell the coordinating session, which takes it to the canon
  session, and carry on with what doesn't depend on it.
- **The story lane** works in `uma-story/books/` and `uma-story/golden/` through its own packets and gates, on the story
  machine. It pulls before and pushes after. A code machine pulls the story and never pushes it.
- **Nothing private goes public.** No canon or story text, names, places, plot, art or captures go into a public repo's
  commits, issues or pull requests (the roadmap's rule 4). All three games' repos are public.

## What only the owner does

- Sign in: `gh`, gcloud and Firebase, on each machine.
- Say yes in chat to a deletion, a take-down or making something public: one line, to a rule, never a list to review.
- Settle the canon in the canon session, and approve pictures in the gallery, whenever they choose to. Nothing in the
  code lane waits for either.
- Play the live games at each milestone's stop. That's the only testing the owner does (26 December), and no packet
  waits on the owner (27 December).
