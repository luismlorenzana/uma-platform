# @luismlorenzana/uma-life

## 0.6.1

### Patch Changes

- Every festival is on its book's date (UC69), and a test reads the canon's own table. The Farm gains the Bright Basket Cup, the
  Five-Farm Table and the Bell and Ribbon Show; Quest its five Crown Days; Cyberpunk Open Channel and Engines Down.
- Uma Quest: when she's why you chose the place, setting out takes you to her.
- Whoever's waiting for you in town is called out over her face, and lit on the ship.
- Layout, checked for unreadable words on every screen at 740×360, 844×390 and 932×430: her page once supper's booked, the weather
  over Quest's towns, "Have a quiet day" over a roof, the ship's channel and its card, and the evening's two cards.

## 0.6.0

### Minor Changes

- **Needs uma-engine 0.3.0.** Life shows a new tier itself, through the engine's `earned`: light pours into her frame, the next mark
  sets, and she says what it means in a fight. On the friendship route (UC68) there are three marks, and nothing past Trusted.
- Her ending is on her road: at once after True Love, and some time after Trusted for a friend (LF35). Then `after` pieces join her
  talks, and `season` pieces come round once a year.
- The friendship route (UC68) is offered in full, and a road that has a courtship in it never is where courtship is unavailable.
- Every moment reads in silence: the day turns with shutters and a sunrise, a gold day clunking under the pointer, or a strip that
  lights the ship; and a plan says so where you made it. Sound follows the engine's one switch.

## 0.5.1

### Patch Changes

- **Silent** (P273): Life plays no sound until the owner says so. One line in `src/react/sound.ts` turns it back on.
- From playing a week each of Quest and Uma Cyberpunk: every reply has two wordings; two strangers a day at most, and in Quest
  they come to the town you're in; nothing can be handed over or found on the channel; a birthday on the channel has its own
  lines; and you aren't offered a gift to give one woman when another has asked for it.
- A birthday without a scene no longer falls back on a flirting line, which mattered for the ten of UC68. A test reads every line
  they can be given.

## 0.5.0

### Minor Changes

- A whole week. Messages (three a day at most, free), things you find and give, and a date with seven ways to play it: the dance
  and the night out have their own now. The Farm has a desk, Quest has wagers, and Uma Cyberpunk puts into port (LF34).
- **Life enforces current relationship content eligibility** (`HELD`, UC68), across packs, scenes and saves:
  no courtship, date, evening out, outing for two, night or flirting. A save that says otherwise is put right.
- The simulator uses Quest's new battle costs: 1 a fight, 2 a hard one, 4 a boss.
- In Quest, whoever's walking with you brings her own news, so her birthday isn't missed, and a town's page is about that town.
- News from a pack shows its title. Two pairs at one table never get the same line.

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
