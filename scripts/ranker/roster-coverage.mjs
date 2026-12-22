import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''))
const boardSlots = boards => boards.flatMap(board => board.tiers.flatMap(tier => tier.slots))

/** Count legacy evidence before assigning any new identities. Return counts only. */
export function rosterCoverage(plan, books) {
  const canon = plan.rankerCanon
  const partyCast = plan.partyCasts.cyberpunk
  if (partyCast.rankerRevision !== canon.revision) throw new Error('The Ranker plan and party cast need the same revision.')

  const official = boardSlots(canon.officialRoster)
  const active = new Set(official.map(({ pick }) => pick.identity))
  const picked = new Set(official.map(({ pick }) => String(pick.id)))
  const byReference = new Map()
  function addReference(reference, identity) {
    const key = String(reference)
    const matches = byReference.get(key) ?? new Set()
    matches.add(identity)
    byReference.set(key, matches)
  }
  for (const { pick } of official) {
    addReference(pick.id, pick.identity)
    addReference(pick.identity, pick.identity)
  }
  const dlc = canon.franchiseRankings.flatMap(({ tiers }) => tiers.filter(tier => tier.kind === 'dlc').flatMap(tier => tier.slots))
  const dlcIdentities = new Set(dlc.map(({ pick }) => pick.identity))
  const retired = new Set(canon.franchiseRankings.flatMap(board => board.notUsing.map(pick => pick.identity)))
  const countOutside = ids => [...ids].filter(id => !active.has(id)).length
  const countedOutfits = new Set()
  for (const actor of plan.identities.filter(actor => active.has(actor.id))) {
    for (const { outfitId } of actor.outfits) {
      addReference(outfitId, actor.id)
      if (!picked.has(String(outfitId))) countedOutfits.add(String(outfitId))
    }
  }
  const seats = partyCast.parties.flatMap(party => Object.values(party.seats).filter(Boolean))
  const enemies = plan.enemyAuthoring

  function compare(keys) {
    const represented = new Set()
    let unmatched = 0
    let ambiguous = 0
    for (const key of keys) {
      const matches = byReference.get(String(key))
      if (!matches) unmatched++
      else if (matches.size > 1) ambiguous++
      else for (const id of matches) represented.add(id)
    }
    return { entries: keys.length, covered: represented.size, unmatched, ambiguous,
      repeated: keys.length - unmatched - ambiguous - represented.size }
  }

  return {
    rankerRevision: canon.revision,
    partyRevision: partyCast.revision,
    official: {
      groups: canon.officialRoster.length,
      placements: official.length,
      identities: active.size,
      ambiguousReferences: [...byReference.values()].filter(matches => matches.size > 1).length,
      placementsPerGroup: canon.officialRoster.map(board => boardSlots([board]).length).sort((a, b) => a - b),
      placementsPerGroupTier: canon.officialRoster.flatMap(board => board.tiers.map(tier => tier.slots.length)).sort((a, b) => a - b),
      placementsPerTier: ['T1', 'T2', 'T3', 'T4'].map(tier => canon.officialRoster.reduce((n, board) =>
        n + board.tiers.filter(row => row.tier === tier).flatMap(row => row.slots).length, 0)),
    },
    dlc: { placements: dlc.length, identities: dlcIdentities.size, outsideOfficial: countOutside(dlcIdentities) },
    retired: { identities: retired.size, outsideOfficial: countOutside(retired) },
    additionalOutfitsOfOfficialIdentities: countedOutfits.size,
    enemies: { slots: enemies.roster.slots.length, ranked: Object.keys(enemies.sharedPicks).length },
    parties: { rows: partyCast.parties.length, ...compare(seats.map(seat => seat.identity)), stale: seats.filter(seat => seat.stale).length },
    ...(books && { books: {
      farmRegister: compare(books.farm.heroines.map(row => row.key)),
      questRegister: compare(books.quest.heroines.map(row => row.key)),
      farmHeldNames: books.farm.heldNames.length,
      questHeldNames: books.quest.heldNames.length,
      farmCast: compare(books.farmTeams.teams.flatMap(team => team.members)),
      questCast: compare(books.questParties.parties.flatMap(party => Object.values(party.seats))),
      cyberpunkCast: compare(books.cyberpunk.parties.flatMap(party => party.members.map(member => member.id))),
    } }),
  }
}

if (process.argv[1] && existsSync(process.argv[1]) && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const storyContent = process.argv[2]
    const book = path => read(join(storyContent, path))
    const books = storyContent ? {
      farm: book('farm/book/registers/heroines.json'),
      farmTeams: book('farm/book/registers/teams.json'),
      quest: book('quest/book/registers/heroines.json'),
      questParties: book('quest/book/registers/parties.json'),
      cyberpunk: book('cyberpunk/book/registers/parties.json'),
    } : undefined
    console.log(JSON.stringify(rosterCoverage(read(0), books), null, 2))
  } catch {
    console.error('Coverage needs a current Ranker plan on stdin and, if supplied, a complete story tree.')
    process.exitCode = 1
  }
}
