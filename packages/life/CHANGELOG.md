# @luismlorenzana/uma-life

## 0.4.0

### Minor Changes

- Uma Quest has its own day, look and words. Each morning you pick a town and who walks there with you (LF33), the evening's in a
  tavern, and the calendar is the Crownwheel. Import `@luismlorenzana/uma-life/quest.css` after `life.css`.
- Reads the stand-in story's `tell`, `news`, `out`, `late-birthday` and `festival` pieces. A new pack now reaches a save that
  already knows her.
- Seats at supper can be swapped. The women next to each other end up closest.

## 0.3.0

### Minor Changes

- Uma Cyberpunk has its own day, look and words. It opens at 0140 on a call. The channel is where you talk, eat and spend a night
  before the ship comes; the ship is a dark cutaway that lights up as each five comes aboard; the week is its watch bill.
  Import `@luismlorenzana/uma-life/cyberpunk.css` after `life.css`.
- A Heroine the pack holds back is a friend at most, by the rules (LF32), and her page says that her story isn't here yet.
- Two of a five are never on one line before the ship reaches them (UC66), and they all come aboard together.
- A contest to play on a date, and tools as well as kitchen things to pass. Eating, helping and an outing have their own lines.
- Fixed: after "not tonight", the evening ended on the line for staying.

## 0.2.0

### Minor Changes

- All the rules: visits, six moods and six ways to come to her, evenings, a date that keeps its place, plans, gifts, supper
  guests, birthdays, one festival a season, her road, and where all 200 are each day. A save from 0.1.0 is upgraded.
- `/react`: `lifeExtension` for the engine's shell, with the Farm's day, a visit, the evening, three ways to play a date, the
  week on the wall, her page and the book. Quest and Uma Cyberpunk borrow the Farm's look and words until theirs are in.
- A year of simulated players, `pnpm --filter @luismlorenzana/uma-life simulate`, and a demo on port 6300.
- Needs uma-engine 0.2.0.

## 0.1.0

### Minor Changes

- The first rules: each game's calendar and the parts of its day, the four lights and the perks they light, and the `life`
  module, which turns the day, hears a finished scene and a finished battle, and makes the `BondView` an RPG reads.
