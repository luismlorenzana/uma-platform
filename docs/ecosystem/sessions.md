# Sessions

> **Status: 25 December 2026.** Who works where. Two lanes, on two machines: the code lane builds the games and the
> story lane writes them. A session's title says its job, so check yours before you write. The story lane's full plan is
> `uma-story/AUTHORING.md`, in the private story home.

## The short answer

- **Two lanes, never mixed.** The **code lane** takes every packet that isn't labelled `lane:story`, on the code machine,
  as [dispatch](dispatch.md) says. The **story lane** takes the `lane:story` packets, on the story machine, in the story
  home.
- **In the story lane,** ChatGPT writes the books and the golden stories, **Uma Story Review** (a Claude session)
  reviews and accepts them, and the owner leaves verdicts.
- **Uma Story Canon** keeps the canon and the story home's own pages.
- **Code sessions read the canon and the story, and never write in either.** A code packet that needs a line it doesn't
  have opens a `lane:story` issue.
- **Nobody writes in another's folder.** Ask the owning session, or leave a packet.

## The code lane

| Session | Takes | Works in | Merges |
|---|---|---|---|
| **One per packet,** on the code machine | Any open packet not labelled `lane:story` or `owner`, claimed on its issue with a comment and an empty `feat/<n>-<slug>` branch | The packet's repo; a step in another repo only where the packet names it | Its own, once CI passes |
| **The owner's packets** | Labelled `owner`: the calls, the picture and branch lists, and the launches | Prepared by any session, decided by the owner | On the owner's yes |

## The story lane

| Who | Works in | Does | Never |
|---|---|---|---|
| **ChatGPT,** one thread per lane: a book, or the golden stories | `uma-story/books/<game>/` and `uma-story/golden/<game>/`, through packets | Plans a packet, writes it, runs the gate, hands it back and pushes; keeps each book's own kit and gates | Accepts its own work; writes the games' code, the canon, or anything on GitHub |
| **Uma Story Review** (Claude), opened in `uma-story` | The packets' handbacks and reviews | Reviews every handback, accepts it or names the blockers, pins accepted states, and keeps the `lane:story` issues current by path and count | Writes the story, the code or the canon |
| **Uma Story Canon** (Claude), opened in uma-platform | `uma-canon`, `docs/canon`, `docs/ecosystem`, and the story home's own pages | Keeps the canon on the owner's word, and the lane's plan | A book's text |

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
| Picks the cast, tiers, parties and enemies | Their own roster tool; the result is the [neutral roster feed](../platform-app/neutral-roster.md) |
| Leaves verdicts on the story | The story viewer, or Uma Story signed in |
| Approves pictures | The [gallery](http://127.0.0.1:4323)'s review pages |
| Settles the canon | The canon's own pages |
| Decides the `owner` packets | Their issues |
| Plays | Each game before its launch, on the iPhone |

The owner runs no commands. A session that needs their hands asks for one thing, with its link.

## How work moves between sessions

| From | To | As |
|---|---|---|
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
| **The shared story world** | uma-platform | [The canon's README](../canon/README.md) |
| **Character art** | uma-art-authoring | Its `AGENTS.md`, then the [shared workflow](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/authoring.md) |

## Working side by side

- **Look before you commit.** `git status` first; leave every file you did not change.
- **Use a worktree** outside `~/workspace` for a branch, and remove it once merged.
- **One writer per folder.** An open packet's folder belongs to its run until it hands back.
- **Say what you proved.** Written, gated, accepted, released and launched are five different states.
- **Stop only what you started,** on the ports in [paths](paths.md#local-ports).
