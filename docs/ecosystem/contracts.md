# Contracts · what the three games share

> **Status: version 0, 21 December 2026 (P260).** The shapes every track of [the rebuild](program.md) builds against, so
> eight sessions can start at once. **The Uma Engine session owns this page** and turns it into `packages/engine`; from
> version 1 the code is the truth and this page explains it. Want a change? Message that session with the reason. Shapes
> here are TypeScript-like sketches: names are fixed, details can grow.

## The decisions

| | All three games | Why |
|---|---|---|
| **Language** | TypeScript, strict, everywhere: client, API, tools | Already true |
| **Client** | React 19, Vite 7, one state store (Zustand), React Router, Tailwind on the shared theme | Already true; the versions move together from one shared list |
| **Rules** | Pure functions with no input or output: `(state, command) → state`. Seeded randomness only | Tests, replays and undo come free |
| **Screens** | Menus in React. Places, dungeons and battles on `uma-stage` (HD-2D, Three.js), one version in all three | One look, one set of fixes. No more card-only places |
| **Dialogue** | One player and one full-frame presenter for every scene in every game | Three players became three sets of bugs |
| **Saves** | One model: a journal of commands with checkpoints, in Dexie, synced by revision. Never localStorage | Resume anywhere, replay, and safe updates |
| **Content** | One pack format for story, foes, dates and places, checked when it loads | One importer, one publisher, one set of tools |
| **Art** | One resolver: ask for a slot, get the best picture there is | A missing picture is never a broken screen |
| **API** | One set of routes on uma-server: content, art, saves, health | Three copies drift |
| **What stays apart** | Each game's worlds, rules, balance, combat and look | They must feel like three games (UC18, UC23) |

## Ids

```ts
type Game = 'farm' | 'quest' | 'cyberpunk'
type HeroineId = string   // her stable actor id from the Ranker: the same in every game
type PlaceId = string; type FoeSlot = string   // the canon's 90 slots, e.g. "arclight.outer.queen"
type Source = 'stand-in' | 'authored'          // carried by every piece of story and art
```

An id never changes meaning and never holds a name. A save keeps ids only, so words and pictures can be replaced freely.

## Content packs

```ts
interface Pack { schema: 1; game: Game; release: string; previous?: string
  parts: Record<string, { path: string; sha256: string; bytes: number }> }

interface Piece<T> { id: string; source: Source; heroine?: HeroineId; data: T }
```

- **Two layers.** The stand-in pack covers everything. The authored pack covers what's written. The loader takes the
  authored piece when there is one, piece by piece, and the stand-in otherwise.
- **The same piece ids in both layers.** `heroine/<id>/friend-1` is that scene, whoever wrote it. That's what makes the swap
  safe.
- **A swap never takes anything away** (UC55): tiers, perks, dates and endings stay earned. The Journal replays the version
  that was played.
- **Her page shows it:** a small "Stand-in story" mark while any of her road is a stand-in, gone when it isn't.

### The pieces of a Heroine's road

| Piece | How many | Canon |
|---|---|---|
| `opening-1`, `opening-2`, `gathering` | Her solo chapters, then her five | UC54 |
| `met`, `friend-1..3`, `trusted`, `courtship`, `true-love` | The scenes that earn each tier | UC55 |
| `talk/<tier>/<n>`, `meal/<n>`, `gift/<n>` | Everyday scenes, at least 6 talks a tier | UC32 |
| `date/<n>` with `invite`, `night`, `morning`, `not-tonight` | 7 at least, one that fits any day and place | UC46, UC48, UC57 |
| `season/<n>`, `birthday`, `festival/<id>` | The calendar's moments | UC33 |
| `perk/<tier>` | One line in her voice, four in all | UC34 |
| `ending`, `after/<n>` | Her ending, and life after it | UC56 |

Party pieces (`party/<n>/strike`, `lost`, `lieutenant`, `crossing`…) and foes (`foe/<slot>`) follow the same rule.

### Scenes

