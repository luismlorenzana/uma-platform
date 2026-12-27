import { ANYONE, buildPack, memoryFiles, openLayer, openLibrary, type Piece } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { entryOf, unwrittenIn } from './life.js'

const scene = (id: string): Piece => ({ id, kind: 'scene', source: 'stand-in', data: { title: 'A meeting', place: 'here', cast: [], steps: [{ narrate: 'You meet at the market.' }] } })
const open = async (pieces: Piece[]) => {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'unwritten-test', pieces }), library = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
  await library.meet()
  return library
}
it('knows who has no meeting in the pack before anybody goes to her', async () => {
  const library = await open([scene('heroine/alex/met'), scene('heroine/alex/courtship'), scene('heroine/drew/opening-1')])
  expect(await unwrittenIn(library, ['alex', 'drew'])).toEqual(new Set(['drew']))
  // Her own page finds the same when it's opened.
  expect([(await entryOf(library, 'alex')).unwritten, (await entryOf(library, 'drew')).unwritten]).toEqual([false, true])
})
it('finds nobody unwritten where a road is lent to everybody, and each of them has all of it', async () => {
  const person = (id: string): Piece => ({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { name: id, party: 1 } })
  const steps = ['met', 'friend-1', 'trusted', 'courtship', 'true-love', 'ending'], library = await open([person('alex'), person('drew'), ...steps.map((step) => scene(`heroine/${ANYONE}/${step}`))])
  expect(library.heroines()).toEqual(['alex', 'drew'])
  expect(await unwrittenIn(library, library.heroines())).toEqual(new Set())
  for (const her of library.heroines()) expect(await entryOf(library, her)).toMatchObject({ unwritten: false, upTo: 'true-love' })
})
