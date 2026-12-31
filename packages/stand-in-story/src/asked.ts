// What the games asked for after the roads were written: her lines in a fight, her foes' lines, and what the towns and the
// tellers say. The canon's `pages/combat.md`, "What the stories write for battles", and each game's battle spec name them.
// Until one is written its game goes without, so a missing one is counted and never fails a check.
import type { Beat } from './beats.ts'
import type { Rank } from './campaign.ts'
import type { Game } from './contracts.ts'

type Row = [id: string, count: number, does: string, words?: [number, number]]
const several = (rows: readonly Row[], part: Beat['part'], words: [number, number]): Beat[] =>
  rows.flatMap(([id, count, does]) => Array.from({ length: count }, (_, i): Beat => ({ id: `${id}/${i + 1}`, part, does, words, asked: true })))

/** Hers, in a fight. A few of each, so she doesn't say the same thing twice in a night. */
const HERS: Readonly<Record<Game, readonly Row[]>> = {
  farm: [['battle/strike', 3, 'As she strikes'], ['battle/pass', 3, 'As she hands a friend the turn'], ['battle/fall', 2, 'As she goes down'], ['battle/rise', 2, 'As she gets back up'], ['battle/together', 2, 'The finisher with the player']],
  quest: [['battle/strike', 3, 'As she strikes'], ['battle/break', 3, 'As a foe’s guard goes'], ['battle/finisher', 3, 'Her finisher'], ['battle/fall', 2, 'As she has to sit down'], ['battle/rise', 2, 'As she gets back up'], ['battle/win', 2, 'When it’s over'], ['battle/together', 2, 'The finisher with the player']],
  cyberpunk: [['battle/hit', 3, 'A hit, over the radio'], ['battle/part-lost', 2, 'A part of her rig is gone'], ['battle/out', 2, 'The way out'], ['battle/together', 2, 'The finisher with the player']],
}
/** What a fight teaches, by whoever it helps, the first time it matters. uma-farm's `docs/rpg/definition.md`, "What people say", has what each is about. */
export const IDEAS = ['first', 'five', 'masks', 'swing', 'again', 'wary', 'low', 'blow', 'pass', 'bloom', 'glass', 'guard', 'floored', 'guttered', 'ring', 'trouble', 'ask', 'duo',
  'storm', 'steel', 'tide', 'dream', 'flame', 'radiance', 'shade', 'frost', 'gale', 'thorn'] as const
/** The one line in a fight that isn't hers: whoever takes the second rig says it, and that's how the game knows who it is. */
export const BESIDE = 'battle/first-with'
/** Hers too, but there's only ever one of each. */
const ONCE: Readonly<Record<Game, readonly [id: string, does: string, words: [number, number]][]>> = {
  farm: IDEAS.map((idea) => [`battle/teach/${idea}`, `The first time it matters: ${idea}. Plain enough to play by`, [3, 14]]),
  quest: [],
  cyberpunk: [
    ['battle/first-start', 'The board opens on her first fight, before anybody’s moved', [1, 8]], [BESIDE, 'The same moment, from whoever takes the second rig', [1, 8]],
    ['battle/first-wrong-side', 'You’re looking at a strike that would land on a shield or a plate', [1, 8]], ['battle/first-answered', 'A foe with Charge has just hit back', [1, 8]],
    ['battle/late', 'It can’t be won from here, and a turn ought to be taken back', [1, 8]], ['battle/sign', 'What she calls her signature, on its button and across the screen', [1, 4]],
  ],
}
/** Her own story's peak, where the canon gives every Heroine one. */
const PEAK: Readonly<Record<Game, boolean>> = { farm: true, quest: true, cyberpunk: false }

export const askedOf = (game: Game): Beat[] => [
  ...several(HERS[game], 'battle', [1, game === 'cyberpunk' ? 8 : 14]),
  ...ONCE[game].map(([id, does, words]): Beat => ({ id, part: 'battle', does, words, asked: true })),
  ...(PEAK[game] ? [{ id: 'reckoning', part: 'ending', does: 'Her own story’s peak: what hurt her, what she lost, and what she chooses', words: [300, 700], choice: true, asked: true } satisfies Beat] : []),
]

export interface WorldBeat { id: string; does: string; words: [number, number] }
const world = (rows: readonly Row[], words: [number, number]): WorldBeat[] => rows.flatMap(([id, count, does, own]) => Array.from({ length: count }, (_, i) => ({ id: `${id}/${i + 1}`, does, words: own ?? words })))

