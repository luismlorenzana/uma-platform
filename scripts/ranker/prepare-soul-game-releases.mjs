import { createHash } from 'node:crypto'
import { readFile, realpath, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const unwrap = buffer => JSON.parse(buffer.toString('utf8'))
const canonical = value => JSON.stringify(value, (_, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item)
const soulId = /^soul-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const pathShape = /^(?:lanternwell\/(?:book\.[a-f0-9]{64}\.json|release\.json|derived-visuals\.json)|elarion\/(?:canon\/index\.json|releases\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.json|files\/(?:presentation|campaign)\.[a-f0-9]{64}\.json))$/
const quote = word => word.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')
const sourceFields = new Set(['franchise', 'sourceFranchise', 'sourceCharacterName', 'sourceCharacterId', 'sourceOutfitId',
  'originalFranchise', 'originalCharacter', 'franchiseReference', 'rankerReference'])

function actorChange(actors, slots, names) {
  if (!Array.isArray(slots) || slots.length !== actors.length || new Set(slots).size !== slots.length) {
    throw new Error('The stored game roster and the canon slots differ.')
  }
  const ids = new Map(), display = new Map(), ambiguous = new Set()
  for (const [index, actor] of actors.entries()) {
    const next = slots[index]
    if (typeof actor.id !== 'string' || !actor.id || ids.has(actor.id) || !soulId.test(next) || !names.has(next)) {
      throw new Error('The game actor has no distinct canon soul.')
    }
    ids.set(actor.id, next)
    if (typeof actor.name === 'string' && actor.name && actor.name !== names.get(next)) {
      if (display.has(actor.name) && display.get(actor.name) !== names.get(next)) ambiguous.add(actor.name)
      display.set(actor.name, names.get(next))
    }
  }
  for (const name of ambiguous) display.delete(name)
  return { ids, display }
}

function rewrite({ ids, display }, paths = new Map(), cyber = false) {
  const leaf = new Map([...display, ...ids])
  const embedded = [...ids.keys()].filter(key => key.length >= 4 && (/[a-z]/i.test(key) || /^\d{5,}$/.test(key)))
  const terms = [...new Set([...embedded, ...(!cyber ? display.keys() : [])])].sort((a, b) => b.length - a.length)
  const words = terms.length ? new RegExp('(?<![\\p{L}\\p{N}_])(?:' + terms.map(quote).join('|') + ')(?![\\p{L}\\p{N}_])', 'gu') : null
  const displayWords = display.size ? new RegExp('(?<![\\p{L}\\p{N}_])(?:' +
    [...display.keys()].sort((a, b) => b.length - a.length).map(quote).join('|') + ')(?![\\p{L}\\p{N}_])', 'gu') : null
  const proseFields = new Set(['name', 'text', 'title', 'label', 'narrate', 'description', 'mood', 'look', 'note', 'summary',
    'subtitle', 'blurb', 'prompt', 'caption', 'verse', 'dialogue'])
  const id = value => ids.get(value) ?? (!cyber ? leaf.get(value) : undefined) ??
    (words ? value.replace(words, key => leaf.get(key) ?? key) : value)
  const shorten = value => value.replace(/(^|[:/])([a-z0-9][a-z0-9-]{64,})(?=[:/.]|$)/g,
    (_, prefix, key) => prefix + (key.startsWith('ne-') ? 'ne-ref-' : 'ref-') + sha(key).slice(0, 24))
  const text = (value, field = '') => {
    if (paths.has(value)) return paths.get(value)
    if (cyber && proseFields.has(field) && displayWords) {
      const full = value.replace(displayWords, key => display.get(key))
      if (full.length <= value.length) return full
      const short = value.replace(displayWords, key => {
        const replacement = display.get(key)
        return replacement.length <= key.length ? replacement : replacement.split(' ')[0]
      })
      const cap = field === 'narrate' ? 240 : field === 'text' ? 160 : Infinity
      if (short.length <= cap) return short
      return value.replace(displayWords, key => {
        const names = display.get(key).split(' ').sort((a, b) => a.length - b.length)
        return names[0].length <= key.length ? names[0] : names[0][0] + '.'
      })
    }
    const rewritten = id(value)
    return cyber ? shorten(rewritten) : rewritten
  }
  const map = (value, field = '') => {
    if (typeof value === 'string') return text(value, field)
    if (Array.isArray(value)) return value.map(item => map(item, field))
    if (!value || typeof value !== 'object') return value
    const result = Object.create(null)
    for (const [name, child] of Object.entries(value)) {
      if (sourceFields.has(name)) continue
      const key = text(name)
      if (Object.hasOwn(result, key)) throw new Error('Two authored keys would merge during the actor cutover.')
      result[key] = map(child, name)
    }
    return result
  }
  return map
}

async function prepareFarm(cache, canon, output, names) {
  const world = 'uma-farm'
  const selector = 'lanternwell/release.json'
  const selected = unwrap(await readFile(join(cache, world, selector)))
  const binding = canon.editions[world]
  if (selected.release !== binding.release || selected.kind !== 'accepted') throw new Error('Farm does not match its approved roster pins.')
  const file = await readFile(join(cache, world, 'lanternwell/book.' + selected.release + '.json'))
  if (sha(file) !== selected.release || file.length !== selected.bytes) throw new Error('Farm input book differs from its pin.')
  const old = unwrap(file), change = actorChange(old.people, binding.slots, names)
  const map = rewrite(change)
  const book = map(old)
  book.people.forEach((person, index) => {
    person.name = names.get(binding.slots[index])
  })
  if (book.people.some(person => !soulId.test(person.id)) || book.teams.some(team => !soulId.test(team.leader))) {
    throw new Error('Farm has an unresolved participant.')
  }
  const bytes = Buffer.from(canonical(book)), release = sha(bytes)
  output.set('lanternwell/book.' + release + '.json', bytes)
  output.set(selector, Buffer.from(canonical({ ...selected, release, bytes: bytes.length })))
  const visualsPath = 'lanternwell/derived-visuals.json'
  const priorVisuals = await readFile(join(cache, world, visualsPath)).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (priorVisuals) {
    const visuals = map(unwrap(priorVisuals))
    const recast = value => {
      if (Array.isArray(value)) return value.map(recast)
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, recast(child)]))
      return value === selected.release ? release : value
    }
    output.set(visualsPath, Buffer.from(canonical(recast(visuals))))
  }
  return { previous: binding.release, release, slots: binding.slots, actors: book.people.length }
}

