# The Uma ecosystem

> **Status: 29 December 2026.** How the three Uma games, their shared canon, their stories and their art fit together:
> every repo, folder, session and release route. The dated facts here are a snapshot; each page names the file that
> stays current. Read it as pages at http://127.0.0.1:4401/ecosystem/site/ (the launch configuration `docs`), or open
> [site/index.html](site/index.html).

<div class="pillars">
<div class="pillar farm"><div class="kicker">Uma Farm</div><div class="big">A city's year</div><div class="line">Life sim and romance, magical girls by night</div><ul><li>Repo <b>uma-farm</b> · uma-farm.web.app</li><li>Book <b>uma-story/books/farm</b></li><li>Story session <b>Uma Farm Story</b></li><li>Art universe <b>farm-life</b></li></ul><div class="state">Live: the bond half, since M2’s stop · building M3</div></div>
<div class="pillar quest"><div class="kicker">Uma Quest</div><div class="big">The road</div><div class="line">A sword-and-sorcery road through five kingdoms</div><ul><li>Repo <b>uma-quest</b> · uma-quest.web.app</li><li>Book <b>uma-story/books/quest</b></li><li>Story session <b>Uma Quest Story</b></li><li>Art universe <b>high-fantasy</b></li></ul><div class="state">Live: the bond half, since M2’s stop · building M3</div></div>
<div class="pillar cyber"><div class="kicker">Uma Cyberpunk</div><div class="big">The ship</div><div class="line">Ship life and tactical battles in five systems</div><ul><li>Repo <b>uma-cyberpunk</b> · uma-cyberpunk.web.app</li><li>Book <b>uma-story/books/cyberpunk</b></li><li>Story session <b>Uma Cyberpunk Story</b></li><li>Art universe <b>cyberpunk</b></li></ul><div class="state">Live: the bond half, since M2’s stop · building M3</div></div>
</div>

## The short answer

