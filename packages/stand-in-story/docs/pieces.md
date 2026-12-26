# The pieces a game reads

> **The contract between the two lanes.** Every kind of piece the three games read from the golden stories: its id, how
> long it is, which packet reads it, and what the checker holds it to. There's no story text here, and there never is.
> The words are in the private story home, `uma-story/golden/<game>/`.

- **The story lane writes** a piece by its id, in the `.road` format the
  [README](https://github.com/luismlorenzana/uma-platform/blob/main/packages/stand-in-story/README.md#the-format) explains.
- **A code packet that needs a new kind of line** adds its row here and to the sheet in `src/`, opens a `lane:story`
  issue with the kind and the id pattern, and never writes the line.
- **What's missing is counted, not refused.** `node packages/stand-in-story/scripts/check.ts <game>` prints how many of each
  kind are written. Only the road itself has to be whole. With `--whole`, everything has to be.
- `<n>` counts from 1. A length is in words, on the longest path through the piece.

## Where each file goes

| In `uma-story/golden/<game>/` | What's in it |
|---|---|
| `book.json` | The road's own people, places, seasons and defaults |
| `*.road` | The road, with her lines in a fight and her reckoning |
| `9-days.lines` | Her six moods and the forty small stories |
| `voices/<temper>.road` | Another temperament's version of some of the road: `cool`, `gentle`, `grand`, `sly` |
| `campaign/*.road` | The chapters and the chats |
| `world/*.road` | Foes' lines, and what the towns, the tellers and the briefs say |

Beside the three games, `uma-story/golden/tempers.json` says who has which temperament, once for all three:
`{ "<soul id>": "gentle", … }`. Whoever isn't in it is `bold`.

The last three folders and `tempers.json` are new. One that isn't there yet means nothing in it is written, and that's fine.

**Two steps any scene may have:** `@note <line> | <thread home>` writes in the journal when the scene ends, and the thread is
optional. `@door` closes the door on a date's night: the scene fades there, and nothing may be written after it. The compiler
adds it to a night that hasn't got one.

## Her road

One for everybody, made out to her. In a pack it's `heroine/<id>/<piece>`, or `heroine/anyone/<piece>` for whoever has none of
her own.

| Piece | Words | What it is | Read by |
|---|---|---|---|
| `opening-1`, `opening-2`, `gathering` | 280–620 | Her opening. The first choice comes within 220 words, and the first fight within 640 | The scene player ([#279](https://github.com/luismlorenzana/uma-platform/issues/279)), each game's story |
| `met`, `friend-1`, `friend-2`, `friend-3`, `trusted`, `courtship`, `true-love` | 250–700 | The scenes that earn each tier. The last two can be answered "not yet" | Life ([#284](https://github.com/luismlorenzana/uma-platform/issues/284)) |
| `talk/<tier>/<n>` | 40–170 | A minute with her, six or more a tier. An answer can say its way: `- id [tease] \| …` | Life: which way suits her day |
| `meal/<n>`, `gift/<n>` | 35–190 | Eating together, and gifts | Life |
| `out/<n>` | 150–380 | An evening out before you're dating | Life |
| `date/<n>`, `date/<n>/invite`, `date/<n>/night`, `date/<n>/morning`, `date/<n>/not-tonight` | 20–380 | Seven dates and what follows. An invitation has "stay" and "not-tonight" | Life, the Ember door ([#279](https://github.com/luismlorenzana/uma-platform/issues/279)) |
| `season/<n>`, `birthday`, `late-birthday`, `festival/<id>` | 60–400 | The calendar's moments | Life |
| `tell/<mood>` | 18 a line | How she is today: two things you'd notice, why, and how she'd say it. Six moods | Life |
| `perk/friend`, `perk/trusted`, `perk/dating`, `perk/true-love` | 4–22 | One line for each perk | Every fight, and her page ([#282](https://github.com/luismlorenzana/uma-platform/issues/282)) |
| `ending`, `after/<n>` | 60–640 | Her ending, and life after it | Each game's ending packet |
| `reckoning` | 300–700 | The Farm and Quest: her own story's peak, with a choice in it | Each game's story |

### Her lines in a fight

One line each, `heroine/<id>/battle/<what>/<n>`. Fourteen words at most, or eight on Cyberpunk's radio. The first fight's own
lines (`battle/first-…`, and Cyberpunk's `battle/break`, `battle/kneel`, `battle/cover`, `battle/win`) are part of the road.

| Game | Lines | Read by |
|---|---|---|
| **Uma Farm** | `battle/strike/<n>`, `battle/pass/<n>`, `battle/fall/<n>`, `battle/rise/<n>`, `battle/together/<n>` | [uma-farm#277](https://github.com/luismlorenzana/uma-farm/issues/277), [#278](https://github.com/luismlorenzana/uma-farm/issues/278) |
| **Uma Quest** | `battle/strike/<n>`, `battle/break/<n>`, `battle/finisher/<n>`, `battle/fall/<n>`, `battle/rise/<n>`, `battle/win/<n>`, `battle/together/<n>` | [uma-quest#83](https://github.com/luismlorenzana/uma-quest/issues/83), [#84](https://github.com/luismlorenzana/uma-quest/issues/84) |
| **Uma Cyberpunk** | `battle/hit/<n>`, `battle/part-lost/<n>`, `battle/out/<n>`, `battle/together/<n>` | [uma-cyberpunk#242](https://github.com/luismlorenzana/uma-cyberpunk/issues/242), [#223](https://github.com/luismlorenzana/uma-cyberpunk/issues/223) |

### Temperaments

Five ways of saying the same thing: `bold`, `cool`, `gentle`, `grand` and `sly`. The road is written in `bold`, and a file in
`voices/` holds another one's version of a piece, under the same id. Which one is hers is in `tempers.json`, and
is never a list in the code.

- **Where it shows most, and what's counted:** the scenes that earn a tier, her ending, her seven invitations, her perk lines
  and her lines in a fight. Any other piece of the road may have a version too, and otherwise she borrows the road's.
- **The same things happen.** A version keeps the scene's place, its choices and their ids, its fight and what it earns, so
  nothing that asks about it later can tell.
- **Nobody shares a line** of more than three words of hers with another temperament.
- **She may talk less than her book does on average, or more:** five words under its range, or two and a half over.

## The campaign

One chapter for each kind of chapter in a game's story, filled in for everybody it belongs to. A party's own chapter
replaces it when it's released. Read by [#276](https://github.com/luismlorenzana/uma-platform/issues/276) and each game's
story: [uma-farm#282](https://github.com/luismlorenzana/uma-farm/issues/282),
[uma-quest#88](https://github.com/luismlorenzana/uma-quest/issues/88),
[uma-cyberpunk#227](https://github.com/luismlorenzana/uma-cyberpunk/issues/227).

| Written as | What it is |
|---|---|
| `chapter/<chapter>` | Its card: a title, and two lines of narration. The first is what the journal says when it's over, and the second is one thread home |
| `chapter/<chapter>/<part>` | Its scenes. A chapter with a fight has `hook`, `road`, `choice`, `fight`, `camp` and `end`. A quiet one has `scene` |

`road` ends in `@battle road`, an ordinary fight, and `fight` in `@battle objective`.

| Belongs to | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **The game** | `first-day`, `reveal`, `finale`, `ending`, `true-ending` | `first-day`, `breach`, `finale`, `ending`, `true-ending` | `first-day`, `reveal`, `finale-1`, `finale-2`, `ending`, `true-ending` |
| **Each party** | `chat`, `strike`, `lost`, `lieutenant`, `evening` | `chat`, `road`, `lieutenant`, `training`, `board-1`, `board-2`, `crowning` | `chat`, `strike`, `freed`, `lieutenant`, `aboard` |
| **Each home** | `arrive`, `street-1`, `street-2`, `op`, `base`, `node` | `graduation`, `node` | `capital`, `node` |
| **Each pair of parties** | `crossing`, `free`, `homecoming` | `herald` | `boarding`, `crossing`, `expedition`, `homecoming` |

What each one does, how long its scenes are, and what has to be done first: `src/campaign.ts`.

**In a pack,** a chapter is `party/<n>/<chapter>`, `pair/<n>/<chapter>`, `home/<id>/<chapter>` or `story/<chapter>`, of kind
`chapter`, with its scenes beside it:

| Field | What it says |
|---|---|
| `title`, `act` | Its title, and its act. 0 is before the first, and 5 is the ending |
| `steps` | Its scenes in order: `{ kind, scene }`. The last one ends it |
| `after` | What has to be done before it opens: chapters, or a scene of somebody's own road |
| `cast` | Its five, the one who leads first |
| `foes` | The slots of the foes in it, for the fight |
| `journal`, `thread` | The journal's line and the thread home |

Its fight is `<chapter's id>/road` or `<chapter's id>/objective`, so a battle knows whose it is. Whether it's released or golden
is the piece's own `source`.

**Who may be in it.** `her` is the one who leads, and `ally1` to `ally4` are the rest of her five. The others depend on whose
chapter it is, and the checker refuses the wrong one:

| Token or speaker | Who | In |
|---|---|---|
| `{party}` | The party's name | A party's chapter, or a pair's |
| `{home}` | Where they're from | Any but the game's own |
| `sister`, `sister2`, `{sisterparty}` | The other party's first two, and its name | A pair's |
| `lieutenant`, `lieutenant2`, `herald`, `queen`, `queen2` | The foes with a name | A chapter that has that foe |

**What it may ask:** `@if choice/chapter/<chapter>/<part>/<choice> = <option>`, in a chapter that belongs to the same people. Nothing
else, since everybody plays it.

### Chats

Free, 30 to 170 words, with no fight and no conditions. Read by [#279](https://github.com/luismlorenzana/uma-platform/issues/279).
In a pack they're `party/<n>/chat/<kind>/<n>`, and each says when it opens: one of each kind with every chapter the party finishes,
in order. The lamps' are offered at a lamp too (`opens.at` is `lamp`).

| Written as | Who talks | How many |
|---|---|---|
| `chat/five/<n>` | All five: `her`, `ally1` to `ally4` | 4 |
| `chat/two/<n>` | Two of them, `a` and `b` | 5 |
| `chat/lamp/<n>` | Two of them, `a` and `b`, when a night's five sit down. Uma Farm only | 5 |

## The world

### Foes with a name

Written once for a rank (`lieutenant`, `herald`, `queen`) as `foe/<rank>/<what>/<n>`, and made out to each foe as
`foe/<slot>/<what>/<n>`. Each is one line, `foe: …`. `{foe}` is her name.

| Game | Lines | Read by |
|---|---|---|
| **Uma Farm** | `foe/<rank>/talk/<n>`, `foe/<rank>/offer/<n>`, `foe/<rank>/lost/<n>`, `foe/<rank>/home/<n>` | [uma-farm#279](https://github.com/luismlorenzana/uma-farm/issues/279) |
| **Uma Quest** | `foe/<rank>/flirt/<n>`, `foe/<rank>/answered/<n>`, `foe/<rank>/losing/<n>` | [uma-quest#85](https://github.com/luismlorenzana/uma-quest/issues/85) |
| **Uma Cyberpunk** | `foe/<rank>/channel/<n>`, `foe/<rank>/again/<n>` | [uma-cyberpunk#224](https://github.com/luismlorenzana/uma-cyberpunk/issues/224) |

### Everybody else

Short scenes with the id they're written under. No Heroine is in them, so they can't say `her`, `{work}` or an ally.

| Game | Pieces | What they are | Read by |
|---|---|---|---|
| **All three** | `news/<n>` | Forty small stories about any two of them, `{a}` and `{b}`, a line a day for four days | Life ([#284](https://github.com/luismlorenzana/uma-platform/issues/284)) |
| **Uma Farm** | `thing/<mood>/ask/<n>`, `thing/<mood>/kind/<n>`, `thing/<mood>/cheeky/<n>`, `thing/<mood>/practical/<n>` | What a lost thing says when you talk to it, and your three answers. Moods: `proud`, `shy`, `cross`, `wistful` | [uma-farm#277](https://github.com/luismlorenzana/uma-farm/issues/277) |
| | `street/<n>`, `hint/<n>` | What the player hears by day about tonight's street, and a hint after a loss | [uma-farm#280](https://github.com/luismlorenzana/uma-farm/issues/280) |
| **Uma Quest** | `town/<action>/proper/<n>`, `town/<action>/cheeky/<n>`, `town/<action>/refused/<n>` | Townsfolk. Actions: `challenge`, `relieve`, `read`, `invite`, `tend` | [uma-quest#86](https://github.com/luismlorenzana/uma-quest/issues/86) |
| | `teller/<when>/<n>`, `hint/<n>` | The storyteller's line on `break`, `weakness`, `miss`, `kneel`, `focus` and `road`, and a hint after a loss | [uma-quest#84](https://github.com/luismlorenzana/uma-quest/issues/84) |
| | `law/<n>` | A law to choose | [uma-quest#87](https://github.com/luismlorenzana/uma-quest/issues/87) |
| **Uma Cyberpunk** | `brief/<n>`, `board/<n>`, `hint/<n>` | A mission's brief, what the board looks like after, and a hint after a loss | [uma-cyberpunk#225](https://github.com/luismlorenzana/uma-cyberpunk/issues/225) |

## Not lines, but the story lane's too

A few things a game reads aren't lines, and are written as data in the private folders:

| File | What it says | Read by |
|---|---|---|
| `golden/tempers.json` | Who has which temperament | The packs |
| `books/<game>/book/registers/sheets.json` | How each Heroine fights: [the fields](https://github.com/luismlorenzana/uma-platform/blob/main/tools/packs/README.md#battle-sheets) | Each game's battle rules |
| `books/<game>/book/registers/foe-sheets.json` | The same for each foe with a name | The Farm's and Quest's |

## What every piece is held to

| Rule | What it finds |
|---|---|
| `length`, `rhythm`, `voice` | A piece too short or too long, three long lines the same length, and the voice page's numbers over a whole road or voice |
| `choice`, `consent` | An answer that leads nowhere, or two that say the same. An invitation or a promise with no way to say no |
| `token`, `place`, `cast`, `when`, `sound` | A name nobody fills, a place or person who isn't there, a question that can never be true, a sound nobody would hear |
| `lines`, `claims` | A youth word, a counted age, anatomy, restraint, the player's body or clothes, an unnamed "he", a family she hasn't claimed |
| `door` | A door anywhere but a date's night, or anything written after it |
| `bar` | A chapter, a chat or a line that names her romance bar |
| `name` | Another game's names |
| `shape` | A temperament's version where something else happens |
| `missing`, `twice`, `unknown`, `card` | A gap in the road or in a chapter that's begun, a piece written twice, an id that isn't on this page |

A person still reads it. The checker finds a flat scene and never proves a good one.
