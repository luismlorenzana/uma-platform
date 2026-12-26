# Uma sprites: authoring and publishing

> **Status: built, and in use since 2026-11-08.** This page says how a sprite set goes from the roster to master data's
> private release: where it lives, its two gates, the tools and the publish. What's open is in the
> [issues](https://github.com/luismlorenzana/uma-platform/issues?q=label%3Atrack%3Aart).
>
> The format each set follows is [format.md](format.md). Visual page:
> [previews/pipeline.html](previews/pipeline.html). Outfits are named by id only; names come from master data.
>
> **Batch 1 is published**: master data's `latest` is release `4757517816a0`, with the five travelers'
> full sets in `outfit-sprites`. Later batches follow [§7 "Publishing a batch"](#publishing-a-batch).

## The short answer

- **The method:**
  1. about six image-generation masters for each Uma;
  2. a deterministic export into frames, faces and an atlas;
  3. automatic checks;
  4. a viewer.

  Each Uma took about 5 minutes of generation waits, plus export and checks.
- **What makes it a pipeline:**
  - the tools are in git;
  - each outfit gets immutable revisions;
  - the owner approves at two recorded gates;
  - sets publish into master data's private release, the way busts and faces do;
  - games load them by outfit id.
- **What a traveler has:** the battle set, the **field set** (walking and running in four field facings), `weary` and
  **six emotes**: **130 frames**. Beside her are the **townsfolk** profile and the **rival** add-on. **Ten held weapons**
  and the **emote bubbles** are uma-art's.
- **Your part:** approve sets in the Studio, which also gives the go to publish them.

## 1. What the experiments built

All of it is private, in uma-platform's ignored `content/`:

| Piece | Where it is now | State |
|---|---|---|
| The owner's roster: 272 outfits ranked, 100 selected (SS 40, A1 40, A2 20), 20 for each Way | `content/authoring/uma-art-roster.json` | Durable; the outfit board writes it |
| Batch 1: 106801 (Warrior), 106701 (Healer), 112901 (Mage), 111501 (Summoner), 113401 (Spellblade) | `content/authoring/sprites/<id>/rN/`, one folder per revision (the old `uma-sprites/` and `uma-sprites-v2/` copies were deleted on 25 December) | 62 frames, 6 patches and 14 entries each, all checks passing; v2 re-authored 106801 and 112901's faces. **The five full traveler sets were approved on 2026-11-08 against all 635 runtime hashes** |
| The baseline study (106801 and 100701) | `content/review/sprite-baseline/` (546 MB of studies, rejected attempts and viewers) | Finished: its method is this pipeline |

**What the experiments settled:**
- the 256 px full-colour look;
- the face-only lock;
- six masters for each Uma: identity, locomotion, swing, cast, reactions, and arms with victory;
- reuse is fine where it's recorded;
- body-centred falls;
- one hand crop over each grip.


## 2. What a game plays from a set

| What a game shows | What it plays | Drawn |
|---|---|---|
| **Walking a place** | The field set, facing front, back, right and left; a dash plays `run-*` | ✓ in batch 1 |
| **A fight** | The battle set, held weapons from uma-art, and `weary` for a wound she carries | ✓ in batch 1 |
| **A scene** | Six emotes and uma-art's bubbles; the townsfolk walk and emote too | ✓ in batch 1 and T1 |
| **A rival on the foes' side** | The **rival add-on**, her fight actions facing right | Not yet |

**Not missing:**
- **Portraits:** master data's busts and portraits serve the text box.
- **Talking:** the portrait marks who speaks.
- **Cheering:** that's `victory`.
- **Mirrored facings:** never used.
- **Normal maps:** not used. Scene tint comes first.

## 3. Where things live

**Character art is private**, because it derives from master data's art. It's authored in `content/` and
published only to master data's private bucket: never to git, uma-art or a public host. **Prop art is original** and goes
to uma-art, which is in git and ChatGPT's: held weapons, emote bubbles, familiars, and any generic townsfolk who aren't
Umas.

```text
content/authoring/                        durable, gitignored, backed up
  uma-art-roster.json                     the owner's selection (the outfit board writes it)
  sprites/
    reviews.json                          the owner's gate decisions (the Studio writes it)
    progress.json                         generated from the folders and reviews; never hand-edited
    shared/                               placeholder props, until uma-art has them
    <outfitId>/
      current.json                        { "revision": 2 }: the revision the Studio and the publish use
      r<n>/                               one revision: written once, never changed
        atlas.json                        format.md §12
        identity.md                       the checklist (format.md §8)
        frames/  faces/                   native PNGs
        masters/                          the generation outputs the frames are cut from
        sources/                          inputs, rejected generations, corrections
        config.json                       cut boxes, offsets and alignments the export reads
        prompts.json                      every generation, its prompt and its wait
        verification.json                 the 14 checks (format.md §11)
        README.md                         findings: generations, rejections, reuse, minutes
content/review/                           disposable: studies, comparisons, scratch viewers
```

Git holds the generic side:
- the tools, under `scripts/sprites/` and `tools/studio/`;
- the format and this page;
- prompt templates without names (`scripts/sprites/templates/`);
- synthetic test fixtures.

Per-character prompts, cut configs and identity notes name the character, so they stay in `content/`.

## 4. Stages, gates and revisions

```text
Queued ─► Key drawn ─► [ Key gate ] ─► Drawn ─► Verified ─► [ Set gate ] ─► Published ─► In a game
              ▲            │ changes                 │ fails       │ changes
              └────────────┘                         └─► new revision ◄┘
```

| Stage | Means | Who |
|---|---|---|
| Queued | In the roster's scope, not started | — |
| Key drawn | The identity sheet: key, turnaround, checklist | ChatGPT |
| **Key gate** | You approve the identity sheet, or ask for changes with a note | You, in the Studio |
| Drawn | Every action in the profile drawn and exported | ChatGPT |
| Verified | All 14 checks pass against the revision's files | The tools |
| **Set gate** | You approve the batch's sets in the animation desk, or send changes for any one | You, in the Studio |
| Published | In a master-data release | ChatGPT |
| In a game | A game draws it | The game |

- **Two gates, both in the Studio**: the key for each outfit, about a minute each, and the set for each batch of
  five, about ten minutes.
  - **Approve** records the revision and the hash of every file.
  - **Changes** records your note.
  - A changed file voids an approval, so nothing slips past a gate.
- **Approving a set is the go to publish it**. Sprites are additive and private, and no game changes behaviour
  until it draws them.
- **Revisions never change**.
  - A fix, a redraw or new actions make a new revision.
  - The new revision keeps every approved frame byte for byte (check 12), so you review only what's new.
  - A style change like version 2 is a new revision for the outfits it touches.
- **The Studio shows every outfit's stage,** with filters for tier, Way, stage and profile, as the checklist does now.

## 5. What gets drawn next

- **Travelers come in batches of five, one of each Way**:
  - in tier order, SS, then A1, then A2;
  - within a Way, the next undrawn outfit in the roster file's order;
  - never two outfits of one character in a batch.

  Each Way has 20 outfits, so the 100 are exactly **20 batches**: 8 SS, 8 A1 and 4 A2.
- **Each batch makes a whole party,** one of each Way, so a game can field it as soon as its art is approved.
  - **Batch 1** is the five drawn.
  - **Batch 2** by the rule: 108701 (Warrior), 113301 (Spellblade), 111001 (Mage), 111801 (Healer), 111401 (Summoner).
  - You can reorder the queue in the Studio, and the rule only fills the gaps.
- **Townsfolk**: one set for each of the 70 characters with no selected outfit. Each uses her best-ranked
  outfit in the roster (B before F, then roster order), unless the owner chooses another outfit. Optional private
  `townsfolkOutfits` choices replace the outfit for that character without changing ranks or the 70-character scope.
  T1 uses the owner's 101401, 100103 and 109701, ahead of the default order.
  - They're drawn **ahead, in batches of ten**, so towns cast from a ready pool: T1 is the first three, and T2–T8 are 28
    in tier B, then 42 in tier F ([the open packet](https://github.com/luismlorenzana/uma-platform/issues/250)).
  - A townsfolk batch follows each traveler batch, unless the Studio's queue says otherwise.
  - Each batch has one key review and one set review, like a traveler batch.
- **Rival add-ons** follow the chapters. Each is drawn when a written chapter first casts that traveler as a boss.

## 6. Tools

| Tool | What it does |
|---|---|
| `pnpm sprites:export <outfit>` | Cuts a revision's masters into frames, faces and the atlas from its `config.json`, deterministically |
| `pnpm sprites:verify <outfit> \| --all` | The 14 checks; writes `verification.json` |
| `pnpm sprites:repeat <outfit>` | A second export, compared byte for byte (check 14) |
| `pnpm sprites:progress` | Rebuilds `progress.json` from the folders and `reviews.json` |
| `pnpm studio` | Sprite Studio at `http://127.0.0.1:4318`: the outfit board, the queue and checklist, the animation desk, both gates |
| `pnpm sprites:pack` | Builds the `outfit-sprites` family from approved revisions into `content/release/` (`--measure` compares the encodings) |
| `pnpm release:publish -- --sprites-only` | The published `latest` plus the packed sets, every other file carried byte for byte; `--promote <version>` moves a channel |
| `pnpm release:check` | Reads a channel back like a game: every set, every sprite set and page, and the carry against another channel |
| `pnpm sprites:backup [--dry-run]` | Copies `content/authoring/` to the backup bucket, never deleting; leaves out caches and the owner's local-only character art folders, `splash-art/` included; runs on Windows too |
| `pnpm enemies:pack`, `release:publish -- --enemies-only` | The enemies' counterparts: the `enemies` roster and the `enemy-keys` family, on top of `latest` ([enemy-keys.md](enemy-keys.md)) |

The first four commands are implemented in `scripts/sprites/` ([usage](../../scripts/sprites/README.md)). Existing sealed revisions use reconstructed export sidecars under `export-configs/<id>/rN.json`; fresh reports go under `reports/<id>/rN/`, preserving the original receipts. New revisions use config schema version 2 in place. Exports always target a separate directory. Check 13 compares the first standing contact with its facing still and requires a constant scale for the whole cycle.

They're TypeScript in git with Vitest on synthetic fixtures: invented shapes, never Uma art. They give the same bytes for
batch 1 as the scripts that first drew it.

## 7. Publishing

- **The family `outfit-sprites`** (format.md §13):
  - one sprite set file per published outfit;
  - packed WebP pages;
  - a `sprites` map in the art index.

  It's available in uma-data 1.4.0.
- **A sprite publish changes nothing else**. The new manifest carries every other file of the latest release
  byte for byte. A master-data refresh (the upstream catalog) is its own publish, as today.
- **How games load a set**:
  - only when the outfit is on screen (her party, a scene, a rival fight);
  - through the game's own logged-in content proxy (`uma-server/content`);
  - cached in IndexedDB by `uma-kit/content`.

  A game draws whatever revision `latest` holds, and can pin a release to test.
- **Who publishes**: ChatGPT, from the owner's machine with the scoped gcloud command, as it does with uma-art. If a
  ChatGPT session can't reach gcloud, it hands the publish to Claude.

### Publishing a batch

Approving a batch's sets in the Studio is the go. From the workspace root, on the owner's machine:

1. **Pack** the approved sets into the local release. It packs every outfit whose current revision's set gate is
   approved against its files as they are now, and prints why it skips any other. A second pack gives the same bytes.

   ```bash
   pnpm sprites:pack
   ```

2. **Plan** the release. It builds on the published `latest`, carries every one of its files byte for byte except the
   art index, and adds the packed sets and a new art index (the old one plus `sprites`). Check the line it prints: the
   files carried, and the sets it adds.

   ```bash
   pnpm release:publish -- --sprites-only --channel candidate --dry-run
   ```

3. **Publish to `candidate`.** `latest` doesn't move, so no game sees it yet.

   ```bash
   pnpm release:publish -- --sprites-only --channel candidate
   ```

4. **Read it back** like a game. It must end with `Check passed`: every file present, every sprite set a whole set for
   its profile (a traveler: 29 actions, 130 frames, 7 patches; townsfolk: 12 actions, 45 frames, 2 patches), every page decoded and hash-checked, every file of
   `latest` carried byte for byte, and the art index changed only by `sprites`.

   ```bash
   pnpm release:check -- --channel candidate --against latest
   ```

5. **Say what moves**, in one line (the versions, and the sets by id and revision), then **move `latest`** and read it
   back. Moving `latest` also records the published revisions in `content/authoring/sprites/published.json`, so the
   Studio shows them as Published.

   ```bash
   pnpm release:publish -- --promote <version>
   pnpm release:check -- --channel latest
   pnpm sprites:progress
   ```

6. **Say so on the batch's issue:** the release version and the sets now in `latest`, by id and revision.

**Undo:** `pnpm release:publish -- --rollback <version>` points `latest` back at the previous release. Nothing is ever
deleted, so every older release stays loadable.

**Never** mix a upstream catalog refresh into a sprite publish: a refresh is `pnpm data:import`, `pnpm assets:import` and a
plain `pnpm release:publish`, its own release. A sprite-only publish never takes the local release's master sets.

The held items and bubbles are in uma-art since **2.22.0**: 16 held textures and eight bubbles, with committed original masters and deterministic export (`pnpm art:props`). Studio uses them in `/props`, the animation desk and the scene preview.

## 8. Roles

| Who | Does |
|---|---|
| **You** | Rank the roster; approve keys and sets in the Studio; say yes to the backup bucket. Nothing else |
| **ChatGPT** | Draws, exports, verifies and publishes sets; character art end to end, then the painted props and kits it publishes in uma-art |
| **Claude or ChatGPT** | The tools, the Studio and the schema |
| **Claude** | The backup bucket; the games' side; the code-drawn pixel art and the art tools, which it publishes in uma-art |

## 9. Volume and time

| Profile | Outfits | Frames each | Frames in all | Done | Generation masters each | Generation waits |
|---|---|---|---|---|---|---|
| Traveler | 100 | 130 | 13,000 | 650 published in `7c34dbe2c8de` | ~11 (6 measured, plus ~5 for the field set, `weary` and emotes) | ~9 min each, **~15 h** |
| Townsfolk | 70 | 45 | 3,150 | 135 published in `7c34dbe2c8de` | 7–8 measured in pilot | 11.83–21.43 min summed tool duration in pilot; old ~3 min estimate not achieved |
| Rival add-on | up to 65 | ≈25 | ≈1,600 | — | ~2 | ~1.5 min each, ~1.5 h |

- The measured base is from the study and batch 1: 5–6 calls and 4.5–4.8 minutes of waits for each Uma's battle set.
- Export, checks and fixes come on top. Batch 1's README records them. The townsfolk pilot's measurements include identity generation, full-profile drawing and left-walk corrections. They sum tool durations with retries and overlapping queue waits, not elapsed wall-clock or active editing time; they are not a new forecast for all 70 townsfolk.
- **Your time:** about a minute a key, ten minutes a batch, and about 4 hours over all 20 batches.

## 10. What it costs

| Piece | Free tier | Expected | A month |
|---|---|---|---|
| Backup bucket `gs://uma-platform-authoring`, `us-central1`, versioned | 5 GB-months of Standard storage in US regions, shared by the billing account | ~0.2 GB now, ~4 GB with the full roster (~30 MB a traveler with masters, ~10 MB a townsfolk set) | **$0** now; at most about $0.08 if other buckets use the free 5 GB |
| Master-data bucket, sprite files added | The same | **1.34–1.66 MB a traveler** (lossy q90, measured), 7.2 MB for batch 1, ~0.15 GB at the full roster | $0 to $0.01 |
| Serving to the phone (a game's own proxy) | 1 GB a month of Cloud Run egress in North America | A party's five sets once (~10–20 MB), then cached | $0 |
| Generation | ChatGPT's own tool | — | $0 in the cloud |

Reviews happen in the Studio at `http://127.0.0.1:4318`; each gate records its covered hashes and queues a background backup. The private versioned authoring bucket backs up authored inputs and decisions, excluding rebuildable downloaded models, binaries and dependency caches. See the measured size and restore instructions in [infra/README.md](../../infra/README.md).

## 11. What's open

| Packet | What |
|---|---|
| [#249](https://github.com/luismlorenzana/uma-platform/issues/249) | Batch 2 in the full traveler profile; the template for batches 3–20 |
| [#250](https://github.com/luismlorenzana/uma-platform/issues/250) | A townsfolk batch of ten; the template for T2–T8 |
| [#251](https://github.com/luismlorenzana/uma-platform/issues/251) | The sprite queue reads the character boards |

The rival add-on's first set and familiars at the new scale are written when a game asks for them. The foe format is
[enemy-keys.md](enemy-keys.md).

## 12. Risks

| Risk | What keeps it small |
|---|---|
| Losing `content/authoring/`, the masters and approvals behind every set | The versioned bucket, which never deletes; masters kept in each revision |
| Style drift across 100 travelers and 20 batches | The key gate for each outfit; the version 2 face bar (format.md §5); batch 1 as the rendering reference in every prompt |
| A style change late in the rollout | A new revision for the outfits it touches; approved frames stay until then; the release keeps the old revision until the new one is approved |
| Release size on the phone | Lossy q90 at about 1.45 MB a traveler (format.md §13); sets load only for Umas on screen, and stay cached |
| A sprite publish disturbs the rest of master data | The sprite-only publish carries every other file byte for byte |
| Names or art leaking into git | Atlases drop names; a private-content check in CI covers `scripts/sprites` and `tools/studio`; fixtures are synthetic |

## 13. The rules

- Uma sprites are private: authored in `content/authoring/sprites/`, published only in master data's private release; props, bubbles, familiars and generic townsfolk are original and go to uma-art
- Two owner gates in the Studio: the key per outfit and the set per batch; each records the revision and its file hashes, so a changed file voids it
- Approving a set is the go to publish it
- Revisions are immutable folders; a fix or new actions make a new revision that keeps approved frames byte for byte, so the owner reviews only what's new
- The tools are generic code in git (`scripts/sprites`, `tools/studio`, prompt templates without names); per-character prompts, configs and identity notes stay in `content/`
- Batches of five, one per Way, in tier order then roster order, never two outfits of one character; 20 batches
- Townsfolk: one set for each of the 70 characters without a selected outfit, in her best-ranked outfit (B before F). Drawn ahead in batches of ten (T1–T8), one after each traveler batch. Cast from the owner's Uma NPCs board (60), in its order, each in her default outfit
- The release family `outfit-sprites` in uma-data 1.4.0 (format.md §13)
- A sprite publish carries every other file of the latest release byte for byte
- Games load a set only while that Uma is on screen, through their own content proxy, cached; they draw the revision `latest` holds
- ChatGPT publishes sets as it publishes uma-art; a session without gcloud hands it to Claude
- A private, versioned backup bucket for `content/authoring/` that never deletes
- Every batch is drawn to the whole profile at once
- The rival add-on and familiars are written when a game asks for them, not before
