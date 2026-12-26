// What the games asked for after the roads were written: her lines in a fight, her foes' lines, and what the towns and the
// tellers say. The canon's `pages/combat.md`, "What the stories write for battles", and each game's battle spec name them.
// Until one is written its game goes without, so a missing one is counted and never fails a check.
import type { Beat } from './beats.ts'
import type { Rank } from './campaign.ts'
import type { Game } from './contracts.ts'

type Row = [id: string, count: number, does: string]
const several = (rows: readonly Row[], part: Beat['part'], words: [number, number]): Beat[] =>
  rows.flatMap(([id, count, does]) => Array.from({ length: count }, (_, i): Beat => ({ id: `${id}/${i + 1}`, part, does, words, asked: true })))

/** Hers, in a fight. A few of each, so she doesn't say the same thing twice in a night. */
const HERS: Readonly<Record<Game, readonly Row[]>> = {
  farm: [['battle/strike', 3, 'As she strikes'], ['battle/pass', 3, 'As she hands a friend the turn'], ['battle/fall', 2, 'As she goes down'], ['battle/rise', 2, 'As she gets back up'], ['battle/together', 2, 'The finisher with the player']],
  quest: [['battle/strike', 3, 'As she strikes'], ['battle/break', 3, 'As a foe’s guard goes'], ['battle/finisher', 3, 'Her finisher'], ['battle/fall', 2, 'As she has to sit down'], ['battle/rise', 2, 'As she gets back up'], ['battle/win', 2, 'When it’s over'], ['battle/together', 2, 'The finisher with the player']],
  cyberpunk: [['battle/hit', 3, 'A hit, over the radio'], ['battle/part-lost', 2, 'A part of her rig is gone'], ['battle/out', 2, 'The way out'], ['battle/together', 2, 'The finisher with the player']],
}
/** Her own story's peak, where the canon gives every Heroine one. */
const PEAK: Readonly<Record<Game, boolean>> = { farm: true, quest: true, cyberpunk: false }

export const askedOf = (game: Game): Beat[] => [
  ...several(HERS[game], 'battle', [1, game === 'cyberpunk' ? 8 : 14]),
  ...(PEAK[game] ? [{ id: 'reckoning', part: 'ending', does: 'Her own story’s peak: what hurt her, what she lost, and what she chooses', words: [300, 700], choice: true, asked: true } satisfies Beat] : []),
]

export interface WorldBeat { id: string; does: string; words: [number, number] }
const world = (rows: readonly Row[], words: [number, number]): WorldBeat[] => rows.flatMap(([id, count, does]) => Array.from({ length: count }, (_, i) => ({ id: `${id}/${i + 1}`, does, words })))

/** What a foe with a name says. Written once for her rank, and made out to each of them by name. */
export const FOE_LINES: Readonly<Record<Game, readonly Row[]>> = {
  farm: [['talk', 2, 'By day, in public'], ['offer', 1, 'What she offers when the mask cracks'], ['lost', 1, 'What she lost'], ['home', 1, 'How she goes home']],
  quest: [['flirt', 2, 'What she tries on you'], ['answered', 1, 'When you answer it'], ['losing', 2, 'Her losing scene, in two lines']],
  cyberpunk: [['channel', 1, 'One line, on the open channel'], ['again', 1, 'The second time, and she remembers']],
}
export const RANKS: readonly Rank[] = ['lieutenant', 'herald', 'queen']

/** Lines that belong to a place, a passer-by or whoever is telling it. */
const AROUND: Readonly<Record<Game, WorldBeat[]>> = {
  farm: [
    ...['proud', 'shy', 'cross', 'wistful'].flatMap((mood) => [...world([[`thing/${mood}/ask`, 3, 'What a lost thing says when you talk to it']], [4, 24]), ...world([['kind', 1, 'Your kind answer'], ['cheeky', 1, 'Your cheeky one'], ['practical', 1, 'Your practical one']].map(([a, n, d]) => [`thing/${mood}/${a}`, n, d] as Row), [2, 14])]),
    ...world([['street', 10, 'What the Mayor hears by day about the street you’ll walk by night'], ['hint', 4, 'What she noticed, after a loss']], [6, 30]),
  ],
  quest: [
    ...['challenge', 'relieve', 'read', 'invite', 'tend'].flatMap((action) => world([[`town/${action}/proper`, 2, 'Somebody in town, asked the proper way'], [`town/${action}/cheeky`, 2, 'Somebody in town, asked the cheeky way'], [`town/${action}/refused`, 2, 'When it doesn’t work']], [6, 60])),
    ...world([['law', 6, 'A law to choose when a castle is crowned']], [6, 40]),
    ...world([['teller/break', 3, 'The storyteller: a guard goes'], ['teller/weakness', 3, 'The storyteller: a weakness found'], ['teller/miss', 3, 'The storyteller: a miss'], ['teller/kneel', 3, 'The storyteller: one of yours sits down'], ['teller/focus', 3, 'The storyteller: everything in one blow'], ['teller/road', 3, 'The storyteller, between two fights'], ['hint', 4, 'What the storyteller lets slip, after a loss']], [4, 24]),
  ],
  cyberpunk: [
    ...world([['brief', 6, 'A mission’s brief: what we want, what’s in the way']], [12, 60]), ...world([['board', 4, 'What the board looks like when it’s done']], [8, 40]), ...world([['hint', 4, 'What the log noticed, after a loss']], [6, 30]),
  ],
}
export const worldOf = (game: Game): WorldBeat[] => [
  ...RANKS.flatMap((rank) => world(FOE_LINES[game].map(([what, n, does]) => [`foe/${rank}/${what}`, n, does] as Row), [3, 40])),
  ...AROUND[game],
]
