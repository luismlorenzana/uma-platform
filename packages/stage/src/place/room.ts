// Room for the marks over people and doors. A mark is a button, so it's there whole or not at all: never under something the game has
// put over its place, never on top of somebody else's.

/** How often it looks again under each mark, in milliseconds. What it has found already is minded on every picture. */
const LOOK = 90
/** How finely it looks over the whole place when the page has changed: nothing a thumb could press is smaller. */
const GRID = 34
/** A sliver under something can still be pressed. */
const SLIVER = 0.05

const meets = (a: DOMRect, b: DOMRect): boolean => {
  const over = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  return over > SLIVER * Math.max(1, (a.right - a.left) * (a.bottom - a.top))
}

export class Room {
  private readonly over = new Map<Element, DOMRect>()
  private looked = -Infinity
  private whole = true
  constructor(private readonly place: HTMLElement) {}

  /** The page has changed: looks over all of it the next time it's asked. */
  look(): void { this.whole = true }

  /** The marks that have to wait until you've moved on. The first in the list has the first claim. */
  crowded(marks: readonly { key: string; el: HTMLElement }[], now = performance.now()): Set<string> {
    const rects = marks.map(({ el }) => el.getBoundingClientRect()), out = new Set<string>(), taken: DOMRect[] = []
    if (this.whole || now - this.looked > LOOK) {
      this.looked = now
      for (const el of this.over.keys()) if (!el.isConnected) this.over.delete(el)
      const points = rects.flatMap(({ left, top, right, bottom }) => [[(left + right) / 2, (top + bottom) / 2], [left + 2, top + 2], [right - 2, top + 2], [left + 2, bottom - 2], [right - 2, bottom - 2]] as const)
      if (this.whole) { this.whole = false; const { left, top, right, bottom } = this.place.getBoundingClientRect(); for (let x = left + GRID / 2; x < right; x += GRID) for (let y = top + GRID / 2; y < bottom; y += GRID) points.push([x, y]) }
      for (const el of this.above(points)) this.over.set(el, el.getBoundingClientRect())
      for (const el of this.over.keys()) this.over.set(el, el.getBoundingClientRect())
    }
    const panels = [...this.over.values()]
    marks.forEach(({ key }, i) => { const r = rects[i]!; if (taken.some((t) => meets(r, t)) || panels.some((o) => meets(r, o))) out.add(key); else taken.push(r) })
    return out
  }

  /** What isn't the place's own at any of these points: each panel whole, and never the page they're all in. */
  private above(points: readonly (readonly [number, number])[]): Set<Element> {
    const found = new Set<Element>(), all = this.place.getBoundingClientRect(), most = 0.35 * (all.right - all.left) * (all.bottom - all.top)
    if (!document.elementFromPoint) return found
    for (const [x, y] of points) {
      let el = document.elementFromPoint(x, y)
      if (!el || this.place.contains(el) || el.contains(this.place)) continue
      for (let up = el.parentElement; up && !up.contains(this.place); up = up.parentElement) { const r = up.getBoundingClientRect(); if ((r.right - r.left) * (r.bottom - r.top) > most) break; el = up }
      found.add(el)
    }
    return found
  }
}
