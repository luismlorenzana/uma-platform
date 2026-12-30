import { createHash } from 'node:crypto'
import { DATE_LOOKS, type DateCard, type DateLook, type Piece } from '@luismlorenzana/uma-engine'

export interface ApprovedDateArt {
  id: string
  source: Piece['source']
  cardSha256: string
  dateLook: DateLook
}

/** Only release-reviewed rows enter the build. Bind complete activity keys and approved bytes, never kind or position. */
export function applyDateArt(pieces: Piece[], rows: readonly ApprovedDateArt[]): Piece[] {
  if (!rows.length) return pieces
  const byKey = new Map(pieces.filter(p => p.kind === 'date').map(p => [p.id, p]))
  const reviewed = new Map<string, DateLook>()
  for (const row of rows) {
    const card = byKey.get(row.id)
    if (!card || card.source !== row.source || !DATE_LOOKS.includes(row.dateLook) || reviewed.has(row.id) ||
        createHash('sha256').update(JSON.stringify(card.data)).digest('hex') !== row.cardSha256) {
      throw Error('Missing, duplicate or changed date activity')
    }
    const current = (card.data as DateCard).dateLook
    if (current && current !== row.dateLook) throw Error('Conflicting approved outfit')
    reviewed.set(row.id, row.dateLook)
  }
  return pieces.map(p => {
    const dateLook = reviewed.get(p.id)
    return dateLook && p.kind === 'date' ? { ...p, data: { ...p.data, dateLook } } : p
  })
}
