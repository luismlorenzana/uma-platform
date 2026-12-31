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
| `book.json` | The road's own people, places, seasons and defaults. Each of its own people may say where she works, `work`: a spot on the game's Life map. Cyberpunk's book names the ship's own: `steward`, and `resident-<n>` each with her `work` aboard ([uma-platform#496](https://github.com/luismlorenzana/uma-platform/issues/496)) |
| `*.road` | The road, with her lines in a fight and her reckoning |
| `9-days.lines` | Her six moods and the forty small stories |
| `fairs.lines` | The festivals that have stalls and a dusk of their own |
| `voices/<temper>.road` | Another temperament's version of some of the road: `cool`, `gentle`, `grand`, `sly` |
| `campaign/*.road` | The chapters, the chats and the record's two scenes |
| `world/*.road` | Foes' lines, and what the towns, the tellers and the briefs say |

Beside the three games, `uma-story/golden/tempers.json` says who has which temperament, once for all three:
`{ "<soul id>": "gentle", … }`. Whoever isn't in it is `bold`.

`fairs.lines`, the last three folders and `tempers.json` may not be there. Then nothing in them is written, and that's fine.

**Two steps any scene may have:** `@note <line> | <thread home>` writes in the journal when the scene ends, and the thread is
optional. `@door` closes the door on a date's night: the scene fades there, and nothing may be written after it. The compiler
adds it to a night that hasn't got one.

## Her road

One for everybody, made out to her. In a pack it's `heroine/<id>/<piece>`, or `heroine/anyone/<piece>` for whoever has none of
her own.

| Piece | Words | What it is | Read by |
|---|---|---|---|
| `opening-1` | 280–540 | The opening through the first choice, which comes within 220 words | The scene player ([#279](https://github.com/luismlorenzana/uma-platform/issues/279)), each game's story |
| `opening-2` | 300–580 | The opening through the first fight, which comes within 640 words across both pieces | The scene player, each game's story |
| `gathering` | 340–620 | The party gathers | The scene player, each game's story |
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

The opening ranges come from `src/beats.ts`. Those are the limits used to pace the games' first-ten-minutes checks, so
the writing guide uses the same floors and ceilings.

### Her lines in a fight

One line each, `heroine/<id>/battle/<what>/<n>`. Fourteen words at most, or eight on Cyberpunk's radio. The first fight's own
lines (`battle/first-…`, and Cyberpunk's `battle/break`, `battle/kneel`, `battle/cover`, `battle/win`) are part of the road.

| Game | Lines | Read by |
|---|---|---|
| **Uma Farm** | `battle/strike/<n>`, `battle/pass/<n>`, `battle/fall/<n>`, `battle/rise/<n>`, `battle/together/<n>`, and one `battle/teach/<idea>` for each idea | [uma-farm#277](https://github.com/luismlorenzana/uma-farm/issues/277), [#278](https://github.com/luismlorenzana/uma-farm/issues/278) |
| **Uma Quest** | `battle/strike/<n>`, `battle/break/<n>`, `battle/finisher/<n>`, `battle/fall/<n>`, `battle/rise/<n>`, `battle/win/<n>`, `battle/together/<n>` | [uma-quest#83](https://github.com/luismlorenzana/uma-quest/issues/83), [#84](https://github.com/luismlorenzana/uma-quest/issues/84) |
| **Uma Cyberpunk** | `battle/hit/<n>`, `battle/part-lost/<n>`, `battle/out/<n>`, `battle/together/<n>`, and one each of `battle/first-start`, `battle/first-with`, `battle/first-wrong-side`, `battle/first-answered`, `battle/late` and `battle/sign` | [uma-cyberpunk#242](https://github.com/luismlorenzana/uma-cyberpunk/issues/242), [#223](https://github.com/luismlorenzana/uma-cyberpunk/issues/223) |

**Uma Farm's ideas** are what a fight teaches: said by whoever it helps, the first time each matters, once a save. A line has to say the
thing plainly enough to play by. What each is about is in the Farm's
[definition](https://github.com/luismlorenzana/uma-farm/blob/main/docs/rpg/definition.md), "What people say". They're `first`, `five`, `masks`,
`swing`, `again`, `wary`, `low`, `blow`, `pass`, `bloom`, `glass`, `guard`, `floored`, `guttered`, `ring`, `trouble`, `ask` and `duo`, and one for
each coven's rule: `storm`, `steel`, `tide`, `dream`, `flame`, `radiance`, `shade`, `frost`, `gale` and `thorn`.

**Uma Cyberpunk's six:**

| Piece | When it's heard |
|---|---|
| `battle/first-start` | The board opens on her first fight, before anybody's moved |
| `battle/first-with` | The same moment, from whoever takes the second rig. Somebody from the cast or an ally says it, never `her`, and the game calls that person by name for the whole fight. It's the same person in every temperament |
| `battle/first-wrong-side` | The player's looking at a strike that would land on a shield or a plate |
| `battle/first-answered` | A foe with Charge has just hit back |
| `battle/late` | It can't be won from here, and a turn ought to be taken back. Any fight, not only the first |
| `battle/sign` | What she calls her signature, four words at most. It's on its button, and across the screen when she does it |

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

### The record's two scenes

One of each a game, 40 to 220 words, played once in a save when this game's own side of the record the three share lights. Read by the shell
([#285](https://github.com/luismlorenzana/uma-platform/issues/285)). The canon's `pages/soul.md`, "The six sides", says what each one is.

| Piece | When it plays |
|---|---|
| `record/heart` | This game's bonds have lit their side |
| `record/deed` | This game's battles have lit theirs |

No Heroine's with you, so nobody says `her` or an ally, and it needs a `@place`. It can ask what the game's own chapters asked, with
`@if choice/chapter/<chapter>/<part>/<choice> = <option>`. It has no fight, and nobody names the record.

## The world

### Foes with a name

Written once for a rank (`lieutenant`, `herald`, `queen`) as `foe/<rank>/<what>/<n>`, and made out to each foe as
`foe/<slot>/<what>/<n>`. Each is one line, `foe: …`. `{foe}` is her name.

| Game | Lines | Read by |
|---|---|---|
| **Uma Farm** | `foe/<rank>/talk/<n>`, `foe/<rank>/offer/<n>`, `foe/<rank>/answer/take/<n>`, `foe/<rank>/answer/refuse/<n>`, `foe/<rank>/lost/<n>`, `foe/<rank>/home/<n>` | [uma-farm#279](https://github.com/luismlorenzana/uma-farm/issues/279) |
| **Uma Quest** | `foe/<rank>/flirt/<n>`, `foe/<rank>/answered/<n>`, `foe/<rank>/losing/<n>` | [uma-quest#85](https://github.com/luismlorenzana/uma-quest/issues/85) |
| **Uma Cyberpunk** | `foe/<rank>/channel/<n>`, `foe/<rank>/again/<n>` | [uma-cyberpunk#224](https://github.com/luismlorenzana/uma-cyberpunk/issues/224) |

How she takes your answer to her offer is `answer/take` or `answer/refuse`, two of each, fourteen words at most.

### Everybody else

Short scenes with the id they're written under. No Heroine is in them, so they can't say `her`, `{work}` or an ally.

| Game | Pieces | What they are | Read by |
|---|---|---|---|
| **All three** | `news/<n>` | Forty small stories about any two of them, `{a}` and `{b}`, a line a day for four days | Life ([#284](https://github.com/luismlorenzana/uma-platform/issues/284)) |
| **Uma Farm** | `thing/<mood>/ask/<n>`, `thing/<mood>/kind/<n>`, `thing/<mood>/cheeky/<n>`, `thing/<mood>/practical/<n>`, `thing/<mood>/well/<n>`, `thing/<mood>/badly/<n>` | What a lost thing says when you talk to it, your three answers, and how it takes the right one and the wrong one. Moods: `proud`, `shy`, `cross`, `wistful` | [uma-farm#277](https://github.com/luismlorenzana/uma-farm/issues/277) |
| | `thing/<kind>/name`, `thing/<kind>/ask/<n>`, `thing/<kind>/kind/<n>`, `thing/<kind>/cheeky/<n>`, `thing/<kind>/practical/<n>`, `thing/<kind>/well/<n>`, `thing/<kind>/badly/<n>` | Each kind of lost thing's own, heard before its mood's: what it's called (1 to 4 words), what it says when you talk to it (three), your three answers, and how it takes the right one and the wrong one (two of each). Kinds, in the canon's order: `blocker`, `relay`, `tempo`, `flanker`, `sapper`, `drainer`, `mender`, `slower`, `swinger`, `pair`, `marker`, `breaker`, `sweeper`, `dimmer`, `stalker`, `leech` | [uma-farm#349](https://github.com/luismlorenzana/uma-farm/issues/349), [uma-farm#354](https://github.com/luismlorenzana/uma-farm/issues/354) |
| | `keepsake/<id>/name` | Each keepsake's name (1 to 4 words), told in one line and shown beside what it does. Until it's written, the Farm shows its own word. Ids, in the rules' order: `quick`, `gift`, `footing`, `clings`, `kindled`, `breather`, `tinted`, `lamplight`, `patience`, `farewell`, `borrow`, `whisper` | [uma-platform#531](https://github.com/luismlorenzana/uma-platform/issues/531), [uma-farm#486](https://github.com/luismlorenzana/uma-farm/issues/486) |
| | `street/<n>`, `hint/<n>` | What the player hears by day about tonight's street, and a hint after a loss | [uma-farm#280](https://github.com/luismlorenzana/uma-farm/issues/280) |
| | `hint/<what>/<n>` | A hint for what went wrong, two of each, by somebody who saw it. `*word*` leans on the word that matters. What: `no-colour`, `let-it-swing`, `hit-the-same-one`, `no-pass`, `no-glass`, `lightning`, `nearly` | [uma-farm#278](https://github.com/luismlorenzana/uma-farm/issues/278) |
| **Uma Quest** | `town/<action>/proper/<n>`, `town/<action>/cheeky/<n>`, `town/<action>/refused/<n>` | Townsfolk. Actions: `challenge`, `relieve`, `read`, `invite`, `tend` | [uma-quest#86](https://github.com/luismlorenzana/uma-quest/issues/86) |
| | `teller/<when>/<n>`, `hint/<n>` | The storyteller's line on `break`, `weakness`, `miss`, `kneel`, `focus` and `road`, and at every other moment [below](#the-storytellers-moments), and a hint after a loss | [uma-quest#84](https://github.com/luismlorenzana/uma-quest/issues/84) |
| | `law/<n>` | A law to choose. Under its title, `@does` names the kind of Law it does: `tolls`, `lunch`, `market`, `schooling`, `watch` or `levy`. A castle offers, for each kind its seat deals, the first law that does it; a law without `@does` is words only, and where no law does a kind the game uses its own words | [uma-quest#87](https://github.com/luismlorenzana/uma-quest/issues/87), [uma-quest#170](https://github.com/luismlorenzana/uma-quest/issues/170) |
| | `road/talker/offer/<n>`, `road/talker/paid/<n>`, `road/talker/charmed/<n>`, `road/talker/cross/<n>`, `road/talker/beaten/<n>` | The road's talker, a foe who'd rather make an offer: the offer itself (pay her, charm her or fight her), three of them, 6 to 30 words; then how she takes being paid, charmed, a charm gone wrong and being beaten, two of each, 4 to 24 words. Told, with what she says in quotes | [uma-quest#141](https://github.com/luismlorenzana/uma-quest/issues/141) |
| | `road/idea/<manner>/<n>`, `road/fire/<manner>/<n>`, `road/arrive/<manner>/<n>` | The five on the road: the vote on its bad idea (two of each), round the campfire before the town (two, 3 to 20 words) and coming into a place (three). Said by `her`: the game gives each to whichever of the five has that Manner. Manners: `bold`, `sweet`, `sly`, `proud`, `earnest`, `deadpan`. 2 to 18 words unless it says | [uma-quest#141](https://github.com/luismlorenzana/uma-quest/issues/141) |
| | `road/castle/drawbridge/<n>`, `road/castle/throne/<n>`, `road/castle/defended/<n>`, `road/castle/lost/<n>`, `road/castle/home/<n>`, `road/castle/steward/<n>` | The castle's moments, three of each, told: at its gate while somebody holds the drawbridge (4 to 24 words), coming into the throne room before the five's Lieutenant, a crowned castle when the power's come back for it, the wall lost and the gate let go before the short fight to win it back (4 to 24 words), the crowned castle's home at its inn, and its steward's word when her five come back ([uma-quest#176](https://github.com/luismlorenzana/uma-quest/issues/176)). 6 to 30 words unless it says. Names stay the pack's: the Lieutenant is named by the game, never in the line | [uma-quest#161](https://github.com/luismlorenzana/uma-quest/issues/161) |
| **Uma Cyberpunk** | `brief/<n>`, `board/<n>`, `hint/<n>` | A mission's brief, what the board looks like after, and a hint after a loss | [uma-cyberpunk#225](https://github.com/luismlorenzana/uma-cyberpunk/issues/225) |
| | `ship/welcome/<n>` | The Steward's welcome aboard on a pair's first day on the ship, three, 6 to 40 words, told. The game names the Steward, never the line | [uma-platform#496](https://github.com/luismlorenzana/uma-platform/issues/496) |

Anything here but a town's scene is one line, told by nobody: the fight shows the first line and nothing after it. The
road's barks are the one exception: each is one line said by `her`, whichever of the five the game picks by Manner, and it
still names nobody, herself included.

### The storyteller's moments

`teller/<when>/<n>`, three of each, 3 to 24 words. `{who}` is whoever did it and `{whom}` is whoever it was done to. The fight fills them in, and
gives a name that starts a sentence its capital. A kingdom's first street teaches in lines of its own, so these aren't heard there.

| Moments | `<when>` |
|---|---|
| **Shields** | `stopped`: she was Broken with something held up · `many`: several at once · `back` · `beaten` |
| **Hers** | `stand` · `stepped-in` · `flourish` · `strike` · `party-crown` · `heal` · `might` · `guard` · `dares` |
| **The Crown** | `bright`: somebody may go for it now · `gives` · `kept` · `knocked` |
| **Big moves** | `raised` · `hammer` |
| **The powers' hooks** | `dared` · `offered` · `collects` · `claim` · `propose` · `taken` · `objected` · `traded` · `song` · `lunch` · `spotted` · `gone` · `unmasked` · `changes`: a boss at half her health |
| **The fight** | `opening` · `won` · `lost` |

### Festivals

`fair/<festival>`, one for each festival that has stalls and a dusk of its own, big or small. Any other plays the game's own seven stalls. They're
in `fairs.lines`, in the format [the README](https://github.com/luismlorenzana/uma-platform/blob/main/packages/stand-in-story/README.md#a-festival) shows. Read by Life
([#284](https://github.com/luismlorenzana/uma-platform/issues/284)). The canon's `pages/duality.md`, "Festivals", says what each game does at dusk.
`pnpm pack:build <game> --fairs` lists the festivals by id, and which have theirs.

| Part | How many | Words | It may say |
|---|---|---|---|
| **A stall:** its name | 7 | 5 | |
| with whoever you're with | 7 | 30 | `{her}` |
| by yourself, with whoever you run into | 7 | 30 | `{met}`, always |
| **Dusk:** `go`, the button that starts it | 1 | 6 | |
| `line`, what happens | 1 | 45 | |
| `ask`, the question | 1 | 12 | |
| `pick`, an answer | 3 | 10 | `{a}` and `{b}`, two women who are there |
| `then`, what comes after | 1 | 45 | |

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
| `line` | More than one line where a fight has room for one, or a line said by the wrong person |
| `name` | Another game's names |
| `shape` | A temperament's version where something else happens |
| `missing`, `twice`, `unknown`, `card` | A gap in the road or in a chapter that's begun, a piece written twice, an id that isn't on this page |

A person still reads it. The checker finds a flat scene and never proves a good one.
