# @luismlorenzana/uma-life

Relationships and the calendar in Uma Farm, Uma Quest and Uma Cyberpunk. What it does, and why, is in
[the definition](../../docs/life/definition.md).

| Subpath | What |
|---|---|
| `.` | The rules: calendars, the four lights, everyone's day, and the `life` module. Pure, no dependencies but the engine's. ESM and CommonJS |
| `/react` | `lifeExtension`: the rules and the main screen, for the engine's shell |
| `/life.css` | Its styles. Import it after the engine's |
| `/farm.css`, `/quest.css`, `/cyberpunk.css` | That game's look, after `/life.css`. Without it Quest's day and calendar have no layout at all |

```tsx
import { lifeExtension } from '@luismlorenzana/uma-life/react'
import '@luismlorenzana/uma-life/life.css'
<GameApp … extensions={[lifeExtension, rpg]} />
```

Life keeps every Heroine's romance bar, by [the rules all three games share](../../docs/ecosystem/contracts.md#the-bond-half-and-the-battle-half).
An RPG never imports Life. It asks for her bond, with her perks already lit or not, and sends back what the battle used in the
engine's `battle/done`:

```ts
import { battleOrder } from '@luismlorenzana/uma-engine'
const order = battleOrder(party, encounter, world.seq, world.bond)     // on a screen: useGame().bond(heroine)
```

| Her bar | Lights | Perks lit, once her tier has earned them |
|---|---|---|
| Above 75 | 4 | Friend, trusted, dating, true love |
| Above 50 | 3 | Friend, trusted, dating |
| Above 25 | 2 | Friend, trusted |
| Above 0 | 1 | Friend |
| 0 | 0 | None. She fights at her full base strength |

## Everyone, and her page

**Everyone** in the menu asks who's free, who's low and so on, and **All of them** is the album: every party in the order it joins,
the one who leads first. A name is there once you've met her. Her page has her portrait and the ladder of five, then **Her**,
**Perks**, **Road**, **Ties** and any page an RPG adds. Which story is a stand-in shows only after opening the game with `?dev=1`.

## A day you walk

```tsx
import { lifeWith } from '@luismlorenzana/uma-life/react'

extensions={[lifeWith({ place: () => import('./city/CityDay') }), rpg]}
```

A game's own place stands where Life draws its street, the people on it and its tram. The day's page, the ribbon, the corner and the
ticket stay Life's, over the place. The page is there on a fresh morning, folds away as soon as you set off, and comes back at a tap on
the ribbon.

```tsx
export default function CityDay({ area, onArea, people, onVisit, busy }: DayPlaceProps) {
  const here = useMemo(() => people.filter((p) => p.area === area).map((p) => ({ id: p.heroine, name: nameOf(p), quiet: !p.may })), [people, area])
  return <PlaceView place={placeOf(area)} people={here} busy={busy} onTalk={onVisit} onDoor={(door) => onArea(areaOf(door.to.place))} … />
}
```

- **It stays mounted while a visit is open,** so closing one brings you back to where you stood. A scene is another screen, so after one
  it's built again: keep `stage.where` if you want her to be standing there still.
- **A visit on the way stays open through arrival.** The destination mounts behind the result with `busy` set until the player continues to town.
- **`people` is everybody you know or are looking for,** in every area, whoever matters most first. `may` is false once you've seen her,
  when the day has no time left, and while you're somewhere else.
- **`onArea` is refused** for an area that isn't open today, and `area` stays as it was. A line on the day's page sets it too.
- **On the ship,** whoever's on the channel stays Life's, over the deck: nobody can walk up to a voice.
- **If the place can't load,** the day draws its own street, and nothing is out of reach.
- **A visit has an address,** `life/visit/<heroine>`, with a place or without one. One that can't be made goes back to the day.

