// What's particular to each book: who and where its stand-ins may name, and what a token says when her data is silent.
import type { DateKind, Game } from './contracts.ts'
import { ALLIES, type Ally } from './tokens.ts'

export interface Book {
  game: Game
  name: string
  narrator: string
  player: string
  seasons: [string, string, string, string]
  /** Everyone who speaks. `her` and `ally1`–`ally4` are Heroines; the rest are this pack's own people. */
  cast: { id: string; name: string; who: string }[]
  places: { id: string; name: string }[]
  /** Read when her data has nothing. Her work comes with its article: "the clinic". */
  silent: { her: string; name: string; work: string; home: string; allies: Record<Ally, string> }
  /** A line that's meant to come back. It may be said up to ten times, voice.md's own ceiling. */
  refrains?: string[]
  /** The kind of each of the seven dates, for the calendar (Life's seven kinds). */
  dates: DateKind[]
}

const ALLY_NAMES: Record<Ally, string> = { ally1: 'Maren', ally2: 'Isolde', ally3: 'Tamsin', ally4: 'Bryony' }
const her = { id: 'her', name: '{her}', who: 'The Heroine' }
const allies = ALLIES.map((id) => ({ id, name: `{${id}}`, who: 'One of the four she gathers with, from the Ranker’s party list' }))

export const BOOKS: Record<Game, Book> = {
  farm: {
    game: 'farm', name: 'Uma Farm', narrator: 'A fond, nosy neighbour', player: 'the Mayor',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    cast: [
      her,
      { id: 'ockley', name: 'Mrs. Ockley', who: 'Lives in the window over Lamp Nine. An elf, so she remembers everything' },
      { id: 'tibbett', name: 'Miss Tibbett', who: 'The council’s forms. A dryad: the office plants lean towards her' },
      { id: 'crake', name: 'Councillor Crake', who: 'Dark elf, moth breeder, friend of the dark' },
      { id: 'bristow', name: 'Juno Bristow', who: 'Drives the last tram. An orc, with a voice that carries' },
      { id: 'teacher', name: 'The teacher', who: 'Teaches dancing. A siren, all in black, with a stick' },
      { id: 'steward', name: 'The woman with the rosette', who: 'Runs the Fernbrook garden show, just' },
      { id: 'chandler', name: 'The woman on the chair', who: 'Lives by Lamp Twenty-Two' },
      ...allies,
    ],
    places: [
      { id: 'willowmere', name: 'Willowmere' }, { id: 'rookhaven', name: 'Rookhaven' }, { id: 'heronsford', name: 'Heronsford' },
      { id: 'emberwick', name: 'Emberwick' }, { id: 'larkcliff', name: 'Larkcliff' },
      { id: 'lantern-house', name: 'The Lantern House' },
      { id: 'assembly', name: 'Willowmere Assembly' },
      { id: 'last-tram', name: 'The last tram' },
      { id: 'larkcliff-beach', name: 'Larkcliff beach' },
      { id: 'dance-hall', name: 'The dance hall' },
      { id: 'fernbrook', name: 'Fernbrook' },
    ],
    silent: { her: 'Marigold', name: 'Ash', work: 'the workshop', home: 'willowmere', allies: ALLY_NAMES },
    dates: ['contest', 'hands', 'walk', 'night-out', 'contest', 'dance', 'walk'],
  },
  quest: {
    game: 'quest', name: 'Uma Quest', narrator: 'A shameless tavern storyteller', player: 'the Crownbearer',
    seasons: ['Greenwake', 'Highsun', 'Goldfall', 'Deepfrost'],
    cast: [
      her,
      { id: 'thrupp', name: 'Bailiff Thrupp', who: 'A tall, tired bunnywoman who follows her across the realm with the Bill' },
      { id: 'gall', name: 'Captain Gall', who: 'Raider captain. Which people she’s from depends on who’s telling it' },
      { id: 'landlady', name: 'The landlady', who: 'A different one at every inn, and they all know each other' },
      { id: 'reeve', name: 'The reeve', who: 'Runs {place}, loudly' },
      { id: 'harpy', name: 'Bronwyn', who: 'A harpy who sells armour, or most of it' },
      { id: 'player-queen', name: 'The leading lady', who: 'Plays {her} on stage, and has never met her' },
      { id: 'hill', name: 'The hill', who: 'Not a hill' },
      { id: 'librarian', name: 'The librarian', who: 'Keeps the Mirrorgate Library, and a gap on a shelf' },
      { id: 'ghost', name: 'The ghost', who: 'Works nights at the most haunted house in the realm' },
      ...allies,
    ],
    places: [
      { id: 'muddlebrook', name: 'Muddlebrook' },
      { id: 'the-goose', name: 'The Sulking Goose' },
      { id: 'the-road', name: 'The road' },
      { id: 'mirrorgate', name: 'Mirrorgate' },
      { id: 'bath-house', name: 'The bath-house' },
      { id: 'riverbank', name: 'The riverbank' },
      { id: 'castle-ball', name: 'A castle, uninvited' },
    ],
    silent: { her: 'Marigold', name: 'Ash', work: 'the mill', home: 'muddlebrook', allies: ALLY_NAMES },
    dates: ['table', 'hands', 'walk', 'night-out', 'quiet', 'dance', 'walk'],
  },
  cyberpunk: {
    game: 'cyberpunk', name: 'Uma Cyberpunk', narrator: 'A camera and an open channel', player: 'the Captain',
    seasons: ['Keel', 'Signal', 'Longlight', 'Farwake'],
    cast: [
      her,
      { id: 'dace', name: 'Dace', who: 'A courier in her home port' },
      { id: 'noor', name: 'Noor', who: 'Runs the counter under her stairs' },
      { id: 'desk', name: 'The desk', who: 'The occupation, through a speaker' },
      { id: 'log', name: 'The log', who: 'The ship’s recorder. It asks what the form asks' },
      { id: 'cook', name: 'Cook', who: 'Cook' },
      { id: 'constable', name: 'The constable', who: 'Port police, with a book' },
      { id: 'noodles', name: 'The noodle woman', who: 'Keeps a stall under the bridge, and has opinions about music' },
      { id: 'docker', name: 'A docker', who: 'Just off shift' },
      ...allies,
    ],
    places: [
      { id: 'lowgate', name: 'Lowgate' },
      { id: 'channel', name: 'The night channel' },
      { id: 'ring', name: 'The ring corridor' },
      { id: 'mess', name: 'The mess' },
      { id: 'bridge', name: 'The bridge' },
      { id: 'dock', name: 'The boat dock' },
      { id: 'observation', name: 'The observation deck' },
      { id: 'port-market', name: 'A night market, in port' },
      { id: 'her-cabin', name: 'Her cabin' },
      { id: 'lark', name: 'Lark' },
    ],
    silent: { her: 'Marigold', name: 'Ash', work: 'the pump room', home: 'lowgate', allies: ALLY_NAMES },
    refrains: ['thank you for walking', 'this is the late', 'is the late programme', "if there's anyone there"],
    dates: ['table', 'hands', 'quiet', 'night-out', 'quiet', 'dance', 'walk'],
  },
}
