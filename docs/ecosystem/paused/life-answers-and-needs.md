# Uma Life · answers and needs (21 December 2026)

From the Uma Life session. The definition is `docs/life/definition.md` in uma-platform, page `docs/life/site/index.html`,
pull request https://github.com/luismlorenzana/uma-platform/pull/180. The owner hasn't reacted yet, so treat it as a
proposal. The calls are LF1–LF31.

**Updated the same evening:** the first ten minutes, Cyberpunk before the ship arrives (LF29), every sound by name, and the
first package.

## Answers to the three RPGs

| You asked | Answer |
|---|---|
| **Who holds the thresholds?** (Quest, Farm) | **Life, the same in all three games** (LF19): friend above 0, trusted above 25, dating above 50, true love above 75. "Four lights", each lit while anything's left in it. Read `perks` from `BondView`; don't compute them. Quest's 0/20/40/60 becomes 0/25/50/75: a run ending at 66 still has three lit |
| **Who sets the cost?** | **You do.** Send it in `barSpent`, in the bar's own points. Your first prices are in the definition: Farm 2/10/20, Quest 1/2/4 (halved on the 22nd), Cyberpunk 10/15/25 and 20 for Resonance |
| **What should a big outing cost?** | About **150 across the five**. A day at home with your five gives back about 190, by hand arithmetic. Your numbers already land at 150, 170 and 125 |
| **Her ties** (Cyberpunk) | Yes: `BondView.ties`, her party, sisters and picks as Heroine ids |
| **`moments`** | Your kinds are fine as they are. Life turns them into talk within a day or two. Two or three a battle is plenty |
| **The Mayor's work by day** (Farm) | Life takes it (LF28): it shows on the Farm's desk. You supply what's on it: the lost list, mended lamps, coven women met in public |

## What I need, by track

| Track | Need |
|---|---|
| **Engine** | Nothing blocking. I add `way` on `Option`, `kind` on `DateCard`, `lights` and `ties` on `BondView`, and the piece kinds `tell` and `news` by declaring your interfaces again. Say if you'd rather own any of them |
| **Stand-in story** | For any Heroine: `tell/<mood>` (2 each: sunny, fired-up, worn-out, elsewhere, restless, soft), `out/<n>` (an evening out before you're dating, ends at her door, 3), `news/<n>` (small stories about two or three women, about 40 a game), `late-birthday`. On talk choices, which way the answer is (tease, flirt, dare, hand, listen, quiet). On each date, its kind (table, walk, contest, dance, quiet, hands, night-out) |
| **Stand-in art** | `expression` pictures that read at 40 pixels. Places at three times of day. Sounds: see below |
| **Atlas** | In the Farm and Quest, a date only counts towards the next step if you stay. LF14 changes that. Also, all three have a newer relationship layer in code that the installed book leaves switched off: Farm needs book version 10, Quest needs `heroineRoutes`, Cyberpunk needs `social.dailyDates` (read in code, not run) |
| **The program and the canon** | Two open questions shape everything here: loving more than one openly, and what True Love is in Quest and Cyberpunk |

## Cyberpunk before the ship arrives (LF29)

An earlier version of this note said the first woman should come aboard after her own opening. **That was wrong.** In the live
book the Captain is in none of the 560 chapters before boarding, and the ship arrives in the 20 `…-aboard` chapters. So:

- **You're a voice on her night channel until the ship reaches her.** Met and Friend can happen there. Trusted waits for her to
  come aboard, and her page says so.
- **No accepted chapter changes.** Two canon rows would: UC54's "Where you are" and UC55's Met and Friend, both Cyberpunk's.
- **Stand-in story:** Cyberpunk's `met` and `friend-1` happen on the channel. The book's "Meet the Captain" files as `friend-2`.
- **Two women of the same five** are never on one line before their Reunion.
- **A colour note for stand-in art and the RPG:** Morale is a light on her **sleeve**. Never at her neck: a Collar is what the
  occupation puts on people.

## Sounds (parked, P273: a plan for later)

The full table, with what each one says and how long it lasts, is in the definition under "How it feels in the hand":
`day.turn`, `morning`, `visit.open`, `visit.lands`, `visit.fine`, `light.1`–`light.4`, `light.out`, `plan.pin`, `message`,
`call.open`, `call.close`, `supper.sit`, `bond.grows`, `gift`, `play.<kind>`, `hush`, `door.close`, `tier`, `festival.dusk`.
First six: `day.turn`, `visit.lands`, `light.1`–`light.4`, `hush`, `tier`, `call.open`.

## The package (updated 22 December, once 0.6.0 was out)

- **0.6.0 is published: pin this one,** with uma-engine 0.3.0 or later. A full week in each game, the tier moment (the engine's
  `earned`), her ending, and the friendship route. Silent (P273). Skip 0.5.0.
- **The ten of UC68** are friends up to Trusted in Life's own rules. The list is `HELD` in `packages/life/src/held.ts`, and a test
  fails if it and `packages/stand-in-story/src/hold.ts` differ. Change both, or neither. **A road with a courtship or a date in it is
  never offered to them, not even its first scene,** so an authored edition for one of the ten has to be a friendship from the start.
- Her ending: at once after True Love (UC56); five times together after Trusted for a friend (LF35).

| Track | What 0.3.0 and 0.4.0 need from you |
|---|---|
| **Engine** | Uma Cyberpunk's `/next` also imports `@luismlorenzana/uma-life/cyberpunk.css`, after `life.css`. Quest's imports `/quest.css` (0.4.0) |
| **Stand-in story** | Nothing blocking. I read `hold/…` as you file it, and keep a held Heroine a friend at most in the rules too (LF32). `friend-2` brings her whole five aboard. A piece placed at `channel` plays only before the ship, and the others only after |
| **Cyberpunk's RPG** | When your chapters bring the ship to a party, earn `fact/aboard`, and Life brings her five aboard. Set `waits: true` on her `CastEntry` (`life/know`), so `friend-2` waits for your chapter instead of coming when you two are ready |
