import { link, readFile, mkdir, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { neutralRosterExport } from './neutral-roster.mjs'

const worlds = Object.freeze(['uma-farm', 'uma-quest', 'uma-cyberpunk'])
const root = fileURLToPath(new URL('../..', import.meta.url))

export function canonBook(feed, world) {
  if (!worlds.includes(world) || feed?.schemaVersion !== 1 || feed.rosterRevision < 2) {
    throw new Error('Use the canonical neutral roster and a supported game.')
  }
  const roster = neutralRosterExport({ schemaVersion: 1, revision: feed.rosterRevision, souls: feed.souls },
    { schemaVersion: 1, revision: feed.placementRevision, rosterRevision: feed.rosterRevision, slots: feed.placements })
  const active = new Set(roster.placements.map(row => row.soulId))
  const parties = feed.gameCasts?.[world]
  if (!Array.isArray(parties) || parties.length !== 40 || !Array.isArray(feed.relationships)) {
    throw new Error('The canon roster is missing a complete cast or relationships.')
  }
  const seats = new Set()
  const numbers = new Set()
  for (const { number, members, leader } of parties) {
    if (!Number.isInteger(number) || number < 1 || number > 40 || numbers.has(number) ||
        !Array.isArray(members) || members.length !== 5 || members.some(id => !active.has(id)) ||
        (leader !== null && !members.includes(leader))) throw new Error('A canon party is invalid.')
    numbers.add(number)
    for (const id of members) {
      if (seats.has(id)) throw new Error('A soul has more than one seat in this book.')
      seats.add(id)
    }
  }
  const edges = new Set()
  const relationships = feed.relationships.map(({ from, to }) => {
    const key = from + '/' + to
    if (!active.has(from) || !active.has(to) || from === to || edges.has(key)) throw new Error('An invalid canon relationship was included.')
    edges.add(key)
    return { from, to }
  })
  return { kind: 'uma-story-canon', world, ...roster, parties: parties.map(({ number, members, leader }) => ({
    number, members, leader,
  })), relationships }
}

export async function importCanonBook({ world, platform = root, content, check = false }) {
  const source = join(platform, 'content/authoring/ranker/neutral-roster/v2.json')
  const feed = JSON.parse((await readFile(source, 'utf8')).replace(/^\uFEFF/, ''))
  const book = canonBook(feed, world)
  const destination = join(content ?? resolve(platform, '../uma-story-authoring/content', world.slice(4)), 'canon',
    'roster-r' + book.rosterRevision + '-p' + book.placementRevision + '.json')
  if (!check) {
    await mkdir(dirname(destination), { recursive: true })
    const bytes = JSON.stringify(book, null, 2) + '\n'
    const stage = destination + '.' + randomUUID() + '.partial'
    await writeFile(stage, bytes, { flag: 'wx' })
    try {
      await link(stage, destination).catch(async error => {
        if (error.code !== 'EEXIST' || await readFile(destination, 'utf8') !== bytes) throw error
      })
    } finally {
      await unlink(stage)
    }
  }
  return { world, rosterRevision: book.rosterRevision, placementRevision: book.placementRevision,
    characters: book.souls.length, parties: book.parties.length, relationships: book.relationships.length, ...(check ? {} : { destination }) }
}

async function main() {
  const { values } = parseArgs({ options: { game: { type: 'string' }, platform: { type: 'string' },
    'story-content': { type: 'string' }, check: { type: 'boolean' } } })
  console.log(JSON.stringify(await importCanonBook({ world: values.game, platform: values.platform, content: values['story-content'], check: values.check })))
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
