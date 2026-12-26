# Farm Life character authoring

> **Kept as a record since 21 December 2026. Don't start new work from this page.**
> The current Farm workflow is in the art repo, and it wins wherever this packet differs: start at [Uma Farm](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/uma-farm.md),
> then [Farm character authoring](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/farm-character-authoring.md) and [Face emotes](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/workflows/face-emotes.md).
> In a sibling checkout, they are under `../uma-art-authoring/docs/`.
>
> | | This packet | Now |
> | --- | --- | --- |
> | Expressions | 106 outfit portraits, plus 40 for the numbered looks | One set of 11 faces per character, from her approved Spring |
> | Wardrobe | Kimono and Dinner in the ten regular looks | Magical Girl and Magical Girl Awakened took their slots |
> | Night looks | Numbered Pajamas and Anniversary Night sets | One shared pajama style; the numbered sets are retired |
> | Finished work | `approved/` and dialogue pieces | Her own album, `roster/actors/<soul-id>/` |

Use this packet to author a new adult Uma for the Farm Life Adventure, from identity references to a complete local wardrobe and reusable dialogue expressions. It records the method that produced the owner-approved pilot collection. A new session should be able to work from this packet and the local artifacts without the original chat.

The target is **the same quality and shared rendering style, with a distinct person and wardrobe**. Match the project's linework, shading, staging and asset behavior. Preserve the new character's own facial design, hair, markings, proportions, accessories and manner of expressing emotion. An existing character is a style reference, never a replacement identity.

Use the [outfit-date splash packet](../farm-life-splash-art/README.md) after selecting her ten regular full-body bases. Each standard outfit has one splash pinned to the exact fresh base and her chosen date. Both confession beats share the Kimono painting when the staging fits.

The swimsuit date uses her current swimsuit base and chosen scene venue. Historical beach studies remain staging references.

## Start here

1. Read [AGENTS.md](../../../AGENTS.md), [architecture](../../architecture.md), the [roadmap](../../ecosystem/roadmap.md), the latest decisions, and the issue you're working.
2. Read [workflow.md](workflow.md) for the complete process and review criteria.
3. Copy [character-brief.md](templates/character-brief.md) into the new character's **gitignored** study folder. Fill it from the owner's instructions and inspected references. Record unknowns rather than inventing traits.
4. Use [prompt-kit.md](prompt-kit.md) for the generation prompts and all sixteen expressions.
5. Follow [dialogue-portraits.md](dialogue-portraits.md) for cropping, masks, composition, integration and exact-pixel verification.
6. Keep a [handoff.md](templates/handoff.md) with paths, decisions, exact approval scope and the next action so another session can resume.

The generic method and blank templates belong in git. Reference images, character-specific descriptions from private sources, exact filled prompts, generated assets, reviews and approvals belong under the ignored `content/uma-farm/roster/` and `content/uma-farm/work/` folders in Uma Art Authoring. Do not put private art or extracted master data into this documentation.

## Standard scope

The twelve-base pilot is historical. New work follows the wardrobe and approval checklist below.

