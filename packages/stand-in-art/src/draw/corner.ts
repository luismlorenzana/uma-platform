// The mark that says "stand-in": one small tag, the same in all three games, in a picture's top left corner.
import { group, line, path, rect } from './svg.js'

/** The tag on a picture `width` wide. Icons are too small for words, so they get a folded corner instead. */
export function corner(width: number): string {
  if (width <= 96) return path('M0 0H22L0 22Z', '#1b1626', { opacity: 0.55 }) + line('M20 3L3 20', '#ffffff', 1.6, { 'stroke-dasharray': '3 2.6', opacity: 0.9 })
  const k = Math.max(0.62, Math.min(1.35, width / 760))
  return group(rect(14, 14, 104, 28, '#1b1626', { rx: 14, opacity: 0.55 }) + rect(17, 17, 98, 22, 'none', { rx: 11, stroke: '#ffffff', 'stroke-width': 1.4, 'stroke-dasharray': '4 3.4', opacity: 0.7 })
    + `<text x="66" y="33.4" text-anchor="middle" font-family="ui-rounded,system-ui,-apple-system,sans-serif" font-size="14.5" font-weight="600" letter-spacing=".4" fill="#fff">stand-in</text>`, { transform: `scale(${Math.round(k * 100) / 100})` })
}
