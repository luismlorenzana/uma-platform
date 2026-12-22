// Published character art is filed by the Ranker's five groups (UC60, P271):
// character-art/<world>/<group>/<category>/images/<file>. The old role folders are only ever read, until they are cleared.
import { SOURCE_BOARD_IDS } from './ranker/source-plan.mjs'

export const ART_GROUP_IDS = [...SOURCE_BOARD_IDS]
export const RETIRED_ART_FOLDERS = ['human', 'elf', 'devil', 'angel']
export const ART_FOLDER_IDS = [...ART_GROUP_IDS, ...RETIRED_ART_FOLDERS]

/**
 * Everyone in the five groups: id to { id, name, group, official }. T1 to T4 are the official Heroines. The DLC tiers and the
 * rest of a board's own franchise are parked, and their art is kept in their group too. A crossover character is in a group
 * only while a board places them.
 */
export function boardArtActors(ranker) {
  const boards = ranker?.rankerCanon?.franchiseRankings
  if (!Array.isArray(boards) || !boards.length) throw new Error('The official Ranker placements are missing')
  const actors = new Map()
  const parked = [], others = []
  for (const board of boards) {
    if (!ART_GROUP_IDS.includes(board.id)) throw new Error('The Ranker has an unknown group: ' + board.id)
    for (const { tier, slots } of board.tiers) for (const { pick } of slots) {
      if (!pick) continue
      if (!/^T[1-4]$/.test(tier)) parked.push([pick, board.id])
      else if (actors.has(pick.identity)) throw new Error('A Heroine is on two boards: ' + pick.identity)
      else actors.set(pick.identity, { id: pick.identity, name: pick.name, group: board.id, official: true })
    }
    for (const pick of [...(board.shortlist ?? []).flatMap(({ candidates }) => candidates ?? []), ...(board.notUsing ?? [])]) {
      if (pick.franchise === board.franchise) others.push([pick, board.id])
    }
  }
  for (const [{ identity, name }, group] of [...parked, ...others]) {
    if (identity && !actors.has(identity)) actors.set(identity, { id: identity, name, group, official: false })
  }
  return actors
}

const folderPath = /^character-art\/(uma-[a-z]+)\/([a-z]+)\/([a-z-]+)\/(.+)$/
const compact = value => String(value ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '')

/**
 * Who an unlisted file is named after: her name, then the outfit. An official Heroine comes before a parked character of the
 * same name. Null when two share the name, undefined when it is nobody's.
 */
export function ownerByName(actors) {
  const rosters = [true, false].map(official => {
    const names = new Map()
    for (const actor of actors.values()) if (actor.official === official) for (const token of new Set([compact(actor.id), compact(actor.name)])) {
      names.set(token, names.has(token) ? null : actor)
    }
    return names
  })
  return file => {
    const words = file.replace(/\.[a-f0-9]{16}\.(?:png|webp)$/, '').replace(/^character-sprites-/, '').split('-').filter(Boolean)
    for (const names of rosters) for (let length = words.length; length; length--) {
      const actor = names.get(words.slice(0, length).join(''))
      if (actor !== undefined) return actor
    }
  }
}

/**
 * Plans the refiling; it writes nothing. `catalogs` and `layouts` are the live indexes by key, `objects` every live object by
 * key, `owners` a Heroine's id for each unlisted file whose name doesn't settle it.
 */
