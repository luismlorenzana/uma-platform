import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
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
      canon.officialRoster?.map(board => board.id).join(',') !== boardIds.join(',')) {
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
  return { source, boards, actors, links, cast, seated: seated.size }
}

function within(root, path) {
  const suffix = relative(root, path)
  return suffix !== '..' && !suffix.startsWith('../') && !suffix.startsWith('..\\') && !isAbsolute(suffix)
}

function albumFolders(root, revision) {
  const index = read(join(root, 'cast/ranker-albums.json'))
  if (index.franchiseRevision !== revision) throw new Error('Refresh the installed Art Authoring franchise albums to the current Ranker revision.')
  const folders = new Map()
  for (const { members } of index.franchiseBoards) for (const member of members) {
    const folder = member.folder
    if (typeof member.identity !== 'string' || !id.test(member.identity) || typeof folder !== 'string' || forbidden.test(folder) ||
        !folder.split('/').every(part => id.test(part))) continue
    const location = resolve(root, folder)
    if (!existsSync(location)) continue
    const real = realpathSync(location)
    if (!within(realpathSync(root), real) || forbidden.test(real.replaceAll('\\', '/'))) continue
    folders.set(member.identity, folder)
  }
  return folders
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
    const next = json(pointer)
    if (previous !== next) {
      const temp = current + '.' + randomUUID() + '.tmp'
      writeFileSync(temp, next, { flag: 'wx' })
      if ((existsSync(current) ? readFileSync(current, 'utf8') : null) !== previous) throw new Error('A downstream handoff changed during publication.')
      renameSync(temp, current)
    }
  }
  return { officialActors: actors.size, parties: includeParties ? cast.parties.length : 0,
    albumLinks: Object.fromEntries(Object.entries(folders).map(([world, index]) =>
      [world, [...actors.keys()].filter(identity => index.has(identity)).length])) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values } = parseArgs({ options: { workspace: { type: 'string' }, plan: { type: 'string' }, 'dry-run': { type: 'boolean' } } })
  const platform = fileURLToPath(new URL('../..', import.meta.url))
  const workspace = resolve(values.workspace ?? join(platform, '..'))
  const data = officialAuthoringData(read(resolve(values.plan ?? join(platform, 'content/authoring/ranker/plan.json'))))
  const root = world => join(workspace, 'uma-art-authoring/content', world, 'roster')
  const folders = Object.fromEntries(worlds.map(world => [world, albumFolders(root(world), data.source.rankerRevision)]))
  const result = Object.fromEntries(worlds.map(world => [world, publish(
    join(root(world), 'cast/ranker-handoff'), data, { [world]: folders[world] }, world === 'uma-cyberpunk', values['dry-run'],
  )]))
  result.story = publish(join(workspace, 'uma-story-authoring/content/ranker-handoff'), data, folders, true, values['dry-run'])
  console.log(json({ ...data.source, dryRun: Boolean(values['dry-run']), ...result }).trim())
}