/** What a foe with a name says. Written once for her rank, and made out to each of them by name. */
export const FOE_LINES: Readonly<Record<Game, readonly Row[]>> = {
  farm: [['talk', 2, 'By day, in public'], ['offer', 1, 'What she offers when the mask cracks'], ['answer/take', 2, 'How she takes the right answer to her offer', [2, 14]], ['answer/refuse', 2, 'And how she takes the wrong one', [2, 14]], ['lost', 1, 'What she lost'], ['home', 1, 'How she goes home']],
  quest: [['flirt', 2, 'What she tries on you'], ['answered', 1, 'When you answer it'], ['losing', 2, 'Her losing scene, in two lines']],
  cyberpunk: [['channel', 1, 'One line, on the open channel'], ['again', 1, 'The second time, and she remembers']],
}
export const RANKS: readonly Rank[] = ['lieutenant', 'herald', 'queen']

/** What went wrong in a night the Farm lost, as its battle names it. */
export const WENT_WRONG = ['no-colour', 'let-it-swing', 'hit-the-same-one', 'no-pass', 'no-glass', 'lightning', 'nearly'] as const
/** The moments in a fight that Quest's storyteller has something to say about: uma-quest's `TOLD`, less the six below. */
export const MOMENTS = ['stopped', 'many', 'back', 'beaten', 'stand', 'stepped-in', 'flourish', 'strike', 'party-crown', 'heal', 'might', 'guard', 'dares', 'bright', 'gives', 'kept', 'knocked', 'raised', 'hammer',
  'dared', 'offered', 'collects', 'claim', 'propose', 'taken', 'objected', 'traded', 'song', 'lunch', 'spotted', 'gone', 'unmasked', 'changes', 'opening', 'won', 'lost'] as const

/** The canon's sixteen kinds of lost thing (`games/farm/battle.md`), by the Farm's rules ids: uma-farm's `KIND_IDS`, in order. */
export const KINDS = ['blocker', 'relay', 'tempo', 'flanker', 'sapper', 'drainer', 'mender', 'slower', 'swinger', 'pair', 'marker', 'breaker', 'sweeper', 'dimmer', 'stalker', 'leech'] as const
/** The Farm's twelve keepsakes, by its rules ids: uma-farm's `KEEPSAKES` (`packages/rules/battle/elements.ts`), in order. */
export const KEEPSAKES = ['quick', 'gift', 'footing', 'clings', 'kindled', 'breather', 'tinted', 'lamplight', 'patience', 'farewell', 'borrow', 'whisper'] as const
/** A Quest Heroine's Manner, uma-quest's `MANNERS`: on the road one of the five says her bark, and whose Manner it is picks which. */
export const MANNERS = ['bold', 'sweet', 'sly', 'proud', 'earnest', 'deadpan'] as const
/** The kinds of Law a castle's crowning offers, uma-quest's `LawKind` (its docs/realm.md, "A castle's Law"). A `law/<n>` names one with `@does`. */
export const LAW_KINDS = ['tolls', 'lunch', 'market', 'schooling', 'watch', 'levy'] as const
/** The five's barks on the road: one of them says each, and the game picks her by Manner. */
export const BARK = /^road\/(?:idea|fire|arrive)\//
/** How the road's talker takes each answer to her offer. */
const TALKER_TAKES = { paid: 'paid', charmed: 'charmed', cross: 'a charm gone wrong', beaten: 'beaten in a fight' } as const