async function prepareQuest(cache, canon, output, names) {
  const world = 'uma-quest'
  const read = async path => {
    if (!pathShape.test(path)) throw new Error('Unexpected Quest content path.')
    return readFile(join(cache, world, path))
  }
  const artifact = (stem, value) => {
    const bytes = Buffer.from(canonical(value) + '\n'), hash = sha(bytes)
    const path = stem + '.' + hash + '.json'
    output.set(path, bytes)
    return { path, bytes: bytes.length, sha256: hash }
  }
  const load = async file => {
    const bytes = await read(file.path)
    if (sha(bytes) !== file.sha256 || bytes.length !== file.bytes) throw new Error('Quest input differs from its pin.')
    return unwrap(bytes)
  }
  const selector = 'elarion/canon/index.json'
  const selected = unwrap(await read(selector))
  const binding = canon.editions[world]
  if (selected.selected.manifest.sha256 !== binding.release) throw new Error('Quest does not match its approved roster pins.')
  const outer = await load(selected.selected.manifest)
  if (outer.schema !== 2) throw new Error('Quest has no separate Story and Art publication.')
  const story = await load(outer.story.manifest)
  const campaign = await load(story.campaign)
  const presentation = await load(outer.presentation)
  const actors = Object.entries(campaign.actors).map(([id, record]) => ({ id, name: record.name }))
  const change = actorChange(actors, binding.slots, names)
  const paths = new Map(), media = new Map()
  for (const pin of Object.values(presentation.files ?? {})) {
    const match = /^elarion\/art\/[a-z][a-z0-9-]{0,63}\.([a-f0-9]{64})\.(png|webp|json)$/.exec(pin.path)
    if (!match || match[1] !== pin.sha256) throw new Error('Quest presentation has an invalid art pin.')
    const next = 'elarion/art/asset.' + pin.sha256 + '.' + match[2]
    paths.set(pin.path, next)
    media.set(next, { before: pin.path, after: next, sha256: pin.sha256, bytes: pin.bytes })
  }
  const pictureIds = Object.keys(presentation.files ?? {}).sort()
  pictureIds.forEach((id, index) => paths.set(id, 'illustration-' + String(index + 1).padStart(4, '0')))
  const map = rewrite(change, paths), nextCampaign = map(campaign), nextArt = map(presentation)
  for (const [id, actor] of Object.entries(nextCampaign.actors)) actor.name = names.get(id)
  for (const [id, wardrobe] of Object.entries(nextArt.wardrobe ?? {})) {
    if (!soulId.test(id) || !names.has(id)) throw new Error('A Quest wardrobe is outside the canon roster.')
    wardrobe.actorId = id
  }
  const base = 'soul-story-r' + canon.rosterRevision + '-' + binding.release.slice(0, 8)
  const storyManifest = artifact('elarion/releases/' + base,
    { schema: 1, release: base, campaign: artifact('elarion/files/campaign', nextCampaign) })
  const end = 'soul-edition-r' + canon.rosterRevision + '-' + binding.release.slice(0, 8)
  const next = artifact('elarion/releases/' + end, { schema: 2, release: end,
    story: { kind: 'authored', release: base, manifest: storyManifest },
    presentation: artifact('elarion/files/presentation', nextArt) })
  output.set(selector, Buffer.from(canonical({ schema: 1, selected: { kind: 'authored', release: end, manifest: next } }) + '\n'))
  return { previous: binding.release, release: next.sha256, slots: Object.keys(nextCampaign.actors).sort(), actors: actors.length, media: [...media.values()] }
}


