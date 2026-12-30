import { DATE_LOOKS, type DateLook } from '@luismlorenzana/uma-engine'
import type { DateCard, DateKind, Game } from './contracts.ts'
import type { ParsedPiece } from './parse.ts'
import { COUNTS } from './beats.ts'

const activities: readonly DateKind[] = ['table', 'walk', 'contest', 'dance', 'quiet', 'hands', 'night-out']
const parts = ['', '/invite', '/night', '/morning', '/not-tonight']
export interface AlbumCard {
  kind: DateKind
  dateLook: DateLook
  anyDay?: true
  work?: true
  availability?: DateCard['availability']
}

/** The golden writer names both axes in the same source as the scenes. A selector carries no wardrobe meaning. */
export function readAlbum(source: string, pieces: ParsedPiece[], game: Game): Map<string, AlbumCard> {
  const cards = new Map<string, AlbumCard>()
  for (const line of source.split(/\r?\n/)) {
    if (!/^%\s*activity\b/.test(line.trim())) continue
    if (!line.startsWith('% activity ')) throw Error('Malformed golden date declaration')
    const [, , key, look, play, gate, ...extra] = line.trim().split(/\s+/)
    const dateLook = DATE_LOOKS.find(id => id === look)
    const kind = activities.find(id => id === play)
    const venue = gate === 'ship' || gate === 'port' || gate === 'festival' ? gate : undefined
    if (!key || !dateLook || !kind || extra.length || cards.has(key) ||
        (gate === 'work') !== (dateLook === 'work') ||
        !['any', 'work', 'open', 'port', 'ship', 'festival'].includes(gate ?? '') ||
        (venue === 'festival' && game !== 'farm') ||
        ((venue === 'ship' || venue === 'port') && game !== 'cyberpunk')) {
      throw Error('Invalid or ambiguous golden date declaration')
    }
    cards.set(key, { kind, dateLook, ...(gate === 'any' && { anyDay: true }),
      ...(gate === 'work' && { work: true }), ...(venue && { availability: { venue } }) })
  }
  const keys = new Set(pieces.map(piece => piece.id))
  const required = Array.from({ length: COUNTS.dates }, (_, i) => 'date/' + (i + 1))
  if (cards.size !== required.length || pieces.length !== keys.size || keys.size !== cards.size * parts.length ||
      required.some(id => !cards.has(id) || parts.some(part => !keys.has(id + part)))) {
    throw Error('Every golden date needs a unique card, invitation, night, morning and refusal')
  }
  for (const look of DATE_LOOKS) {
    if (![...cards.values()].some(card => card.dateLook === look && !card.availability)) {
      throw Error('Every date choice needs an activity outside special events and ports')
    }
  }
  if (![...cards.values()].some(card => card.anyDay)) throw Error('Missing everyday activity')
  return cards
}
