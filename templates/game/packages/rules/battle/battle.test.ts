import { createRules, story } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { rpg } from './index.js'

it('keeps its own slice of the save, and replays to the same one', () => {
  const rules = createRules('__GAME__', [story, rpg]), ref = { release: 's1', sha256: 'a'.repeat(64) }
  let save = rules.begin({ owner: 'me', player: { name: 'Rook', pronouns: 'they' }, packs: { standIn: ref }, id: 'save-0001', seed: 7, at: 1 })
  for (const won of [true, false, true]) save = rules.send(save, { type: 'rpg/fought', won } as never, 2)
  expect(save.state.rpg).toEqual({ fought: 3, won: 2 })
  expect(rules.replay(save)).toEqual(save.state)
})
