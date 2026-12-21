import { expect, it } from 'vitest'
import { askForAll } from './every-slot.js'

it('answers every slot of quest (more foes) with a whole picture in its own frame', () => {
  const { asked, biggest } = askForAll('quest', 'more foes')
  expect(asked).toBeGreaterThan(450)
  expect(biggest).toBeLessThan(260_000)
})
