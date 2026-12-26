// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { Room } from './room.js'

const boxes = new Map<Element, DOMRect>(), rect = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height, width, height }) as DOMRect
const put = (el: Element, ...at: [number, number, number, number]) => { boxes.set(el, rect(...at)); el.getBoundingClientRect = () => boxes.get(el)!; return el as HTMLElement }
let place: HTMLElement, marks: { key: string; el: HTMLElement }[]
beforeEach(() => {
  document.body.innerHTML = '<main><div id="place"><canvas></canvas><button id="a"></button><button id="b"></button></div><header><b>The date</b></header></main>'
  const $ = (q: string) => document.querySelector(q)!
  put($('main'), 0, 0, 800, 400); place = put($('#place'), 0, 0, 800, 400); put($('header'), 50, 10, 300, 40); put($('header b'), 60, 14, 80, 20)
  marks = [{ key: 'a', el: put($('#a'), 500, 200, 44, 44) }, { key: 'b', el: put($('#b'), 600, 200, 44, 44) }]
  // Whatever's last in the page is on top, as it is on a screen. A hidden mark is found through.
  Object.assign(document, { elementFromPoint: (x: number, y: number) => [...document.querySelectorAll('*')].reverse().find((el) => { const r = boxes.get(el); return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom }) ?? null })
})
afterEach(() => { boxes.clear(); Reflect.deleteProperty(document, 'elementFromPoint') })

it('has room for everybody when nothing’s in the way', () => { expect([...new Room(place).crowded(marks, 0)]).toEqual([]) })

it('hides a mark under any part of a panel, at once when it’s one it knows, and shows it again once the panel’s gone', () => {
  const room = new Room(place), header = document.querySelector('header')!
  put(marks[0]!.el, 330, 40, 44, 44)
  expect([...room.crowded(marks, 0)]).toEqual(['a'])
  // The other slides under it between two looks. The panel's known by its whole self, and from the moment it's there.
  put(marks[0]!.el, 500, 200, 44, 44); put(marks[1]!.el, 200, 12, 44, 44)
  expect([...room.crowded(marks, 10)]).toEqual(['b'])
  header.remove(); room.look()
  expect([...room.crowded(marks, 20)]).toEqual([])
})

it('knows a panel before anything has been near it', () => {
  const room = new Room(place)
  expect([...room.crowded(marks, 0)]).toEqual([])
  put(marks[1]!.el, 200, 12, 44, 44)
  expect([...room.crowded(marks, 10)]).toEqual(['b'])
})

it('gives the place to the first of two that are on top of each other', () => {
  put(marks[1]!.el, 520, 205, 44, 44)
  expect([...new Room(place).crowded(marks, 0)]).toEqual(['b'])
  expect([...new Room(place).crowded([...marks].reverse(), 0)]).toEqual(['a'])
})

it('isn’t fooled by something as big as the page', () => {
  const sheet = document.querySelector('main')!.appendChild(document.createElement('section')), note = sheet.appendChild(document.createElement('p'))
  put(sheet, 0, 0, 800, 400); put(note, 490, 190, 60, 60)
  sheet.getBoundingClientRect = () => rect(0, 0, 800, 400); boxes.delete(sheet)
  expect([...new Room(place).crowded(marks, 0)]).toEqual(['a'])
})
