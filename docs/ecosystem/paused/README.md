# The rebuild, paused

> **Status: paused on 22 December 2026 (P276), on the owner's word:** "let's put a pin on everything, for now." Every session
> that was building it has stopped, and its worktree and session are being deleted. Nothing here is running. This page is
> enough to start again without them.

## Fix these first

1. **Keep the rebuild paused.** Apply the [original art and story rule](../../canon/pages/heroines.md#original-art-and-story) to everything proposed for reuse. Finish portrayal review and verify pack restrictions before resuming live-release work.
2. **Keep the published packages out of live games.**
3. **Replace the existing story packs** in the three private buckets before using the rebuild.

## What's live

All three live games run the RPG work merged up to the pause, unlinked, so players see none of it. The Farm's last merge
(`8b6d856`, talking to a foe) was still deploying when this was written.

## What's saved, and where

| Work | Branch | State | Left to do |
|---|---|---|---|
| **Stand-in story** | uma-platform `claude/stand-in-story-next` (`a7d6bbe`) | Temperament work for Uma Farm | Temperaments for the rest |
| **Engine 0.3.2** | uma-platform `claude/engine-0.3.2` (`ae84ada`) | Only a cleared Heroine can be courted. 102 tests pass | Land it with the story branch, then release |
| **Life 0.6.1** | uma-platform `claude/life-fit` (`e8cf61e`) | Festival dates (UC69) and five layout fixes | Finish two layout fixes, then open a pull request |
| **Stand-in art 0.3.1** | uma-platform `claude/stand-in-art-8b2a68`, [pull request 197](https://github.com/luismlorenzana/uma-platform/pull/197) | Restricts artwork for unreviewed portrayals | Merge once `main` builds |
| **`/next`** | Farm [241](https://github.com/luismlorenzana/uma-farm/pull/241), Quest [51](https://github.com/luismlorenzana/uma-quest/pull/51), Cyberpunk [185](https://github.com/luismlorenzana/uma-cyberpunk/pull/185); newer work on `feat/next-life-and-stand-ins` in each | Played from the title into the first days in all three | Move to the packages above. The owner's yes to go live |
| **The Farm's RPG** | uma-farm `feat/rpg-petals` (`9c64e2d`) | Flourishes and petals, unfinished. Everything before it is merged | Finish, play, merge |
| **Quest's RPG** | All merged | The road, the town and the cellar | The boss |
| **Cyberpunk's RPG** | uma-cyberpunk `feat/rpg-picket`, [pull request 192](https://github.com/luismlorenzana/uma-cyberpunk/pull/192) | The bridge, 'The picket', the last piece of the slice. Checks passed; the program session hasn't played it | Play, merge |
| **Cyberpunk's own pictures** | [pull request 188](https://github.com/luismlorenzana/uma-cyberpunk/pull/188) | A fix for the live game: none of its 186 pictures load today | — |

## Notes the sessions left

[Cyberpunk's RPG](cyberpunk-rpg-needs.md) · [the Farm's RPG](farm-rpg-needs.md) · [Quest's RPG](quest-rpg-needs.md) ·
[Life](life-answers-and-needs.md) · [the engine](engine-plug-in.md) · [stand-in story](stand-in-story-how-to.md) ·
[stand-in art](stand-in-art-how-to.md) and [its queue](stand-in-art-live-queue.md). They're as they were on 22 December, and the
branches above are newer where they disagree.

**To start again:** settle the first list, then land the story, engine, Life and art branches together, in that order.