async function prepareCyber(cache, canon, output, names) {
  const world = 'uma-cyberpunk'
  const selector = 'edition/selected.json'
  const basePointer = 'campaign/base-art.json'
  const old = await readFile(join(cache, world, selector))
  const selected = unwrap(old), binding = canon.editions[world]
  if (sha(old) !== binding.release || selected.frame) throw new Error('Cyberpunk does not match its approved roster pins.')
  const safePage = /^(?:edition|campaign)\/files\/pack\.([a-f0-9]{64})\.json$/
  const read = async (pin) => {
    if (safePage.exec(pin.path)?.[1] !== pin.sha256) throw new Error('Unexpected Cyberpunk document route.')
    const bytes = await readFile(join(cache, world, pin.path))
    if (bytes.length !== pin.bytes || sha(bytes) !== pin.sha256) throw new Error('Cyberpunk document differs from its pin.')
    return unwrap(bytes)
  }
  const artifact = (folder, doc) => {
    const bytes = Buffer.from(canonical(doc) + '\n'), hash = sha(bytes)
    const path = folder + '/files/pack.' + hash + '.json'
    output.set(path, bytes)
    return { path, sha256: hash, bytes: bytes.length }
  }
  const pages = await Promise.all(selected.pages.map(read))
  const docs = Object.assign({}, ...pages), catalog = docs['edition-catalog.json']
  const active = catalog.parties.flatMap(party => party.seats)
  const seats = catalog.parties.flatMap(party => {
    const approved = binding.parties.find(entry => entry.number === party.number)
    if (!approved || approved.slots.length !== party.seats.length) throw new Error('Cyberpunk party position has no approved binding.')
    return approved.slots
  })
  const change = actorChange(active, seats, names)
  const groups = new Map(canon.placements.map(slot => [slot.soulId, slot.group]))
  const numbers = new Map()
  active.forEach((row, index) => {
    if (typeof row.speaker === 'number') {
      const speaker = 1_000_000 + index + 1
      numbers.set(row.speaker, speaker)
    }
  })
  const rewriteValue = rewrite(change, new Map(), true)
  const speakerBySoul = new Map(active.flatMap((row, index) => typeof row.speaker === 'number' ? [[seats[index], numbers.get(row.speaker)]] : []))
  // The existing dialogue protocol still uses numbers for ship officers. These values are fresh seat-local handles.
  const numericFields = new Set(['actor', 'actorId', 'sourceActorId', 'crewOrder', 'minor', 'speaker', 'outfit', 'speakers',
    'cast', 'participants', 'approvals', 'partner', 'lead', 'leads', 'ranked', 'target', 'owner'])
  const numeric = (value, field = '') => {
    if (typeof value === 'number') return numericFields.has(field) ? numbers.get(value) ?? value : value
    if (Array.isArray(value)) return value.map(item => numeric(item, field))
    if (!value || typeof value !== 'object') return value
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [field === 'lines' ? speakerBySoul.get(key) ?? key : key, numeric(item, key)]))
  }
  function renameDoc(doc) {
    return numeric(rewriteValue(doc))
  }
  function preparePage(page) {
    const rows = Object.create(null)
    for (const [path, doc] of Object.entries(page)) {
      if (path === 'source-pins.json' || path === 'edition-source.json') continue
      let target = rewriteValue(path)
      const match = /^bonds\/(\d+)\.json$/.exec(target)
      if (match && numbers.has(Number(match[1]))) target = 'bonds/' + numbers.get(Number(match[1])) + '.json'
      if (Object.hasOwn(rows, target)) throw new Error('Two Cyberpunk pages would use the same story key.')
      const value = renameDoc(doc)
      if (path === 'casting.json') {
        for (const field of ['roles', 'tastes', 'labels']) if (doc[field]) {
          value[field] = Object.fromEntries(Object.entries(doc[field]).map(([key, metadata]) =>
            [numbers.get(Number(key)) ?? rewriteValue(key), renameDoc(metadata)]))
        }
      }
      if (path === 'edition-catalog.json') {
        for (const party of value.parties) for (const seat of party.seats) {
          if (!groups.has(seat.id)) throw new Error('A Cyberpunk seat is missing a canon group.')
          seat.board = groups.get(seat.id)
          seat.name = names.get(seat.id)
        }
      }
      rows[target] = value
    }
    return rows
  }
  const nextPages = pages.map(preparePage).filter(page => Object.keys(page).length)
  const stagedCatalog = Object.assign({}, ...nextPages)['edition-catalog.json']
  if (stagedCatalog.parties.flatMap(party => party.seats).some(seat => !soulId.test(seat.id) || !seat.name) ||
      nextPages.length > 80) throw new Error('The native Cyberpunk catalog is incomplete.')
  const edition = 'soul-edition-r' + canon.rosterRevision + '-' + binding.release.slice(0, 8)
  const next = { schemaVersion: 1, campaign: 'edition', release: edition, frame: false,
    pages: nextPages.map(page => artifact('edition', page)), art: selected.art }
  const pinned = Buffer.from(canonical(next) + '\n'), release = sha(pinned)
  output.set(selector, pinned)
  output.set('edition/releases/' + edition + '.json', pinned)
  const base = unwrap(await readFile(join(cache, world, basePointer)))
  const wardrobe = await read(base)
  if (wardrobe.actors.length !== 200) throw new Error('The active Cyberpunk wardrobe is incomplete.')
  for (const actor of wardrobe.actors) {
    const id = change.ids.get(actor.edition)
    if (!id || !groups.has(id)) throw new Error('A Cyberpunk wardrobe record has no canon seat.')
    actor.actorId = id
    actor.edition = id
    actor.board = groups.get(id)
    delete actor.ranked
  }
  const pin = artifact('campaign', wardrobe)
  const nextBase = { ...pin, schemaVersion: 1, release: 'base-' + pin.sha256.slice(0, 24) }
  output.set(basePointer, Buffer.from(canonical(nextBase) + '\n'))
  const derivedPath = 'campaign/derived-media.json'
  const oldPolicy = await readFile(join(cache, world, derivedPath)).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (oldPolicy) {
    // Policy entries authorize exact approved media hashes. A new wardrobe index uses the same images.
    const policy = unwrap(oldPolicy)
    policy.base = nextBase
    output.set(derivedPath, Buffer.from(canonical(policy) + '\n'))
  }
  return { previous: binding.release, release, parties: binding.parties, actors: active.length }
}

