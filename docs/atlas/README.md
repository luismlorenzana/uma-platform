<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->

# The atlas · what each game really has

> **Status: 21 December 2026.** Taken from playing the live canon editions on this Mac, from the title, with new saves. A grade of
> 2 or more was seen in play; 0 and 1 come from the code and its tests. None comes from a plan or a pull request. The pictures stay on the owner's Mac: open the launch configuration `atlas`, at http://127.0.0.1:4402.

## The short answer

- **All three games work, and none of them feels like a game yet.** You can start, play a story, win a fight, take someone
  out for the night, close the app and carry on. 86 of the 104 screens look like a web form, and 3 look like a game.
- **Uma Farm** has the best relationship loop and the plainest screens. **Uma Quest** has the best maps and the thinnest
  game. **Uma Cyberpunk** has the most story and the best battles, behind the longest wait.
- **Nothing is polished,** and one feature is full: Cyberpunk's prologues, for all 200 Heroines.
- **No feature is missing from every game except sound.** Festivals, shops and castles exist only in code or not at all.

## The ranked gaps

Ranked by how soon a player meets it, how much it hurts, and how many games share it.

|  | Gap | Games | What it is like now | Done when | Whose |
|---|---|---|---|---|---|
| 1 | **Every screen reads as a web form** | All three | Headings, text boxes, drop-downs and bordered buttons, on pages that scroll. 86 of the 104 screens look like a web form, and 3 look like a game. | Full-screen game views that fit the phone, with art behind them and one clear thing to do next. | Engine, then every track |
| 2 | **Battles have nothing to look at, and no foe is drawn** | All three | The Farm and Quest fight in rows of cards. Cyberpunk has a real board, with stand-in dolls and empty rings. In the Farm and Quest a hit is a number changing. | A place, fighters and foes you can see, moves that land, and a win worth watching. | The three RPG tracks, Stand-in Art |
| 3 | **Scenes have no face, and often no place** | All three | The Farm and Quest play scenes as text on a page. Cyberpunk's are full screen, but its portraits never load and most scenes are on black. | One full-frame player in all three: her portrait, the place, and choices that get an answer. Cyberpunk's is the one to start from. | Engine, Stand-in Art |
| 4 | **The first fights cannot be lost** | All three | Quest's first foe falls before she moves. Cyberpunk's first mission is won by waiting, and so are 52 of its 172 boards; 50 more end in round one. More than half of the Farm's fights have one foe. | By minute five, a fight you could have lost and won with the game's own trick. | The three RPG tracks |
| 5 | **The relationship half is a long way from the title** | All three | Cyberpunk locks its Calendar and every Heroine's page behind 28 chapters. Quest has nothing on its Calendar until a courtship, then only on a rest day. The Farm opens on day one, and is the one to follow. | By minute eight you have met her, seen her page, and found something to do with her today. | Life |
| 6 | **Nothing teaches the player** | All three | Focus, Kindle, Vow, Morale, Spark, Charge and Prism sides all appear without a word. Only Cyberpunk has help, and you must go looking for it. | Each system taught in play, the first time it matters. | Every track, for its own system |
| 7 | **There is no sound** | All three | No audio code in any game, the kit or the stage. | Music, hits, and a sound when something happens, with volume and mute. | Engine, Stand-in Art |
| 8 | **Most Heroines have no story in two of the games** | Farm, Quest | The Farm has a road for 50 of 200, Quest for 40, in one kingdom of five. Quest's scenes are often two passages long. Cyberpunk has all 200. | A full road for any Heroine in each game. | Stand-in Story |
| 9 | **Almost nobody has an ending** | All three | 27 of 600: 5 in the Farm, 21 in Quest, 1 in Cyberpunk. Two of the games also ask for more than True Love first. | True Love opens her ending, for every Heroine. | Stand-in Story, Life |
| 10 | **The calendars have nothing on them** | All three | No festival or birthday in any game. Quest and Cyberpunk have no month to look at, only lists. | A year you look forward to: festivals, birthdays, plans, and where she is today. | Life |
| 11 | **Fighting gives you almost nothing** | All three | The Farm and Quest have no levels and show no reward. Cyberpunk gives XP and materials in one line of text, and every fighter has the same stats. | Something earned and something chosen after every fight. | The three RPG tracks |
| 12 | **Between dates there is little to do with her** | Quest, Cyberpunk | Quest has no talk, meal or gift at all. Cyberpunk has one talk each. The Farm has six visits that repeat. | A few everyday scenes at every tier, and gifts. | Life |
| 13 | **Places are lists, not places** | All three | The Farm has pictures for 3 of 194 places. Quest's towns hold five identical figures on one spot. Cyberpunk's crew are initials in boxes. | Somewhere to walk, with people to walk up to. | Engine, Stand-in Art, the RPG tracks |
| 14 | **Work and money lead nowhere** | All three | No game has a shop. The Farm's work is a few buttons. Quest has no economy a player can reach. Cyberpunk's ship is a control panel. | Work that is fun for a minute and feeds the rest of the game. The Valley already has most of this. | Life, the RPG tracks |