```ts
interface Scene { id: string; place: PlaceId | 'here'; cast: string[]; steps: Step[] }
type Step =
  | { say: string; line: string; mood?: Mood }         // say: a cast id, "her", or a townsperson
  | { narrate: string }
  | { choice: string; options: { id: string; label: string; then?: Step[] }[] }
  | { when: string; is: string; then: Step[]; else?: Step[] }
  | { show: ArtSlot } | { move: string; to: string } | { battle: string } | { earn: string }
```

Tokens: `{name}`, `{they}`, `{them}`, `{their}` for the player (UC35); `{her}` for the Heroine's name, `{place}`, `{season}`
and `{work}` for stand-ins. The player never speaks except through choices.

## Art

```ts
interface ArtSlot { kind: 'portrait' | 'expression' | 'splash' | 'place' | 'map' | 'sprite' | 'battle' | 'foe' | 'icon' | 'fx'
  subject: string; look?: string; mood?: Mood }
interface Art { url: string; source: Source; width: number; height: number; focus?: [number, number] }
resolve(slot): Art   // authored exact → authored near (her neutral, the place's day view) → stand-in. Never throws
```

- Every screen asks for a slot and never for a file.
- A stand-in is a designed picture, sized and framed like the real one, so a layout never moves when art lands.
- The resolver keeps a list of the stand-ins it served. That list is the art queue.

## Saves

```ts
interface Save { game: Game; version: number; owner: string; player: { name: string; pronouns: 'they'|'she'|'he' }
  packs: { standIn: string; authored?: string }; checkpoint: State; journal: Command[]; revision: number }
```

- A command that can't apply is refused, never half-applied. Two tabs or two phones can't both win.
- A running scene or battle finishes on the pack it started with.
- New saves have their own family name (`<game>-next`). Live saves are never read, moved or written by `/next`.

## The bond half and the battle half

The Life track owns the left side. Each RPG owns the right. They meet here and nowhere else:

```ts
interface BondView { heroine: HeroineId; tier: 'met'|'friend'|'trusted'|'dating'|'true-love'
  bar: number          // 0–100: Spark, Vow or Morale
  perks: { friend: boolean; trusted: boolean; dating: boolean; trueLove: boolean } }   // earned, and lit by the bar

interface Battle<Setup, Result> {
  prepare(input: { party: HeroineId[]; bonds: BondView[]; encounter: string; seed: number }): Setup
  step(state: Setup, command: unknown): Setup
  result(state: Setup): Result | null }

interface BattleReport { won: boolean; fought: HeroineId[]; barSpent: Record<HeroineId, number>; moments: string[] }
```

- `moments` are things worth talking about later ("she covered Danjin"). Life turns them into scenes. No battle writes a bond.
- Perks have one meaning everywhere (UC34): **friend** follows up or covers, **trusted** hands on a turn, **dating** lifts her
  while the bar is full, **true love** is a finisher with the player. Each RPG names and tunes its own.
- Battles never cost a day, and the calendar never blocks one (UC32).

### Her page

One Heroine profile in all three games, from the Life track, with a slot each RPG fills:

| Tab | Owner |
|---|---|
| **Her** (portrait, tier, bar, what's next with her, stand-in mark) · **Road** · **Dates** · **Journal** | Life |
| **Battle** (her role, loadout, skills, perks as they work in this game) | That game's RPG |
| **Wardrobe** · **Ties** (her party, sisters and picks) | Life |

## Where code goes

```text
uma-platform/packages/engine          ids, packs, scenes, saves, art resolver, /next shell      (Uma Engine)
uma-platform/packages/life            calendar, bonds, dates, bar, perks, her page              (Uma Life)
uma-platform/packages/stand-in-story  the stand-in packs' source and compiler                   (Uma Stand-in Story)
uma-platform/packages/stand-in-art    the stand-in pictures' generator                          (Uma Stand-in Art)
<game>/apps/web/src/next              the new game: its screens, worlds and settings            (Uma Engine sets it up)
<game>/apps/web/src/rpg, packages/…   its RPG                                                   (that game's RPG session)
```

Until `packages/engine` ships, copy the shapes you need from this page into your own `contracts.ts`, and swap the import
when it lands.
