# The four pillars, whole

> **Status: 31 December 2026.** The owner's word of 31 December, for M5, [the pillars, whole](roadmap.md#m5-then-the-pillars-as-the-owner-set-them).
> This page is the shared spec: every call below has an id, and every M5 packet for this work cites the ids it builds.
> Each game's own spec pages take the rules and their numbers in the same pull request as the code, as always. The canon
> follows these calls through the canon lane ([K1](#k1-the-canon-follows)); until it does, this page and the owner's word
> decide.

## The short answer

- **Four pillars, the same four in every game:** **bonds**, **the farm**, **the base** and **the fight**. They replace
  the old four (bonds, the place you run, the fight, the bigger mode): the place you run splits into the farm (the
  economy) and the base (the place itself), and the bigger mode becomes the base's big fight.
- **Bonds** gain gifts that top up her bar, one relationship pace across the three games, a ring that confirms the
  wedding and jewellery that shows in her scenes.
- **The farm** is the economy: daily upkeep, gathering, buying and selling, loans, and a crafting bench, in every game.
- **The base** is where you post your women to keep its facilities running, and it has a big fight both ways, defence and
  invasion: the Farm's city defended as a tower defence, Quest's castles built, held and stormed, and Cyberpunk's ship
  fighting ship to ship, attacked as well as attacking.
- **The fight** keeps each game's rules and gets each game's own look: the Farm like Persona, Quest like Octopath
  Traveler with still sprites, Cyberpunk's tactics cutting to a splash for every attack.
- **The worlds** stay on one HD-2D engine, uma-stage, and gain biomes and four seasons by palette, with alien planets for
  Cyberpunk.

## Where things stand

What the research of 31 December found at the live builds (Farm `64f6393`, Quest `834c4ec`, Cyberpunk `2ba2296`), with
the calls that close each gap.

| | Farm | Quest | Cyberpunk | Calls |
|---|---|---|---|---|
| **One HD-2D engine** | uma-stage | uma-stage | uma-stage | Built ([W1](#w1-one-engine)) |
| **Biomes and seasons in the world** | Quarter paints; rain greys the light | Five kingdoms look the same on foot | A night dockside, no planets | [W2](#w2-biomes-and-seasons-by-palette), [W3](#w3-cyberpunks-planets) |
| **Full combat on placeholders** | Every kind plays; figures and foes drawn on paper in code | Every kind plays; the siege is a menu | All 65 missions and the sorties play | [F1](#f1-each-games-look)–[F5](#f5-placeholders-everywhere) |
| **Daily upkeep** | Built | At the road's rests only | Built | [E1](#e1-upkeep-every-day) |
| **Loans** | None | None | None | [E2](#e2-one-lender-in-every-game) |
| **Buy and sell** | Buy only | Buy only | Built | [E3](#e3-buy-and-sell) |
| **Gathering** | Built | Built | Built | [E4](#e4-gathering) |
| **Crafting** | A charm at camp | The forge, one recipe | Rig parts and fits | [E5](#e5-a-bench-in-every-game) |
| **Gifts that fill her bar** | Remembered, never counted | The same | The same | [B1](#b1-gifts-top-up-her-bar) |
| **Relationship pace** | Spark | Vow fills at half the others' rate | Morale spikes to 70–90 in the first outings | [B2](#b2-one-relationship-pace) |
| **A ring, jewellery** | None | None | None | [B3](#b3-the-ring-confirms-the-wedding), [B4](#b4-jewellery-shows-in-her-scenes) |
| **Posting women to facilities** | None: she works her own project | Stewards only | Four rooms take a post | [A1](#a1-posts-in-every-base) |
| **Facilities arm the big fight** | Projects, unstaffed | Laws, unstaffed | Freed rooms, unstaffed | [A1](#a1-posts-in-every-base), [A2](#a2-a-staffed-facility-draws-its-store) |
| **Defence** | None | Each crowned castle once | Escort objectives only | [A3](#a3-the-farm-the-city-held-as-a-tower-defence), [A4](#a4-quest-castles-built-held-and-stormed), [A5](#a5-cyberpunk-ship-to-ship-both-ways) |
| **Invasion** | The op into a city's mirror | Boss fights around the siege | Sorties, then aboard | The same |
| **Every screen in Uma Design** | 13 of 26 | 15 of 26 | 13 of 26 | [U1](#u1-every-screen-captured) |

## Bonds

### B1. Gifts top up her bar

A gift she loves tops up her bar like a talk, once a week, and a gift crafted at the bench ([E5](#e5-a-bench-in-every-game))
counts as a meal. A gift alone never moves her to a new tier: the tier still needs its time together. Every game gives
from its own screens (her page and a visit), through Life's `life/give`, which today no game sends. Built in uma-life,
then wired in each game. The owner's call, against the canon's "never a gift or an item alone" ([K1](#k1-the-canon-follows)).

### B2. One relationship pace

The three games keep their own bar names (Spark, Vow, Morale) and their own way of filling it, but play inside one band,
measured by Life's simulator on each game's tuning (Uma Design's Life charts):

| Measure | The band | Today |
|---|---|---|
| A devoted player's tiers | Days 2–3, 8–10, 10–12, 15–17 | Farm 2, 9, 11, 16; Quest 2, 8, 10, 16; Cyberpunk 3, 9, 12, 17: inside |
| A social player's tiers | Days 2–3, 10–13, 13–17, 22–26 | Farm 2, 11, 16, 25; Quest 3, 13, 17, 26; Cyberpunk 3, 10, 13, 22: inside |
| Her five's bar before a big outing, after the first week | 35–45 | Farm 40–45; **Quest 23–30**; Cyberpunk 33–40 |
| Any outing's bar after day 3 | Never over 60 | **Cyberpunk 70 and 90** on days 2–3 |
| What a talk, a meal and a festival fill | Within a third of each other across the games | **Quest's are half** the others' (a talk 5, against 10) |

Quest's fills come up, and Cyberpunk's first outings come down, until all three sit in the band. A test in uma-life runs
the simulator for each game and fails outside it. Each game's `docs/life.md` states its numbers.

### B3. The ring confirms the wedding

She proposes, in every game, and your yes is at once: the engagement is hers and immediate, as today. The **wedding**
needs a ring, crafted ([E5](#e5-a-bench-in-every-game)) or bought; until you have one, the wedding waits, and booking it
says so. The ring is kept, and shows at the ceremony. Built in uma-life (the wedding refuses without a ring), then in
each game's bench, shop and wedding.

### B4. Jewellery shows in her scenes

Give her a piece of jewellery and every scene of hers that has an **alternate splash** plays it: the same scene, the same
words, another picture. Nothing is gated, and no new scene is written. Life records the jewellery she has; the scene
player asks for `<scene art>/alt` when she has some, and falls back to the usual picture when there's none. The
alternate splashes are character art, so ChatGPT draws them ([art authoring](art-authoring.md)); until one is published,
the scene plays as before.

## The farm

### E1. Upkeep every day

Every game settles its stores at Life's day's end, never in real time and never on a calendar slot ([place](place.md),
rules 3 and 4). The Farm and Cyberpunk do already. Quest adds the crowned castles' garrisons, which eat at the seat each
day; the road keeps eating at its rests.

### E2. One lender in every game

| | Farm | Quest | Cyberpunk |
|---|---|---|---|
| **The lender** | The city treasury | The Crown's treasury, against the next harvest | Port credit, against freight |

You borrow up to a cap that grows with progress, pay interest each week, and repay from the store at the day's end. A
missed repayment closes credit until it's paid, and nothing worse: never a bond, never the game. The canon's villains
lend too (a coven bank in the Farm, a lending house in Quest), and they stay villains: the player never borrows from
them. Built on a shared loans module in uma-life's stores engine.

### E3. Buy and sell

Every game buys and sells its stores. The Farm's prices move and read a week ahead, as today; Quest's are fixed and its
Laws change them; Cyberpunk's differ by port. The Farm and Quest gain selling.

### E4. Gathering

As built: the Farm's crews, gardens and shops (the Mayor never farms, by the canon), Quest's fields, mines and caravans,
and Cyberpunk's survey, extractors and cutters ([alignment](alignment.md), row 4).

### E5. A bench in every game

One crafting bench per game, with recipes that turn stores and finds into things: the Farm's workbench, Quest's forge and
Cyberpunk's Workshop. Every bench makes a gift ([B1](#b1-gifts-top-up-her-bar)), a ring ([B3](#b3-the-ring-confirms-the-wedding))
and jewellery ([B4](#b4-jewellery-shows-in-her-scenes)), and its own: the Farm's tower parts ([A3](#a3-the-farm-the-city-held-as-a-tower-defence)),
Quest's castle works and gear ([A4](#a4-quest-castles-built-held-and-stormed)), and Cyberpunk's rig parts and ship fits.
Built on a shared recipes module in uma-life's stores engine: a recipe is its inputs, its output and its bench.

### E6. The stores arm the base's big fight

As [place](place.md) rule 9 has it, with a ledger before every big fight: the Farm's power, fuel and budget run its
towers, Quest's rations and materials build and hold its castles, and Cyberpunk's credits, parts and galley fit its ship.

## The base

### A1. Posts in every base

You post your women to the base's facilities. A staffed facility is **active**: it draws its store each day
([A2](#a2-a-staffed-facility-draws-its-store)) and arms the big fight. Each woman works three days at a post, then rests a
day.

- **Farm:** she's asked, never ordered (the canon's "never your employee"). The Mayor asks a woman to look after a city
  facility near her project, and from Friend on she says yes. Her project keeps running.
- **Quest:** each crowned castle's facilities (granary, smithy, watchtower, chapel and barracks) take a post each, beside
  the steward.
- **Cyberpunk:** today's four room posts, and a freed room's combat Order now needs a hand posted there.

### A2. A staffed facility draws its store

An active facility draws its base's store at the day's end: the Farm's power, Quest's rations (granary, barracks) or
materials (smithy, watchtower, chapel), and Cyberpunk's Reactor Power. Short of the store, it goes dark until the store
comes back, and the ledger says so.

### A3. The Farm: the city held as a tower defence

Shadows break into one of the city's neighbourhoods, and you hold it.

- **A map per neighbourhood:** each of the five quarters is its own tower-defence map, and more open as the city's
  neighbourhoods do. Which quarter is attacked depends on the city: the dimmest, or the one short of power.
- **The towers are the city:** what you've built and keep running decides what you can place: lamps, substations, the
  women's projects and the facilities your posts keep active ([A1](#a1-posts-in-every-base)). Power runs the towers, fuel
  lights the lamps, and the budget buys repairs between waves.
- **The women are the heroes:** your five stand at the lamps, each with her own reach and strength.
- **It plays in waves,** in real time with pause and two speeds; you place and upgrade between waves and during them.
- **Holding it** keeps the quarter lit. Losing it dims the quarter for a few days: never a bond, never the game.
- **It comes back:** shadows come again every few days, and whenever a quarter runs short of power, so the Farm has a big
  fight to play after the ending too.

Very unlike Quest's castles: the Farm defends ground with the city it built; Quest builds a castle and storms others. The
owner's call, against the canon's "keep them apart" ([K1](#k1-the-canon-follows)).

### A4. Quest: castles built, held and stormed

Quest's big fight goes past a base-building raid game, without its timers.

- **Build:** each crowned castle's defences are laid on a grid, walls, towers, gates and traps, from materials at the
  forge ([E5](#e5-a-bench-in-every-game)); what you can build depends on the facilities your posts keep active
  ([A1](#a1-posts-in-every-base)).
- **Hold:** an enemy power attacks, turn by turn. Its army paths through your layout while your five hold the posts with
  the Crown's Focus: today's siege rules become the heroes' layer.
- **Storm:** you take an enemy castle by choosing where to breach, gate, wall or sally port, and deploying your five and
  your levies against its layout, turn by turn. A storming is scored in three crowns, and can be replayed for more.
  Act IV's strongholds become stormings.
- **No timers, no waiting:** everything builds at once from what you have, and every fight is turn-based and readable.

### A5. Cyberpunk: ship to ship, both ways

The sorties stay as they are, the invasion, with breaking a keel putting you aboard her. The ship is now attacked as
well: a **defence sortie**, in which an enemy ship closes and its boarders come through your rooms. Your four stations
fight the ship, the crew posted to each room fights the boarders there, and a staffed room opens its own defence
tactics.

## The fight

### F1. Each game's look

- **The Farm, like Persona:** turn menus, the foes in front, your five as portraits, and a cut-in for the big moments.
  A weakness hit and "go again" plays like Persona's One More, and a full Dazzle chain like its all-out attack.
- **Quest, like Octopath Traveler:** a side-view HD-2D battle with **still sprites**: no sprite animation, only tweens,
  flashes and effects.
- **Cyberpunk:** the tactics stay on the grid with basic HD-2D sprites, and **every attack cuts to a static splash**,
  Advance Wars and Fire Emblem style.

These replace the audit's fight-screen packets (Farm #453, Quest #229 and #242, Cyberpunk #400 and #401), which close
into the new ones.

### F2. One shared clash player

uma-engine gains a `Clash` (who attacks whom, the skill, each target's result, and a size: quick, full or big) and a
`<ClashCut>` player in `@uma/engine/react`. It moves still pictures with transforms and opacity only, pauses the 3D stage
while it plays, decodes its pictures ahead, and is skipped with a tap. Cyberpunk plays it on every attack; the Farm on
One More, the all-out attack and the Bloom; Quest on Focus, a Break and the Crowned Strike.

### F3. Splashes on a setting

Every game offers splashes full, our side only, or off, in Settings, because a splash on every attack costs about a
second.

### F4. Every kind of fight in reach

Every fight each game's spec names is reachable in play, not only through the builder's route: Quest's defences and its
late foes through the golden campaign, the Farm's tower defence and Cyberpunk's defence sortie once built.

### F5. Placeholders everywhere

Until ChatGPT's art is published, every fight plays stand-in-art's battle and foe cutouts, which come in 11 poses. They
cover every foe of every game: the Farm's 16 kinds and Quest's soldiers join the list. The Farm stops ignoring stand-in
foe pictures.

## The worlds

### W1. One engine

All three games run on uma-stage (three.js, with HD-2D pixel textures on simple 3D shapes), as today.

### W2. Biomes and seasons, by palette

uma-stage's drawn kits take a biome and a season: `drawnKit(theme, { biome, season })`. Textures are already painted
from palettes as the place loads, so three games, about five biomes each and four seasons cost only colour tables, no
download.

- **Biomes:** the Farm's five quarters (its quarter paints move into uma-stage), one per Quest kingdom, matching its
  five battle palettes, and one per Cyberpunk planet.
- **Seasons:** each biome has a palette for each of the four seasons (grass, leaf, ground and roof, with snow on the
  roofs in winter), a season light mixed with the time of day, and weather in the walk: snow, rain, falling leaves and
  spring petals, from the battle stage's particle layers. Cyberpunk's ship has no seasons; its planets do.

### W3. Cyberpunk's planets

A fourth theme, the planet: each system's world as alien ground, plants and sky, for its capital and its Reach. The ship's
deck stays as it is.

### W4. Lean art

The eleven code-drawn kits in uma-art stay unused: the palette route is leaner. The higher-quality look packs stay
[#248](https://github.com/luismlorenzana/uma-platform/issues/248), in M7.

## Uma Design

### U1. Every screen captured

37 of the 78 screens Uma Design shows are missing, and 35 of them are the test not reaching a screen that exists.

- uma-kit's playthrough records the three shared Life screens: the messages, her road and the festival.
- The design sync plays the Farm the way CI does, on paper (`CI=1`), passes `--fight` and `--week`, and prints any
  picture it drops for a name it doesn't know.
- Each game names its routes as the atlas does, and reaches the rest through its builder's links.
- Quest and Cyberpunk gain the one screen that doesn't exist yet: **how she fights**, on her page, as the Farm has it.

## The packets

Every packet is labelled `pillars-whole`, in `M5 · The pillars, whole`, and cites the calls it builds.

| | Shared, in uma-platform | Farm | Quest | Cyberpunk |
|---|---|---|---|---|
| **Bonds** | [#515](https://github.com/luismlorenzana/uma-platform/issues/515) gifts, the ring, jewellery (B1, B3, B4); [#516](https://github.com/luismlorenzana/uma-platform/issues/516) the pace band (B2) | [#480](https://github.com/luismlorenzana/uma-farm/issues/480) | [#250](https://github.com/luismlorenzana/uma-quest/issues/250) | [#425](https://github.com/luismlorenzana/uma-cyberpunk/issues/425) |
| **The farm** | [#509](https://github.com/luismlorenzana/uma-platform/issues/509) the stores engine; [#522](https://github.com/luismlorenzana/uma-platform/issues/522) loans and recipes (E2, E5) | [#479](https://github.com/luismlorenzana/uma-farm/issues/479) | [#249](https://github.com/luismlorenzana/uma-quest/issues/249) | [#424](https://github.com/luismlorenzana/uma-cyberpunk/issues/424) |
| **The base** | | [#477](https://github.com/luismlorenzana/uma-farm/issues/477) facilities; [#478](https://github.com/luismlorenzana/uma-farm/issues/478) the tower defence | [#247](https://github.com/luismlorenzana/uma-quest/issues/247) facilities; [#248](https://github.com/luismlorenzana/uma-quest/issues/248) castles built, held and stormed | [#422](https://github.com/luismlorenzana/uma-cyberpunk/issues/422) rooms; [#423](https://github.com/luismlorenzana/uma-cyberpunk/issues/423) the defence sortie |
| **The fight** | [#517](https://github.com/luismlorenzana/uma-platform/issues/517) the clash player (F2, F3); [#518](https://github.com/luismlorenzana/uma-platform/issues/518) stand-ins for every foe (F5) | [#481](https://github.com/luismlorenzana/uma-farm/issues/481) like Persona | [#251](https://github.com/luismlorenzana/uma-quest/issues/251) like Octopath Traveler | [#426](https://github.com/luismlorenzana/uma-cyberpunk/issues/426) a splash on every attack |
| **The worlds** | [#519](https://github.com/luismlorenzana/uma-platform/issues/519) biomes, seasons, weather and planets (W2, W3) | [#482](https://github.com/luismlorenzana/uma-farm/issues/482) | [#252](https://github.com/luismlorenzana/uma-quest/issues/252) | [#427](https://github.com/luismlorenzana/uma-cyberpunk/issues/427) |
| **Uma Design** | [#520](https://github.com/luismlorenzana/uma-platform/issues/520) the shared screens and the sync (U1) | [#483](https://github.com/luismlorenzana/uma-farm/issues/483) | [#253](https://github.com/luismlorenzana/uma-quest/issues/253) | [#428](https://github.com/luismlorenzana/uma-cyberpunk/issues/428) |
| **The canon** | [#521](https://github.com/luismlorenzana/uma-platform/issues/521), for the canon session (`lane:story`) | | | |

**The order.** The shared packets go first, side by side: Life's bonds and pace, Life's stores and then its loans and
recipes, the clash player with the stand-ins, uma-stage, and the capture. In each game two sessions work side by side:
one takes the audit's packets, then the fight's look and Uma Design; the other takes the base and its big fight first,
which wait on nothing shared, then the farm, bonds and the world as their shared releases land.

## The canon

### K1. The canon follows

These calls change the canon, so one `lane:story` issue gives them to the canon session, which writes them into
uma-canon: the four pillars' names, B1 (gifts top up the bar), B3 (the ring confirms the wedding), B4 (alternate
splashes), E2 (the player's lender), A3 (the Farm's tower defence, against "keep them apart"), A4 (Quest's castles
built and stormed), and the "Hold" objective that `games/cyberpunk/battle.md` lists against "keep them apart". Nothing
waits on it: the games build on this page.
