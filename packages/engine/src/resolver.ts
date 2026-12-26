import { ART_FRAMES, artKey, BASE_LOOK, isKeyArt, type Art, type ArtIndex, type ArtKind, type ArtLayer, type ArtResolver, type ArtSlot } from './art.js'

const PEOPLE: readonly ArtKind[] = ['portrait', 'expression', 'sprite', 'battle']

/** The slots that could answer, nearest first. Her look matters more than her mood. */
export function nearest(slot: ArtSlot): ArtSlot[] {
  const { kind, subject, look, mood } = slot
  const at = (l?: string, m?: ArtSlot['mood']): ArtSlot => ({ kind, subject, ...(l && { look: l }), ...(m && { mood: m }) })
  const tries = PEOPLE.includes(kind)
    ? [at(look, mood), at(look, 'neutral'), at(look), at(BASE_LOOK, mood), at(BASE_LOOK, 'neutral'), at(BASE_LOOK), at(undefined, mood), at(undefined, 'neutral'), at()]
    : [at(look, mood), at(look), at('day'), at()]
  const seen = new Set<string>()
  return tries.filter((t) => { const key = artKey(t); return !seen.has(key) && !!seen.add(key) })
}

/** What a friend may be drawn wearing, and the moments she may be drawn in. Nothing else is ever asked for. */
const FRIEND_LOOKS = new Set(['spring', 'summer', 'fall', 'winter', 'workwear', 'combat', 'awakened', 'pilot'])
const FRIEND_MOMENTS = /^(?:met|gathering|opening-\d+|friend-\d+|trusted|strike|lost|festival|birthday|season-\d+)$/
/** A battler's or a walker's `look` can also be a pose, alone or after an outfit: `combat/hit`. */
const POSES = new Set(['idle', 'ready', 'act', 'attack', 'strike', 'cast', 'guard', 'hit', 'hurt', 'broken', 'break', 'rig-break', 'dazzled', 'kneel',
  'guttered', 'down', 'win', 'victory', 'limit', 'bloom', 'weary', 'walk', 'run', 'hop', 'rise', 'leave', 'windup'])
const COURTING = new Set(['tender', 'loving', 'flustered', 'shy'])
/**
 * The slot asked for in place of this one when she's a friend and never more. It goes by what's allowed, so a look or a
 * moment nobody thought of is refused, not drawn.
 */
export function friendSlot({ look, mood, ...slot }: ArtSlot): ArtSlot {
  const worn = slot.kind === 'splash' ? (look && FRIEND_MOMENTS.test(look) ? look : 'gathering')
    : slot.kind === 'battle' || slot.kind === 'sprite' ? (look?.split('/').every((part) => FRIEND_LOOKS.has(part) || POSES.has(part)) ? look : undefined)
      : look && (FRIEND_LOOKS.has(look) ? look : BASE_LOOK)
  return { ...slot, ...(worn && { look: worn }), ...(mood && { mood: COURTING.has(mood) ? 'happy' : mood }) }
}
const HER_PICTURES: readonly ArtKind[] = ['portrait', 'expression', 'splash', 'sprite', 'battle']

/** A layer from a published index. `url` turns a file's path into something the game can open. */
export function indexLayer(index: ArtIndex, url: (path: string) => string, signed = true): ArtLayer {
  return {
    source: index.source,
    find: (key) => {
      const file = Object.hasOwn(index.files, key) ? index.files[key] : undefined
      return file && { url: url(file.path), width: file.width, height: file.height, ...(file.focus && { focus: file.focus }), ...(file.sheet && { sheet: file.sheet }), ...(file.cutout && { cutout: true }),
        ...(file.small && { small: { url: url(file.small.path), width: file.small.width, height: file.small.height } }), signed }
    },
  }
}

const hue = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

