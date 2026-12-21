// What's particular to each book: who and where its stand-ins may name, and what a token says when her data is silent.
import type { Game, Guide } from './contracts.ts'

export interface Book extends Guide {
  game: Game
  name: string
  narrator: string
  player: string
  seasons: [string, string, string, string]
}

const allies = [1, 2, 3, 4].map((n) => ({ id: `ally${n}`, name: `{ally${n}}`, who: 'One of the four she gathers with, from the Ranker’s party list' }))
const her = { id: 'her', name: '{her}', who: 'The Heroine' }
const shared = {
  name: { means: 'The player’s name', fallback: 'Robin' },
  they: { means: 'The player’s pronoun, with a verb that never changes: “{they} said”, “{they} can”', fallback: 'they' },
  them: { means: 'The player’s pronoun', fallback: 'them' },
  their: { means: 'The player’s pronoun', fallback: 'their' },
  her: { means: 'The Heroine’s name', fallback: 'the Heroine' },
}
const ally = (names: string[]) => Object.fromEntries(names.map((name, i) => [`ally${i + 1}`, { means: `One of her four: the party’s seats in order, without her`, fallback: name }]))

export const BOOKS: Record<Game, Book> = {
  farm: {
    game: 'farm', name: 'Uma Farm', narrator: 'A fond, nosy neighbour', player: 'the Mayor',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    cast: [
      her,
      { id: 'ockley', name: 'Mrs. Ockley', who: 'Lives in the window over Lamp Nine. An elf, so she remembers everything' },
      { id: 'tibbett', name: 'Miss Tibbett', who: 'The council’s forms. A dryad: the office plants lean towards her' },
      { id: 'crake', name: 'Councillor Crake', who: 'Dark elf, moth collector, friend of the dark' },
      { id: 'bristow', name: 'Juno Bristow', who: 'Drives the last tram. An orc, with a voice that carries' },
      { id: 'teacher', name: 'The teacher', who: 'Teaches dancing. A siren, all in black, with a stick' },
      { id: 'steward', name: 'The woman with the rosette', who: 'Runs the Fernbrook garden show, just' },
      { id: 'chandler', name: 'The woman on the chair', who: 'Lives by Lamp Twenty-Two' },
      ...allies,
    ],
    places: [
      { id: 'lantern-house', name: 'The Lantern House' },
      { id: 'assembly', name: 'Willowmere Assembly' },
      { id: 'last-tram', name: 'The last tram' },
      { id: 'larkcliff-beach', name: 'Larkcliff beach' },
      { id: 'dance-hall', name: 'The dance hall' },
      { id: 'fernbrook', name: 'Fernbrook' },
      { id: 'her-door', name: 'Her door' },
      { id: 'her-room', name: 'Her room' },
    ],
    tokens: {
      ...shared,
      place: { means: 'Her quarter: reads after “in”', fallback: 'Willowmere' },
      season: { means: 'The season’s name: reads after “in”', fallback: 'spring' },
      work: { means: 'Where she works, as one or two words that read after “the”: clinic, archive, print works', fallback: 'workshop' },
      ...ally(['Maren', 'Isolde', 'Tamsin', 'Bryony']),
    },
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
      ...allies,
    ],
    places: [
      { id: 'the-goose', name: 'The Sulking Goose' },
      { id: 'the-road', name: 'The road' },
      { id: 'mirrorgate', name: 'Mirrorgate' },
      { id: 'inn-room', name: 'The good room' },
      { id: 'bath-house', name: 'The bath-house' },
      { id: 'riverbank', name: 'The riverbank' },
      { id: 'castle-ball', name: 'A castle, uninvited' },
      { id: 'her-town', name: 'Her town' },
    ],
    tokens: {
      ...shared,
      place: { means: 'Her village or town: reads after “in”', fallback: 'Muddlebrook' },
      season: { means: 'The season’s name: reads after “in”', fallback: 'Greenwake' },
      work: { means: 'Where she works at home, as one or two words that read after “the”: mill, forge, toll gate', fallback: 'mill' },
      ...ally(['Maren', 'Isolde', 'Tamsin', 'Bryony']),
    },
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
      { id: 'home-port', name: 'Her home port' },
      { id: 'berth', name: 'Berth Six' },
      { id: 'ring', name: 'The ring corridor' },
      { id: 'mess', name: 'The mess' },
      { id: 'bridge', name: 'The bridge' },
      { id: 'dock', name: 'The boat dock' },
      { id: 'observation', name: 'The observation deck' },
      { id: 'port-market', name: 'A night market, in port' },
      { id: 'her-cabin', name: 'Her cabin' },
      { id: 'lark', name: 'Lark' },
    ],
    tokens: {
      ...shared,
      place: { means: 'Her home port: reads after “in”', fallback: 'Lowgate' },
      season: { means: 'The season’s name: reads after “in”', fallback: 'Keel' },
      work: { means: 'Her station aboard, as one or two words that read after “the”: med bay, signals desk', fallback: 'pump room' },
      ...ally(['Maren', 'Isolde', 'Tamsin', 'Bryony']),
    },
  },
}