## Small repairs in the live editions

Found on the way. The rebuild replaces these editions, so each is worth fixing only if it stays live for a while.

| Game | What | Detail |
|---|---|---|
| Uma Cyberpunk | All 186 of the book's own pictures are refused: 145 outfits and 41 portraits. | The shared server only serves names like `name.hash.png` (`packages/server/src/content/paths.ts`), and these are `hash.png`. Seen locally. The live API pins the same server, so it should fail the same way, but nobody has checked the live site. |
| Uma Quest | Dates show their internal ids as names, on the Calendar and in the Journal. | All 66 dates showed internal identifiers. |
| Uma Farm | Her page links to her city, and the link opens "Route unavailable". | Seen on the first Heroine's page. Every page shows the same kind of link. |
| Uma Quest | Castles cannot be reached. | Build, muster, defence and assault are in the code and pass their test. No chapter in the live book uses them. |
| Uma Quest | When a district runs out, the game stops without pointing to its sister. | "No kingdom chapters available in this district." |
| Uma Quest | Chapters counts "0/250 restored Queens". | The canon has 10 Queens. |

## The first ten minutes

The [rebuild's test](../ecosystem/program.md#the-first-ten-minutes) for every new edition, held against the live ones.

| By minute | The player has | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|---|
| 2 | Played a full-screen scene with a face, a place and a choice | **No.** The first scene has no face and no choice, and it scrolls. | **No.** A place and a choice, but no face, and the choice only changes which notice is read. | **No.** A full-screen scene with a place and choices. Only her face is missing. |
| 5 | Won a fight they could have lost, against a foe they can see | **No.** Her first fight uses the weakness trick well, but the foes have no picture, and it comes after a meeting and four steps through menus. | **No.** The first fight cannot be lost, and the foe has no picture. | **No.** The first battle comes after ten solo chapters and a reunion. |
| 8 | Met a Heroine and found something to do with her today | **Yes.** You meet her, see her page and open the Calendar on day one. | **No.** You can open a page for a woman you met in two passages. The Calendar has nothing until her courtship, and then only on a rest day. | **No.** The Calendar and every Heroine's page are locked behind 28 chapters. |
| 10 | Heard music and hits, and met no unexplained word | **No.** No sound. Focus, Kindle and Spark are never explained. | **No.** No sound. "Restored Queens 0/250", "Vow" and "Prism sides" are never explained. | **No.** No sound. Charge and Link are never explained. |

## Every feature, side by side

| Grade | Means |
|---|---|
| **0** · Missing | Nothing in the code, or nothing a player can reach |
| **1** · Rules only | The logic exists and its test passes |
| **2** · On screen | A player can reach it |
| **3** · Playable | It works from start to finish and survives a reload |
| **4** · Full | Every Heroine, place or foe it should cover |
| **5** · Polished | Feels like a finished game: the owner's yes |

A grade says how complete a thing is, not how good it looks. A battle can be 3, playable, and still be cards on a page.

| Area | Feature | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|---|
| Story | The opening | **3** | **3** | **3** |
| Story | Her opening | **3** | **3** | **4** |
| Story | The story chapters | **3** | **3** | **3** |
| Story | The scene player | **3** | **3** | **3** |
| Story | Her ending | **1** | **1** | **1** |
| Relationships | Met to True Love | **3** | **2** | **2** |
| Relationships | Talks, meals and visits | **3** | **0** | **2** |
| Relationships | Dates and the night | **3** | **3** | **3** |
| Relationships | A date every day | **3** | **1** | **2** |
| Relationships | The romance bar and perks | **2** | **2** | **2** |
| Relationships | After the ending | **1** | **1** | **1** |
| Relationships | Her page | **3** | **2** | **2** |
| Calendar | The calendar | **3** | **2** | **2** |
| Calendar | Festivals and birthdays | **1** | **0** | **0** |
| Calendar | Date names | – | **2** | – |
| Battles and growth | Battle rules | **3** | **3** | **3** |
| Battles and growth | The battle screen | **3** | **3** | **3** |
| Battles and growth | The foes | **2** | **2** | **2** |
| Battles and growth | Growth and gear | **2** | **2** | **2** |
| Battles and growth | Castles: build, muster, defend | – | **1** | – |
| Battles and growth | Choosing your five | – | **2** | – |
| Battles and growth | Missions that push back | – | – | **3** |
| Battles and growth | Ship battles | – | – | **1** |
| World | The hub | **3** | **3** | **2** |
| World | Places and people in them | **2** | **2** | **2** |
| World | Exploring the Hollow | **2** | – | – |
| World | Travel | **1** | **3** | **2** |
| Economy | Farm work and crews | **2** | – | – |
| Economy | Shops and money | **0** | **0** | **1** |
| Economy | Running the ship | – | – | **2** |
| Screens and menus | Title and start | **3** | **3** | **3** |
| Screens and menus | Getting around | **3** | **3** | **2** |
| Screens and menus | The Heroines list | **3** | **2** | **3** |
| Screens and menus | Settings | **2** | **3** | **2** |
| Saves | Saves | **3** | **3** | **3** |
| Art | Pictures of her | **2** | **2** | **2** |
| Art | Battle art | **0** | **0** | **1** |
| Sound | Sound and music | **0** | **0** | **0** |
| Teaching | Teaching the player | **0** | **0** | **2** |

## Each game

| Game | In one line | Screens | Web form | Halfway | Game screen |
|---|---|---|---|---|---|
| [Uma Farm](farm.md) | The most complete relationship loop of the three, and the plainest to look at. In one sitting you can meet a Heroine, fight beside her, court her and spend the night. All of it happens in cards on scrolling pages, for 50 of the 200. | 37 | 35 | 2 | 0 |
| [Uma Quest](quest.md) | The best-looking maps and the cleanest phone layout, over the thinnest game. The first fights cannot be lost, most scenes are two passages long, and between dates there is nothing to do with a Heroine. It covers one kingdom of five. | 35 | 30 | 5 | 0 |
| [Uma Cyberpunk](cyberpunk.md) | The most written and the hardest to reach. All 200 Heroines have a prologue, dates and a road, the scenes play full screen, and the battles are a real tactical game. But the Calendar and the ship wait behind 28 chapters, most scenes play on black, and its own portraits never load. | 32 | 21 | 8 | 3 |

What the older editions have that is worth carrying over is [on its own page](older.md).

## Running it again

| Want | Run in uma-platform |
|---|---|
| Capture a current local walkthrough | `node tools/atlas/capture.mjs farm --walk ./route.mjs` |
| Rebuild these pages | `node tools/atlas/build.mjs` |
| Read them with pictures | `node tools/atlas/serve.mjs`, or the launch configuration `atlas` |
| Play one by hand from the terminal | `node tools/atlas/play.mjs open farm` |

The local module exports a `walk` function that receives the page controls and capture helpers.

A run uses its own ports (6101 to 6123), save and browser profile, and changes no game. It records what broke in
`docs/atlas/runs/`. The grades and notes are written by hand in `docs/atlas/<game>.json`: a run shows whether they still hold.
