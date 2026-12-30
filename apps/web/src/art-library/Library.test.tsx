import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { ART_UNIVERSES, artObjectKey, artId, DATE_LOOKS } from '@uma-platform/art-library'
import { ObjectBrowser } from './Library'

vi.mock('../api/client', () => ({ request: vi.fn(), authHeaders: vi.fn() }))
const world = ART_UNIVERSES[0]!
const address = { game: world.id, section: 'date', subject: 'demo-1', slot: DATE_LOOKS[3], form: 'base' } as const
function row(form: 'base' | 'splash', available = true) {
  const a = { ...address, form }
  return { address: a, id: artId(a), objectKey: artObjectKey(a, '1'.repeat(64), 'png'),
    sha256: '1'.repeat(64), url: '/demo.png', bytes: 4, width: 4, height: 3, available }
}
function render(search: string, images: ReturnType<typeof row>[]) {
  return renderToStaticMarkup(<MemoryRouter initialEntries={['/' + search]}>
    <ObjectBrowser world={world} initial={{ images, extra: [], invalid: 0 }} />
  </MemoryRouter>)
}
it('keeps the approved pair together on a deep link and labels storage gaps', () => {
  const pair = [row('splash'), row('base')]
  const page = render('?section=date&q=_splash', pair)
  expect(page).toContain(pair[0]!.objectKey)
  expect(page).toContain(pair[1]!.objectKey)
  expect(page.indexOf(pair[1]!.objectKey)).toBeLessThan(page.indexOf(pair[0]!.objectKey))
  expect(render('?missing=1', pair)).not.toContain(pair[0]!.objectKey)
  expect(render('?missing=1', [row('base'), row('splash', false)])).toContain('Missing from storage')
  expect(render('?section=sprite', pair)).not.toContain(pair[0]!.objectKey)
})
