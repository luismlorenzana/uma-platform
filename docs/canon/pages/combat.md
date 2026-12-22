# Combat · three battle systems

> **Status: UC11, UC22, UC23, UC31, UC34, 18 December 2026; UC67 and UC71, 21 December; the Farm's and Quest's columns corrected from their code on
> 21 December.** Every column is the game as built and live; [the new editions](#the-new-editions-uc67) have their own section. The Farm's is Lanternwell's Hollow engine (uma-farm
> `packages/domain/src/lanternwell/hollow.ts`). Quest's is Elarion (uma-quest `packages/domain/src/elarion/battle.ts` and
> `docs/technical/elarion.md`); Concord, its older game, keeps its own engine (`docs/technical/fights.md`), named here
> where it differs. Cyberpunk's is uma-cyberpunk `docs/game/battle.md`, rules version 3. Combat rules are each game's to
> build. This page says what the stories need and where the three stay apart.

## The short answer

- **Three games, three fights** (UC23). Quest is a **turn-based party battler with shields and Breaks**. Cyberpunk is
  a **tactical grid with rigs**. The Farm is **Persona-style**: turn-based, with ten elements and a weakness for each.
  Hit one, and you act again.
- **Romance powers every battle** (UC34). Every bond rank gives her a perk, and her romance bar (Spark, Vow, Morale) drains
  in battle and fills with time together ([two halves](duality.md)).
- **Battles live off the calendar** (UC32): a fight never costs a day.
- **The shared line** (UC11): nobody playable dies. Defeat is a break, a kneel or a ward giving out; foes are freed or
  sent home; only the true dark ends, and it comes apart into light.

<div class="trio">
<div class="office farm"><div class="kicker">Uma Farm · built</div><div class="engine">Elements</div><div class="loop"><span>Light the lantern</span><i>→</i><span>Strike her weakness</span><i>→</i><span>She's Dazzled</span><i>→</i><span>Kindle: act again, or pass the light</span><i>→</i><span>All Dazzled: Full Bloom</span></div><p>One to five Umas against one to five of the Hollow's foes. Each Uma blooms in one element; each foe has a weakness. You're on the field with the lantern and never fight. A beaten Hollowed woman's pact breaks.</p></div>
<div class="office quest"><div class="kicker">Uma Quest · built</div><div class="engine">Breaks</div><div class="loop"><span>Foes show intent</span><i>→</i><span>Each Uma acts once</span><i>→</i><span>Hit a weakness: earn Focus</span><i>→</i><span>Shield breaks</span><i>→</i><span>Foes move</span></div><p>Up to five Umas against up to eight foes. Strike, Guard, her Gift, or a Technique for one Focus. A foe at zero shield is Broken: she misses her move and takes more damage. Some fights are won by holding a place or a convoy.</p></div>
<div class="office cyber"><div class="kicker">Uma Cyberpunk · built</div><div class="engine">Rigs</div><div class="loop"><span>Her clock fills</span><i>→</i><span>Move</span><i>→</i><span>Act</span><i>→</i><span>Face</span><i>→</i><span>Charge: counter, Crossfire, Cover</span></div><p>A tactical grid. Each unit acts when her clock fills. The rig takes the damage in four parts; a broken Core is a Rig Break: she kneels and extracts, never dies.</p></div>
</div>

## The Farm's elements (UC31)

Ten elements in five opposed pairs. Each element is the weakness of its opposite. Each Uma blooms in one element (her
colour), and her weakness is its opposite. Each Hollowed coven has one element, and so does every hollowborn.

| Element | Opposite (its weakness) | The coven (outer or inner) | Its city |
|---|---|---|---|
| **Storm** | Tide | Storm coven (outer) | Silverbank |
| **Steel** | Dream | Steel coven (inner) | Silverbank |
| **Tide** | Storm | Tide coven (outer) | Harbourlight |
| **Dream** | Steel | Dream coven (inner) | Harbourlight |
| **Flame** | Frost | Flame coven (outer) | Amberdune |
| **Radiance** | Shade | Radiance coven (inner) | Amberdune |
| **Shade** | Radiance | Shade coven (outer) | Whitepeak |
| **Frost** | Flame | Frost coven (inner) | Whitepeak |
| **Gale** | Thorn | Gale coven (outer) | Fernbrook |
| **Thorn** | Gale | Thorn coven (inner) | Fernbrook |

Silverbank and Harbourlight are mirror cities: each one's covens are the other's weaknesses. So are Amberdune and
Whitepeak. Fernbrook's two covens are each other's weakness, so they feud.

