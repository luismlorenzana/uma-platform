import { randomInt, randomUUID } from 'node:crypto'
import { officialAuthoringData } from './authoring-handoff.mjs'
import { GROUPS, neutralRosterExport } from './neutral-roster.mjs'
import { rosterCoverage } from './roster-coverage.mjs'

const normalizeName = name => typeof name === 'string'
  ? name.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') : ''

export class InitialRosterError extends Error {}

function shuffled(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const item = result[i]
    result[i] = result[j]
    result[j] = item
  }
  return result
}

export function reviewInitialRoster(plan, books) {
  const { boards, actors, links, cast } = officialAuthoringData(plan)
  const coverage = rosterCoverage(plan, books)
  if (actors.size !== 200 || coverage.official.ambiguousReferences || coverage.parties.covered !== actors.size ||
      !coverage.official.placementsPerGroupTier.every(count => count === 10) ||
      Object.values(coverage.books).some(row => typeof row === 'object' &&
        (row.covered !== actors.size || row.ambiguous || row.unmatched || row.repeated))) {
    throw new InitialRosterError('The official Ranker plan and authored casts need an identity review.')
  }

  const references = new Map()
  const aliases = new Map([...actors.keys()].map(identity => [identity, new Set()]))
  function remember(reference, identity) {
    const key = String(reference)
    if (references.has(key) && references.get(key) !== identity) throw new InitialRosterError('An official identity reference is ambiguous.')
    references.set(key, identity)
    aliases.get(identity).add(key)
  }
  for (const [identity, actor] of actors) {
    remember(identity, identity)
    remember(actor.id, identity)
  }
  for (const { id, outfits } of plan.identities) {
    if (actors.has(id)) for (const { outfitId } of outfits) remember(outfitId, id)
  }
  const sourceNames = new Set(plan.identities.map(({ name }) => normalizeName(name)))
  for (const board of plan.rankerCanon.franchiseRankings) {
    const entries = [...board.tiers.flatMap(tier => tier.slots.map(({ pick }) => pick)),
      ...board.notUsing, ...board.shortlist.flatMap(section => section.candidates)]
    for (const { id, identity, name } of entries) {
      sourceNames.add(normalizeName(name))
      if (actors.has(identity)) remember(id, identity)
    }
  }
  for (const { name } of plan.enemyAuthoring.candidates) sourceNames.add(normalizeName(name))

  const authored = new Map()
  let disputed = 0
  function consider(key, name, referenceName) {
    const identity = references.get(String(key))
    if (!identity) throw new InitialRosterError('An authored name has no official identity.')
    const normalized = normalizeName(name)
    if (!normalized || normalized === normalizeName(referenceName) || sourceNames.has(normalized)) return
    const previous = authored.get(identity)
    if (previous && normalizeName(previous) !== normalized) disputed++
    else if (!previous) authored.set(identity, name)
  }
  for (const row of books.farm.heroines) consider(row.key, row.name, row.rankerName)
  for (const row of books.quest.heroines) consider(row.key, row.name, row.rankerName)
  for (const party of books.cyberpunk.parties) for (const row of party.members) consider(row.id, row.storyName, row.rankerName)
  if (new Set([...authored.values()].map(normalizeName)).size !== authored.size) disputed++
  return { actors, boards, partyCast: cast.parties, links, authored, disputed, aliases, references, sourceNames }
}

/** This result is transient. Only its neutral fields and creation metadata may reach disk or stdout. */
export function buildInitialRoster(review, books, names, planGeneration) {
  const { actors, boards, partyCast, links, authored, disputed, aliases, references, sourceNames } = review
  if (disputed !== 0) throw new InitialRosterError('In-world names need the owner’s review before installing the initial roster.')
  const taken = new Set([...sourceNames, ...[...authored.values()].map(normalizeName)])
  const candidates = []
  for (const row of names) {
    const key = normalizeName(row.displayName)
    if (taken.has(key)) continue
    taken.add(key)
    candidates.push(row)
  }
  const needed = actors.size - authored.size
  if (candidates.length < needed) throw new InitialRosterError('There are too few original display names for the first roster.')

  const boardGroups = new Map(shuffled(boards).map(({ id }, index) => [id, GROUPS[index].id]))
  const namesForNewSouls = shuffled(candidates.slice(0, needed))
  const authoredTraits = shuffled(candidates.slice(needed))
  if (authoredTraits.length < authored.size) throw new InitialRosterError('There are too few independent personality sets for the retained names.')
  const ids = new Map()
  const souls = []
  for (const identity of actors.keys()) {
    const id = `soul-${randomUUID()}`
    ids.set(identity, id)
    const retained = authored.get(identity)
    const draft = retained ? authoredTraits.pop() : namesForNewSouls.pop()
    souls.push({ id, displayName: retained ?? draft.displayName, keywords: draft.keywords })
  }
  souls.sort((a, b) => a.id.localeCompare(b.id))
  const roster = { schemaVersion: 1, revision: 1, souls }
  const placement = { schemaVersion: 1, revision: 1, rosterRevision: 1, slots: [...actors].map(([identity, actor]) => ({
    soulId: ids.get(identity), group: boardGroups.get(actor.board), tier: Number(actor.tier.slice(1)), slot: actor.spot,
  })) }
  let neutral
  try { neutral = neutralRosterExport(roster, placement) }
  catch { throw new InitialRosterError('An original name, personality set or placement failed neutral export validation.') }
  const neutralIds = new Set(ids.values())
  const identityId = identity => ids.get(identity)
  const castId = reference => identityId(references.get(String(reference)))
  function party(number, members, leader = null) {
    if (!Number.isInteger(number) || number < 1 || number > 40 || members.length !== 5 ||
        new Set(members).size !== 5 || members.some(id => !neutralIds.has(id)) ||
        (leader !== null && !members.includes(leader))) throw new InitialRosterError('An authored party cannot be preserved in the neutral feed.')
    return { number, members, leader }
  }
  const parties = partyCast.map(({ number, seats }) => {
    const picks = Object.values(seats).filter(Boolean)
    const leaders = picks.filter(seat => seat.leader)
    if (leaders.length > 1) throw new InitialRosterError('A Ranker party has competing leaders.')
    const members = picks.sort((a, b) => boardGroups.get(a.board).localeCompare(boardGroups.get(b.board)))
      .map(seat => identityId(seat.identity))
    return party(number, members, leaders.length ? identityId(leaders[0].identity) : null)
  })
  const leaderId = reference => reference == null || reference === '' ? null : castId(reference)
  const gameCasts = {
    'uma-farm': books.farmTeams.teams.map(team => party(team.number, team.members.map(castId).sort(), leaderId(team.leader))),
    'uma-quest': books.questParties.parties.map(team => party(team.number, Object.values(team.seats).map(castId).sort(), leaderId(team.leader))),
    'uma-cyberpunk': books.cyberpunk.parties.map(team => party(team.number, team.members.map(member => castId(member.id)).sort(), leaderId(team.leader))),
  }
  const relationships = links.map(({ from, to }) => ({ from: identityId(from), to: identityId(to) }))
    .sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
  const registry = {
    schemaVersion: 1, rosterRevision: 1, rankerGeneration: planGeneration,
    boardGroups: [...boardGroups].map(([board, group]) => ({ board, group })),
    records: [...ids].map(([identity, soulId]) => ({ identity, soulId, aliases: [...aliases.get(identity)].sort() })),
  }
  return { registry, roster, placement, feed: { ...neutral, parties, gameCasts, relationships } }
}
