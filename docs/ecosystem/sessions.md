# Sessions

> **Status: 27 December 2026.** Who works where. Two lanes, on two machines: the code lane builds the games and the
> story lane writes them. A session's title says its job, so check yours before you write. The story lane's full plan is
> `uma-story/AUTHORING.md`, in the private story home.

## The short answer

- **Two lanes, never mixed.** The **code lane** takes every packet that isn't labelled `lane:story`, on the code machine,
  as [dispatch](dispatch.md) says. The **story lane** takes the `lane:story` packets, on the story machine, in the story
  home.
- **In the story lane,** ChatGPT writes the books and the golden stories, **Uma Story Review** (a Claude session)
  reviews and accepts them, and the owner leaves verdicts.
- **Uma Story Canon** keeps the canon, the canon and story viewers and apps, and publishing.
- **Uma Overseer** keeps the plan: the roadmap, the packets and the prompts, and directs the other sessions.
- **Code sessions read the canon and the story, and never write in either.** A code packet that needs a line it doesn't
  have opens a `lane:story` issue.
- **Nobody writes in another's folder.** Ask the owning session, or leave a packet.

## The code lane

| Session | Takes | Works in | Merges |
|---|---|---|---|
| **One per packet,** on the code machine | Any open packet not labelled `lane:story`, claimed on its issue with a comment and an empty `feat/<n>-<slug>` branch | The packet's repo; a step in another repo only where the packet names it | Its own, once CI passes |

There are no owner packets (the owner, 27 December). Sessions decide, with the reason in the doc it changes. A
deletion, a take-down or making something public waits only for the owner's one-line yes in chat, which the
coordinating session asks for.

## The story lane

| Who | Works in | Does | Never |
|---|---|---|---|
| **ChatGPT,** one thread for the long runs, in the order `uma-story/AUTHORING.md` gives | `uma-story/books/<game>/` and `uma-story/golden/<game>/`, through packets | Plans a packet, writes it, runs the gate, hands it back and pushes; keeps each book's own kit and gates | Accepts its own work; writes the games' code, the canon, or anything on GitHub |
| **Uma Story Review** (Claude), opened in `uma-story` | The packets' handbacks and reviews | Reviews every handback, accepts it or names the blockers, pins accepted states, and keeps the `lane:story` issues current by path and count | Writes the story, the code or the canon |
| **Uma Story Canon** (Claude), opened in uma-canon | `uma-canon`, `docs/canon`, the canon and story viewers and apps, and the story home's `README.md` and `CLAUDE.md` | Keeps the canon on the owner's word, each book's "Canon changes to carry", and publishing: both syncs | The plan, or a book's text |
| **Uma Overseer** (Claude), opened in uma-canon | The roadmap, dispatch, sessions, delivery and story-authoring pages in `docs/ecosystem`, the packets on GitHub, `uma-story/AUTHORING.md` and `AGENTS.md`, and the prompts | Keeps the plan, writes and labels the packets, checks the work by its pull requests, handbacks and reviews, and takes a clash with the canon to the owner | Game code, story text or the canon |

A code session never writes in a book or the canon. The story lane never waits for code: the golden roads and campaign
stand in for a story until it's accepted.

## ChatGPT's art lanes

| Lane | Works in | Starts from | Hands over |
|---|---|---|---|
| **Character art,** by outfit or category | `uma-art-authoring/content/<game>/` | The game's art guide and the board's checklist | A review page, then the approved album version |
| **Publishing art** | The art publisher | An approval, and the owner's word | A readback |
| **Art rules and reviews** | `uma-art-authoring` | Its `AGENTS.md` | A pull request |

## The owner

| Does | Where |
|---|---|
| Decides the cast | Names go in the canon, through Uma Story Canon. The [neutral roster feed](../platform-app/neutral-roster.md) keeps the placements, parties and relationships as they stood on 23 December |
| Leaves verdicts on the story | The story viewer, or Uma Story signed in |
| Approves pictures, whenever they choose to; nothing waits for it | The [gallery](http://127.0.0.1:4323)'s review pages |
| Settles the canon | The canon's own pages |
| Says yes to a deletion, a take-down or making something public | One line in chat, to a rule |
| Plays the live games: the only testing they do | Each game's production site, at every milestone's stop |

The owner runs no commands. A session that needs their hands asks for one thing, with its link.

## How work moves between sessions

| From | To | As |
|---|---|---|
| A session's clash with the canon | Uma Overseer | Which side is wrong: the canon goes to the owner, and a packet, plan or prompt is fixed |
| The owner's idea about the shared world | Uma Story Canon | The pages, pushed, and a row in each book's `CANON.md` |
| The canon | The story lane | A row in `CANON.md`; the next packet carries it |
| The canon | A game's code | The packets cite canon pages by path; a canon change that moves a packet updates its issue |
| ChatGPT | Uma Story Review | A handback in the packet's folder |
| Uma Story Review | ChatGPT | A review that names the blockers, or an acceptance |
| A book | Its game | Accepted text, which the packs compile ([#276](https://github.com/luismlorenzana/uma-platform/issues/276)) |
| A game | The story lane | A `lane:story` issue naming the kind of piece it needs, never the words |
| A game | uma-platform | "Both apps:" for shared code ([change protocol](../change-protocol.md)) |
| The roster feed | Books, albums, games | An export with a revision number; each one takes it on purpose |

## Starting a new session

| For | Open in | Then |
|---|---|---|
| **A code packet,** on the code machine | uma-platform, or the packet's repo | [The code prompt](dispatch.md#starting-a-code-session) |
| **ChatGPT's story writing,** on the story machine | uma-story | The ChatGPT prompt in `uma-story/AUTHORING.md` |
| **Uma Story Review,** on the story machine | uma-story | The review prompt in `uma-story/AUTHORING.md` |
| **The shared story world,** Uma Story Canon | uma-canon | Its `CLAUDE.md`, then [the canon's README](../canon/README.md) |
| **The plan,** Uma Overseer | uma-canon | Its `CLAUDE.md`, then [the roadmap](roadmap.md) and `uma-story/AUTHORING.md` |
| **Character art** | uma-art-authoring | Its `AGENTS.md`, then the [shared workflow](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/authoring.md) |

## Working side by side

- **Look before you commit.** `git status` first; leave every file you did not change.
- **Use a worktree** outside `~/workspace` for a branch, and remove it once merged.
- **One writer per folder.** An open packet's folder belongs to its run until it hands back.
- **Say what you proved.** Written, gated, accepted, released and launched are five different states.
- **Stop only what you started,** on the ports in [paths](paths.md#local-ports).