async function main() {
  const { values } = parseArgs({ options: { ranker: { type: 'string' }, stage: { type: 'boolean' } } })
  const ranker = await realpath(resolve(values.ranker ?? 'content/authoring/ranker'))
  const canon = unwrap(await readFile(join(ranker, 'neutral-roster/editions-v2.json')))
  const names = new Map(canon.souls.map(({ id, displayName }) => [id, displayName]))
  const cache = join(ranker, 'game-releases')
  const out = join(ranker, 'soul-release-stage-v5')
  const jobs = [['uma-farm', prepareFarm], ['uma-quest', prepareQuest], ['uma-cyberpunk', prepareCyber]]
  for (const [world, make] of jobs) {
    const output = new Map()
    const info = await make(cache, canon, output, names)
    const { actors, media = [], ...binding } = info
    if (values.stage) {
      const oldBinding = canon.editions[world]
      const pack = { ...canon, editions: { ...canon.editions, [world]: { ...oldBinding, release: binding.release, ...(binding.slots && { slots: binding.slots }), ...(binding.parties && { parties: binding.parties }) } } }
      const base = world === 'uma-quest' ? 'elarion' : world === 'uma-cyberpunk' ? 'edition' : 'lanternwell'
      output.set(base + '/canon-roster-v2.json', Buffer.from(canonical(pack)))
      output.set('cutover.json', Buffer.from(canonical({ world, previous: binding.previous, release: binding.release, media })))
      for (const [path, body] of output) {
        const destination = join(out, world, path)
        await mkdir(resolve(destination, '..'), { recursive: true })
        await writeFile(destination, body, { flag: 'wx' }).catch(async error => {
          if (error.code !== 'EEXIST' || !(await readFile(destination)).equals(body)) throw error
        })
      }
    }
    console.log(JSON.stringify({ world, actors, artPaths: media.length, documents: output.size,
      predecessor: binding.previous, candidate: binding.release, staged: Boolean(values.stage) }))
  }
}

await main().catch(error => {
  console.error(error.code ? 'Game release preparation failed (' + error.code + ').' : error.message)
  process.exitCode = 1
})
