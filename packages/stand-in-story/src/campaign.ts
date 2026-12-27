// The golden campaign's sheet: one default chapter for each kind of chapter in a game's story, so the game plays from its first
// day to its true ending before a party has a word of its own. The structure is the canon's (uma-canon, `games/<game>/index.md`,
// "The story"). This repo is public, so a chapter has a plain structural name here, and never the story's.
import type { ChapterPart, Game } from './contracts.ts'

/** Who a chapter belongs to. One golden chapter is filled in once for each of them. */
export type Per = 'game' | 'home' | 'pair' | 'party' | 'heroine'
/** From the widest to the narrowest: a home holds pairs, a pair holds parties, a party holds Heroines. */
export const PER: readonly Per[] = ['game', 'home', 'pair', 'party', 'heroine']
/** Where its pieces sit in a pack: `party/12/strike`. */
export const SCOPE: Readonly<Record<Exclude<Per, 'heroine'>, string>> = { game: 'story', home: 'home', pair: 'pair', party: 'party' }

export type Rank = 'lieutenant' | 'herald' | 'queen'
export interface SceneBeat { id: ChapterPart; does: string; words: [number, number]; choice?: true; battle?: string }
export interface ChapterBeat {
  id: string
  per: Per
  /** 0 is before the first act. */
  act: 0 | 1 | 2 | 3 | 4 | 5
  does: string
  scenes: readonly SceneBeat[]
  /** What has to be done first: chapters by their id, or a piece of a Heroine's own road. Whatever is inside this one's scope, all of it. */
  after: readonly string[]
  foes?: readonly Rank[]
}

/** The canon's shape for a chapter with a fight in it. */
const FIGHT: readonly SceneBeat[] = [
  { id: 'hook', does: 'What’s wrong, and why it’s theirs to fix', words: [120, 340] },
  { id: 'road', does: 'On the way: an ordinary fight, and somebody says something', words: [60, 220], battle: 'road' },
  { id: 'choice', does: 'The player decides something that comes back later', words: [60, 240], choice: true },
  { id: 'fight', does: 'The one that matters', words: [80, 300], battle: 'objective' },
  { id: 'camp', does: 'Afterwards, together, with something small mended', words: [80, 260] },
  { id: 'end', does: 'How it’s left. It turns once, and it’s over', words: [60, 240] },
]
const QUIET: readonly SceneBeat[] = [{ id: 'scene', does: 'All of it, in one sitting, with something to answer', words: [180, 520], choice: true }]
const LAST: readonly SceneBeat[] = [{ id: 'scene', does: 'All of it, in one sitting', words: [240, 700] }]

const fight = (id: string, per: Per, act: ChapterBeat['act'], does: string, after: readonly string[], foes?: readonly Rank[]): ChapterBeat => ({ id, per, act, does, scenes: FIGHT, after, ...(foes && { foes }) })
const quiet = (id: string, per: Per, act: ChapterBeat['act'], does: string, after: readonly string[], scenes = QUIET): ChapterBeat => ({ id, per, act, does, scenes, after })

/** The same in all three games: how it opens, and how it closes. */
const opens = [
  quiet('first-day', 'game', 0, 'The player arrives, and is chosen', []),
  quiet('chat', 'party', 0, 'The five sit down together: why each is in, who steps up, and what they’re after', ['heroine:gathering']),
]
const closes = (last: string): ChapterBeat[] => [
  quiet('ending', 'game', 5, 'The game’s ending: everybody who mattered, and then only a few', [last], LAST),
  quiet('true-ending', 'game', 5, 'After the ending, once everything is lit', ['ending'], LAST),
]

/**
 * What a game plays when one of its two sides of the record the three share lights (the canon's `pages/soul.md`, "The six sides"):
 * `record/heart` from its bonds and `record/deed` from its battles. No Heroine's there, and nobody names the record.
 */
export const RECORD: readonly { id: 'heart' | 'deed'; does: string; words: [number, number] }[] = [
  { id: 'heart', does: 'This game’s bonds have lit their side', words: [40, 220] },
  { id: 'deed', does: 'This game’s battles have lit theirs', words: [40, 220] },
]

