# @luismlorenzana/uma-life

Relationships and the calendar in Uma Farm, Uma Quest and Uma Cyberpunk (uma-platform P264). What it does, and why, is in
[the definition](../../docs/life/definition.md).

| Subpath | What |
|---|---|
| `.` | The rules: calendars, the four lights, everyone's day, and the `life` module. Pure, no dependencies but the engine's. ESM and CommonJS |
| `/react` | `lifeExtension`: the rules and the main screen, for the engine's shell |
| `/life.css` | Its styles. Import it after the engine's |
| `/quest.css`, `/cyberpunk.css` | That game's look, after `/life.css`. The Farm's is `/life.css` itself |

```tsx
import { lifeExtension } from '@luismlorenzana/uma-life/react'
import '@luismlorenzana/uma-life/life.css'
<NextApp … extensions={[lifeExtension, rpg]} />
```

An RPG asks for her perks, already earned and lit, and sends back what the battle used in the engine's `battle/done`:

```ts
import { bondView, type LifeState } from '@luismlorenzana/uma-life'
const bonds = party.map((heroine) => bondView(world.read<LifeState>('life')!, heroine))
```

| Her bar | Lights | Perks lit, once her tier has earned them (LF19) |
|---|---|---|
| Above 75 | 4 | Friend, trusted, dating, true love |
| Above 50 | 3 | Friend, trusted, dating |
| Above 25 | 2 | Friend, trusted |
| Above 0 | 1 | Friend |
| 0 | 0 | None. She fights at her full base strength |

## Looking at it

```bash
pnpm --filter @luismlorenzana/uma-engine build
pnpm --filter @luismlorenzana/uma-life demo       # http://127.0.0.1:6300/next?game=farm&at=new
```

`at=new` is a new game, `at=friends` is day five with three friends, and `at=dating` is day six, dating one of five.
`at=festival`, `at=birthday` and `at=late` (two days after hers) are days that come once a year, `at=love` has her promise and
her ending ahead, and `at=friend` and `at=friend-ending` are the friendship road of the ten. Its ten
women, their lines and their pictures are invented. For Uma Cyberpunk, `friends` has the ship about to reach her, and `dating`
has the first five aboard.

It plays its own short road until `node packages/life/demo/roads.mjs` copies in the stand-in story's (git ignores the copy). In the
browser's console, `await tap(/Go on/)` and `await read()` play it for you, and `await live(1)` lives a day and says what
happened.

## Changing how it plays

- **The numbers** are one table a game, in `src/tuning.ts`: visits, supper seats, moods, the pace, what each thing gives.
- **The words** are in `src/words/`, one file a game. **Festivals and seasons** are in `src/calendar.ts`; a festival marked
  `standIn` has a day of mine until its book names one. **Places** are in `src/places.ts`.
- **Then play a year:** `pnpm --filter @luismlorenzana/uma-life simulate farm 120 6`. It prints when each kind of player reaches
  each tier, how full her five's bars are before a big fight, and whether anyone got stuck.

## Relationship content eligibility

`HELD` in `src/held.ts` enforces the current content eligibility for authored portrayals (UC68). Friendship progresses through
Trusted when courtship content is unavailable, whatever a pack, a scene or a save says. The friendship route is offered like any
other, with an ending after Trusted. If any layer has a courtship or a date for one of them, that road was written as a romance, and
Life offers none of it. The story’s `src/hold.ts` maintains the eligibility list, and a test keeps both lists in sync.

## What it reads from a pack

| Piece | For |
|---|---|
| `person/<id>` with `party`, `area`, `job`, `ties` | Where she is and who she's close to |
| `met` … `true-love`, `ending` | Her road. **A tier whose scene isn't in her pack is never offered** |
| `perk/<name>` | What she says when a tier lights it, on the tier's own screen |
| `season/<n>`, `after/<n>` | A talk once each season from Friend, and life after her ending |
| `talk/<tier>/<n>`, `meal/<n>`, `birthday` | Everyday scenes. Nothing repeats while something new fits. In Uma Cyberpunk, one whose `place` is `channel` plays before the ship comes, and the rest after |
| `friend-2` in Uma Cyberpunk, or anything that earns `fact/aboard` | Her five come aboard |
| `tell/<mood>` | How she is: `see` until you're close, `why` from Trusted, `told` once you're together. On Uma Cyberpunk's channel, Life's own lines |
| `news/<n>` | The street's small stories, a line a day |
| `out/<n>` | An evening out before you're together, the longest unheard first |
| `gift/<n>` | When you give her something |
| `late-birthday`, `festival/<id>` | From the day after her birthday, up to a week; and a festival's evening, with whoever sits first |
| `hold/<name>` | Women the pack holds back. Friends at most, whatever else it has (LF32). Without a `met`, she's never offered |
| `date/<n>` (the card, with a `kind`), `date/<n>/together`, `/invite`, `/not-tonight`, `/morning`, and `/night` if there is one | An evening. Any but `/invite` can be missing: the whole evening may be in it |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.