/** The last resort: a quiet drawn card in the slot's own shape. Shown only when no layer has anything. */
export function placeholder(slot: ArtSlot): Art {
  const { width: w, height: h } = ART_FRAMES[slot.kind] ?? ART_FRAMES.icon
  const c = hue(slot.subject)
  const person = slot.kind === 'portrait' || slot.kind === 'expression' || slot.kind === 'battle' || slot.kind === 'foe'
  const r = Math.min(w, h), x = w / 2, y = h * 0.3
  const figure = person
    // Head, hair and shoulders in one quiet shape, lit from one side.
    ? `<path d='M${x - r * 0.5} ${h}C${x - r * 0.48} ${h * 0.66} ${x - r * 0.3} ${h * 0.56} ${x - r * 0.1} ${h * 0.53}V${y}h${r * 0.2}V${h * 0.53}C${x + r * 0.3} ${h * 0.56} ${x + r * 0.48} ${h * 0.66} ${x + r * 0.5} ${h}z'/>`
      + `<path d='M${x} ${y - r * 0.2}c${r * 0.13} 0 ${r * 0.18} ${r * 0.1} ${r * 0.175} ${r * 0.22}c0 ${r * 0.14} ${r * 0.05} ${r * 0.2} ${r * 0.035} ${r * 0.33}c${-r * 0.06} ${r * 0.02} ${-r * 0.1} 0 ${-r * 0.12} ${-r * 0.06}h${-r * 0.18}c${-r * 0.02} ${r * 0.06} ${-r * 0.06} ${r * 0.08} ${-r * 0.12} ${r * 0.06}c${-r * 0.015} ${-r * 0.13} ${r * 0.035} ${-r * 0.19} ${r * 0.035} ${-r * 0.33}c0 ${-r * 0.12} ${r * 0.045} ${-r * 0.22} ${r * 0.175} ${-r * 0.22}z'/>`
      + [-1, 1].map((side) => `<path d='M${x + side * r * 0.04} ${y - r * 0.17}l${side * r * 0.045} ${-r * 0.17}q${side * r * 0.075} ${r * 0.08} ${side * r * 0.055} ${r * 0.22}z'/>`).join('')
    : slot.kind === 'place' || slot.kind === 'splash' || slot.kind === 'map'
      ? `<path d='M0 ${h * 0.72}L${w * 0.26} ${h * 0.46}L${w * 0.44} ${h * 0.63}L${w * 0.7} ${h * 0.38}L${w} ${h * 0.68}V${h}H0z'/>`
      : `<rect x='${w * 0.28}' y='${h * 0.28}' width='${w * 0.44}' height='${h * 0.44}' rx='${r * 0.08}' transform='rotate(45 ${w / 2} ${h / 2})'/>`
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>`
    + `<defs><linearGradient id='g' x2='0' y2='1'><stop stop-color='hsl(${c} 30% 30%)'/><stop offset='1' stop-color='hsl(${(c + 40) % 360} 34% 14%)'/></linearGradient>`
    + `<linearGradient id='f' x2='1' y2='.7'><stop stop-color='hsl(${c} 34% 46%)'/><stop offset='.45' stop-color='hsl(${c} 30% 27%)'/><stop offset='1' stop-color='hsl(${c} 32% 15%)'/></linearGradient></defs>`
    + (person || slot.kind === 'icon' || slot.kind === 'sprite' || slot.kind === 'fx' ? '' : `<rect width='${w}' height='${h}' fill='url(#g)'/>`)
    + (person ? `<g fill='url(#f)'>${figure}</g></svg>` : `<g fill='hsl(${c} 38% 62%)' fill-opacity='.35'>${figure}</g></svg>`)
  return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, source: 'stand-in', width: w, height: h, key: artKey(slot), ...(person && { focus: [0.5, 0.3] as const, cutout: true as const }) }
}

/**
 * Layers in order: authored first, then stand-ins. `restrictsCourtship` applies the relationship eligibility policy. Whatever a screen
 * asks for, no layer is ever asked for a picture of her on a date, at a wedding, or in swimwear or sleepwear.
 */
export function artResolver(layers: readonly ArtLayer[], { restrictsCourtship }: { restrictsCourtship?: (id: string) => boolean } = {}): ArtResolver {
  const order = [...layers].sort((a, b) => Number(a.source === 'stand-in') - Number(b.source === 'stand-in'))
  const missing = new Map<string, number>()
  const known = new Map<string, Art>()
  const look = (asked: ArtSlot): Art => {
    const slot = HER_PICTURES.includes(asked.kind) && restrictsCourtship?.(asked.subject) ? friendSlot(asked) : asked
    const key = isKeyArt(slot)
    for (const layer of order) {
      // No stand-in is drawn for a moment that matters most. She's shown as she is every day, and a full picture waits.
      if (key && layer.source === 'stand-in' && slot.kind === 'splash') continue
      const found = first(layer, nearest(key && layer.source === 'stand-in' ? { ...slot, look: BASE_LOOK } : slot))
      if (found) return found
    }
    return { ...placeholder(slot), ...(key && slot.kind === 'splash' && { hold: true as const }) }
  }
  const first = (layer: ArtLayer, tries: readonly ArtSlot[]): Art | undefined => {
    for (const near of tries) {
      const key = artKey(near)
      try {
        const found = layer.find(key, near)
        if (found) return { ...found, source: layer.source, key }
      } catch { /* A layer that fails has nothing for this slot. */ }
    }
    return undefined
  }
  return {
    resolve: (slot) => {
      const key = artKey(slot)
      let art = known.get(key)
      if (!art) { art = look(slot); known.set(key, art) }
      if (art.source === 'stand-in') missing.set(key, (missing.get(key) ?? 0) + 1)
      return art
    },
    wanted: () => [...missing].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || (a.key < b.key ? -1 : 1)),
  }
}
