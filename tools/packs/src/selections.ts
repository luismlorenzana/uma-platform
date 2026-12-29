// Audit one native selection. Keep provenance outside playable pieces and all text out of reports.
import type { Game } from '@luismlorenzana/uma-engine'
import { cleanAddress, releasedText, type CheckedFile } from './books.ts'
import type { Homes } from './homes.ts'

/** Only an accepted kit receipt can supply a file to a reader. A review note or an intake map cannot. */
export type SourceSlot = {
  game: Game
  owner: string
  key: string
  part: 'chapter' | 'personal' | 'profile' | 'seat' | 'shared' | 'date' | 'tell'
  piece: string
  path: string
  /** A native, stable keyed lookup. Array positions alone are never identity. */
  selector: string
  sha256: string
}

export function selections(homes: Homes, game: Game, party: readonly string[], slots: readonly SourceSlot[]) {
  if (party.length !== 5 || new Set(party).size !== 5) throw Error('Expected five different owners')
  const authorized = new Map<string, CheckedFile>()
  if (slots.some(slot => slot.game !== game || !party.includes(slot.owner) ||
    !cleanAddress(slot.path) || !slot.selector || !slot.piece || !slot.owner || !slot.key ||
    (['personal', 'tell', 'date'].includes(slot.part) && !slot.key.startsWith(`heroine/${slot.owner}/`))))
    throw Error('Invalid owner, game or binding')
  for (const file of releasedText(game, homes)) {
    authorized.set(file.id, file)
  }

  const seen = new Set<string>()
  return slots.map(slot => {
    if (seen.has(slot.key)) throw Error('Repeated output key')
    seen.add(slot.key)
    const { piece, path, sha256, selector } = slot
    const file = authorized.get(piece)
    const golden = (reason: 'no-accepted-receipt' | 'unapproved-file' | 'selector-missing') =>
      ({ origin: 'golden' as const, reason, trace: slot })
    if (!file) return golden('no-accepted-receipt')
    if (file.path !== path) return golden('unapproved-file')
    if (file.sha256 !== sha256) throw Error('Selected bytes changed')
    if (!path.endsWith('.json')) throw Error('Expected a keyed JSON source')
    const document: unknown = JSON.parse(file.text)
    let value: unknown = document
    if (!selector.startsWith('/') || /~(?![01])/.test(selector)) throw Error('Invalid selector')
    for (const token of selector.slice(1).split('/')) {
      if (Array.isArray(value)) throw Error('Use a stable key for a record, not its position')
      const name = token.replaceAll('~1', '/').replaceAll('~0', '~')
      if (!name || !value || typeof value !== 'object' || !Object.hasOwn(value, name)) return golden('selector-missing')
      value = (value as Record<string, unknown>)[name]
    }
    return { origin: 'accepted' as const, trace: { ...slot, path: file.physical }, value }
  })
}
