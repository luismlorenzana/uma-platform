import { buildPack, memoryFiles, openLayer, openLibrary, type Piece } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { heldIn } from './life.js'

it('uses per-pack eligibility and checks the character’s authored scenes', async () => {
  const scene = { title: 'A meeting', place: 'here', cast: [], steps: [{ narrate: 'You meet at the market.' }] }
  const pieces: Piece[] = [
    { id: 'hold/stand-in', kind: 'hold', source: 'stand-in', data: { heroines: ['alex', 'drew'], serves: [], why: 'Test portrayal policy.' } },
    { id: 'heroine/alex/met', kind: 'scene', source: 'stand-in', data: scene },
    { id: 'heroine/drew/met', kind: 'scene', source: 'stand-in', data: scene },
    { id: 'heroine/drew/courtship', kind: 'scene', source: 'stand-in', data: scene },
  ]
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'eligibility-test', pieces })
  const library = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
  const held = await heldIn(library, ['alex', 'drew', 'casey'])
  expect(held).toEqual(new Map([['alex', true], ['drew', false]]))
  expect(await library.find('heroine/drew/courtship', 'scene')).toBeUndefined()
})