| Part | Direction |
| --- | --- |
| Character age | Adult women in their twenties; working art age **25**, preserving a youthful adult appearance |
| Illustration | Softly shaded 2D anime, delicate warm linework, gentle painterly cel shading, restrained fabric texture |
| Full-body staging | Frontal, upright, level shoulders and hips, balanced stance, both arms relaxed down, visible hands, complete ears-to-footwear silhouette |
| Background | Opaque warm ivory, soft neutral daylight, faint grounding shadow |
| Regular wardrobe | Spring, Summer, Fall, Winter, Swimsuit, Kimono, Dinner, Wedding, Farm Work, Garden Party |
| Night wardrobe | Pajamas 1, 2, 5, 9 and 10 and Anniversary Night 1–5 use their own bedside collections. |
| Dialogue | Literal **frontal waist-up crops** of approved full-body images; no separately redrawn neutral busts or slight side angles |
| Expressions | Ten core and six romance states, including Neutral; see the [expression table](prompt-kit.md#expression-directions) |
| Excluded | Original `pajamas` look is retired. Crying, Teasing, Smug, Embarrassed, Startled and Dreamy are **won't do** because they do not fit the game's direction |

The ten regular looks require **106 approved outfit-expression combinations**, including ten Neutral crops. The numbered looks add **40**. Follow the [Art Authoring expression checklist](https://github.com/luismlorenzana/uma-art-authoring/blob/feat/initial-preview/docs/farm-life-expressions.md) and the per-Uma exceptions. Review the exact composition before reusing a face tile on another outfit.

## Local source of truth

Paths below are relative to `content/uma-farm/` in the sibling Uma Art Authoring checkout. These files are private and absent from a fresh clone; inspect them on the owner's machine before authoring. Read current manifests before historical studies.

| Path under `content/uma-farm/` | Use |
| --- | --- |
| `roster/README.md` | Current Farm roster workflow and handoff links |
| `roster/approved/manifest.json` and `style-guide.md` | Active full-body assets, exact hashes, approvals and shared visual direction |
| `roster/approved/review.html` | Current wardrobe and Dialogue Portraits gallery |
| `roster/dialogue-portraits/manifest.json` and `approval.json` | Current crop, face, mask, placement and approved-state records |
| `roster/dialogue-portraits/README.md` and `verification.json` | Current collection layout and verification claims |
| `roster/actors/<soul-id>/active-study.json` and its referenced study | Latest character selection, partial or complete local approvals, and handoff; may be newer than the shared collection |
| `archive/roster/optional-expressions-status.json` | Closed optional-expression scope; do not requeue it |
| `archive/roster/v006/setup.mjs` and `prompts/` | Successful outfit prompts with explicit identity, body and occasion reference roles |
| `archive/roster/face-reuse-v001/active-export.json` and `export-v004.json` | Corrected pilot masks after the doubled-eyebrow failure |
| `archive/roster/core-expressions-v001/` | Seven additional core faces per pilot character |
| `archive/roster/romance-expressions-v001/` | Five additional romance faces per pilot character, with blush/tear guards |
| `roster/dialogue-portraits/build.mjs`, `viewer.mjs` and `verify.mjs` | Working composition, browser and verification implementations to study and adapt |

Historical `dialogue-v001`–`v003`, old mask versions, retired pajamas and superseded galleries are **not current design references**. Some are retained as provenance; some historical entry points redirect. The rejected optional study was deleted. Do not recreate it to complete an older checklist.

The existing local builders are study-specific, with hard-coded pilot names, counts and source folders. They are examples, not a ready-made new-character command. Do not run them expecting automatic discovery of a third character. The [integration section](dialogue-portraits.md#add-a-character-without-rebuilding-the-pilots) explains the adaptation and preservation requirements.

## Tools and ownership

Use the session's **built-in image generation** for raster authoring and edits. Read the installed `imagegen` skill and its current tool instructions; tool names and capabilities can vary by session. Inspect every local reference with the image-viewing tool before using it. Save one exact prompt and generation record per asset. Copy project outputs into the workspace before referencing them. Do not silently switch to an API/CLI workflow if built-in generation is unavailable.

Cropping, measured alignment, mask construction, compositing and review-sheet assembly are deterministic asset processing. The existing study uses Node and Sharp, available through `scripts/assets` dependencies after the repository's normal installation. Do not substitute code-drawn faces for authored expression edits.

**Review cadence:** default to image-only design iterations. Save the image, exact prompt and minimal provenance, then show the image. Wait for the owner's request to add it to the album before preparing its outfit-expression derivatives or updating the gallery, unless the owner explicitly authorized those steps already. Broad outfit-authoring permission does not require a new review website for every revision. Reuse the existing gallery when inclusion is requested. See [workflow §4](workflow.md#4-author-the-remaining-full-body-wardrobe) for partial approvals and variant selection.

This packet ends at a verified, reviewed **local** collection and a handoff. **The owner assigned current publishing to a separate Claude session. Do not publish, refresh publication flags, deploy or change cloud resources as part of this authoring task.** Preserve the publication markers when regenerating galleries and leave the generated publication files to the publishing tools. Later publishing follows [the platform app's rules](../../platform-app/README.md#uma-character-art); it is a separate coordinated action, not an implied last step here.

## Album pages

The local review pages (each universe's approved album with its Dialogue Portraits and Splash Art tabs, the portraits' and
the splash art's own pages, and a character's own album) are built by code in git: `uma-art-authoring/albums/`
. Use it; don't write a new page builder.

- **The code is generic.** It names no character and holds no words of an album. Everything a page says (title, intro,
  captions, footer, the default selection, the compare shortcuts, the overview sheets) is in the `album.json` beside the
  page, in the gitignored collection folder, with the manifests and pictures it shows.
- **Rebuild** every page of a universe with `pnpm -C ../uma-art-authoring albums farm-life`; `--check` builds in memory and reports which pages
  would change, writing nothing. The older local scripts (`approved/build-review.mjs`, `dialogue-portraits/build-review.mjs`,
  a character's `build-review.mjs`) are now short stubs that call it.
- **A new character's own album:** add `album.json` to her active version under `roster/actors/<soul-id>/`.
  Get her soul ID and display name from the canon's Heroines register (`uma-canon/registers/heroines.json`). Run
  `pnpm -C ../uma-art-authoring albums` to build her page from her manifest.
- **Her approved splash art:** add `splashArt: { "dir": "../../../splash-art", "text": { "expectedCount": 10 } }`
  to that version's `album.json`. The optional Splash Art tab selects her scenes by the manifest's character name from
  the shared collection, checks approval against each exact image hash, and links its images, prompts and art records.
  `dir` is relative to the character version; `text.intro` is optional. Albums without this setting keep their existing tabs.
- **Compact portrait collections:** set `compactPortraits: true` in the character's `album.json` and provide
  `portraitSheets` as `[relative image path, label]` pairs for Spring and useful stress proofs. Each base records its
  decoded `rgbaSha256`, and each non-neutral state records its decoded `rgbaSha256`, shared face/mask and measured
  position. The existing character album composes selections from the pieces and verifies the resulting RGBA hash;
  individual state PNGs are optional and the PNG link exports the selected portrait on demand. It embeds the
  hash-verified source PNG bytes for local viewing, including from
  disk, and decodes straight alpha without Canvas premultiplication. No library of 180 saved previews is required.
- **Changing a page's behaviour or layout** is a code change: edit the module, keep it generic, and run
  `pnpm -C ../uma-art-authoring test`. A rebuilt page keeps the publication block at its end.

## Starter request for another ChatGPT session

Replace the angle-bracket fields and send this together with the identity references:

```text
Author <character name> for the Farm Life Adventure using
docs/authoring/farm-life-characters/README.md and its linked workflow,
prompt kit, dialogue recipe and templates.

Identity references: <local paths or attached images>.
Character/story facts supplied by me: <facts, or unknown>.
Requested scope: <ten regular outfits and their scene-based expressions,
or my explicit subset>.
Existing authorization/review preferences: <what to complete autonomously
and which design decisions I want to review first>.
Default review cadence: show outfit images first; prepare album inclusion
and outfit-expression derivatives when I request them, unless I explicitly
authorize that work as part of the complete pass.

Keep this character recognizable and visually distinct from the approved
cast while matching the shared art direction. Use her own approved anchor
for later outfits and expressions. Keep all character-specific artifacts
local under content/. Check existing approvals before requesting review.
Do not publish; the publishing session handles that separately.

Begin by inspecting the current local references and filling the character
brief. Make concrete art within the authorized scope, verify it, and leave
a handoff. Complete or update the local gallery when authorized above.
Do not mark new work owner approved without my verdict.
```