| The Farm's battle words | What happens |
|---|---|
| **Light the lantern** | Your one act: it opens the fight and adds one Focus |
| **Focus** | The team's shared pool, three at most, one more each round. A technique costs one |
| **Dazzled** | A foe hit on her weakness is knocked down and loses her next move |
| **Kindle** | The first Uma to Dazzle a foe in a round acts again, once a round |
| **Pass the light** | She hands that extra move to a friend who has already acted. Any two can do it today; UC34's bond perk isn't what opens it |
| **Full Bloom** | Every standing foe Dazzled: the team strikes them all together, for two Focus, once a fight. It needs two Umas standing |
| **Duo Bloom** | At the top bond rank, her finisher with the player's lantern: two Focus, once a fight for each Uma, and only if she paid her Spark to enter |
| **Guttered** | An Uma at zero: her colour gutters and she's out of the fight, never dead. A standing friend can rekindle her, at half health, for one Focus |
| **A party's elements** | The five in a team bloom in five different elements, so every team can find a weakness |

## Side by side

| | Uma Farm (Lanternwell) | Uma Quest (Elarion) | Uma Cyberpunk |
|---|---|---|---|
| **Kind** | Turn-based, Persona-style: menus, elements, weaknesses | Turn-based party battle, HD-2D, menus | Tactical grid: position, height, facing |
| **Where** | Only in the Hollow, or in a breach (a real place gone grey, time stopped) | District roads, a castle to claim and then defend, an assault on the camp behind the attack, and a front two sister districts share. Concord has the five-floor dungeons | Missions on maps with terrain, props and terminals |
| **Side size** | One to five Umas against one to five foes; a bigger battle has two fronts | Up to five Umas, the seats a mission names, against up to eight foes in one wave. Concord fights up to three waves | Party sorties; Act III expeditions of ten |
| **Turn order** | A round: each standing Uma acts once, in any order, and a Kindle or a passed light adds one move; then the foes, whose targets show | A round: foes show intents, each standing Uma acts once, then the foes | Each unit's clock fills by Speed; move, act, face |
| **The signature mechanic** | Weakness: one hit Dazzles her, and the striker acts again | Shields and Breaks: hit her weak weapon kind (blade, bow or rite) enough times to break her shield; a broken shield comes back after the foes move | Charge: spend it on your turn, or hold it to counter, join a Crossfire or Cover a friend |
| **The big move** | Full Bloom (the team together), Duo Bloom (with the player) | A Technique, for one of up to three shared Focus; each round's first weakness hit earns one. The Limit Break is Concord's | Resonance: at bond rank 10, the Captain calls her name |
| **Roles** | None fixed: her element and her part come from who she is (W117) | No class: her weapon, a technique and a fixed Gift. Concord has the five Ways: Warrior, Spellblade, Mage, Summoner, Healer (QN7 left open) | Five roles with Back units: Bulwark, Thruster, Launcher, Deck, Med |
| **Magic** | The Bloom: each Uma in her element | The rite, one of the three weapon kinds, and some Gifts and techniques. Concord has skills by class and Way | Tech: the Deck hacks heroines, hardware and terminals |
| **Bonds in battle** | 25 Spark at the door buys an Uma her bond bonus, from the middle rank up; the top rank adds Duo Bloom. Empty Spark leaves her at her base | Four rank perks, one lit for each 25 Vow: more cover, more damage on a Broken foe, stronger hits, stronger techniques | Rapport, partners as pairs, Resonance; Morale lights them (CN32's edge, made a bar) |
| **The player** | On the field, lantern raised, never fighting; foes go for the lantern | Not on the field, and never drawn; the Crownbearer travels with them | On the bridge, giving orders |
| **Defeat** | Guttered. When every Uma is, or the lantern goes out, or eight rounds pass, the team falls back and can try again | 0 HP: down. A lost fight starts again as it began; a lost castle defense can also be accepted, and the story goes on | Rig Break: she kneels and extracts |
| **Foes beaten** | Freed: the pact breaks | Defeated; the story decides their fate | Seraine end into light; the Collared are freed by breaking the Collar |
| **Foe kinds** | The hollowborn and the covens' pact forms, one element each | Each foe has a weak weapon kind, a shield, a power and the targets she goes for. Concord's are striker, caster, guard, skirmisher, captain, champion | The Chorus, the Mutes, the Seraine ranks |
| **Engine** | Its own, `hollow.ts`: a frozen input plus actions, replayed for the Journal | Elarion's own, `battle.ts`: a frozen input plus actions. Concord keeps uma-rpg's engine, copied at v21 | `@cyber/battle`; a frozen input plus actions |

## The new editions (UC67)

Each game's new edition (P260) has its own RPG, written up in that game's `docs/rpg/definition.md`. The definition holds the
rules; this table holds what makes the three different. The columns above stay true until the owner switches a game over, and
then this section replaces them.

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **In one line** | Hit her weakness and go again; pass the light down the chain until they're all Dazzled | Save up, break her shield, then spend it all in one big turn | Where you stand is the part you hit |
| **Turn order** | One mixed line, yours and theirs | A turn order you can see | One at a time by Speed, on a strip |
| **What she spends** | **Breath**, her own, for skills | **Focus**, her own, saved up to five and spent up to three at once | **Charge**, her own: spend it, or hold it to answer on their turn |
| **What a foe is weak to** | One element: her opposite | Some of ten kinds of hit: five arms and five arts | The side she isn't guarding |
| **The moment it turns** | Every foe Dazzled: Full Bloom, free | A Broken foe loses her turn | A broken part spills her Charge and cancels its big attack |
| **Chance** | Nothing misses, and damage hardly varies | In the towns most of all: a cheeky try can fail, and the odds show first | None: the forecast is what happens. Tech isn't a roll |
| **Your part** | You hold the lantern, talk foes down and rekindle your own | The Crown gives them Focus | Two Orders a mission |
| **How many** | Five | Five at a time | Five on the board, always. Act III's ten are two fives on two linked boards |
| **What tires a bond** | 2 Spark a fight, 10 a boss, 20 a Duo Bloom | 1 Vow a fight, 2 a hard one, 4 a boss | 10, 15 or 25 Morale a mission, and 20 for Resonance |

**The same in all three:** her four perks light at the same levels of her bar (Friend above 0, Trusted above 25, Dating above 50,
True Love above 75), so a player learns it once. The first fight comes within five minutes, and it can be lost.

### What all three promise (UC71)

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **One level for the whole cast** | The lantern's rank, 1 to 50 | The Crown's level, 1 to 50 | One crew level. How well she knows a job or a partner is her own |
| **What losing costs** | Only that run. Try again from the mask you'd reached, or go back to the last lamp | Nothing. She carries you to the inn, and the clerk bills you for the carrying | Nothing lasting. A broken rig is mended, and nobody dies |
| **What it never costs** | A Heroine, a day, a bond, or a thing you found | The same | The same |

So any woman can come to any fight. **For writers:** no line calls a Heroine too weak or too new to bring, and no losing scene
takes something away.

### What each book writes for them

What a new edition's battles ask of a story. It's a list to plan from: a book's session decides when, and a stand-in covers each
one until then (UC62).

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **For each Heroine** | Her calls as she strikes, passes the light, falls and gets back up; four perk lines | Her lines for a Break, a finisher and each of her manners; four perk lines | Short radio calls: a hit, a cover, a part lost, the way out; four perk lines |
| **For each lead foe** | Her public talk, her offer when a mask cracks, what she lost, and how she goes home | Her flirt, what she says when you answer it, and her losing scene | One line on the open channel. A Lieutenant's second one remembers the arm |
| **For the rank and file** | What a lost thing says when you ask it, by mood | Townsfolk who answer a proper try or a cheeky one | Nothing: the Chorus sings, the Mutes don't talk |
| **For the place** | What the Mayor hears by day about the street you'll walk by night | The narrator between fights, and a Law to choose when a castle is crowned | The mission's brief, and what the board looks like after |

**Two words to keep apart.** Focus is Quest's alone in the new editions, so the Farm's shared Focus goes. Passing the light,
friend to friend, turn after turn, is the Farm's signature. Quest's Shared Break and Cyberpunk's Orders move a turn now and
then, and never make a chain of it.

## What the stories write into battles

| | Uma Farm | Uma Quest | Uma Cyberpunk |
|---|---|---|---|
| **Steps** | `battle`, `bloom` and `charm` steps in the book's chapter format; each foe names her element | Encounters in the campaign format: the foes, their weaknesses, and a defeat or a hold objective | Battle steps in the game's chapter format, with objectives |
| **Each woman's sheet** | Her element and her weakness | Her Way; in Elarion, her weapon, Gift and technique (the game's) | Her role (the game's) |
| **Rank perks** | One line each, in her voice, when a perk unlocks | The same | The same |
| **Who fights a lead foe** | The team, against its Lieutenant; five Leaders at a city's op | Her five, against its Lieutenant | The party, against its Lieutenant |

## Keep them apart

| Keep this… | …only in |
|---|---|
| One element per Uma, one weakness each, Dazzle and Kindle, pass the light, Full Bloom | Uma Farm |
| Shields that break after several hits, up to eight foes, hold objectives; in Concord, waves, Limit Breaks and dungeon floors | Uma Quest |
| A grid, facing, rig parts, Charge, Tech, Holds and Collars | Uma Cyberpunk |

**Alike today:** in both the Farm and Quest, each Uma acts once a round in any order, the foes show their targets, and the
team shares a pool of up to three Focus. The hearts still differ: the Farm's weakness gives another move, Quest's breaks a
shield.

## Levers to iterate (my default first)

| Lever | Default | Other ways |
|---|---|---|
| The Farm's weakness model | Five opposed pairs, one weakness each | A wheel (each element beats the next); or two weaknesses per foe |
| The Farm's elements | Ten, one per coven | Six, with the covens sharing (fewer to learn) |
| Quest's roles | The game's five Ways, QN7 left open | Free-form: her part from who she is, like the Farm |
| Where the player stands | Never on the field as a fighter, in every book | Quest's Crownbearer as a sixth who fights |
