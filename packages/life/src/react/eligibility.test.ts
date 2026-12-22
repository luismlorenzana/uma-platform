import { buildPack, memoryFiles, openLayer, openLibrary, type Piece } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { restrictedCast } from './life.js'

it('uses per-pack eligibility and checks the character’s authored scenes', async () => {
  const scene = { title: 'A meeting', place: 'here', cast: [], steps: [{ narrate: 'You meet at the market.' }] }
  const pieces: Piece[] = [
    { id: 'eligibility/stand-in', kind: 'eligibility', source: 'stand-in', data: { approved: ['casey'], shared: [] } },
    { id: 'heroine/alex/met', kind: 'scene', source: 'stand-in', data: scene },
    { id: 'heroine/drew/met', kind: 'scene', source: 'stand-in', data: scene },
    { id: 'heroine/drew/courtship', kind: 'scene', source: 'stand-in', data: scene },
  ]
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'eligibility-test', pieces })
  const library = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
  await library.meet()
  const restricted = await restrictedCast(library, ['alex', 'drew', 'casey'])
  expect(restricted).toEqual(new Map([['alex', true], ['drew', false]]))
  expect(await library.find('heroine/drew/courtship', 'scene')).toBeUndefined()
})
