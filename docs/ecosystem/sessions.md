# Sessions

> **Status: 21 December 2026.** Who works where. A session's title says its job: check yours before you write. The story
> sessions' full split is canon (UC50, [sessions and paths](../canon/pages/sessions.md)).

## The short answer

- **Four Claude sessions keep the story:** one for the canon, one per book.
- **The rebuild is paused** (P276, 22 December). Eight Claude sessions were on it (P260), with a program session keeping their board.
- **ChatGPT writes the books and draws the characters,** in its own threads. It also built the live editions; the program
  recommends it stops writing game code, and that word is the owner's.
- **The uma-platform session** keeps the shared packages, the Platform app, the Ranker, master data and code-drawn art.
- **Nobody writes in another's folder.** Ask the owning session, or leave a packet.

## Claude's sessions

| Session | Owns | Reads first | Never |
|---|---|---|---|
| **Uma Story Canon** | `docs/canon`, `docs/ecosystem`, the story tree's structure, each game's front | [The canon](../canon/README.md), [all calls](../canon/pages/calls.md) | A book's packets or text |
| **Uma Farm Story** | `content/farm/book/` | `farm/README.md`, `farm/CANON.md`, `farm/book/README.md` | Another book, the canon, uma-farm's code |
| **Uma Quest Story** | `content/quest/book/` | `quest/README.md`, `quest/CANON.md` | Another book, the canon, uma-quest's code |
| **Uma Cyberpunk Story** | `content/cyberpunk/book/` | `cyberpunk/README.md`, `cyberpunk/CANON.md`, `cyberpunk/book/status.json` | Another book, the canon, uma-cyberpunk's code |
| **uma-platform** (opened when needed) | This repo's packages, apps, scripts and the roadmap | [CLAUDE.md](../../CLAUDE.md), [handoff](../handoff/README.md) | A game's story; character art |

## The rebuild's sessions

**Paused since 22 December** ([where it stopped](paused/README.md)). They ran on the owner's Mac. [The board](program.md) is the live list, and only the program session edits it.

| Session | Owns | Merges |
|---|---|---|
| **The program session** | `docs/ecosystem/program.md`, the shared rules, playing each milestone. It can log a canon call a track needs (UC61–UC68) | The RPGs' milestones, once it has played them |
| **Uma Atlas** | `tools/atlas`, [docs/atlas](../atlas/README.md) | Its own |
| **Uma Engine** | `packages/engine`, each game's `/next` shell, [contracts](contracts.md) | Its own |
| **Uma Stand-in Story** | `packages/stand-in-story` | Its own |
| **Uma Stand-in Art** | `packages/stand-in-art` | Its own |
| **Uma Life** | `packages/life`, [docs/life](../life/definition.md) | Its own |
| **Uma Farm RPG, Uma Quest RPG, Uma Cyberpunk RPG** | That game's `docs/rpg`, its battle package and `apps/web/src/rpg` | Never themselves: the program session does |

None of them writes in a book or the canon's pages. A book's session never waits for them: a real story replaces its stand-in when
it lands (UC62).

The five sessions in the first table open in `~/workspace/uma-platform`. The four story sessions are linked in the Claude app, so each one can message
the others.

**Older sessions, idle since November or earlier:** a sprite session in `uma-art-authoring`, the CG viewer (`uma-cg`),
the asset viewer (`uma-renderer`), and a Windows setup session. None owns anything in this map.

## ChatGPT's threads

ChatGPT's threads come and go; what matters is the lane each one is in. Its working copies are its own, and the packet
says where the result goes.

| Lane | Works in | Starts from | Hands over |
|---|---|---|---|
| **A live edition's fixes**, one per game | That game's repo, on a branch | Its queue, and the shared [rollout plan](https://github.com/luismlorenzana/uma-quest/blob/main/docs/three-game-rollout.md) | A pull request; the ledger, updated in all three repos |
| **A book's writing**, one per book | `content/<game>/book/packets/<ID>/` and `text/` | The packet's `prompt.md` | `handback/`, with the gate's output and its own review |
| **Story review** | The same packet folder, reading only | A handback | A verdict the book's session turns into a receipt, or named blockers |
| **Uma Roster Identity Cutover** | An isolated `uma-platform` worktree and the dedicated Ranker cloud store | [UC73](../canon/pages/heroines.md) and the [cutover runbook](../platform-app/roster-identity.md) | The shared canon roster and neutral game, story and art export |
| **Character art**, by outfit or category | `uma-art-authoring/content/<game>/` | The game's art guide and the board's checklist | A review page; then the approved album version |
| **Publishing** | The game's publisher, or the art publisher | An accepted receipt or approval, and the owner's word | A readback |
| **Rules, reviews and tools** | `uma-art-authoring`, `uma-story-authoring` | Each repo's `AGENTS.md` | A pull request |

## The owner

| Does | Where |
|---|---|
| Picks the cast, tiers, parties and enemies | The [Ranker](https://uma-platform.web.app/ranker) |
| Approves pictures | The [gallery](http://127.0.0.1:4323)'s review pages |
| Settles the canon | [What to settle next](../canon/pages/calls.md#next-to-settle-with-the-owner) |
| Plays | The three installed apps |

The owner runs no commands. A session that needs their hands asks for one thing, with its link.

## How work moves between sessions

| From | To | As |
|---|---|---|
| The owner's idea about the shared world | Uma Story Canon | A new UC call, the pages, a commit, a message to the books |
| The canon | A book | A row in `CANON.md`; the book's next packet carries it |
| The canon | A game's code | The second table in `CANON.md`; the game's session decides when |
| A book | ChatGPT | One packet: `packets/<ID>/README.md` and `prompt.md` |
| A book | Its game | A receipt or an accepted handback, and a note of what is new |
| A game | Its book | A request naming its packet and the exact slice it needs |
| A game | uma-platform | "Both apps:" for shared code ([change protocol](../change-protocol.md)) |
| The Ranker | Books, albums, games | An export with a revision number; each one takes it on purpose |

## Starting a new session

| For | Open in | Then read |
|---|---|---|
| **The shared story world** | uma-platform | [The canon's README](../canon/README.md) |
| **One book** | uma-platform, or its game's repo | `content/story-authoring/README.md` in the game, or `uma-story-authoring/content/<game>/README.md` |
| **One game's code** | That game's repo | Its `AGENTS.md`, then its queue ([games](games.md)) |
| **Character art** | uma-art-authoring | Its `AGENTS.md`, then the [shared workflow](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/authoring.md) |
| **Shared code or the Platform app** | uma-platform | [AGENTS.md](../../AGENTS.md), then the [handoff](../handoff/README.md) |

## Working side by side

- **Look before you commit.** `git status` first; leave every file you did not change.
- **Use a worktree** outside `~/workspace` for a branch, and remove it once merged.
- **One writer per folder.** An open packet's folder belongs to its run until it hands back.
- **Say what you proved.** Written, gated, accepted, staged and live are five different states.
- **Stop only what you started,** on the ports in [paths](paths.md#local-ports).
