# Tier authoring: one local Studio, eleven boards, and a career for every Uma

> **2026-12-21 (P271): all of this page is history.** The Ranker is five boards of Heroines and one enemy ranking
> ([platform-app](../platform-app/README.md#one-roster-in-the-ranker-and-the-albums)); the boss boards and careers are retired.

> **2026-11-16 (P192–P196):** the enemy boards rank **SS, S and F**, where F is "won't use" and never flows down (A and B
> were retired to unranked, archived); the naval catalog board holds **every** the naval catalog unit (the curated list is gone);
> **The Retired Frame Catalog is removed** everywhere; the battlesuit catalog keeps **67** battlesuits (its lower-rarity and
> look-alike ones removed). The boss boards' SS and S feed **Uma Cyberpunk's enemy casting** (P193, retired). The page below is history where it says otherwise.

> **Moved online on 2026-11-11 as the Uma Ranker (P131,** [platform-app](../platform-app/README.md) **AP25–AP36).** Playable
> Umas now ranks every outfit on ten straight tiers, T1 to T10, one art batch each, and outfits that are another Uma (her
> sister) rank as Umas of their own; the picks live in the profiles; the plan is schema 2. Everything below is the local
> Studio's design and history: the lettered boards still follow it, and the Studio's own boards are retired.

> **Status: 2026-11-09, the owner's direction (P113–P116), built as TA1; revised the same day (P117–P121) and on
> 2026-11-10 (P122, P123).** The two local rankers (Umas by outfit, enemies by role) become one app with eleven tier
> boards on one scale, a home with a dashboard, and a local import for six new franchises. The battlesuit catalog and
> the retired frame catalog come in unfiltered, and any imported unit can be left out of every board (P120, P121). On
> 2026-11-10 the two Uma boards gained **SSS** above SS and dropped the playstyle split for plain tier rows, keeping
> every rank (P122–P124); the other boards keep SS to F. On 2026-11-11 each Uma with two or more outfits got a
> **default outfit** the owner locks in on her card (P125). [franchises.md](franchises.md) ranks the franchises to
> add next. This page says what it is, why it stays on this machine, and what it sets up: every playable Uma gets a
> **career that fights at least three bosses**. Calls TS1–TS22. Visual page: [previews/tiers.html](previews/tiers.html).

## The short answer

- **One app, `pnpm studio`** (http://127.0.0.1:4318). The home has a tile for every board and sprite tool, then the
  numbers across all of them.
- **Eleven boards, one scale: SS, S, A, B, F, with SSS above SS on the two Uma boards.** SSS (Umas only), SS, S and A
  are a board's **cast**. B, F and unranked **leave** it and flow to the board below, so nothing is ever ranked twice by
  accident and nothing falls through.

  | Group | Board | Who is on it | Its leftovers go to |
  |---|---|---|---|
  | Umas | **Playable Umas** | Every Uma character with an outfit, ranked once for all her outfits | Uma NPCs |
  | | **Uma NPCs** | Every Uma outside Playable's cast (SSS to A) | — |
  | Bosses | **The Naval Catalog bosses** | The naval catalog units marked Boss on the old board | Key enemies |
  | | **The Action RPG catalog bosses** | Female characters, imported locally | Key enemies |
  | | **The Resonator Catalog bosses** | Female resonators, imported locally | Key enemies |
  | | **The Space RPG catalog bosses** | Female characters, imported locally | Key enemies |
  | | **The Agent Catalog bosses** | Female agents, imported locally | Key enemies |
  | | **The Battlesuit Catalog bosses** | Every battlesuit, unfiltered, minus the ones left out | Key enemies |
  | | **The Retired Frame Catalog bosses** | Every frame, unfiltered, minus the ones left out | Key enemies |
  | Enemies | **Key enemies** | Every other the naval catalog unit, plus the boss boards' leftovers | Regular enemies |
  | | **Regular enemies** | Every unit in the regular-enemy catalog, plus Key's leftovers | — |

- **Umas are ranked per character**, not per outfit, in plain tier rows like every other board (P123). Each portrait
  carries a small count of her outfits; her playstyle is on her card and in the board's filter, not a column.
- **Nothing was lost:** every board started from the old ones. SS stays SS, A1 became S, A2 became A, B and F stay.
- **It all stays local.** The boards and the plan live in the ignored `content/authoring/tiers/`, backed up with the rest
  of `content/authoring/` to the private bucket. Nothing is committed or published.

## Why local only

The owner's reasons, as the design follows them:

1. **It's taste, not data.** Who is playable, who is a boss and who comes first are the owner's calls. They change
   often while the games take shape, so they belong in a fast tool the owner drives, not in a release with a schema.
2. **The references are private.** Every portrait on these boards is original franchise art: Uma outfits from the local
   master release, and enemy portraits from the private catalog and the new imports. Like the Uma sprites (CR19), they
   never go in git, uma-art or a public URL. A local app over the ignored `content/` folder keeps them that way.
3. **Nothing ships from here directly.** The boards decide **what gets authored and in what order**. The authored art
   still goes through its own gates and releases (the sprite pipeline, uma-quest's enemy pipeline Q39). A tier is
   never a game rule.
4. **No cloud, no cost.** The Studio binds to loopback, writes JSON files atomically, and the existing backup covers
   them. There's no server, account or bill to run.
5. **One place to look.** Two rankers with two scales (SS/A1/A2/B/F per outfit; SS/A1/A2/B/F with Regular/Elite/Boss
   per enemy) became eleven boards with one scale and one home, so the whole cast reads at a glance.

## Careers: why the boards are shaped this way

The owner wants **every Uma to have a career, a story mode where she fights her way through at least three bosses**,
and more where there are bosses to spare. The boards are cut to answer exactly the questions that design asks:

| A career needs | It comes from |
|---|---|
| The Uma herself | **Playable Umas**, SSS to A: one career per character, whatever outfit she wears |
| The bosses she fights, at least three | The seven **boss boards**, SS to A |
| Who escorts a boss and leads the groups | **Key enemies** |
| The random fights between bosses | **Regular enemies** |
| Her rivals, friends and the towns around her | **Uma NPCs** (and other playable Umas) |

**The recommended rule (P116):** a career draws its bosses from **its own tier first**. SS careers meet SS bosses, S careers
S bosses, and so on (bosses have no SSS, so SSS careers meet SS bosses too, P124), so the first careers to ship need only the first bosses drawn. Every career has at least
three. Where a tier has more bosses than three per Uma, its careers grow to `ceil(bosses ÷ Umas)`, so every boss
authored gets fought. Where it has fewer, careers share bosses. The home's **Careers** panel computes this live.

At the boards' first state (P113's seed, before the owner ranks the six new boss boards):

| Tier | Playable Umas | Bosses (all seven boards) | Bosses a career | Careers each boss appears in |
|---|---:|---:|---:|---:|
| SS | 40 | 41 | 3 | 2.9 |
| S | 19 | 6 | 3 | 9.5 |
| A | 6 | 5 | 3 | 3.6 |
| **All** | **65** | **52** | | **195 boss fights** |

For three bosses a career with no boss repeated, SS needs 120 bosses, S 57 and A 18: **195 in all, against 52 today.**
The 432 imported units (the action RPG catalog 82, the resonator catalog 46, the space RPG catalog 59, the agent catalog 48, the battlesuit catalog 111 and the retired frame catalog 86, before any are left out) cover that gap. S needs them most: it has 19
careers and only six bosses so far. The table updates as the owner ranks; the home's panel counts SSS Umas
in its first row, with SS.

## The boards

### One scale

| Tier | Means | On a board with a board below it |
|---|---|---|
| **SSS** Headliners | The very top: author before the first cast. **The two Uma boards only** (P122, P124) | Stays |
| **SS** First cast | Author first | Stays |
| **S** Next wave | Right after the first cast | Stays |
| **A** Later wave | The last of this cast | Stays |
| **B** Alternative | Not in this cast; a good alternative | Flows down |
| **F** On file | Not in this cast; unlikely | Flows down |
| *unranked* | Not decided yet | Flows down |

Order within a tier is the authoring order. Drag a portrait onto another to put it just before, or press `[` and `]`.
On the Uma boards, keys `1` to `6` rank SSS to F; on the others, `1` to `5` rank SS to F; `0` unranks. SSS came on
2026-11-10 for the Uma boards only (P122, P124). Nothing already ranked moved.

### Per character, not per outfit (P114)

A career is a character's, so the playable board ranks characters. Her card shows every outfit with its Way and its
tier on the old outfit board, and the tier list shows her face with a count of her outfits. A character took **her best
outfit's tier** at the start: 135 characters, of which 65 are the playable cast (40 SS, 19 S, 6 A), with 133 outfits
between them. **Every rank carried over on 2026-11-10 (P124).** P123 first cleared the board for a fresh pass; the owner
wanted the ranks kept, so they came back unchanged and in order (revision 59), and the owner re-ranks from there with SSS
on top. A copy of that state stays in `tiers/archive/umas.r49.2026-11-10.json`.

**Her default outfit (P125).** 103 of the 135 characters have two or three outfits. The owner locks in which one is
hers by default, next to her tier:

| Where | What it does |
|---|---|
| Her card | The outfit strip marks the default **★ Default**. Under it, a line names her default outfit and whether it's the owner's pick. Viewing another outfit offers **Make it her default**, and **Lock it in** keeps the rule's choice for good. `D` does the same for the outfit on screen. |
| Both Uma boards | The pick saves on her **Playable Umas** entry (`outfit`), so it's the same on Uma NPCs, and picking from either board saves it there. Undo reverts it. |
| The tier list | Her portrait is her default outfit's face, so a pick shows at a glance. |
| Her playstyle | Follows her default outfit, unless her card's playstyle pick says otherwise. |
| The filter | **Any default outfit** finds the characters with two or more outfits and no pick yet, or the ones picked. |
| The plan | Each character has `defaultOutfit` (her pick, else the rule), `outfitPicked` and `lead` (the rule's choice). TA2 reads `defaultOutfit`. |

Until she has a pick, her default is the rule's: her best tier on the old outfit board, then her original outfit, then
the lowest id (her **lead outfit**). A pick is kept even when it matches the rule, so it never moves. The Studio refuses
a pick that isn't one of her outfits, and ignores one an outfit later leaves.

**Playstyles no longer split the tier lists (P123, retiring P117's grid).** The owner moved away from the class
separation. Both Uma boards are plain tier rows now, like every other board, and the home's playstyle table is gone. The
five aptitude buckets, each with its calling, stay as her data:

| Playstyle | Calling | Her best running-style grades |
|---|---|---|
| Front / Front + Pace | Warrior | Front among the best; it wins every tie |
| Pure Pace | Spellblade | Pace alone at the top |
| Pace + Late | Mage | Pace tied with Late or End, no Front |
| Pure Late | Healer | Late alone at the top |
| Late + End | Summoner | End alone or tied with Late, no Front or Pace |

An outfit's playstyle comes from its grades, as before. A character's comes from her **default outfit** (P125): the
owner's pick, else her lead outfit. Five characters have outfits in two playstyles; their card
offers the two, and the pick saves on the Playable board. The card shows the outfit's four grades with the deciding ones
highlighted, the board's **Every playstyle** filter narrows the list to one, and the plan keeps each character's
playstyle for the tools that want it. None of it places a portrait: the tier rows hold every playstyle together.

**The sprite queue doesn't move yet.** The Uma sprite pipeline still reads the old outfit roster
(`uma-art-roster.json`), now frozen, because batches 1 and T1 are assigned from it and uma-quest's wave 1 plays them. The
switch to characters is **TA2**, below.

### The enemy boards

- **The Naval Catalog bosses** starts with the 53 units marked Boss on the old board (41 SS, 6 S, 5 A, 1 B). Its card can
  take a unit off the board, and Key's card can make an the naval catalog unit a boss.
- **Key enemies** got the old board's the naval catalog Elites with their tiers. The old Regulars sit unranked on Key, so they
  are on Regular with their old tiers. The *Old role* filter finds them, and **Rank the unranked shown as B or F** settles
  a filtered set in one undoable step.
- **Regular enemies** kept the imported regulars and the existing regular-enemy tiers.
- A unit ranked on two boards keeps both. Only the board it's on now counts.

### The new franchises (P115)

`pnpm tiers:import <catalog-key>` reads each game's public character list. The first four keep the
**female characters**, the owner's baseline (P115, P118). The battlesuit catalog and the retired frame catalog have no such
indicator, so they come in **unfiltered** and the owner sorts them (P120):

| | Source | Filter | Imported |
|---|---|---|---:|
| the action RPG catalog | Catalog API | Body type GIRL, LADY or LOLI; released | 82 |
| the resonator catalog | Catalog API | Playable resonators listed as female; the player character once | 46 |
| the space RPG catalog | Catalog API and image feed | Pronouns in each character's own stories, eight checked by hand by id; the player character once | 59 |
| the agent catalog | Catalog API | The internal name says `Avatar_Female` | 48 |
| the battlesuit catalog | Catalog category, Category:Battlesuits | None: every battlesuit, its valkyrie, rank and type on the card | 111 |
| the retired frame catalog | Catalog category, Category:Character | None: every frame, its rank, class and element on the card; collaborations tagged | 86 |

The battlesuit catalog and the retired frame catalog get **one card a battlesuit or frame**, not a character: each has its own
art, and a valkyrie's Herrscher forms are bosses in their own story. The search finds a valkyrie or construct by name,
so her battlesuits sit together.

**Left out (P121).** Any imported unit's card has **Leave out of every board**, on whichever board it shows. A male
character from an unfiltered import leaves this way, and so does anyone who doesn't fit. It goes to its own board's
**Left out** row and is on no board's list, so it never flows down to Key or Regular enemies. Dropping a portrait on that
row does the same. Ranking a left-out unit, or dragging it to any row, brings it back, and undo covers every step.

Each gets a 128 px face, a 480 × 720 figure and a splash, cut the way uma-rpg's enemy release cuts the naval catalog and the regular-enemy catalog,
as WebP beside them in `content/authoring/enemies/assets/`. The raw downloads stay in the ignored `.cache/` folder,
which the backup skips. To add anyone the lists don't have (a female boss who isn't playable, say), the owner drops her
images in `content/authoring/enemies/inbox/` with a line in `inbox/<franchise>.json`. The same command imports her.

## What's saved

| File (all in the ignored `content/authoring/`) | What it is |
|---|---|
| `tiers/<board>.json` | One board: its entries (`id`, `tier`, `note`, and on Playable Umas an Uma's `way` and `outfit` picks) in authoring order, and its revision. the naval catalog bosses also has `members`; an imported boss board has `out`, the units left out of every board. |
| `tiers/archive/` | Copies of a board kept by hand, such as `umas.r49.2026-11-10.json` (P123, P124). The Studio doesn't read them; **Import board** does. |
| `tiers/plan.json` | **The plan the later tools read**: every board in authoring order with names, Ways or franchises, where each entry came from, and the career numbers. Rewritten on every save. |
| `enemies/imports/<franchise>.json` | A local import: its source, filter and units. |
| `uma-art-roster.json`, `enemy-art-roster.json` | The old boards, **frozen**. The sprite queue still reads the first until TA2; the second is history. |

Writes are atomic, serialized and revision-checked per board, so two tabs on different boards never collide.

## What this sets up next

These are the later decisions this work directs. Each is a packet or a request, in this order:

| Id | What | Where | Who |
|---|---|---|---|
| **TA2** | **The sprite queue reads Playable Umas.** Traveler batches follow the character tiers; batches already assigned (1, T1) stay. Her **default outfit** first (P125: the owner's pick, else her best-ranked outfit, which CM28 already uses as her look as a boss); the rest follow in tier order. Townsfolk batches follow **Uma NPCs** instead of B-before-F, each in her default outfit. | uma-platform | Claude, after the owner ranks NPCs |
| **TA3** | **uma-quest's careers.** The campaign (CM1–CM36) turns on travelers being outfits and on 325 chapter bosses. This direction makes a career a character's, with at least three bosses from the boss boards (TS10). uma-quest revises its calls in its own repo, with this page as the brief. | uma-quest | uma-quest's session |
| **TA4** | **Q39 reads the plan.** `enemies:candidates` offers Boss slots from the seven boss boards, Key from Key enemies and Regular from Regular enemies, in their authoring order, and never a left-out unit. EN1's subjects grow from the regular-enemy catalog and the naval catalog to all eight franchises. | uma-quest, uma-platform | ChatGPT (Q39) |
| TA5 | More imports when the owner wants them: male characters, or non-playable bosses through the inbox. | uma-platform | Claude |
| TA6 | **The next franchise:** [franchises.md](franchises.md) ranks them. The battlesuit catalog and the retired frame catalog are built (P120); the operator catalog is next. One packet a franchise, on the owner's pick. | uma-platform | Claude |

## The calls

| Id | Call |
|---|---|
| TS1 | **One local Studio** (`pnpm studio`, loopback only) with a home: a tile for each of the eleven boards and five sprite tools, then a dashboard: the cast of each board, every board by tier, the career math and the sources |
| TS2 | **One scale for every board: SS, S, A, B, F.** SS, S and A are the cast; B, F and unranked flow to the board below. SSS added on top of the Uma boards by TS20 |
| TS3 | **The boards and their order:** Playable Umas → Uma NPCs; the naval catalog, the action RPG catalog, the resonator catalog, the space RPG catalog, the agent catalog, the battlesuit catalog and the retired frame catalog bosses → Key enemies → Regular enemies (+ the regular-enemy catalog) |
| TS4 | **Umas are ranked per character**; the tier list shows each face with her outfit count, and her card shows every outfit |
| TS5 | **The first state keeps every old call:** a character takes her best outfit's tier; SS→SS, A1→S, A2→A, B→B, F→F; enemies keep tier and note on the board their old role points to |
| TS6 | **The Naval Catalog bosses is a curated list** (the old Boss role); a card can add or remove a unit |
| TS7 | **The new franchises are imported locally, female characters only to start,** from public character lists, with uma-rpg's enemy cuts; owner images go through an inbox |
| TS8 | **Everything stays private and local:** `content/authoring/` only, the existing backup, no git, no uma-art, no URL |
| TS9 | **`tiers/plan.json` is the one output** the later tools read; each board's file is the state |
| TS10 | **A career fights at least three bosses,** from its own tier first; a tier with bosses to spare lengthens its careers |
| TS11 | **The old outfit roster freezes** as the sprite queue's input until TA2; the old enemy roster is history |
| TS12 | Drag and drop, earlier and later, notes, undo, keyboard ranking, a filtered bulk B or F, and board import and export |
| TS13 | The two old rankers are retired: `/` is the home, `/enemies` leads there |
| TS14 | **Tiers are authoring order, never game rules.** A game reads what was authored and released, not the boards |
| TS15 | ~~The Uma boards keep the old playstyle grid~~ (P117): superseded by TS21 |
| TS16 | **A character's playstyle is her lead outfit's** (best old tier, then original, then lowest id), unless the owner picks another of her outfits' playstyles. Since TS22, her default outfit's |
| TS17 | **The Space RPG catalog and the agent catalog are boss boards** (P118); [franchises.md](franchises.md) ranks the next (P119) |
| TS18 | **The Battlesuit Catalog and the retired frame catalog are boss boards, unfiltered** (P120): one card a battlesuit or frame, read from their wikis' APIs; the owner sorts them |
| TS19 | **Any imported unit can be left out of every board** (P121): from its card on any board or its board's Left out row; ranking or dragging it brings it back |
| TS20 | **SSS tops the scale on the two Uma boards only** (P122, P124): SSS, SS, S, A, B, F, keys 1 to 6; every other board keeps SS to F; an SSS Uma's career meets SS bosses |
| TS21 | **No playstyle split on the Uma tier lists** (P123): plain tier rows; her playstyle stays on her card, in the filter and in the plan. Every rank carried over (P124) |
| TS22 | **Each Uma with two or more outfits has a default outfit** (P125), locked in on her card or with `D`, saved on Playable Umas for both Uma boards: her portrait, her card's first outfit, her playstyle and the plan's `defaultOutfit`; until picked, the lead-outfit rule |