/** Lines that belong to a place, a passer-by or whoever is telling it. */
const AROUND: Readonly<Record<Game, WorldBeat[]>> = {
  farm: [
    ...['proud', 'shy', 'cross', 'wistful'].flatMap((mood) => [...world([[`thing/${mood}/ask`, 3, 'What a lost thing says when you talk to it']], [4, 24]), ...world([['kind', 1, 'Your kind answer'], ['cheeky', 1, 'Your cheeky one'], ['practical', 1, 'Your practical one'], ['well', 2, 'How it takes the right answer'], ['badly', 2, 'How it takes the wrong one']].map(([a, n, d]) => [`thing/${mood}/${a}`, n, d] as Row), [2, 14])]),
    // Each kind's own (uma-farm#349 and #354), heard before its mood's: what it's called, what it says, your answers and how it takes them.
    ...KINDS.flatMap((kind): WorldBeat[] => [{ id: `thing/${kind}/name`, does: 'What this kind of lost thing is called, when you hold a finger on one', words: [1, 4] },
      ...world([[`thing/${kind}/ask`, 3, 'What one of this kind says when you talk to it, in its own mood']], [4, 24]),
      ...world([['kind', 1, 'Your kind answer'], ['cheeky', 1, 'Your cheeky one'], ['practical', 1, 'Your practical one'], ['well', 2, 'How it takes the right answer'], ['badly', 2, 'How it takes the wrong one']].map(([a, n, d]) => [`thing/${kind}/${a}`, n, d] as Row), [2, 14])]),
    // Each keepsake's name (uma-platform#531), told in one line like a kind's. Until it's written, the Farm shows its own word beside what it does.
    ...KEEPSAKES.map((keepsake): WorldBeat => ({ id: `keepsake/${keepsake}/name`, does: 'What this keepsake is called, beside what it does', words: [1, 4] })),
    ...world([['street', 10, 'What the Mayor hears by day about the street you’ll walk by night'], ['hint', 4, 'What she noticed, after a loss']], [6, 30]),
    ...world(WENT_WRONG.map((what) => [`hint/${what}`, 2, `After a loss, by somebody who saw it: ${what}. *A word* it leans on is the one that matters`] as Row), [3, 14]),
  ],
  quest: [
    ...['challenge', 'relieve', 'read', 'invite', 'tend'].flatMap((action) => world([[`town/${action}/proper`, 2, 'Somebody in town, asked the proper way'], [`town/${action}/cheeky`, 2, 'Somebody in town, asked the cheeky way'], [`town/${action}/refused`, 2, 'When it doesn’t work']], [6, 60])),
    ...world([['law', 6, 'A law to choose when a castle is crowned']], [6, 40]),
    // The road (uma-quest#86 and #141): the talker who'd rather make an offer, and the five along the way.
    ...world([['road/talker/offer', 3, 'The road’s talker makes her offer: pay her, charm her, or fight her', [6, 30]],
      ...Object.entries(TALKER_TAKES).map(([how, what]): Row => [`road/talker/${how}`, 2, `How the talker takes it: ${what}`])], [4, 24]),
    ...MANNERS.flatMap((manner) => world([[`road/idea/${manner}`, 2, `The five vote on the road’s bad idea: one of them who’s ${manner}`],
      [`road/fire/${manner}`, 2, `Round the campfire before the town: one of them who’s ${manner}`, [3, 20]], [`road/arrive/${manner}`, 3, `As the five come into a place on the road: one of them who’s ${manner}`]], [2, 18])),
    // The castle (uma-quest#149, #151, #152 and #176): its two bosses, and a crowned castle's defence, home and steward, each told in one line.
    ...world([['road/castle/drawbridge', 3, 'At the castle’s gate, while somebody holds the drawbridge', [4, 24]], ['road/castle/throne', 3, 'Coming into the throne room, before the five’s Lieutenant'],
      ['road/castle/defended', 3, 'A crowned castle, the next time the five are there: the power’s come back for it'], ['road/castle/lost', 3, 'The wall lost and the gate let go, before the short fight to win it back', [4, 24]],
      ['road/castle/home', 3, 'The crowned castle’s home, at its inn'], ['road/castle/steward', 3, 'A crowned castle’s steward, with a word when her five come back']], [6, 30]),
    ...world([['teller/break', 3, 'The storyteller: a guard goes'], ['teller/weakness', 3, 'The storyteller: a weakness found'], ['teller/miss', 3, 'The storyteller: a miss'], ['teller/kneel', 3, 'The storyteller: one of yours sits down'], ['teller/focus', 3, 'The storyteller: everything in one blow'], ['teller/road', 3, 'The storyteller, between two fights'], ['hint', 4, 'What the storyteller lets slip, after a loss']], [4, 24]),
    ...world(MOMENTS.map((when) => [`teller/${when}`, 3, `The storyteller: ${when}. {who} did it, and {whom} had it done to them`] as Row), [3, 24]),
  ],
  cyberpunk: [
    ...world([['brief', 6, 'A mission’s brief: what we want, what’s in the way']], [12, 60]), ...world([['board', 4, 'What the board looks like when it’s done']], [8, 40]), ...world([['hint', 4, 'What the log noticed, after a loss']], [6, 30]),
    // The ship's own people (uma-platform#496): the Steward's welcome, told, on a pair's first day aboard. The game names the Steward.
    ...world([['ship/welcome', 3, 'The Steward’s welcome aboard, on a pair’s first day on the ship. Told; the game names the Steward']], [6, 40]),
  ],
}
export const worldOf = (game: Game): WorldBeat[] => [
  ...RANKS.flatMap((rank) => world(FOE_LINES[game].map(([what, n, does, own]) => [`foe/${rank}/${what}`, n, does, ...(own ? [own] : [])] as Row), [3, 40])),
  ...AROUND[game],
]
