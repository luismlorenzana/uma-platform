# Uma Ranker tiers

These tiers organize the [original Uma roster](http://127.0.0.1:4327/heroines.html#original-art-and-story). Story and art start with the owner's canon and use Ranker for placement.

- **AP153.** Tier 1–4 are the official roster. The former Tier 5 is DLC 1. Former DLC 1–3 become DLC 2–4, preserving their spots. Characters from former DLC 4–5 return to Unranked. The export keeps the saved `T1`–`T8` IDs and provides `rankerCanon.rankBands` with each band's label and kind. Historical art batches retain their original IDs and provenance.
- **AP154.** Relationships and Cyberpunk Party seats use Tier 1–4 on the five franchise boards. A relationship is removed when either endpoint leaves the roster. Ineligible Cyberpunk seats and leader flags are cleared. Party numbers, home systems, and eligible seats retain their authored positions. The balance strip reports the eligible roster and open seats in the 40 parties.
- **AP155.** The Uma Farm portrait source prefers the crop of the wearer's approved Spring base. The signed-in Ranker uses the private content-addressed Spring portrait pack. Character Art continues to use its published albums and Ranker board labels.

`pnpm ranker:pull` mirrors the private cast and plan. Story consumers use `partyCasts.cyberpunk`. The four official bands and four DLC bands are available in `rankerCanon.franchiseRankings`.

[Ranker](https://uma-platform.web.app/ranker) · [Desktop page](previews/platform-app.html#ranker-tiers)
