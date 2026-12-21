# Moving over · from the live editions to one engine

> **Status: the plan, 21 December 2026 (P263).** How each game leaves its own code for the shared engine, in what order,
> and what gets deleted. The Uma Engine session owns this page. Nothing live is removed until the owner says switch.

## The short answer

- **The new edition is already the same code in all three games.** Each game keeps about 70 lines of its own at
  `apps/web/src/next`: its words, its look and where its parts plug in.
- **About 96,000 lines aren't in what players load today:** 58,000 in Uma Farm, 15,000 in Uma Quest and 23,000 in Uma
  Cyberpunk. They're older editions and their tests' rules. They can go before the switch, without a player noticing.
- **The live editions are 37,000 lines more.** They go at the switch, once `/next` does everything worth keeping.
- **Saves don't carry over by themselves.** A new edition starts a new save. The live saves stay where they are, untouched,
  until the owner says otherwise.

## What each game still does its own way

| | Uma Farm | Uma Quest | Uma Cyberpunk | Goes when |
|---|---|---|---|---|
| **Saves** | `lanternwell/profile.ts`, `cloud-save.ts` | `elarion/save.ts`, `canon-cloud.ts` | `edition/progress.ts`, `sync.ts`, `archive.ts` | The switch |
| **Scene player** | `ChapterPlay`, `HomeStoryPlay` | `Conversation`, `SharedDialogue` | `story/ScenePlayer`, `runner` | The switch |
| **Art loading** | `Presentation`, `dialogue/` | `art.ts`, `ArtView` | `content/`, `looks.tsx` and two media readers | Its pictures are in an authored `art` index |
| **Story files** | One edition file, pinned | A campaign and a presentation file | Pages in batches, with a chain of archives | Its book publishes an authored pack |
| **Calendar and bonds** | `home-schedule`, `social` | `crownwheel`, `contacts` | `relationships`, `EditionCalendar` | Uma Life is in `/next` |
| **Battles** | `hollow` | `battle` | `packages/battle`, kept as the start of the new one | Its RPG is in `/next` |
| **API routes for story and saves** | 4 content modules, 2 save families | 2 content sets, 2 save families | 1 content module, 5 save families | The switch, and never the stored saves |

What stays each game's own on purpose: its worlds, rules, balance, battles, words and look (UC18, UC23).

## The order

```text
1  /next in all three games, on the invented pack ──────────────── done with this page
2  the stand-in story and pictures published to each bucket ────── every Heroine plays at /next
3  Life and the RPGs plug in ───────────────────────────────────── a full week, a real battle
4  delete what no player loads (the first table below) ─────────── any time, one pull request per game
5  each book publishes its live chapters as authored pieces ────── real scenes replace stand-ins
6  the atlas compares /next with the live edition ──────────────── every feature worth keeping is there
7  the owner says switch: / opens the new edition ──────────────── the old address stays for one release
8  delete the live edition (the second table) ──────────────────── one pull request per game
```

## What gets deleted

Measured on 21 December by building each game as it's deployed and listing the source files that end up in it. Tests and
fixtures aren't counted. "Not loaded" can still be read by a script or the game's API, so each pull request checks those
first.

### Before the switch: not in what players load

| Uma Farm: 58,000 lines | Uma Quest: 15,200 | Uma Cyberpunk: 22,700 |
|---|---|---|
| `web/src/loop` (15,900), `world` (3,900), `town` (1,900), `book` (1,600), `library` (1,000), `shell`, `guide`, most of `dialogue` | `web/src/fight` (1,100), `dungeon` (800), `town` (650), `map`, `stage`, `party`, `story`, `save` | `web/src/campaign` (11,700), `ship` (900), `mission` (700), `crew`, `cabins`, `sandbox` |
| `domain/src/romance` (5,700), `story` (5,300), `farm` (4,100), `save` (3,000), `region`, `kitchen`, `night`, `gathering`, `town`, `fields`, `festivals`, `goods` | `domain/src/rpg` (4,700), `save`, `dungeon`, `story`, `growth`, `slice`, `roster`, `economy`, `town` | `domain/src/story` (2,700 of 5,400), `save` (1,400), `ship`, `crew`, `cabins` |

- **Keep until the atlas has listed them:** the Farm's Valley (`loop`, `world`, `romance`) and Quest's Concord (`rpg`). The
  program keeps them as references for features worth taking.
- **Keep for good:** the code that reads a retired save, and the retirement scripts, for as long as such a save is stored.
- **Uma Cyberpunk's own switch:** it builds two apps today, the retired campaign and the installed edition. Dropping the
  first ends the build that sits at 180 KB. The deployed one loads 117.6 KB.

### At the switch

| Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|
| `web/src/lanternwell` (3,800), `domain/src/lanternwell` (2,800), what's left of `dialogue`, `story` and `save` | `web/src/elarion` (2,800), `domain/src/elarion` (3,400), `presentation`, `wardrobe` | `web/src/edition` (4,700), `story` (700), `board` (2,300), `battle` (1,600), and `packages/battle` once `packages/rpg` replaces it |

## How a game switches

1. **The atlas grades every row of the live edition** that's worth keeping at 3 or more in `/next`.
2. **The owner plays `/next` on the phone** and says switch.
3. **One pull request** points the game's start address at the new edition and leaves the old one at its own address.
4. **A release later,** the second pull request deletes the old edition. Its API keeps answering `GET` for old saves, and
   refuses writes, as Uma Cyberpunk's retired saves already do.
5. **Undoing it** is reverting the first pull request. No save was moved, so there's nothing to restore.

## One list of library versions

[`packages/engine/versions.json`](../../packages/engine/versions.json) is the list. Each game's test
`apps/web/src/next/versions.test.ts` fails when a library drifts from it.

- **To raise a version:** change the list, release uma-engine, then raise it in all three games.
- **Behind on purpose:** Uma Quest's kit, stage, art and data, and Uma Cyberpunk's kit, art and data, belong to their live
  editions. The list names each one with its reason. They catch up when that edition is deleted, so nothing live is
  tested twice.
