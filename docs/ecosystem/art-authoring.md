# Art authoring

> **Status: 21 December 2026.** Where character art is made, how a picture gets approved, and how the games get it. The
> live guides are in `uma-art-authoring`, starting with its
> [shared workflow](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/authoring.md);
> this page is the map to them.

## The short answer

- **Two kinds of art, two makers.** ChatGPT draws every character: looks, faces, splashes, character sprites, enemies.
  Claude draws everything else in code, here: pixel art and the HD-2D kits (P126, P147).
- **One checkout for character art:** `uma-art-authoring`. Its code and guides are in git, public; the art is in its
  git-ignored `content/`, on the U: drive.
- **One original roster:** the canon's 200 Heroines, shared by the three games. Ranker supplies their placements. Get the soul ID for album paths, keys and bindings, and the display name for gallery labels, from the [canon roster](../canon/heroines.json). Use the owner's original Uma designs and follow the [original authoring rule](http://127.0.0.1:4327/heroines.html#original-art-and-story).
- **The owner approves the exact picture,** by its hash. Only approved bytes are published, and only on the owner's word.
- **The games never read the art checkout.** They read what was published to the private Platform storage and master data.

## The repo

| Path in `uma-art-authoring` | What it is |
|---|---|
| `src/gallery.ts` | The Local Art Gallery: `pnpm gallery`, http://127.0.0.1:4323 |
| `src/push.ts` | The publisher: `pnpm run publish <game>` |
| `albums/` | The album page builder: `pnpm albums`, and `--check` |
| `tools/` | Intake, roster and per-outfit tools (`farm:*`, `quest:*`, `cyberpunk:categories`, `duos`, `originals`) |
| `docs/workflows/` | The shared workflow and one guide per game |
| `docs/` | One guide per outfit, sprite set and splash kind |
| `content/` | The art. Git-ignored |

| Setting | What it changes |
|---|---|
| `UMA_PLATFORM_ROOT`, `UMA_CONTENT_DIR` | Which Platform checkout, and which private content, to read the Ranker's export from |
| `UMA_ART_CONTENT` | Where the art tree is |

## The tree

```text
uma-art-authoring/content/
├─ uma-farm/  uma-cyberpunk/  uma-quest/
│  ├─ roster/
│  │  ├─ actors/<actor-id>/          one album per character: identity, looks, faces, splashes, sprites
│  │  ├─ ranker/character-index.json who is on which board, tier and spot, at which Ranker revision
│  │  ├─ ranker/official-checklist.md   dlc-checklist.md
│  │  └─ originals/<collection>/     original Uma collections
│  ├─ enemies/                       the ranked enemy boards, by slot
│  ├─ work/                          shared studies, batches, reviews, the active references
│  └─ archive/                       retired batches and audits
└─ published/ and reference-cache/   what went out, and shared references
```

| Game | Its universe id in the Ranker and the app | Actor folders |
|---|---|---|
| Uma Farm | `farm-life` | 440 |
| Uma Cyberpunk | `cyberpunk` | 311 |
| Uma Quest | `high-fantasy` | 311 |

Tiers 1 to 4 are official. The stored tiers `T5` to `T8` are DLC 1 to 4. The [Heroine roster](http://127.0.0.1:4327/heroines.html)
uses Group 1 through Group 5 in the neutral export. The installed art index still uses the legacy Ranker plan.
A character keeps her folder when her place changes.

## The outfit slots

The same slots in every game, in the same order, so a brief can say `Date 03 · Workwear` and mean one thing.

| Slot | Name | Uma Farm | Uma Cyberpunk | Uma Quest |
|---|---|---|---|---|
| Seasonal 01–04 | Spring, Summer, Fall, Winter | The same | The same | The same |
| Date 01 | Pajamas | Pajamas | Pajamas | Pajamas |
| Date 02 | Swimwear | Swimsuit | Swimsuit | Swimwear |
| Date 03 | Workwear | Farm Work | Mechanic Work | Mining Work |
| Date 04 | Outing | Garden Party | Biker | Night Ball |
| Combat 01 | Primary combat | Magical Girl | Body Armor | Knight Armor |
| Combat 02 | Alternate combat | Magical Girl Awakened | Armored Awakened | Knight Awakened |
| Other 01 | Wedding | Wedding | — | — |
| Other 02 | Pilot suit | — | Pilot Suit | — |

**Spring comes first in every game.** The approved Farm Spring picture is her likeness everywhere else; each game's own
Spring is then the base for its other looks.

## What an album holds

| Category | What it is | Guide |
|---|---|---|
| **Base Art** | Her full-body looks, by slot | [Farm](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/uma-farm.md), [Cyberpunk](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/uma-cyberpunk.md), [Quest](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/uma-quest.md) |
| **Facial Expressions** | Eleven square faces: Neutral, Happy, Worried, Pouting, Tender, Flustered, Loving, Determined, Angry, Relieved, Thinking. Each one a whole new picture, cut to one frame measured from her face | [Face emotes](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/face-emotes.md) |
| **Splash Art** | Full scenes: outfit dates, nights, duos | [Duos](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/duo-splash-authoring.md), [Cyberpunk](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/cyberpunk-character-splash-art.md) |
| **Sprites** | The Farm's walking sets; Cyberpunk's combat sets with loadouts and motion | [Farm](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/farm-character-sprites.md), [Cyberpunk](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/cyberpunk-combat-sprites.md) |
| **Enemies** | Ranked foes, by slot | [Enemy authoring](../platform-app/enemy-authoring.md) |
| **Original casts** | Independently conceived Uma characters | [Original collections](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/original-character-authoring.md) |

## How a picture is made and approved

Every picture follows [UC75](http://127.0.0.1:4327/heroines.html#original-art-and-story). Conceive the design for Uma without external creative references. Use the original Uma brief and independently conceived Uma references. Confirm that every existing image or design reused for a new version meets the same rule.

```text
the owner moves someone in the Ranker
→  uma-platform: pnpm ranker:pull --neutral    (the canon roster and installed release bindings)
→  uma-art-authoring: pnpm ranker:albums --universe <universe> --dry-run, then for real; pnpm roster:check
→  ChatGPT takes one outfit and a batch: Uma brief, pinned original Uma references when needed, a new version folder
→  a review page in the gallery, beside the references
→  the owner approves the exact file; the approval records its sha256
→  the album's active version points at it; anything made from the old one is re-checked
```

- **Every version is kept.** A revision is a new `vNNN` folder; the old approval stays on record.
- **An approval is for one picture.** A changed pixel needs a new one.
- **Local approval ends the art pass.** Publishing is a separate step with its own yes.

## How it gets published

| Step | Command, in `uma-art-authoring` |
|---|---|
| Plan it, looks and splashes | `pnpm run publish <game> --only <ids> --dry-run` |
| Plan it, faces and crops | `pnpm run publish <game> --only <ids> --portraits --dry-run` |
| Publish, on the owner's word | The same without `--dry-run`, one after the other |
| Quest's albums | `pnpm quest:publish --dry-run`, then for real |

It goes to `gs://uma-platform-content`: pictures under names made from their hash, then the index last. Then:

| Reader | Gets it from |
|---|---|
| **[Uma Character Art](https://uma-platform.web.app/character-art)** and **[Uma Enemy Art](https://uma-platform.web.app/enemy-art)** | The published boards ([layout](../platform-app/art-layout.md)) |
| **Uma Farm** | Master data (`pnpm art:release uma-farm`, here) and the bindings in its story release |
| **Uma Quest** | Its campaign release, which carries its approved wardrobe ([guide](https://github.com/luismlorenzana/uma-quest/blob/main/docs/technical/quest-standard-art.md)) |
| **Uma Cyberpunk** | An art-only release of a chosen campaign ([guide](https://github.com/luismlorenzana/uma-cyberpunk/blob/main/docs/technical/campaign-art-publishing.md)) |

The Farm's full steps, with the Windows notes, are in the
[Farm publishing runbook](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/farm-life-publishing.md).

**Standard Art approval** is a game's own check that every picture a story release uses is approved, by hash. It is
separate from the story receipt, and a release needs both.

## Art made in code, here

| What | Where | Command |
|---|---|---|
| Pixel art: items, marks, crests, buildings, tiles | [scripts/pixel-art](../../scripts/pixel-art/README.md) | `pnpm art:draw` |
| HD-2D kits | `scripts/kit-art` | `pnpm art:kit-farm`, `pnpm art:code-kits` |
| Props | `scripts/authored-art` | `pnpm art:props` |
| Uma sprites for the shared stage | [pipeline](../sprites/pipeline.md), [format](../sprites/format.md) | `pnpm sprites:*`, Uma Studio |

These ship in `@luismlorenzana/uma-art`, except the Uma sprites, which come from original art and stay in private
master data.

## Never

- Open, search, describe or copy **owner-private art**. Its folders and rules are listed in the repo's `AGENTS.md`; only
  the count-only publisher may move those files, and only when the owner asks.
- Put character art in git, in `uma-art`, or at a public address.
- Publish without the owner's word, even when every picture is approved.
- Copy `character-art`, `character-universes` or `splash-art` to a bucket by hand. They live on this machine only
  (P165, P177).
