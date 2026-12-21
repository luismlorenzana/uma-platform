# @luismlorenzana/uma-life

Relationships and the calendar in Uma Farm, Uma Quest and Uma Cyberpunk (uma-platform P264). What it will do, and why, is in
[the definition](../../docs/life/definition.md); this is how far the code has come.

| Subpath | What | Since |
|---|---|---|
| `.` | The rules: calendars, the four lights, `bondView`, the `life` module. Pure, no dependencies but the engine's types. ESM and CommonJS | 0.1.0 |
| `./react` | The screens and the `Extension` the engine mounts | Not yet: milestone 2 |

```ts
import { life, bondView } from '@luismlorenzana/uma-life'

// an RPG, before a battle: the four yes/no perks are already earned and lit
const bonds = party.map((heroine) => bondView(world.read<LifeState>('life')!, heroine))
// after it, send the engine's 'battle/done' with barSpent in the bar's own points; Life takes it off
```

**The four lights** (LF19) are one rule in all three games. Each RPG decides what a battle uses.

| Her bar | Lights | Perks lit, once her tier has earned them |
|---|---|---|
| Above 75 | 4 | Friend, trusted, dating, true love |
| Above 50 | 3 | Friend, trusted, dating |
| Above 25 | 2 | Friend, trusted |
| Above 0 | 1 | Friend |
| 0 | 0 | None. She fights at her full base strength |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.
