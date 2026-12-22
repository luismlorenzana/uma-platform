# Milestone 2 · a proposal

> **Status: a proposal, 21 December 2026.** Milestone 1 is one road a game. This is what I'd write next, in order, and why.
> The program session decides.

## The short answer

- **First, the small pieces the other tracks asked for today,** because their first playable slices wait on them.
- **Then temperaments.** One voice is thin across 200 women. The road holds up, and *she* is the part that repeats.
- **Then the party's chapters and their foes,** because each RPG needs words around its battles.
- **Then townspeople and festivals,** which make a calendar feel like a place.
- **And a friends' road** for the ten Heroines this one isn't served to.

## 0. What the other tracks already need

| Asked by | Pieces a game |
|---|---|
| **Life** | Written: moods, evenings out, 40 pieces of news, the late birthday. **Not yet:** which `way` each talk's answer is |
| **The Farm's RPG** | Written: the first fight's three lines. **Not yet:** four moods of asking with three answers each, boss offers, and a hint after a loss |
| **Quest's RPG** | About 20 barks, a losing scene for each power, and 8 to 12 town people |
| **Cyberpunk's RPG** | Written: the radio lines, and a line for a break, a kneel, a cover and a win |

## 1. Temperaments: the same road, five ways to say it

The Heroine in these roads is quick, proud, funny and direct. That suits perhaps a third of the 200. It fits worst on the
reserved, the formal, the gentle and the grand.

**What I'd do:** keep every scene and choice, and write her lines again in four more temperaments. Only *her* lines change,
and only where she'd really say it differently: about 90 lines a road, chosen from the spine, the invitations and the talks.

| Temperament | How she'd ask you to stay | Suits |
|---|---|---|
| **Bold** (written) | "I'm asking, by the way. That was me asking" | The quick, proud, funny ones |
| **Cool** | "You may stay. ...I should like it if you stayed" | The reserved and the formal |
| **Gentle** | "Would you? Only if you're not tired. I'd be glad" | The kind, the shy, the careful |
| **Grand** | "I've decided. You'll find that I'm rarely wrong about furniture" | Queens, stars and generals |
| **Sly** | "It's a pity about the last tram. I did so hope you'd miss it" | Schemers, flirts and scholars |

**What it needs:** `temperament` on each Heroine, from the Ranker's data or a first pass by the program session, and one new
condition, `@if temperament = cool`. The pack grows by about a third.

## 2. The party's chapters

| Piece | Its job | How many |
|---|---|---|
| `party/<n>/strike` | The five's first job together, and it nearly fails | One a game, for any party |
| `party/<n>/lost` | Somebody's hurt or missing. They argue about whose fault it is | One |
| `party/<n>/lieutenant` | Before and after their first named foe | One |
| `party/<n>/crossing` | A sister party. Rivals first | One |
| `party/<n>/won` | The home they came from, given back | One |
| `banter/<n>` | Two lines each on the way in, on the way out, and when someone goes down | 40 |

Four of the five have no temperament of their own yet: an outside reader could swap most of their lines, all but the hungry one's.
So this gets much better after step 1.

## 3. Foes

One set per people, so 10 a game: an entrance, an offer, a taunt at half, a defeat and what happens after. The Farm's are
charming by day and frightening in the Hollow. Quest's flirt and lose well. Cyberpunk's send a form. `foe/<slot>` picks its
people's set, and a Queen gets a scene of her own.

## 4. Townspeople and festivals

- **Townspeople:** the ones the roads already use, with ten lines each that change with the season and with your tier. The
  neighbour, the clerk and the tram driver; the bailiff, the captain and the landladies; the log, the cook and Noor.
- **Festivals:** the other days on each calendar, one shared scene each, with a slot for whoever you bring.

## 5. A friends' road

Ten Heroines get their opening from this pack and nothing after it ([why](../README.md#who-gets-the-road)). They need Met,
Friend and Trusted with no flirting at all, talks, meals, seasons, a birthday and an ending about friendship. About 45
pieces a game. If the program would rather keep them out of the bond half, this isn't needed.

## Size

| Step | Pieces a game | Words a game |
|---|---|---|
| **0. What's been asked for** | about 60, mostly one line | 1,500 |
| **1. Temperaments** | 0 new, about 360 lines again | 5,000 |
| **2. Party chapters** | 45 | 5,000 |
| **3. Foes** | 60 | 4,000 |
| **4. Townspeople and festivals** | 100 short, 6 scenes | 5,000 |
| **5. A friends' road** | 45 | 5,000 |
