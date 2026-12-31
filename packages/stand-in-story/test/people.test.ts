// A golden book's own people: the pack carries each as a person, with where she works when the book says (uma-platform#496).
import { expect, it } from 'vitest'
import { readBook } from '../src/books.ts'
import { ownPeople } from '../src/compile.ts'

const book = (cast: unknown[]) => JSON.stringify({
  schemaVersion: 1, game: 'cyberpunk', name: 'Uma Cyberpunk', narrator: 'An invented narrator', player: 'the Captain',
  seasons: ['one', 'two', 'three', 'four'], cast, places: [],
  silent: { her: 'Testa', name: 'Ash', work: 'the workshop', home: 'ship', allies: { ally1: 'Aya', ally2: 'Bea', ally3: 'Cleo', ally4: 'Dot' } },
  dates: ['contest', 'hands', 'walk', 'night-out', 'contest', 'dance', 'walk'],
})

it('carries the book’s own people, with where each works when the book says', () => {
  const read = readBook('cyberpunk', book([
    { id: 'steward', name: 'An invented steward', who: 'Keeps the ship', work: 'mess' },
    { id: 'resident-1', name: 'An invented resident', who: 'Lives aboard', work: 'battery' },
    { id: 'pilot', name: 'An invented pilot', who: 'Says one line' },
  ]))
  expect(ownPeople(read)).toEqual([
    { id: 'person/steward', kind: 'person', source: 'stand-in', data: { name: 'An invented steward', work: 'mess' } },
    { id: 'person/resident-1', kind: 'person', source: 'stand-in', data: { name: 'An invented resident', work: 'battery' } },
    { id: 'person/pilot', kind: 'person', source: 'stand-in', data: { name: 'An invented pilot' } },
  ])
})

it('refuses a work that isn’t a spot’s id', () => {
  expect(() => readBook('cyberpunk', book([{ id: 'steward', name: 'An invented steward', who: 'Keeps the ship', work: 'The Mess' }]))).toThrow(/steward's work must be a spot's id/)
})
