---
"@luismlorenzana/uma-life": minor
---

Gifts top up her bar, the ring confirms the wedding, and jewellery shows in her scenes (docs/ecosystem/pillars.md, B1, B3, B4).

- **B1:** `life/give` tops up her bar: a gift she loves (her wish) by `bar.talk`, a crafted one (`crafted/…`) by `bar.eat`, once every `giftEvery` days (`bond.topped`). A gift never moves her road: the next step still needs its time together. Any other gift is remembered, as before.
- **B3:** a ring (`ring/…`) is kept, with the new `life/keep`. `life/schedule` refuses "You’ll need a ring." without one and sets it on `promises[her].ring`; the road's `true-love` step refuses the same, and her `true-love` scene earns nothing without one. `life/agree` is unchanged and immediate. Once she's asked, `life/give` puts a ring on her promise. `ringFor(state, her)` says which ring.
- **B4:** jewellery (`jewellery/…`) given is recorded on her (`jewelleryOf`). `sceneArt(state, her, key, published)` answers `<key>/alt` while she has some and the alternate is published (the game's art resolver, approved art only), and `<key>` otherwise.
- Items: `itemOf` and `itemId` read and write what an id is. Only plain finds fill the pockets' six; rings, jewellery and anything crafted never do.
- Life's Visit offers a piece of jewellery and her ring when you carry them, and shows "You’ll need a ring" when her wedding is next and you have none.

**For each game:** a wedding booked or held without a ring now refuses. Keep a ring first (`life/keep`), from the game's shop or bench, before `life/schedule` or her `true-love` scene.
