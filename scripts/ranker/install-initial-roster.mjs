import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { buildInitialRoster, InitialRosterError, reviewInitialRoster } from './initial-roster.mjs'

const BUCKET = 'uma-platform-content'
const REGISTRY = 'ranker-private/identity-registry/v1.json'
const NEUTRAL_FEED = 'ranker/neutral-roster/v1.json'
const PLAN = 'ranker/plan.json'
const origin = 'https://storage.googleapis.com'
const encodedBucket = encodeURIComponent(BUCKET)
const objects = `/storage/v1/b/${encodedBucket}/o`
const metadataFields = 'generation,md5Hash,size'
const json = value => `${JSON.stringify(value, null, 2)}\n`
const checksum = bytes => createHash('md5').update(bytes).digest('base64')

function token() {
  const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-rpg' }
  const [file, args] = process.platform === 'win32'
    ? ['cmd.exe', ['/d', '/s', '/c', 'gcloud.cmd auth print-access-token --quiet']]
    : ['gcloud', ['auth', 'print-access-token', '--quiet']]
  return execFileSync(file, args, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
}

/** Deliberately exposes no method that downloads a registry body. */
export function initialStorage(accessToken, request = fetch) {
  const exchange = async (path, params, options = {}) => {
    const url = new URL(path, origin)
    url.search = new URLSearchParams(params)
    return request(url, { ...options, headers: { Authorization: `Bearer ${accessToken}`, ...options.headers },
      redirect: 'error', signal: AbortSignal.timeout(60000) })
  }
  const metadata = async name => {
    const response = await exchange(`${objects}/${encodeURIComponent(name)}`, { fields: metadataFields })
    if (response.status === 404) return null
    if (!response.ok) throw new Error('Could not check private Ranker object metadata.')
    return response.json()
  }
  async function install(name, body) {
    const bytes = Buffer.from(body, 'utf8')
    const md5 = checksum(bytes)
    const response = await exchange(`/upload${objects}`, { name, uploadType: 'media', ifGenerationMatch: '0', fields: metadataFields }, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Goog-Hash': `md5=${md5}` }, body: bytes,
    })
    if (response.status === 412) throw new Error('The destination already exists. Its contents were not read.')
    if (!response.ok) throw new Error('Cloud Storage did not confirm the create-only operation.')
    const created = await response.json()
    const stored = await metadata(name)
    if (!stored || stored.generation !== created.generation || stored.md5Hash !== md5 || Number(stored.size) !== bytes.length) {
      throw new Error('The installed generation or checksum could not be verified from metadata.')
    }
    return stored.generation
  }
  async function rankerInput(name, generation) {
    const response = await exchange(`${objects}/${encodeURIComponent(name)}`, {
      alt: 'media', ...(generation && { generation }),
    })
    if (!response.ok) throw new Error('Could not read a pinned legacy Ranker input.')
    return response.json()
  }
  return {
    registryMetadata: () => metadata(REGISTRY),
    async hasRegistryHistory() {
      const response = await exchange(objects, { prefix: 'ranker-private/identity-registry/', versions: 'true', fields: 'items(generation),nextPageToken' })
      if (!response.ok) throw new Error('Could not check Ranker registry history metadata.')
      const result = await response.json()
      return Boolean(result.items?.length || result.nextPageToken)
    },
    planMetadata: () => metadata(PLAN),
    plan: generation => rankerInput(PLAN, generation),
    async publishedRevisions() {
      const [canon, parties] = await Promise.all([rankerInput('ranker/canon.json'), rankerInput('ranker/parties/cyberpunk.json')])
      return { canon: canon.revision, parties: parties.revision }
    },
    installRegistry: registry => install(REGISTRY, json(registry)),
    neutralMetadata: () => metadata(NEUTRAL_FEED),
    publishNeutral: feed => install(NEUTRAL_FEED, json(feed)),
  }
}

function readBookInputs(storyContent) {
  const book = path => JSON.parse(readFileSync(join(storyContent, path), 'utf8').replace(/^\uFEFF/, ''))
  return {
    farm: book('farm/book/registers/heroines.json'), farmTeams: book('farm/book/registers/teams.json'),
    quest: book('quest/book/registers/heroines.json'), questParties: book('quest/book/registers/parties.json'),
    cyberpunk: book('cyberpunk/book/registers/parties.json'),
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    'story-content': { type: 'string' }, names: { type: 'string' }, install: { type: 'boolean' },
  } })
  if (!values['story-content'] || !values.names) throw new Error('The first roster needs the story content path and the original name drafts.')
  const cloud = initialStorage(token())
  if (await cloud.registryMetadata() || await cloud.hasRegistryHistory()) {
    console.error('A Ranker registry already exists. Owner approval for a specific read scope is required to read its rows.')
    process.exitCode = 2
    return
  }
  if (await cloud.neutralMetadata()) throw new Error('The initial neutral feed already exists. No object was changed.')
  const pinned = await cloud.planMetadata()
  if (!pinned?.generation) throw new Error('The Ranker plan has no live generation.')
  const plan = await cloud.plan(pinned.generation)
  const books = readBookInputs(values['story-content'])
  const review = reviewInitialRoster(plan, books)
  if (review.disputed) {
    console.error(JSON.stringify({ disputed: review.disputed, installed: false }))
    process.exitCode = 3
    return
  }
  const drafts = readFileSync(values.names, 'utf8').trim().split(/\r?\n/).map(line => {
    const [displayName, ...keywords] = line.split('|')
    return { displayName, keywords }
  })
  const data = buildInitialRoster(review, books, drafts, pinned.generation)
  const counts = { souls: data.roster.souls.length, retainedNames: review.authored.size,
    originalNames: data.roster.souls.length - review.authored.size, parties: data.feed.parties.length,
    gameCasts: Object.keys(data.feed.gameCasts).length, relationships: data.feed.relationships.length }
  const [current, revisions] = await Promise.all([cloud.planMetadata(), cloud.publishedRevisions()])
  if (pinned.generation !== current?.generation || plan.rankerCanon.revision !== revisions.canon ||
      plan.partyCasts.cyberpunk.revision !== revisions.parties) throw new Error('Live placements changed during preflight.')
  if (!values.install) {
    console.log(JSON.stringify({ ...counts, installed: false }))
    return
  }

  // Persist only neutral recovery data before the remote write, so interruption never requires a body GET.
  const directory = resolve(dirname(fileURLToPath(import.meta.url)), '../../content/authoring/neutral-roster')
  mkdirSync(directory, { recursive: true })
  const prepared = join(directory, `initial-${randomUUID()}.json`)
  const registryChecksum = checksum(json(data.registry))
  writeFileSync(prepared, json({ registryChecksum, roster: data.roster, placement: data.placement, feed: data.feed }), { flag: 'wx', mode: 0o600 })
  const generation = await cloud.installRegistry(data.registry)
  const feedGeneration = await cloud.publishNeutral(data.feed)
  console.log(JSON.stringify({ ...counts, installed: true, generation, feedGeneration, neutralFile: prepared }))
}

if (process.argv[1] && existsSync(process.argv[1]) && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { await main() }
  catch (error) {
    // Network failures and parser errors can include a portion of the source plan. Log a fixed message.
    console.error(error instanceof InitialRosterError ? error.message :
      'The first-roster command stopped. Check metadata and the neutral recovery directory before considering a retry.')
    process.exitCode = 1
  }
}