[The demo's](demo/CityDay.tsx) is uma-stage's sample place: `?place=1`.

**A game can keep someone somewhere** with three commands, passed when its own rules say so. None touches bonds, bars or tiers, and a
game that sends none plays as before:

```ts
send({ type: 'life/home', heroine, home: { part: 'second', area, spot } })   // a married woman, at home that side of the day
send({ type: 'life/home', heroine })                                          // her own day again
send({ type: 'life/stayed', heroine, area, spot })                            // after supper: there next morning, in the first part
send({ type: 'life/workplace', heroine, workplace: { area, spot, rests: 2 } }) // she works her own shop, and rests on the third weekday
send({ type: 'life/workplace', heroine })                                     // back at her cast workplace, on Life's usual days
```

- **At home,** a visit there is an ordinary visit. If she'd have worked that side of the day, she works the other side instead. Only a
  woman you've married is at home, at a spot of the game's own map.
- **Stayed** is for one of tonight's supper table. The next morning she's at the spot, then has her day as usual.
- **A workplace** is where her game says she works, such as the shop she runs: a spot of its map, open. She's there in the part of the
  day she always works, a visit there is an ordinary one, and her page's job names it. `rests` is her day off, an index of the
  calendar's `weekdays` as `dateOf(game, day).weekday` gives it: she rests that day and works the rest of the week, the town's rest day
  too. Without `rests` she keeps Life's usual days off. A married woman's side of the day at home still wins, and the ship keeps
  watches, so Cyberpunk takes no `rests`. **A spot a game adds with `placeLife` is anyone's** to wander to, work at or meet a friend
  at. A workplace that's hers alone starts `closed`, and the game sends `life/open` for it the day it becomes hers (the Farm's
  projects, uma-farm#446).

## Festivals

A festival takes the whole day, and Life plays all of it: who you go with, seven stalls, and dusk
([how](../../docs/life/definition.md#festivals-and-birthdays)). An RPG can add a day of its own, kept every year from then on, from
any screen. Cyberpunk's is the date a capital was freed:

```ts
send({ type: 'life/keep-day', festival: { id: 'free-day-1', name, season, day } })     // the name is the pack's
```

## Gifts, the ring and jewellery

The owner's calls B1, B3 and B4 ([the four pillars, whole](../../docs/ecosystem/pillars.md#bonds); the rules in
[the definition](../../docs/life/definition.md#gifts-the-ring-and-jewellery)). Every game gives from its own screens through
`life/give`, and Life's own Visit offers a gift, a piece of jewellery and her ring when you carry them.

```ts
import { itemId, jewelleryOf, ringFor, sceneArt } from '@luismlorenzana/uma-life'
send({ type: 'life/keep', item: itemId('gold', { kind: 'ring' }) })                  // 'ring/gold', from the shop or the bench
send({ type: 'life/keep', item: itemId('locket', { kind: 'jewellery', crafted: true }) })  // 'crafted/jewellery/locket'
send({ type: 'life/give', gift: 'crafted/jewellery/locket', to: her })              // a meal's worth, and hers to wear
send({ type: 'life/agree', heroine: her })                                          // her proposal and your yes: at once
send({ type: 'life/schedule', heroine: her, day })                                  // refuses "You'll need a ring." without one
const look = sceneArt(life, her, 'date-3', art)                                     // 'date-3/alt' once she has jewellery and it's published
```

| | |
|---|---|
| **Items** | What you come across is a plain id. What's made or bought says what it is: `ring/<name>`, `jewellery/<name>`, and `crafted/` before either or before a plain name. `itemOf(id)` reads one, `itemId(name, { kind, crafted })` writes one. Only plain finds fill the pockets' six |
| **A gift** | Her wish (`wishOf`) tops up her bar by `bar.talk`, a crafted one by `bar.eat`, once every `giftEvery` days (`bond.topped`). Never a step of her road |
| **Jewellery** | Kept among her keepsakes. `jewelleryOf(state, her)` lists it. `sceneArt(state, her, key, published)` answers `<key>/alt` while she has some and the alternate is published (the game's art resolver, approved art only, or a test), and `<key>` otherwise |
| **The ring** | `ringFor(state, her)` is the one on her promise, or else the first you carry. Given in a visit once she's asked, it goes on `promises[her].ring`. `life/schedule` sets one aside the same way, and refuses without one; so does the road's last step, and her `true-love` scene earns nothing without one. The ring stays on her promise after the wedding |

## How far the bonds have come

`closestShare(state, count)` says how far along the `count` women closest to you are, 0 to 1 over all of them, True Love being the whole of it.
It's for the game's side of
[the record the three games share](../../docs/ecosystem/contracts.md#the-record-the-three-games-share). `isFree(state)` is false in the
middle of an evening or a festival, when nothing should break in.

## Looking at it

```bash
pnpm --filter @luismlorenzana/uma-engine build
pnpm --filter @luismlorenzana/uma-life demo       # http://127.0.0.1:6300/?game=farm&at=new
```

`at=new` is a new game, `at=friends` is day five with three friends, and `at=dating` is day six, dating one of five.
`at=festival`, `at=birthday` and `at=late` (two days after hers) are days that come once a year, `at=love` has her promise and
her ending ahead. The demo uses invented characters, dialogue, and pictures. For Uma Cyberpunk, `friends` has the ship about to reach her, and `dating`
has the first five aboard.

It plays its own short road until `node packages/life/demo/roads.mjs` copies in the stand-in story's (git ignores the copy). In the
browser's console, `await tap(/Go on/)` and `await read()` play it for you, and `await live(1)` lives a day and says what
happened.

**Before you change a screen's layout, and after:** `await fresh()` starts a new game, and `await week('largest', 7)` lives a week at
that text size, opens every other page, and lists each screen's faults: words cut off or covered, buttons on top of each other, too
small to tap, or past the edge. An empty list is the goal at 844×390 and 667×375, at `'normal'` and `'largest'`. `quick(3)` first plays
it three times as fast, even in a window nobody's looking at. `faults()` is this screen alone.

**The screens that are pictures** (the day, a visit, the evening, the week, a festival) are drawn for a grid of 52 by 24 letters, and must
fit one of 43 by 22. A bigger text size grows their words until the picture's full. Everything for reading grows all the way.

## Changing how it plays

- **The numbers** start as one shared table, `DEFAULT_TUNING` in `src/tuning.ts`: visits, supper seats, moods, the pace, what
  each thing gives. **A game passes its own** once, as it starts, before the first day: anything it leaves out keeps the shared
  value, and no other game changes. Each call starts from the shared table again, and nothing goes in a save.

  ```ts
  import { tuneLife } from '@luismlorenzana/uma-life'
  tuneLife('cyberpunk', { bar: { eat: 25, out: 30 }, pace: { trusted: { together: 5 } } })
  ```
- **The spots** start as one shared map, `DEFAULT_MAPS` in `src/places.ts`. **A game passes its own** the same way, once, as it
  starts: each joins the area it names, after its shared spots, and one with a shared spot's id takes its place. A work spot
  fills with whoever Life has working there, so a room a game adds later needs no change here.

  ```ts
  import { placeLife } from '@luismlorenzana/uma-life'
  placeLife('cyberpunk', { ship: [{ id: 'hangar', indoors: true, work: true }] })
  ```

  **Areas of its own** come after the shared ones. One can start shut (`closed`), and so can a spot: a shut place is no stop on a
  road, nobody's there and no date is set there until the save opens it with `{ type: 'life/open', place }`, which is kept in the
  save. An area's `residents` are there on `days` of the weekdays they work, each her own, at its open spots: at its work spot when
  she'd be working, and in her usual places the rest of the week. Nobody else lives there or wanders in, nobody follows a friend
  there or out of it, and `life/home`, `life/stayed` and `life/workplace` keep a woman there only once her spot is open.

  ```ts
  placeLife('quest', {}, { areas: [{ id: 'capital-north', closed: true, residents: ({ party }) => party === 1, days: 2,
    spots: [{ id: 'academy-yard-north', work: true }, { id: 'castle-home-north', indoors: true, table: true, closed: true }] }] })
  send({ type: 'life/open', place: 'capital-north' })
  ```
- **The words** are in `src/words/`, one file a game. **Names are the pack's:** `src/places.ts` has ids and what each place is
  like, and `src/calendar.ts` has the lengths and the festivals' ids. A `place/<id>` piece says what a place is called, and
  `calendar/year` says what the seasons, the days and the festivals are and how the years are counted. Without them a place
  reads as its id and the calendar uses plain words.
- **One pace for all three** ([B2](../../docs/life/definition.md#one-pace-a-band)): `paceInBand(tuning, game)` names every measure
  outside `PACE_BAND`, so a game's test holds its numbers to it: `expect(paceInBand(MY_TUNING, 'quest')).toEqual([])`, with a
  timeout of 30 seconds or so. `measurePace` gives the numbers it measured.
- **Then play a year:** `pnpm --filter @luismlorenzana/uma-life simulate farm 120 6`. It prints when each kind of player reaches
  each tier, how full her five's bars are before a big fight, and whether anyone got stuck.

## The place you run: stores and runs

The upkeep and gathering every game's place asks for ([the place you run](../../docs/ecosystem/place.md)), as a module of its own
beside Life. Each game passes its own names and numbers, checked as it starts:

```ts
import { life, stores } from '@luismlorenzana/uma-life'
const kingdom = stores({
  stores: { rations: { start: 10, cap: 30 }, ore: { start: 0, cap: 50 } },
  orders: { steady: { rations: -2 } },                                   // standing orders; the first is where a game starts
  sources: { mine: { daily: { ore: 3 }, cap: { ore: 7 } } },             // builds up while you play, to a cap
  runs: { caravan: { days: 3, brings: { rations: 12 } } },               // back after days or fights, never failing
})
createRules(game, [story, life, kingdom])
```

| It | How |
|---|---|
| **Settles** | When Life starts a new day: the standing order's upkeep and income, every source a day fuller, every run a day further. `last` says what changed that day, once (`stores/seen`) |
| **At its own beat** | With `beat: true` the standing order is paid only at `stores/settle` (a rest on the road, a port), never at the day's end. `stores/settle { order? }` pays the standing order now, or the named one once, and works with or without `beat`. Sources and runs still move on game days only, so settling more often builds nothing faster |
| **Takes** | `stores/take { amounts }`: upkeep and costs take what there is, never below nothing, and never refuse a store the game keeps |
| **Comes up short** | Never below nothing: a settling or a take that can't pay a store in full counts it one more short. `shortOf(state, store)` counts the times in a row, and the game says what that does, a step at a time. Paid in full again, it's gone |
| **Runs** | `stores/send` (who, which run); back after its days or its fights (`battle/done`), whichever comes first |
| **Gathers** | `stores/gather`: everything built up and every run that's back, in one action. `ready()` says what it would bring |
| **Spends** | `stores/spend` refuses what isn't there, for a price the player chooses; `stores/add` for what the game's own rules bring in, such as salvage, to each store's cap |
| **From another rule** | `stores/take`, `stores/add` and `stores/settle` are events too: another module sends them in the same step, and the stores hear them as the commands. A store the game doesn't keep, or an order it hasn't, refuses the command that sent them. `take()`, `add()` and `settleOrder()` are the same as functions, for a game that wraps the module |
| **Shows it once** | `last` gathers what changed on the day, the settling and every take or beat after it, until the game marks it `stores/seen`; a new day starts it afresh |
| **Before a big fight** | `ledger(state, needs)`: what's kept up and what's missing, store by store |

```ts
const road = stores({ stores: { rations: { start: 6, cap: 40 } }, orders: { rest: { rations: -1 } }, beat: true })
// the road's module, when the five sit down at a campfire:  events: [{ type: 'stores/settle' }]
// and when a siege begins:                                   events: [{ type: 'stores/take', amounts: { rations: 4 } }]
```

Game days and fights only, never real time, and nothing ends the game. A save from before the module starts it fresh. Taking and
the beat keep the save's shape (version 1), and a game that sends neither plays as before.

## What it reads from a pack

Use `calendarYearLabel(game, day, changedOn)` to show the pack's year count. Omit `changedOn` until the game has recorded
the day the condition in `years.afterWhen` is met. An older pack without a year count displays plain years starting at one.
The labels and the change of count use the save's existing 120-day year.
For Life's date planners, supply `lifeWith({ yearChangedOn: (save) => … })` with that saved day. The circular planner labels
the selected day, and the rectangular planner labels the current day.

| Piece | For |
|---|---|
| `person/<id>` with `party`, `area`, `job`, `ties` | Where she is and who she's close to |
| `met` … `true-love`, `ending` | Her road. A first meeting requires a `met` scene. **A tier whose scene isn't in her pack is never offered** |
| `perk/<name>` | What she says when a tier lights it, on the tier's own screen |
| `season/<n>`, `after/<n>` | A talk once each season from Friend, and life after her ending |
| `talk/<tier>/<n>`, `meal/<n>`, `birthday` | Everyday scenes. Nothing repeats while something new fits. In Uma Cyberpunk, one whose `place` is `channel` plays before the ship comes, and the rest after |
| `friend-2` in Uma Cyberpunk, or anything that earns `fact/aboard` | Her five come aboard |
| `tell/<mood>` | How she is: `see` until you're close, `why` from Trusted, `told` once you're together. On Uma Cyberpunk's channel, Life's own lines |
| `news/<n>` | The street's small stories, a line a day |
| `out/<n>` | An evening out before you're together, the longest unheard first |
| `gift/<n>` | When you give her something |
| `late-birthday`, `festival/<id>` | From the day after her birthday, up to a week; and a festival's evening, with whoever sits first |
| `date/<n>` (the card, with a `kind`), `date/<n>/together`, `/invite`, `/not-tonight`, `/morning`, and `/night` if there is one | An evening. Any but `/invite` can be missing: the whole evening may be in it |

Private; personal use only. Published to GitHub Packages: each game needs **Read** access to this package (Package settings →
Manage Actions access) for its CI to install it.
