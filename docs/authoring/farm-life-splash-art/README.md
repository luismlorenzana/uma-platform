# Farm outfit-date splash art

Author **one splash for each of the ten fresh base outfits**. [The scene set](scene-set.json) gives the canonical slots and suggested dates. Choose the actual activity and venue with the character's story brief. Use one painting for both confession beats when her Kimono scene fits. Play introductions on the conversation portrait.

The older meeting, beach, two confession and wedding paintings belong to release history. The numbered pajama and anniversary bedside sets and duo art use their existing collections.

Read the [workflow](workflow.md), [prompt kit](prompt-kit.md) and [scene brief](templates/brief.md). The old [beach baseline](beach-baseline.md) is a historical staging reference. A fresh swimsuit painting uses the current approved outfit and chosen setting.

From the Art Authoring repository, with Platform available as its sibling:

```sh
pnpm study init "<Character Name>"
pnpm study check <character-key>
pnpm study check <character-key> --approved
```

The study lives in `content/uma-farm/work/splash-art/<character-key>/farm-outfit-dates-v1/`. Each slot has its own versioned selection and one exact approved painting. For the game pack, Platform admits only a canonical slot whose source hash matches the published fresh approved base. Unfilled slots use the dialogue portrait.
