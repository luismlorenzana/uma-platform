// An invented book for the format and checker tests. The real books are private (uma-story/golden/<game>/book.json).
import { readBook } from '../src/books.ts'

export const BOOK = readBook('farm', JSON.stringify({
  schemaVersion: 1, game: 'farm', name: 'Uma Farm', narrator: 'An invented narrator', player: 'the Mayor',
  seasons: ['spring', 'summer', 'autumn', 'winter'],
  cast: [{ id: 'neighbour', name: 'An invented neighbour', who: 'For the tests' }],
  places: [{ id: 'assembly', name: 'An invented hall' }],
  silent: { her: 'Testa', name: 'Ash', work: 'the workshop', home: 'assembly', allies: { ally1: 'Aya', ally2: 'Bea', ally3: 'Cleo', ally4: 'Dot' } },
  dates: ['contest', 'hands', 'walk', 'night-out', 'contest', 'dance', 'walk'],
}), 'test/fixture.ts')
