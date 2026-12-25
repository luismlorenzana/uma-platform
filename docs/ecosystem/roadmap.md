# The roadmap

> **Status: 25 December 2026.** Development is unfrozen, on the owner's word. This page is the one plan for all the repos.
> Every live task is a GitHub issue in the repo it lands in. This page gives their order, and the rules every session
> shares. It replaces the old ledgers, listed [at the end](#what-this-replaces).

## The short answer

- **The canon lives in uma-canon, and the story in uma-story.** Each is a private folder, kept in step with a private bucket
  and readable signed in at [Uma Platform](https://uma-platform.web.app). Games never read either: they play released,
  checked packs from their own buckets.
- **Every Heroine has a story today.** When hers isn't written and released, the game plays its golden road: one complete
  road per game, from her introduction to life after her ending, for anyone (`uma-story/golden/`).
- **One engine, three games.** The rebuild picks up where it paused on 22 December. Its saved work lands in order, then
  `/next` goes live in each game on the owner's yes.
- **The live editions** (Lanternwell, Elarion, the Campaign Edition) take the two-party release and fixes. **The old
  editions** (the Valley, Concord, the four-act ranked campaign) take fixes only, and retire on the owner's yes.
- **Tasks are issues.** Labels give the track, the game, the size, and `owner` when it needs the owner's word or eye.

## Where things live

| What | Where | How a session gets it |
|---|---|---|
| **The canon** | `uma-canon/`, and `gs://uma-platform-content/canon/` | `node tools/canon-viewer/sync.mjs pull`, then http://127.0.0.1:4328 |
| **The books, golden roads, reports and verdicts** | `uma-story/`, and `gs://uma-platform-content/uma-story/` | `node tools/story-viewer/sync.mjs pull`, then http://127.0.0.1:4329 |
| **What a game plays** | Each game's content bucket | Each game's release command; the golden packs with `node packages/stand-in-story/scripts/publish.ts` |
| **Tasks** | GitHub issues, in each repo | `gh issue list -R luismlorenzana/<repo> --label track:<track>` |
| **Rules and calls** | The doc each one changes: the canon in uma-canon, shared rules in `docs/`, a game's design in its own docs | Read the doc; code and tests cite docs, never record ids |
| **The order of work** | This page | Change it in the same pull request that changes the order |

Labels, in every repo: `track:rebuild`, `track:rpg`, `track:live`, `track:story`, `track:canon`, `track:art`,
`track:platform`; `game:farm`, `game:quest`, `game:cyberpunk`, `game:all`; `size:S` (an hour or two), `size:M` (a day or
so), `size:L` (several days); `owner`, `land-or-close`, `parked`.

## The order

1. **Land the rebuild's saved work** ([#238](https://github.com/luismlorenzana/uma-platform/issues/238)), in this order:
   - the temperaments, into the golden roads ([#234](https://github.com/luismlorenzana/uma-platform/issues/234))
   - engine 0.3.2 ([#235](https://github.com/luismlorenzana/uma-platform/issues/235))
   - Life 0.6.1 ([#236](https://github.com/luismlorenzana/uma-platform/issues/236))
   - stand-in art 0.3.1 ([#237](https://github.com/luismlorenzana/uma-platform/issues/237))
   - each game's `/next`: Farm ([Farm #255](https://github.com/luismlorenzana/uma-farm/issues/255)), Quest ([Quest #66](https://github.com/luismlorenzana/uma-quest/issues/66)) and Cyberpunk ([Cyberpunk #203](https://github.com/luismlorenzana/uma-cyberpunk/issues/203))

   Then **the owner's yes** to link `/next` in the three games.
2. **The RPGs**, each on its game's slice:
   - the Farm's petals ([Farm #256](https://github.com/luismlorenzana/uma-farm/issues/256)), then the Hollow's balance ([Farm #257](https://github.com/luismlorenzana/uma-farm/issues/257))
   - Quest's boss ([Quest #72](https://github.com/luismlorenzana/uma-quest/issues/72))
   - Cyberpunk's picket ([Cyberpunk #205](https://github.com/luismlorenzana/uma-cyberpunk/issues/205))

   A merge redeploys a live game, so play each piece first and keep it unlinked.
3. **The two-party release** in the live editions. Quest goes first: [Quest #68](https://github.com/luismlorenzana/uma-quest/issues/68), then [Quest #70](https://github.com/luismlorenzana/uma-quest/issues/70) and [Quest #69](https://github.com/luismlorenzana/uma-quest/issues/69), then
   [Quest #71](https://github.com/luismlorenzana/uma-quest/issues/71). Then the Farm ([Farm #260](https://github.com/luismlorenzana/uma-farm/issues/260), then [Farm #261](https://github.com/luismlorenzana/uma-farm/issues/261), [Farm #259](https://github.com/luismlorenzana/uma-farm/issues/259) and [Farm #258](https://github.com/luismlorenzana/uma-farm/issues/258)) and Cyberpunk
   ([Cyberpunk #207](https://github.com/luismlorenzana/uma-cyberpunk/issues/207), [Cyberpunk #208](https://github.com/luismlorenzana/uma-cyberpunk/issues/208) and [Cyberpunk #211](https://github.com/luismlorenzana/uma-cyberpunk/issues/211)) go side by side.
   A game is done when a player can meet and court each of the ten, book a date on any day and reach every ending, on the
   installed app, with an accepted receipt behind every line of story.
4. **The books**, beside all of it:
   - the owner's yes or no on the alignment report's proposals ([#241](https://github.com/luismlorenzana/uma-platform/issues/241))
   - the Farm's book ([Farm #267](https://github.com/luismlorenzana/uma-farm/issues/267)), Quest's chapters ([Quest #73](https://github.com/luismlorenzana/uma-quest/issues/73)), and Cyberpunk's two parties ([Cyberpunk #213](https://github.com/luismlorenzana/uma-cyberpunk/issues/213))
   - the golden roads' missing pieces ([#240](https://github.com/luismlorenzana/uma-platform/issues/240))
   - Life reading place names from the pack ([#239](https://github.com/luismlorenzana/uma-platform/issues/239))
5. **Art and the look:**
   - the look's phone run ([#247](https://github.com/luismlorenzana/uma-platform/issues/247)), then its pipeline ([#248](https://github.com/luismlorenzana/uma-platform/issues/248))
   - sprites ([#249](https://github.com/luismlorenzana/uma-platform/issues/249), [#250](https://github.com/luismlorenzana/uma-platform/issues/250), [#251](https://github.com/luismlorenzana/uma-platform/issues/251), [#255](https://github.com/luismlorenzana/uma-platform/issues/255))
   - each game's Base Art ([Farm #262](https://github.com/luismlorenzana/uma-farm/issues/262), [Cyberpunk #209](https://github.com/luismlorenzana/uma-cyberpunk/issues/209), [Cyberpunk #210](https://github.com/luismlorenzana/uma-cyberpunk/issues/210))
   - expressions ([art #64](https://github.com/luismlorenzana/uma-art-authoring/issues/64))
6. **Live care:**
   - Cyberpunk's pictures first, since none load today ([Cyberpunk #204](https://github.com/luismlorenzana/uma-cyberpunk/issues/204))
   - the Farm's saves and release notes ([Farm #264](https://github.com/luismlorenzana/uma-farm/issues/264)) and its farm-work feedback ([Farm #265](https://github.com/luismlorenzana/uma-farm/issues/265))
   - the owner's iPhone review ([Farm #263](https://github.com/luismlorenzana/uma-farm/issues/263))
7. **Retire the old editions**, each once its saves are inventoried and the owner says so: the Valley ([Farm #266](https://github.com/luismlorenzana/uma-farm/issues/266)),
   Concord ([Quest #74](https://github.com/luismlorenzana/uma-quest/issues/74)) and the ranked campaign ([Cyberpunk #212](https://github.com/luismlorenzana/uma-cyberpunk/issues/212)).

**Land or close** when there's a gap: [#252](https://github.com/luismlorenzana/uma-platform/issues/252), [Quest #67](https://github.com/luismlorenzana/uma-quest/issues/67), [Cyberpunk #206](https://github.com/luismlorenzana/uma-cyberpunk/issues/206), [art #63](https://github.com/luismlorenzana/uma-art-authoring/issues/63). **The platform:** Windows test
failures ([#246](https://github.com/luismlorenzana/uma-platform/issues/246)). **Parked**, on the owner's word: sound ([#253](https://github.com/luismlorenzana/uma-platform/issues/253)); push and parcels ([#254](https://github.com/luismlorenzana/uma-platform/issues/254)); accessibility
and a browser playthrough in CI ([Farm #268](https://github.com/luismlorenzana/uma-farm/issues/268)); the stored DLC tiers T5 to T8 (nothing already made is deleted);
and uma-rpg, uma-racer and uma-puzzle (no work since November).

## The owner's calls

Every issue labelled `owner`. Open on 25 December:

| Call | Issue |
|---|---|
| Put `/next` live in the three games | [#238](https://github.com/luismlorenzana/uma-platform/issues/238) |
| The alignment report's 13 proposals | [#241](https://github.com/luismlorenzana/uma-platform/issues/241) |
| The ninety foe souls, Life's open questions, and the picks below | [#242](https://github.com/luismlorenzana/uma-platform/issues/242) |
| uma-platform is public, but its docs call it private | [#243](https://github.com/luismlorenzana/uma-platform/issues/243) |
| Delete the old bucket folders | [#244](https://github.com/luismlorenzana/uma-platform/issues/244) |
| Open Uma Story signed in | [#245](https://github.com/luismlorenzana/uma-platform/issues/245) |
| The look on the phone, and the Farm's iPhone review | [#247](https://github.com/luismlorenzana/uma-platform/issues/247), [Farm #263](https://github.com/luismlorenzana/uma-farm/issues/263) |
| Retire the Valley, Concord and the ranked campaign | [Farm #266](https://github.com/luismlorenzana/uma-farm/issues/266), [Quest #74](https://github.com/luismlorenzana/uma-quest/issues/74), [Cyberpunk #212](https://github.com/luismlorenzana/uma-cyberpunk/issues/212) |

### The picks to judge by playing

On 21 December the owner said "keep working through everything", so the tracks built with their own picks. None
has the owner's own yes yet, and each is kept in one place so it's cheap to change:

| Track | The picks |
|---|---|
| **The Farm's RPG** | The coloured lantern · the stained-glass look · a boss beaten about three times in four |
| **Quest's RPG** | A flirt can take a Heroine out of the fight · one shared level for all 200 · the joking stops only for crownings and the Dimmed |
| **Cyberpunk's RPG** | No dice · Act III's ten as two fives · one fixed view · one crew level |
| **Relationships and calendar** | Loving more than one, openly · four visits and an evening a day · dates you play · a mood you read · a rite for each world |
| **Where they met** | In Cyberpunk you're a voice on her channel until the ship arrives |

## The bar for a new edition

### The first ten minutes

The atlas's first pass (21 December) found that all three games read as web forms, the first fights win themselves, and
the calendar and the Heroines are locked or empty for a long while. So every new edition is held to this, from the title,
with a new save:

| By minute | The player has | Track |
|---|---|---|
| **2** | Played a full-screen scene with a face, a place and a choice that got its own answer | Engine, story, art |
| **5** | Won a fight they could have lost, against a foe they can see, using the game's own trick | That game's RPG |
| **8** | Met a Heroine, seen her page, and found something to do with her today on the calendar | Life |
| **10** | Never met a word nobody explained | All of them |

- **Sound is parked**. The new editions ship silent, behind one switch that's off, and every moment has to read
  without it.
- **Teaching:** each track teaches its own system, in play, the first time it matters.
- **Words:** no internal or leftover word on a player's screen.

### How we know what's built

[The atlas](../atlas/README.md) runs each game, walks every route at phone size and grades what it finds. A grade comes
from a run, never from a plan or a pull request:

| Grade | Means | Needs |
|---|---|---|
| **0 · Missing** | Only in a document | Nothing in the code |
| **1 · Rules** | The logic exists | A test that passes |
| **2 · On screen** | A player can reach it from the title | A capture and the steps to get there |
| **3 · Playable** | It works from start to finish, and survives a reload | A recorded run |
| **4 · Full** | Every Heroine, place or foe it should cover | The count, against the canon |
| **5 · Polished** | Feels like a finished game | The owner's yes |

## Rules for every session

1. **Read first:** the repo's CLAUDE.md and AGENTS.md, this page, your issue, and the canon pages it names.
2. **Work on a branch, through a pull request** (`feat/…`, `fix/…`, `docs/…`), never on `main`. Merge your own once CI
   passes, with `Closes #n` in its description. Keep pull requests small and whole.
3. **A merge to a game's `main` deploys it.** New code loads on demand under `/next`, isn't linked from the live game, and
   never touches a live save. The first load stays under 180 KB. Play RPG and `/next` pieces before merging, and anything
   players would see goes to the owner first.
4. **Private stays private.** uma-platform, uma-farm, uma-cyberpunk, uma-art-authoring and uma-story-authoring are public
   on GitHub: no canon or story text, names, art or captures in their commits, issues or pull requests. Cite the canon and
   the story by path. Owner-private art is off limits to every agent, always.
5. **The lines hold everywhere**: every woman an adult, nothing explicit, her own yes.
6. **Shared limits.** uma-quest is private, so its CI runs on a monthly allowance. GitHub's API allows 5,000 requests an
   hour for everyone together. Check locally first, watch one run at a time (`gh run watch --interval 60`), and never loop
   over `gh`.
7. **Read only the eight Uma folders, and never commit history** ("Where a session may read" in every CLAUDE.md). The
   read guard in each folder's `.claude/` enforces both, and its refusal is final (`tools/claude-guard/`).
7. **Stay inside the workspace.** Read only the Uma folders (the three games, uma-platform, uma-canon, uma-story,
   uma-art-authoring and uma-story-authoring), and leave git history unread. Each repo's CLAUDE.md says so.
8. **Stop every server you start.** Run the tests for what you changed, and the full suite before a pull request.
9. **Decide and log it.** The owner prefers a decision with a reason over a question. Log it in the decisions, and ask
   only for what needs the owner's eye.
10. **New work is a new issue** in the repo it lands in, with a track, a game and a size.

### On this PC

| Need | How |
|---|---|
| **Node** | 22 |
| **Installing** | `NODE_AUTH_TOKEN=$(gh auth token) pnpm install --frozen-lockfile` |
| **gcloud** | Scope every command: `CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`. Never `gcloud config set` |

## What this replaces

The old ledgers were deleted on 25 December, once every live item in them was an issue. Packets still being worked are
quoted inside their issue.

| Repo | Removed |
|---|---|
| **uma-platform** | `docs/roadmap.md`, `docs/handoff/`, `docs/ecosystem/program.md` (the rebuild's board), `docs/ecosystem/paused/`, `docs/ecosystem/initiatives.md`, `docs/new-apps/`, `docs/sibling/phases.md` |
| **uma-farm** | `docs/roadmap.md` and its page, `docs/handoff/`, `docs/three-game-ledger.md`, `docs/three-game-rollout.md`, `docs/rollout-session-prompts.md` |
| **uma-quest** | `docs/roadmap.md` and its page, `docs/tasks/`, `docs/three-game-ledger.md`, `docs/three-game-rollout.md`, `docs/rollout-session-prompts.md` |
| **uma-cyberpunk** | `docs/handoff/`, `docs/three-game-ledger.md`, `docs/three-game-rollout.md`, `docs/rollout-session-prompts.md` |

The two decision logs went as well, this repo's `docs/decisions.md` and uma-cyberpunk's: each live rule now sits in the
doc it changed, and code and tests cite those docs.