- **Three games, one original cast.** The owner conceives each character and we develop their stories and art for Uma. The [neutral roster feed](../platform-app/neutral-roster.md) carries their placements, parties, and relationships. Follow the [original authoring rule](http://127.0.0.1:4328/#/heroines/original-art-and-story).
- **One canon.** What the stories share lives in the sibling uma-canon workspace. [Platform tools and release data](../canon/README.md) support the books.
- **Three books.** Each game's story is its own book in the private story tree, with its own session, gate and receipts
  ([story authoring](story-authoring.md)).
- **One art checkout.** Every look, face, splash and sprite is made and approved in `uma-art-authoring`, then published
  to the private Platform storage the games read ([art authoring](art-authoring.md)).
- **Four things ship separately:** code, story, art and master data. A game's story reaches it only as a checked
  pack, and its pictures only with a separate art approval ([releases](delivery.md)).
- **The new release.** On 25 December the owner wiped the live games, to build all three anew on the shared libraries,
  with Parties 1 and 2 first. The [roadmap](roadmap.md) gives the slices, and [dispatch](dispatch.md) how a session
  takes a packet. M1, M2 and M3 are closed, and M3, the battle half, went live on 30 December. **M4, the pillars, is
  current**: every open code issue sits in a GitHub milestone, and unplanned work goes in the current one. Each game is live as far as the milestones have taken it
  ([games](games.md)).

## How it flows

```text
  THE OWNER                 picks the cast, tiers, parties and enemies; approves art; plays
      │
      ▼
  THE ROSTER FEED           names, placements, parties ──► pnpm roster:pull ──► Story and Art Authoring

  THE CANON                 what all three stories share: the pages, the roster, the names
  uma-canon ──► each book's CANON.md: what its book and its game still carry

  STORY   book session plans and packets ─► ChatGPT writes ─► gate ─► accepted ─► packs ─► game bucket
  ART     brief ─► ChatGPT draws ─► the owner approves the exact picture ─► publisher ─► platform bucket / master data
  DATA    importer ─► candidate ─► read-back ─► latest ─► every game
  CODE    branch ─► pull request ─► CI ─► a merge to main deploys nothing for a game; production changes only at a milestone's stop

  THE GAMES   uma-farm · uma-quest · uma-cyberpunk   live at each milestone's stop; each new game reads its packs,
              its art and master data through its own signed-in API, and pins what a save started with
```

## Who owns what

| Thing | Its one home | Who changes it |
|---|---|---|
| **The cast, tiers, parties, relationships, enemy picks** | The [neutral roster feed](../platform-app/neutral-roster.md); mirrored at `uma-platform/content/authoring/neutral-roster/v2.json` | The owner decides. Names are the canon's (Uma Story Canon), and `pnpm roster:build` ([#400](https://github.com/luismlorenzana/uma-platform/issues/400)) carries them into the feed. The rest stays as it stood on 23 December |
| **The shared story canon** | `uma-canon`, kept in `gs://uma-platform-content/canon/`; its tools in [docs/canon](../canon/README.md) | The Uma Story Canon session, on the owner's word |
| **A game's story** | `uma-story/books/<game>/book/`, kept in `gs://uma-platform-content/uma-story/` | The story lane: ChatGPT writes, Uma Story Review accepts |
| **A game's golden roads and campaign** | `uma-story/golden/<game>/` | The canon session; every Heroine and chapter without its own released story plays them |
| **A game's rules, screens and saves** | That game's repo | That game's sessions |
| **Character art** | `uma-art-authoring/content/<game>/roster/` | ChatGPT draws; the owner approves |
| **Pixel art, HD-2D kits, the shared app, master data** | uma-platform's packages | The uma-platform session |
| **Where the three games stand** | The [roadmap](roadmap.md) and each game's issues | Whichever session ships, in the same pull request |
| **Every path and command** | [paths.json](paths.json) | Whoever moves something, in the same commit |

## The pages

| Page | What it answers |
|---|---|
| [Games](games.md) | What each game is, how it plays, what's left of the old one, and what the new ones share |
| [The roadmap](roadmap.md) | The new release's slices and the books party by party, the launch bar, the rules every session shares, and every packet |
| [The place you run](place.md) | Upkeep and gathering for all three games: what other games do, what goes wrong, the rules, and each game's loop |
| [The pillars, side by side](alignment.md) | M4's audit: the four pillars, upkeep, gathering, progression and the endgame across the three games, each cell's verdict, and a packet for every gap |
| [The four pillars, whole](pillars.md) | M5's spec, the owner's word of 31 December: bonds, the farm, the base and the fight in every game, every call with its id, and every packet |
| [Dispatch](dispatch.md) | Setting up a machine, taking a packet, and working side by side with other sessions |
| [Contracts](contracts.md) | The technical shapes all three games share: packs, scenes, art, saves, bonds and battles |
| [Story authoring](story-authoring.md) | The story repo, the books, packets, gates, slices, receipts and importers |
| [Art authoring](art-authoring.md) | The art repo, albums, outfit slots, expressions, approval and publishing |
| [Releases](delivery.md) | How code, story, art, data and packages each go live, and how to go back |
| [Sessions](sessions.md) | Every Claude and ChatGPT session: what it owns, where it works, what it hands over |
| [Paths](paths.md) | Every repo, folder, link, site, port, bucket, package and command |
| [The canon](http://127.0.0.1:4328/#/index) | The story canon itself |

## Rules that hold everywhere

- **Private content never goes in git.** The creative canon is the sibling uma-canon folder and its one cloud copy,
  `gs://uma-platform-content/canon/`. The books and golden stories are the sibling uma-story folder and
  `gs://uma-platform-content/uma-story/`. Drafts, art, cast data and receipts stay in the git-ignored `content/` folders.
- **uma-platform, uma-farm, uma-cyberpunk and uma-art-authoring are public.** They get code and paths:
  never a story line, a character's name or a picture.
- **Every character is an adult.** The lines are in the canon ([original authoring](http://127.0.0.1:4328/#/heroines/the-lines)).
- **Owner-private art is off limits to every agent.** Never open, search or describe it; the rule is in both authoring
  repos' `AGENTS.md`.
- **Never change the active Google Cloud account.** Scope each command, as [CLAUDE.md](../../CLAUDE.md) says.
- **Uncommitted work belongs to someone.** Several sessions share these checkouts. Never discard, stash or commit a change
  you did not make.

## Keeping this true

| When | Do |
|---|---|
| A path, port, bucket or command changes | Edit [paths.json](paths.json) in the same change, then `pnpm docs:build` |
| A game ships or the order changes | Update [games](games.md) and the [roadmap](roadmap.md), and close or open the issues |
| A session starts, ends or changes its job | Update [sessions](sessions.md) |
| Any page here or in the canon is edited | `pnpm docs:build`, and commit the pages with it. CI fails when one is behind or a link is broken |
| You want to check the siblings too | `pnpm docs:check --local`: every folder, link and cross-repo doc on this machine |
