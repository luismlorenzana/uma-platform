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
    if (file.path !== path || (file.selector !== undefined && file.selector !== selector)) return golden('unapproved-file')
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

/** Use only text already attached to this accepted option. Never shorten by cutting or swapping options. */
export function menuLabels(activity: unknown) {
  if (!activity || typeof activity !== 'object' || !('options' in activity) || !Array.isArray(activity.options)) return undefined
  if (activity.options.length !== 2) return undefined
  const labels = new Map<string, string>()
  for (const option of activity.options) {
    if (typeof option?.id !== 'string' || !option.id || labels.has(option.id)) return undefined
    const safe = [option.label, option.shortLabel].find(label =>
      typeof label === 'string' && label.trim().length && label.trim().split(/\s+/u).length <= 8)
    if (!safe) return undefined
    labels.set(option.id, safe)
  }
  if (new Set([...labels.values()].map(v => v.trim().toLowerCase())).size !== 2) return undefined
  return Object.fromEntries(labels)
}

const suffixes = ['', '/together', '/invite', '/not-tonight', '/night', '/morning'] as const

/** Internal join after the native adapter checks its record ids. The manifest itself must be a released piece.
 * A missing branch falls back as one card. Never mix its activity with another version's invitation or morning. */
export function dateSelections(homes: Homes, game: Game, party: readonly string[], owner: string,
  manifest: Pick<SourceSlot, 'piece' | 'path' | 'sha256'>) {
  const rows = selections(homes, game, party, [{
    ...manifest, game, owner, key: `heroine/${owner}/date/index`, part: 'date', selector: '/bindings',
  }])
  const index = rows[0]!
  if (index.origin !== 'accepted') throw Error('The card selection has no release')
  const { game: book, owner: who, cards } = index.value as { game: Game; owner: string; cards: Record<string, {
    native: string; piece: string; path: string; sha256: string; selectors: Record<string, string>
  }> }
  if (book !== game || who !== owner || !cards || Array.isArray(cards)) throw Error('Different book or owner')
  const seen = new Set<string>()
  const slots = Object.entries(cards).flatMap(([number, card]) => {
    if (!/^[1-9]\d*$/.test(number) || !Number.isSafeInteger(Number(number)) || !card.native || seen.has(card.native))
      throw Error('Invalid or repeated approved activity')
    seen.add(card.native)
    const root = '/records/' + card.native.replaceAll('~', '~0').replaceAll('/', '~1') + '/'
    return suffixes.map((suffix): SourceSlot => {
      const selector = card.selectors[suffix || 'card']
      if (!selector?.startsWith(root) || selector.length === root.length) throw Error('Unbound date component')
      return { owner, game, piece: card.piece, path: card.path, sha256: card.sha256, part: 'date',
        key: `heroine/${owner}/date/${number}${suffix}`, selector }
    })
  })
  const hits = selections(homes, game, party, slots)
  return Object.keys(cards).map((number, i) => {
    const group = hits.slice(i * suffixes.length, (i + 1) * suffixes.length)
    const missing = group.find(row => row.origin === 'golden')
    const trace = group.map(r => r.trace)
    if (missing?.origin === 'golden') return { origin: 'golden' as const, number, trace, missing: missing.trace.key, reason: missing.reason }
    const activity = group[1]!
    const menu = game === 'farm' && activity.origin === 'accepted' ? menuLabels(activity.value) : undefined
    if (game === 'farm' && !menu) return { origin: 'held' as const, number, trace, reason: 'label-review' as const }
    if (group.some(row => row.origin === 'accepted' && (!row.value || typeof row.value !== 'object' || Array.isArray(row.value))))
      throw Error('Expected an authored record')
    const request = group[2]!
    const answers = request.origin === 'accepted' && request.value && typeof request.value === 'object' && 'options' in request.value ? request.value.options : undefined
    if (!Array.isArray(answers) || answers.length !== 2 || !["not-tonight","stay"].every(id => answers.some(a => a?.id === id)))
      throw Error('Incomplete invitation')
    return { origin: 'accepted' as const, number, trace, native: cards[number]!.native, ...(menu && { menu }), pieces: group.map(row => {
      if (row.origin !== 'accepted') throw Error('Incomplete card')
      return { key: row.trace.key, value: row.value }
    }) }
  })
}
