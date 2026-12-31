// A Quest law names the kind of Law it does (uma-platform#467): `@does` under its title, kept on the pack's piece, checked.
import { expect, it } from 'vitest'
import { readBook } from '../src/books.ts'
import { checkRoad, type Road } from '../src/check.ts'
import { worldPieces } from '../src/fill.ts'
import { parseRoad } from '../src/parse.ts'

const book = readBook('quest', JSON.stringify({
  schemaVersion: 1, game: 'quest', name: 'Uma Quest', narrator: 'An invented narrator', player: 'the Hero',
  seasons: ['one', 'two', 'three', 'four'], cast: [], places: [],
  silent: { her: 'Testa', name: 'Ash', work: 'the forge', home: 'town', allies: { ally1: 'Aya', ally2: 'Bea', ally3: 'Cleo', ally4: 'Dot' } },
  dates: ['contest', 'hands', 'walk', 'night-out', 'contest', 'dance', 'walk'],
}))
const world = (text: string) => parseRoad(text, 'world/laws.road', new Set())
const findings = (text: string) => checkRoad({ game: 'quest', book, pieces: [], world: world(text) } as unknown as Road).findings.filter((f) => f.rule === 'does')

it('reads @does under a law’s title, before or after @place, and leaves it off a law without one', () => {
  const [tolls, lunch, plain] = world('# law/1 | No tolls\n@does tolls\nNobody pays at the gate again.\n# law/2 | Lunch\n@place here\n@does lunch\nEveryone eats at noon.\n# law/3 | Words\nA law with no kind of its own.\n')
  expect([tolls!.scene.does, lunch!.scene.does, lunch!.scene.place, 'does' in plain!.scene]).toEqual(['tolls', 'lunch', 'here', false])
  expect(tolls!.scene.steps).toEqual([{ narrate: 'Nobody pays at the gate again.' }])
})

it('keeps the kind on the pack’s piece, where the game reads it', () => {
  const road = { game: 'quest', book, pieces: [], world: world('# law/1 | No tolls\n@does tolls\nNobody pays at the gate again.\n') } as unknown as Road
  expect(worldPieces(road, { foes: [], homes: [] }).find((p) => p.id === 'law/1')?.data).toMatchObject({ does: 'tolls', steps: [{ narrate: 'Nobody pays at the gate again.' }] })
})

it('takes the six kinds on a law, and refuses any other kind, or a kind on anything but a law', () => {
  expect(findings(['tolls', 'lunch', 'market', 'schooling', 'watch', 'levy'].map((k, i) => `# law/${i + 1} | A law\n@does ${k}\nA law that does what it says.\n`).join(''))).toEqual([])
  expect(findings('# law/1 | A law\n@does taxes\nA law that does what it says.\n').map((f) => f.detail)).toEqual([expect.stringMatching(/"taxes" isn't a kind of Law/)])
  expect(findings('# road/castle/steward/1 | Back\n@does tolls\nThe steward says the gate is open.\n').map((f) => f.detail)).toEqual(['only a law names what it does'])
})
