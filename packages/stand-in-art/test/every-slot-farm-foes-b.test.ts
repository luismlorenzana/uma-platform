import { expect, it } from 'vitest'
import { askForAll } from './every-slot.js'

it('answers every slot of farm (more foes) with a whole picture in its own frame', () => {
  const { asked, biggest } = askForAll('farm', 'more foes')
  expect(asked).toBeGreaterThan(450)
  expect(biggest).toBeLessThan(260_000)
})
