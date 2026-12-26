// @vitest-environment jsdom
// The update notice on a landscape stage: `clearSides` keeps clear of the left and right safe areas as well as the top.
// Without it the markup is as before.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { UpdateLifecycle } from './update-lifecycle.js'
import { UpdateNotice } from './UpdateNotice.js'

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html')
const classes = (element: Element | null | undefined) => (element?.getAttribute('class') ?? '').split(' ')
describe('UpdateNotice clearSides', () => {
  const waiting = () => {
    const lifecycle = new UpdateLifecycle()
    lifecycle.workerWaiting(() => {})
    return lifecycle
  }
  const notice = (clearSides?: boolean) => parse(renderToStaticMarkup(<UpdateNotice lifecycle={waiting()} clearSides={clearSides} />))
    .querySelector('[data-kit="update-notice"]')!

  it('keeps 0.75rem clear of the left and right safe areas, as well as the top one', () => {
    const aside = notice(true)
    expect(aside.getAttribute('data-clear-sides')).toBe('true')
    expect(classes(aside)).toEqual(expect.arrayContaining([
      'fixed',
      'left-[calc(var(--inset-left,env(safe-area-inset-left))+0.75rem)]',
      'right-[calc(var(--inset-right,env(safe-area-inset-right))+0.75rem)]',
      'top-[calc(var(--inset-top,env(safe-area-inset-top))+0.75rem)]',
    ]))
    expect(classes(aside)).not.toContain('inset-x-3')
    expect(aside.textContent).toContain('Restart')
  })

  it('sits 0.75rem from the edges by default', () => {
    const aside = notice()
    expect(aside.hasAttribute('data-clear-sides')).toBe(false)
    expect(aside.getAttribute('class')).toBe('fixed inset-x-3 top-[calc(var(--inset-top,env(safe-area-inset-top))+0.75rem)] z-50 flex min-h-14 items-center gap-3 rounded-sm border border-accent/40 bg-panel px-4 py-2 text-ink shadow-3')
    expect(notice(false).outerHTML).toBe(aside.outerHTML)
  })
})