export function regroupArt({ actors, catalogs, layouts, objects, owners = {} }) {
  const targets = new Map(), next = new Map(), byName = ownerByName(actors)
  const rehome = (path, actor) => {
    const [, world, folder, category, file] = folderPath.exec(path) ?? []
    if (!ART_FOLDER_IDS.includes(folder)) throw new Error('Not a published character picture: ' + path)
    const to = `character-art/${world}/${actor.group}/${category}/${file}`
    if (to !== path) targets.set(path, to)
    return to
  }
  const emptied = key => RETIRED_ART_FOLDERS.includes(folderPath.exec(key)[2])
  const ordered = [...catalogs].sort(([a], [b]) => Number(emptied(a)) - Number(emptied(b)))
  for (const [key] of ordered) next.set(key, { schemaVersion: 1, kind: 'uma-art-catalog', assets: [] })
  for (const [key, catalog] of ordered) {
    if (catalog?.schemaVersion !== 1 || catalog.kind !== 'uma-art-catalog' || !Array.isArray(catalog.assets)) {
      throw new Error('A published album is invalid: ' + key)
    }
    if (catalog.recipe?.bases?.length) throw new Error('Refile this expression recipe with a refresh first: ' + key)
    for (const asset of catalog.assets) {
      const actor = actors.get(asset.actorId)
      if (!actor) throw new Error('An album lists someone who is in no group: ' + key)
      const path = rehome('character-art/' + asset.path, actor).slice('character-art/'.length)
      const home = 'character-art/' + path.split('/').slice(0, 3).join('/') + '/index.json'
      if (!next.has(home)) next.set(home, { schemaVersion: 1, kind: 'uma-art-catalog', assets: [] })
      const { assets } = next.get(home), same = assets.find(item => item.path === path)
      if (!same) assets.push({ ...asset, path })
      else if (same.sha256 !== asset.sha256 || same.actorId !== asset.actorId) throw new Error('Two pictures share a name: ' + path)
    }
  }
  const listed = new Set([...catalogs.values()].flatMap(catalog => catalog.assets.map(asset => 'character-art/' + asset.path)))
  const ungrouped = new Set(), unclear = new Set()
  const settle = path => {
    if (listed.has(path) || targets.has(path)) return
    const [, , folder, , rest] = folderPath.exec(path)
    const actor = owners[path] ? actors.get(owners[path]) : byName(rest.split('/').at(-1))
    if (owners[path] && !actor) throw new Error('An owner given by hand is in no group: ' + path)
    if (actor) rehome(path, actor)
    else if (actor === null) unclear.add(path)
    else if (RETIRED_ART_FOLDERS.includes(folder)) ungrouped.add(path)
  }
  const images = [...objects.keys()].filter(path => ART_FOLDER_IDS.includes(folderPath.exec(path)?.[2]) && path.includes('/images/'))
  images.forEach(settle)
  const nextLayouts = new Map([...layouts].map(([key, layout]) => {
    const taken = new Set()
    const moves = layout.moves.map(move => {
      settle(move.to)
      const to = targets.get(move.to) ?? move.to
      if (taken.has(to)) throw new Error('Two earlier paths lead to one picture: ' + to)
      taken.add(to)
      return { ...move, to }
    })
    return [key, { ...layout, moves }]
  }))
  const copies = [...targets].filter(([from]) => objects.has(from)).map(([from, to]) => {
    const { generation, size, md5Hash } = objects.get(from), there = objects.get(to)
    if (there && (there.md5Hash !== md5Hash || Number(there.size) !== Number(size))) throw new Error('Another picture is already at ' + to)
    return { from, to, generation, md5Hash, size: Number(size), done: !!there }
  })
  if (new Set(copies.map(copy => copy.to)).size !== copies.length) throw new Error('Two pictures would land on one path')
  const missing = [...listed].filter(path => !objects.has(path))
  if (missing.length) throw new Error(missing.length + ' listed pictures are missing, the first ' + missing[0])
  const retiredFiles = [...objects.keys()].filter(path => RETIRED_ART_FOLDERS.includes(folderPath.exec(path)?.[2]) && !path.includes('/images/'))
  return { copies, catalogs: next, layouts: nextLayouts, ungrouped: [...ungrouped], unclear: [...unclear], retiredFiles }
}

/** An approval pins the object it approved. The copy is another object with the same bytes, so its pin names the copy. */
export function repinApprovals(catalogs, objects) {
  let pins = 0
  for (const { assets } of catalogs.values()) for (const asset of assets) {
    if (!asset.directApproval) continue
    const live = objects.get('character-art/' + asset.path)
    if (!live || live.md5Hash !== asset.directApproval.md5Hash || Number(live.size) !== asset.bytes) {
      throw new Error('An approved picture no longer has its approved bytes: ' + asset.path)
    }
    if (asset.directApproval.generation === live.generation) continue
    asset.directApproval = { ...asset.directApproval, generation: live.generation }
    pins++
  }
  return pins
}

/** What the live albums already settle: each listed picture's owner, and the filed pictures that no album lists any more. */
export function publishedArt(world, layout, albums) {
  const owners = {}, listed = new Set(), pending = new Set(layout.pending ?? [])
  for (const { assets } of albums) for (const asset of assets) {
    owners[world + '/' + asset.path.split('/').at(-1)] = asset.actorId
    listed.add('character-art/' + asset.path)
  }
  return { owners, replaced: layout.moves.filter(({ from, to }) => !pending.has(from) && !listed.has(to)).map(({ from }) => from) }
}