export const CHAPTERS: Readonly<Record<Game, readonly ChapterBeat[]>> = {
  farm: [
    ...opens,
    fight('strike', 'party', 1, 'Their first job together, at home, and it nearly fails', ['chat']),
    fight('lost', 'party', 1, 'Somebody one of them lost is brought home', ['strike']),
    fight('lieutenant', 'party', 1, 'Their first foe with a name, driven off', ['lost'], ['lieutenant']),
    quiet('arrive', 'home', 2, 'A new place, its people, and what’s wrong with it', ['party:lieutenant']),
    fight('street-1', 'home', 2, 'One side of the place, taken back', ['arrive']),
    fight('street-2', 'home', 2, 'The other side', ['street-1']),
    fight('op', 'home', 2, 'Five Leaders free the place together', ['street-2'], ['herald']),
    quiet('base', 'home', 2, 'It’s theirs to look after now', ['op']),
    quiet('evening', 'party', 2, 'A night off with the player: food, a game, a memory', ['home:base']),
    quiet('reveal', 'game', 2, 'Who is behind it all, and the truth of how it began', ['home:base'], LAST),
    fight('crossing', 'pair', 3, 'Two parties who don’t get on, and have to', ['game:reveal', 'party:evening'], ['lieutenant']),
    fight('free', 'pair', 3, 'The stronghold, and everybody in it freed', ['crossing'], ['lieutenant', 'herald']),
    quiet('homecoming', 'pair', 3, 'Ten of them come home, with guests', ['free']),
    fight('node', 'home', 4, 'The two who rule the dark in this place', ['pair:homecoming'], ['queen']),
    fight('finale', 'game', 4, 'The last fight, with everybody', ['home:node'], ['queen']),
    ...closes('finale'),
  ],
  quest: [
    ...opens,
    fight('road', 'party', 1, 'The road to where they’re going, and what’s on it', ['chat']),
    fight('lieutenant', 'party', 1, 'Their first foe with a name, met on that road', ['road'], ['lieutenant']),
    quiet('training', 'party', 2, 'They learn something, badly and then well', ['lieutenant']),
    fight('board-1', 'party', 2, 'A job off the board', ['training']),
    fight('board-2', 'party', 2, 'Another, and it isn’t what it said', ['board-1']),
    fight('graduation', 'home', 2, 'The day they finish, and who comes to stop it', ['party:board-2'], ['herald']),
    fight('herald', 'pair', 3, 'Two parties, and the foe who knows both their roads', ['home:graduation'], ['herald', 'lieutenant']),
    fight('crowning', 'party', 3, 'The five swear, with the player as their witness', ['pair:herald']),
    fight('node', 'home', 4, 'The two who rule the dark in this place', ['party:crowning'], ['queen']),
    quiet('breach', 'game', 4, 'It all comes through at once, and so does help', ['home:node'], LAST),
    fight('finale', 'game', 4, 'The last fight, with everybody', ['breach'], ['queen']),
    ...closes('finale'),
  ],
  cyberpunk: [
    ...opens,
    fight('strike', 'party', 1, 'Their first fight together, at home', ['chat']),
    fight('freed', 'party', 1, 'Somebody close to one of them is freed', ['strike']),
    fight('lieutenant', 'party', 1, 'Their first foe with a name, met and driven off', ['freed'], ['lieutenant']),
    quiet('boarding', 'pair', 1, 'Two parties meet the ship, and the player, face to face', ['party:lieutenant']),
    quiet('aboard', 'party', 2, 'A day in the life of the ship', ['pair:boarding']),
    fight('capital', 'home', 2, 'Five Leaders free the place together', ['party:aboard'], ['herald']),
    quiet('reveal', 'game', 2, 'Who is behind it all gets a name', ['home:capital'], LAST),
    fight('crossing', 'pair', 3, 'Ten of them go where nobody comes back from', ['game:reveal'], ['lieutenant']),
    fight('expedition', 'pair', 3, 'What was waiting there, and everybody freed', ['crossing'], ['lieutenant', 'herald']),
    quiet('homecoming', 'pair', 3, 'Back aboard, with guests', ['expedition']),
    fight('node', 'home', 4, 'The one who rules the dark in this place', ['pair:homecoming'], ['queen']),
    fight('finale-1', 'game', 4, 'The five who rule it all', ['home:node'], ['queen']),
    fight('finale-2', 'game', 4, 'The last fight, where the rest are sleeping', ['finale-1'], ['queen']),
    ...closes('finale-2'),
  ],
}

/**
 * Short talks that open as the story goes. They're free: they never cost a visit or a day. `five` is the whole party, and the
 * rest are two of them. The Farm's lamps have some of their own, since that's where a night's five sit down.
 */
export const CHATS: Readonly<Record<Game, Partial<Record<'five' | 'two' | 'lamp', number>>>> = {
  farm: { five: 4, two: 5, lamp: 5 }, quest: { five: 4, two: 5 }, cyberpunk: { five: 4, two: 5 },
}

export const chapterOf = (game: Game, id: string): ChapterBeat | undefined => CHAPTERS[game].find((c) => c.id === id)
