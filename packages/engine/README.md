# @luismlorenzana/uma-engine

What the three Uma games are rebuilt on (uma-platform P260, P261). [Contracts](../../docs/ecosystem/contracts.md) explains the
shapes; this code is the truth.

| Subpath | What | Since |
|---|---|---|
| `.` | The contracts: ids, the player and tokens, art slots, scenes, packs, rules, battles, saves. Pure, no dependencies, ESM and CommonJS | 0.1.0 |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.

A track adds its own pieces and events by declaring the engine's interfaces again:

```ts
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { festival: { day: number; title: string } }
  interface GameEvents { 'life/day': { day: number } }
}
```
