# Sessions and paths · who writes what, where

> **Status: the story's home, 25 December 2026.** Four sessions: one canon session for the world all three books
> share, and one session per book. The books live in the story home: the private `uma-story` folder beside the repos
> (never in git) and its one cloud copy, `gs://uma-platform-content/uma-story/`, on one layout ([authoring](authoring.md));
> its `README.md` is the map. The creative canon is the private uma-canon workspace and its cloud copy. Platform's canon
> tools stay in `uma-platform/docs/canon/`.

## The short answer

- **Four sessions** (UC50). **Uma Story Canon** keeps the canon, the shared world-building, the structure and its
  tools, and each book's sync list. **Uma Farm Story, Uma Quest Story and Uma Cyberpunk Story** each own one book:
  they write its packets for ChatGPT and review what comes back.
- **Every game's folder looks the same:** the front (`README.md`, `BOOK.json`, `CANON.md`, `canon/`), the book in
  `book/`, and everything earlier in `archives/` (UC49).
- **One shared canon:** the private uma-canon workspace, read in the canon viewer, with one cloud copy that every session
  pulls and pushes ([a session's copy](#a-sessions-copy-of-the-canon)). Platform's canon tools are linked beside the books as `uma-story/books/canon/`. Each book session reads its game's `CANON.md` before its next packet, and
  asks the canon session for any change to the canon.
- **Roles and review (UC53).** The book session owns bases, structure, gates, authoring packets, and acceptance.
  An independent reviewer examines each new Story scope. The owner decides changes to canon and unresolved creative
  direction. The authoring and reviewer roles can be filled by an authorized human or agent.

## The four sessions

| | Uma Story Canon | Uma Farm Story | Uma Quest Story | Uma Cyberpunk Story |
|---|---|---|---|---|
| **Owns** | uma-canon, `uma-platform/docs/canon/` and `docs/ecosystem/`, the story home's `README.md`, every game's front and `archives/README.md`, the golden stories | `uma-story/books/farm/book/` | `uma-story/books/quest/book/` | `uma-story/books/cyberpunk/book/` |
| **Start here** | `canon/README.md`, the uma-canon pages | `farm/README.md`, `farm/CANON.md`, `farm/book/README.md` | `quest/README.md`, `quest/CANON.md` | `cyberpunk/README.md`, `cyberpunk/CANON.md` |
| **Writes** | UC calls and pages, shared world-building, standardization, the tools | Bibles, registers, kit and gates, packets, reviews, game handoffs | Same as the Farm | Same as the Farm |
| **Never** | A book's packets, a book's text | Another book, `books/canon/` | Another book, `books/canon/` | Another book, `books/canon/` |
| **Read it at** | http://127.0.0.1:4328 | The story viewer, http://127.0.0.1:4329/#/books/farm | http://127.0.0.1:4329/#/books/quest | http://127.0.0.1:4329/#/books/cyberpunk |
| **The game** | All three, read only | uma-farm | uma-quest | uma-cyberpunk |
| **Gates** | `names-check.mjs` | `book/kit/nb2-check.mjs` | `book/kit/qs1-check.mjs` | `kit/ne-check.mjs` (run from uma-cyberpunk with `node --import tsx`), `kit/rl-check.mjs`, `kit/uc43-check.mjs` |
| **History** | The canon bucket's versions | The story bucket's versions | The story bucket's versions | The story bucket's versions |
| **Where it stands** | One road, one release target (UC54–UC58), a home in git (UC59), and what the new editions brought in (UC63–UC72) | Lanternwell's first release is installed. Story work is open again (25 December). | The local slice list is cleared. Story work is open again (25 December). | UC43 is installed. The local approval was retired. Story work is open again (25 December). |

**The rebuild** (P260) has tracks for an atlas, the engine, the golden stories, stand-in art, relationships, and an RPG for
each game. It paused on 22 December (P276) and picked up again on 25 December. They write no book.
[The roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md) gives the order and links
every issue, and a session can log a canon call when a track needs one settled (UC61–UC68 came that way).

## What's shared, and where it lives

| What | Where | Who changes it |
|---|---|---|
| The cast, the parties, the relationships, the tiers | The roster; its handoff, read by the books' gates beside the books (`books/ranker-handoff/`) | The owner, in the roster. A change reaches every book that has taken it (a re-cut) |
| The books and the golden stories | The story home: `uma-story/` and `gs://uma-platform-content/uma-story/`, read in the story viewer (http://127.0.0.1:4329) or Uma Story (https://uma-platform.web.app/story) | Each book's session; the golden stories, the canon session |
| The creative canon | The private uma-canon workspace: `pages/` and `games/<game>/`, kept in `gs://uma-platform-content/canon/` and read in the canon viewer (http://127.0.0.1:4328) or Uma Canon (https://uma-platform.web.app/canon) | The canon session, on the owner's word, as a new UC call (UC50) |
| The enemy roster | `docs/canon/roster.json`, built by `roster.mjs` from Cyberpunk's accepted register | A UC call; each book fills the slots by id |
| The names | The Names page's signature lists in uma-canon; `names-check.mjs` reads them, and `docs/canon/names.json` keeps the copy the public checks read | The session that coins or renames a name |
| The tools | `docs/canon/`: `build.mjs`, `roster.mjs`, `names-check.mjs`, `fronts.mjs`, `move.mjs <plan>`; `tools/canon-viewer/` and `tools/story-viewer/` (each a viewer and a sync) | The canon session; every session pulls and pushes |

## Each session's sync items

Before planning, writing, drawing or reviewing a packet, every Story and Art session applies [UC75](http://127.0.0.1:4328/#/heroines/original-art-and-story) to the work and its creative references. Carry this rule in each brief.

| Session | Its packet | What it carries |
|---|---|---|
| **Uma Farm Story** | Done: the re-pin (W131). Open: NB2 with Part S first (UC41) | The roster: 130 to 90, factions to covens, General to Herald. Elements on every sheet; the elemental weakness battle steps; the Heroines’ relationship routes (UC37, UC68); the Relay to the Prism (with root-lore re-pinned); Spark; the player rule (no "he" in notes); the five city renames and Stillwell; the move to `farm/book/`; dates, each ending in a night, before marriage too (W10's first-kiss rule lifted), at the notch; Spark (UC44–UC47); every date night Ember, and she makes the move (UC48) |
| **Uma Quest Story** | One re-sync packet, one big run (UC42) | The 40 parties (40 castles crowned, 10 held as the powers' strongholds); the roster: 250 to 90 under its own ten powers; Queen, Herald, Lieutenant; the Crownbearer and the player rule; the Crownwheel; Vow and the rank perks; the Prism (four beats, one true ending); the Silencing, the Dimmed, the Mistress titles; the bound queens (UC7); the move to `quest/book/`; `names-check.mjs` clean; the notch everywhere; dates, each ending in a night; Heroines (UC44–UC47); every date night Ember, and she makes the move (UC48) |
| **Uma Cyberpunk Story** | One sync packet (UC43) | Generals to Heralds; the relationship lane (UC37, UC68); the Relay to the Prism (CN31, CN35) with four beats and a true ending; Morale over CN32's edge; Quest's words in E9 and R7; the move to `cyberpunk/book/` after the game's GH6 and GH7 import; officers become Heroines in its docs, and its game's label; dates on Free watches and shore leave, each ending in a night; the notch (UC44–UC47); every date night Ember, and she makes the move, the relationship lane's nights included (UC48) |

## A session's copy of the canon

| Step | How |
|---|---|
| **Sign in** | Nothing new: the owner's gcloud sign-in on this machine. The sync scopes gcloud to the `default` configuration and project `uma-rpg` with environment variables, and never changes the active account. If gcloud asks for a sign-in, the owner signs in; a session never does |
| **Get it** | From uma-platform, `node tools/canon-viewer/sync.mjs pull`: it makes the sibling `uma-canon` folder if it's missing, else brings in what changed |
| **Before work** | `sync.mjs status`, then `pull`. A pull keeps edits not pushed yet, and stops when a page changed on both sides |
| **After a change** | `sync.mjs push`. It stops while the bucket has changes this folder doesn't: pull first |
| **Read it** | The canon viewer on this machine (`node tools/canon-viewer/serve.mjs`, http://127.0.0.1:4328), or Uma Canon anywhere, signed in (https://uma-platform.web.app/canon) |
| **History** | The bucket keeps every earlier version of each file, and a deleted file for seven days |
| **Cloud sessions** | No canon: it never leaves the owner's sign-in |

## A session's copy of the story

The same steps, with the story's own commands. Run them from uma-platform.

| Step | How |
|---|---|
| **Get it** | `node tools/story-viewer/sync.mjs pull`: it makes the sibling `uma-story` folder if it's missing, else brings in what changed |
| **Before work** | `sync.mjs status`, then `pull`. A pull keeps edits not pushed yet, and stops when a file changed on both sides; verdicts merge item by item |
| **After a change** | `sync.mjs push`. It stops while the bucket has changes this folder doesn't: pull first |
| **Read it** | The story viewer on this machine (`node tools/story-viewer/serve.mjs`, http://127.0.0.1:4329), or Uma Story anywhere, signed in (https://uma-platform.web.app/story) |
| **Release it** | Each game's own release command, reading `uma-story/books/<game>` (the home's README lists them). Games never read the home |
| **History** | The bucket keeps every earlier version of each file, and a deleted file for seven days |

## How a change to the canon travels

```
The owner marks a page  →  the canon session edits the page
→  the canon viewer shows it at once
→  node tools/canon-viewer/sync.mjs push  →  Uma Canon shows it
→  node docs/canon/names-check.mjs  →  node docs/canon/fronts.mjs (after a book moves)
→  each book session pulls it (sync.mjs pull), and its next packet carries it
```

## roster notes

- **The roster's "Quest enemy board"** shaped the Farm's 130 Hollowed slots (W117). The roster's 90 slots replace it in
  every book; the board's label is a tidy-up for the platform later.
- **System names** (Arclight, Nacre, Cindervale, Far Meridian, Virelai) are Cyberpunk's systems and the roster's labels
  for every book's party roots and the roster's courts. Outside Cyberpunk they appear only in writers' tables.
