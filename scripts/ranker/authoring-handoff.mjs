import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const boardIds = ['uma', 'gen', 'hsr', 'wuwa', 'zzz']
const worlds = ['uma-farm', 'uma-cyberpunk', 'uma-quest']
const tiers = ['T1', 'T2', 'T3', 'T4']
const id = /^[a-z0-9][a-z0-9-]*$/
const forbidden = /(?:^|\/)(?:owner-private|owner-only|private-variants|private-art-outbox|art-private)(?:\/|$)|\.private\./i
const json = value => JSON.stringify(value, null, 2) + '\n'
const read = file => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const pad = number => String(number).padStart(2, '0')

export function officialAuthoringData(plan) {
  const canon = plan?.rankerCanon, cast = plan?.partyCasts?.cyberpunk
  if (!Number.isSafeInteger(canon?.revision) || !Number.isSafeInteger(cast?.revision) ||
      cast.rankerRevision !== canon.revision || cast.parties?.length !== 40 ||
      !Array.isArray(canon.officialRoster) || canon.officialRoster.map(board => board.id).join(',') !== boardIds.join(',') ||
      !Array.isArray(canon.franchiseRankings) || canon.franchiseRankings.map(board => board.id).join(',') !== boardIds.join(',')) {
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
        Object.keys(party.seats).sort().join(',') !== [...boardIds].sort().join(',')) throw new Error('Invalid Cyberpunk party order or seats.')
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

function within(root, path) {
  const suffix = relative(root, path)
  return suffix !== '..' && !suffix.startsWith('../') && !suffix.startsWith('..\\') && !isAbsolute(suffix)
}

function verifiedStableAlbums(root, data, file) {
  const previous = readFileSync(file, 'utf8')
  const index = JSON.parse(previous.replace(/^\uFEFF/, ''))
  if (index.kind !== 'ranker-albums' || index.actorLayout !== 'stable-id' ||
      index.franchiseRevision !== data.source.rankerRevision || !Array.isArray(index.officialBoards)) {
    throw new Error('Refresh the installed stable-ID albums in Art Authoring before exporting the Ranker handoff.')
  }
  const folders = new Map()
  const roster = realpathSync(root)
  for (const board of index.officialBoards) for (const member of board.members) {
    const actor = data.actors.get(member.identity)
    const folder = 'actors/' + member.identity
    if (!actor || actor.board !== board.id || actor.tier !== member.tier || actor.spot !== member.spot ||
        member.folder !== folder || folders.has(member.identity)) {
      throw new Error('The installed official Art Authoring placements differ from Ranker.')
    }
    const actorDir = realpathSync(join(roster, folder))
    if (!within(roster, actorDir) || forbidden.test(actorDir.replaceAll('\\', '/'))) {
      throw new Error('An official Art Authoring album leaves the installed roster.')
    }
    folders.set(member.identity, folder)
  }
  if (folders.size !== data.actors.size) throw new Error('The stable-ID index is missing official albums.')
  return { file, previous, next: previous, folders, handoff: join(root, 'ranker/handoff') }
}

function projectAlbums(root, data) {
  const stable = join(root, 'ranker/character-index.json')
  if (existsSync(stable)) return verifiedStableAlbums(root, data, stable)
  const file = join(root, 'cast/ranker-albums.json')
  const previous = readFileSync(file, 'utf8')
  const index = JSON.parse(previous.replace(/^\uFEFF/, ''))
  if (index.kind !== 'ranker-albums' || index.franchiseRevision > data.source.rankerRevision || !Array.isArray(index.franchiseBoards)) {
    throw new Error('Use an installed Art Authoring album index at or before the supplied Ranker revision.')
  }
  const stored = new Map()
  for (const [album, members] of Object.entries(index.albums ?? {})) {
    for (const member of members) if (!stored.has(member.identity)) stored.set(member.identity, { ...member, album })
  }
  for (const { members } of index.franchiseBoards) for (const member of members) stored.set(member.identity, member)
  const folders = new Map(), roster = realpathSync(root)
  const franchiseBoards = data.franchiseRankings.map(({ id: board, label, tiers }) => ({
    id: board, label, tierLabels: Object.fromEntries(tiers.map(({ tier, label }) => [tier, label])),
    members: tiers.flatMap(({ tier, slots }) => slots.flatMap(({ spot, pick }) => {
      if (!pick) return []
      const member = stored.get(pick.identity)
      const folder = member?.folder ?? 'franchise-cast/' + pick.identity
      const safe = typeof folder === 'string' && !forbidden.test(folder) && folder.split('/').every(part => id.test(part))
      const directory = safe ? resolve(root, folder) : null
      const real = directory && existsSync(directory) ? realpathSync(directory) : null
      if (!real || !within(roster, real) || forbidden.test(real.replaceAll('\\', '/'))) return []
      if (!member) {
        const card = join(real, 'character.json')
        if (!existsSync(card) || read(card).id !== pick.identity) return []
      }
      folders.set(pick.identity, folder)
      return [{ ...(member ?? { identity: pick.identity, key: pick.identity, folder, album: 'franchise' }), name: pick.name, tier, spot,
        franchiseReference: { art: pick.art ?? '', face: pick.face ?? '', release: data.source.masterRelease } }]
    })),
  }))
  if ([...data.actors.keys()].some(identity => !folders.has(identity))) throw new Error('An official actor is missing its local Art Authoring album.')
  return { file, previous, next: json({ ...index, franchiseRevision: data.source.rankerRevision, franchiseBoards }), folders,
    handoff: join(root, 'cast/ranker-handoff') }
}

function replaceCurrent(file, previous, next) {
  if (previous === next) return
  const temp = file + '.' + randomUUID() + '.tmp'
  writeFileSync(temp, next, { flag: 'wx' })
  try {
    if ((existsSync(file) ? readFileSync(file, 'utf8') : null) !== previous) throw new Error('A downstream index changed during publication.')
    renameSync(temp, file)
  } finally {
    if (existsSync(temp)) unlinkSync(temp)
  }
}

function publish(target, data, folders, includeParties, dryRun) {
  const { source, boards, actors, links, cast, seated } = data
  const projected = boards.map(board => ({ ...board, tiers: board.tiers.map(tier => ({
    ...tier, slots: tier.slots.map(slot => ({ ...slot, albums: Object.fromEntries(
      Object.entries(folders).flatMap(([world, index]) => index.has(slot.pick.identity) ? [[world, index.get(slot.pick.identity)]] : []),
    ) })),
  })) }))
  const output = new Map([
    ['roster.json', { schemaVersion: 1, kind: 'ranker-official-roster', ...source, boards: projected }],
    ['relationships.json', { schemaVersion: 1, ...source, links }],
  ])
  for (const { id, label, tiers } of projected) for (const tier of tiers) {
    output.set('boards/' + id + '/tier-' + tier.tier.slice(1) + '.json', { schemaVersion: 1, ...source, board: id, boardLabel: label, ...tier })
  }
  if (includeParties) {
    output.set('cyberpunk-parties.json', { ...cast, ...source })
    for (const party of cast.parties) {
      const file = 'parties/wave-' + pad(party.wave) + '/party-' + pad(party.number) + '.json'
      output.set(file, { schemaVersion: 1, ...source, ...party })
    }
  }
  const files = [...output].map(([file, value]) => [file, json(value)])
  const hash = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 16)
  const directory = 'revisions/r' + source.rankerRevision + '-p' + source.partyRevision + '-' + hash
  const pointer = {
    schemaVersion: 1, kind: 'ranker-authoring-handoff', ...source, directory,
    roster: 'roster.json', relationships: 'relationships.json', ...(includeParties && { parties: 'cyberpunk-parties.json' }),
    officialActors: actors.size, partySeats: includeParties ? seated : 0,
  }
  const current = join(target, 'current.json')
  const previous = existsSync(current) ? readFileSync(current, 'utf8') : null
  const before = previous ? JSON.parse(previous) : null
  if (before && (before.rankerRevision > source.rankerRevision || before.partyRevision > source.partyRevision)) {
    throw new Error('A downstream authoring handoff is newer than the supplied plan.')
  }
  if (!dryRun) {
    for (const [file, value] of files) {
      const destination = join(target, directory, file)
      mkdirSync(dirname(destination), { recursive: true })
      if (existsSync(destination)) {
        if (readFileSync(destination, 'utf8') !== value) throw new Error('An immutable Ranker handoff file differs from the verified content.')
      } else writeFileSync(destination, value, { flag: 'wx' })
    }
    replaceCurrent(current, previous, json(pointer))
  }
  return { officialActors: actors.size, parties: includeParties ? cast.parties.length : 0,
    albumLinks: Object.fromEntries(Object.entries(folders).map(([world, index]) =>
      [world, [...actors.keys()].filter(identity => index.has(identity)).length])) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { values } = parseArgs({ options: { workspace: { type: 'string' }, plan: { type: 'string' }, 'dry-run': { type: 'boolean' } } })
  const platform = fileURLToPath(new URL('../..', import.meta.url))
  const workspace = resolve(values.workspace ?? join(platform, '..'))
  const data = officialAuthoringData(read(resolve(values.plan ?? join(platform, 'content/authoring/ranker/plan.json'))))
  const root = world => join(workspace, 'uma-art-authoring/content', world, 'roster')
  const indexes = worlds.map(world => [world, projectAlbums(root(world), data)])
  if (!values['dry-run']) for (const [, { file, previous, next }] of indexes) replaceCurrent(file, previous, next)
  const folders = Object.fromEntries(indexes.map(([world, index]) => [world, index.folders]))
  const result = Object.fromEntries(indexes.map(([world, index]) => [world, publish(
    index.handoff, data, { [world]: folders[world] }, world === 'uma-cyberpunk', values['dry-run'],
  )]))
  result.story = publish(join(workspace, 'uma-story-authoring/content/ranker-handoff'), data, folders, true, values['dry-run'])
  console.log(json({ ...data.source, dryRun: Boolean(values['dry-run']), ...result }).trim())
}
