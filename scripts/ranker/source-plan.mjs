// Private Ranker source plans are used to validate roster installation and existing media keys.
export const SOURCE_BOARD_IDS = ['uma', 'gen', 'hsr', 'wuwa', 'zzz']
const tiers = ['T1', 'T2', 'T3', 'T4']
const id = /^[a-z0-9][a-z0-9-]*$/

export function readSourcePlan(plan) {
  const canon = plan?.rankerCanon, cast = plan?.partyCasts?.cyberpunk
  if (!Number.isSafeInteger(canon?.revision) || !Number.isSafeInteger(cast?.revision) ||
      cast.rankerRevision !== canon.revision || cast.parties?.length !== 40 ||
      !Array.isArray(canon.officialRoster) || canon.officialRoster.map(board => board.id).join(',') !== SOURCE_BOARD_IDS.join(',') ||
      !Array.isArray(canon.franchiseRankings) || canon.franchiseRankings.map(board => board.id).join(',') !== SOURCE_BOARD_IDS.join(',')) {
    throw new Error('Use a current Ranker plan with five official boards and the 40-party export.')
  }
  const actors = new Map()
  const boards = canon.officialRoster.map(board => {
    if (board.tiers.map(tier => tier.tier).join(',') !== tiers.join(',')) throw new Error('An official board must have Tier 1–4.')
    return { id: board.id, label: board.label, franchise: board.franchise, tiers: board.tiers.map(row => ({
      tier: row.tier, label: row.label, slots: row.slots.map(({ spot, pick }) => {
        if (!pick || typeof pick.id !== 'string' || typeof pick.identity !== 'string' ||
            !id.test(pick.id) || !id.test(pick.identity) || actors.has(pick.identity) || !Number.isSafeInteger(spot)) {
          throw new Error('An official rank has an invalid or repeated actor.')
        }
        actors.set(pick.identity, { id: pick.id, identity: pick.identity, board: board.id, tier: row.tier, spot })
        return { spot, pick }
      }),
    })) }
  })
  const seated = new Set()
  for (const [index, party] of cast.parties.entries()) {
    if (party.number !== index + 1 || party.wave !== Math.ceil(party.number / 10) ||
        Object.keys(party.seats).sort().join(',') !== [...SOURCE_BOARD_IDS].sort().join(',')) throw new Error('Invalid Cyberpunk party order or seats.')
    for (const [board, seat] of Object.entries(party.seats)) {
      if (seat === null) continue
      const actor = actors.get(seat.identity)
      if (!actor || actor.board !== board || actor.id !== seat.id || actor.tier !== seat.tier || actor.spot !== seat.spot ||
          seat.stale || seated.has(seat.identity)) throw new Error('A Cyberpunk seat disagrees with its official rank.')
      seated.add(seat.identity)
    }
  }
  const links = canon.relationshipMap?.links
  if (!Array.isArray(links) || links.some(({ from, to }) => !actors.has(from) || !actors.has(to))) {
    throw new Error('The official relationship export contains an unranked identity.')
  }
  const source = { rankerRevision: canon.revision, partyRevision: cast.revision, masterRelease: plan.release }
  return { source, boards, franchiseRankings: canon.franchiseRankings, actors, links, cast, seated: seated.size }
}
