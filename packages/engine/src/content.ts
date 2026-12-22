import type { ArtIndex } from './art.js'
import { ANYONE, isGame, isPieceId, personPiece, placePiece, SOURCES, type CastId, type Game, type HeroineId, type PieceId, type PlaceId, type Source } from './ids.js'
import { partOf, type Pack, type PackRef, type PartFile, type Piece, type PieceKind } from './pack.js'
import { checkScene, type Problem } from './read.js'
import { unknownTokens } from './player.js'
import { isFriendOnly, isHeld, isRomance, type Hold, type Person, type Place } from './scene.js'
import type { SoundIndex } from './sound.js'

/** Reads a file by its path. The device's reads through the signed-in API and keeps what it read. */
export type ReadFile = (path: string) => Promise<Uint8Array>

/** What a layer's pointer says: the release it's on now. */
export interface Pointer { schema: 1; pack: PackRef }

export class ContentTrouble extends Error {
  constructor(message: string, readonly kind: 'missing' | 'damaged' | 'offline' = 'damaged') {
    super(message)
    this.name = 'ContentTrouble'
  }
}

const HEX = /^[a-f0-9]{64}$/
const RELEASE = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/
const PATH = /^files\/[a-z0-9]+(?:[._-][a-z0-9]+)*\.[a-f0-9]{64}\.(?:json|webp|png|avif|svg|mp3|ogg)$/
const damaged = (what: string): never => { throw new ContentTrouble(`${what} can't be read.`) }

export const packPath = (ref: PackRef): string => `packs/${ref.release}.${ref.sha256}.json`
export const pointerPath = (source: Source): string => `${source}.json`

export function parseRef(value: unknown): PackRef {
  const row = value as Partial<PackRef> | null
  if (typeof row?.release !== 'string' || row.release.length > 64 || !RELEASE.test(row.release) || typeof row.sha256 !== 'string' || !HEX.test(row.sha256)) return damaged('This release')
  return { release: row.release, sha256: row.sha256 }
}
export function parsePointer(value: unknown): Pointer {
  const row = value as Partial<Pointer> | null
  if (row?.schema !== 1) return damaged('The content pointer')
  return { schema: 1, pack: parseRef(row.pack) }
}
export function parsePack(value: unknown): Pack {
  const row = value as Partial<Pack> | null
  if (row?.schema !== 1 || !isGame(row.game) || !SOURCES.includes(row.source as Source) || typeof row.release !== 'string' || !RELEASE.test(row.release) ||
    !row.parts || typeof row.parts !== 'object') return damaged('This pack')
  for (const [name, part] of Object.entries(row.parts)) {
    if (!isPieceId(name) || !part || !PATH.test(part.path) || !HEX.test(part.sha256) || !part.path.includes(part.sha256) ||
      !Number.isSafeInteger(part.bytes) || part.bytes < 0 || !Number.isSafeInteger(part.pieces) || part.pieces < 0) return damaged(`This pack's "${name}" part`)
  }
  return { ...row, ...(row.previous && { previous: parseRef(row.previous) }) } as Pack
}
export function parsePart(value: unknown, source: Source): Piece[] {
  const row = value as Partial<PartFile> | null
  if (row?.schema !== 1 || !Array.isArray(row.pieces)) return damaged('A part of this pack')
  for (const piece of row.pieces) {
    if (!piece || !isPieceId(piece.id) || typeof piece.kind !== 'string' || piece.source !== source || !piece.data || typeof piece.data !== 'object') return damaged('A piece of this pack')
  }
  return row.pieces
}

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes)
const json = (bytes: Uint8Array): unknown => { try { return JSON.parse(text(bytes)) } catch { return damaged('A content file') } }
export async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** One immutable release, opened. Parts are read when a piece in them is first wanted. */
export interface Layer {
  source: Source
  ref: PackRef
  pack: Pack
  part(name: string): Promise<ReadonlyMap<PieceId, Piece>>
  find(id: PieceId): Promise<Piece | undefined>
  art(): Promise<ArtIndex | undefined>
  sound(): Promise<SoundIndex | undefined>
}
/** Parts that are indexes of files, not pieces. */
const INDEXES = ['art', 'sound']

export async function openLayer(ref: PackRef, read: ReadFile, game: Game): Promise<Layer> {
  const checked = async (path: string, hash: string) => {
    const bytes = await read(path)
    if (await sha256(bytes) !== hash) return damaged('A content file')
    return bytes
  }
  const pack = parsePack(json(await checked(packPath(ref), ref.sha256)))
  if (pack.game !== game || pack.release !== ref.release) damaged('This pack')
  const open = new Map<string, Promise<ReadonlyMap<PieceId, Piece>>>()
  const part = (name: string) => {
    const known = open.get(name)
    if (known) return known
    const file = Object.hasOwn(pack.parts, name) ? pack.parts[name] : undefined
    const loading = file
      ? checked(file.path, file.sha256).then((bytes) => new Map(parsePart(json(bytes), pack.source).map((p) => [p.id, p])))
      : Promise.resolve(new Map<PieceId, Piece>())
    open.set(name, loading)
    // A failed read is tried again next time.
    loading.catch(() => { if (open.get(name) === loading) open.delete(name) })
    return loading
  }
  async function index<T extends ArtIndex | SoundIndex>(name: string): Promise<T | undefined> {
    const file = pack.parts[name]
    if (!file) return undefined
    const found = json(await checked(file.path, file.sha256)) as T
    return found?.schema === 1 && found.source === pack.source && found.files && typeof found.files === 'object' ? found : damaged("This pack's files")
  }
  return {
    source: pack.source, ref, pack, part,
    find: async (id) => { const name = partOf(id, pack.parts); return name && !INDEXES.includes(name) ? (await part(name)).get(id) : undefined },
    art: () => index<ArtIndex>('art'),
    sound: () => index<SoundIndex>('sound'),
  }
}

const HOLD = 'hold/stand-in'
/** Where a piece names whose road it is. Only these change hands; a line that happens to say "anyone" doesn't. */
const WHOSE = new Set(['say', 'move', 'subject', 'when', 'earn', 'cast'])

/** The borrowed road, made out to her: the same words, with her id wherever it named nobody's. */
export function lend(piece: Piece, to: HeroineId): Piece {
  const mine = (text: string) => (text === ANYONE ? to
    : text.startsWith(`heroine/${ANYONE}/`) ? `heroine/${to}/${text.slice(9 + ANYONE.length)}`
      : text.startsWith(`fact/${ANYONE}.`) ? `fact/${to}.${text.slice(6 + ANYONE.length)}` : text)
  const walk = (value: unknown, whose: boolean): unknown => {
    if (typeof value === 'string') return whose ? mine(value) : value
    if (Array.isArray(value)) return value.map((v) => walk(v, whose))
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, WHOSE.has(k))]))
    return value
  }
  return { ...piece, id: mine(piece.id), heroine: to, data: walk(piece.data, false) as Piece['data'] }
}

/** The content a game plays on: her authored piece, else her stand-in, else the road anyone can borrow. */
export interface Library {
  layers: readonly Layer[]
  find<K extends PieceKind>(id: PieceId, kind: K): Promise<Piece<K> | undefined>
  /** Every version of a piece there is, best first. */
  versions(id: PieceId): Promise<Piece[]>
  /** Every id under a name, such as `heroine/<id>`, with who made the piece that answers. */
  list(prefix: string): Promise<{ id: PieceId; kind: PieceKind; source: Source }[]>
  person(id: CastId): Promise<Person | undefined>
  place(id: PlaceId): Promise<Place | undefined>
  /** Everyone who can be met. Known once {@link Library.meet} has read the names. */
  heroines(): readonly HeroineId[]
  /** She's a friend and never more, unless the pack clears her by name. True for everyone when a pack has no rule. */
  friendsOnly(heroine: HeroineId): boolean
  meet(): Promise<void>
}

export function openLibrary(standIn: Layer | undefined, authored: Layer | undefined): Library {
  const layers = [authored, standIn].filter((l): l is Layer => !!l)
  const split = (id: PieceId) => { const [kind, who, ...rest] = id.split('/'); return kind === 'heroine' && who && who !== ANYONE ? { who, name: rest.join('/') } : undefined }
  const lends = !!standIn && Object.hasOwn(standIn.pack.parts, `heroine/${ANYONE}`)

  /** Who the stand-ins are held back from. A pack that doesn't say who its road isn't for lends it to nobody. */
  async function hold(): Promise<Hold | undefined> {
    if (!standIn) return undefined
    const piece = await standIn.find(HOLD) as { kind: string; data: unknown } | undefined
    const data = piece?.kind === 'hold' ? piece.data as Partial<Hold> : undefined
    if (!Array.isArray(data?.heroines) || !Array.isArray(data.serves)) return undefined
    // A pack that doesn't say who is cleared clears nobody.
    return { ...data, cleared: Array.isArray(data.cleared) ? data.cleared : [] } as Hold
  }
  /** The rule, read once. Undefined when a pack has none, or when it can't be read, and then it's tried again next time. */
  let reading: Promise<Hold | undefined> | undefined
  const rules = () => (reading ??= hold().catch(() => { reading = undefined; return undefined }))
  /** Nothing past friendship is ever found for a friend, in either layer (UC68). With no rule to go by, that's everyone. */
  async function kept(id: PieceId): Promise<boolean> {
    // `anyone` too: the borrowed road is lent from the pack itself, so nothing needs to find its romance by that name.
    const [kind, who, ...rest] = id.split('/')
    if (kind !== 'heroine' || !who || !isRomance(rest.join('/'))) return false
    const rule = await rules()
    return !rule || isFriendOnly(rule, who)
  }
  async function borrowed(id: PieceId): Promise<Piece | undefined> {
    const her = split(id)
    const rule = her && lends && await hold()
    if (!her || !rule || isHeld(rule, her.who, her.name)) return undefined
    const piece = await standIn!.find(`heroine/${ANYONE}/${her.name}`)
    return piece && lend(piece, her.who)
  }
  const sources = (id: PieceId) => [...layers.map((l) => () => l.find(id)), () => borrowed(id)]

  const find = async <K extends PieceKind>(id: PieceId, kind: K) => {
    if (await kept(id)) return undefined
    let trouble: unknown
    for (const look of sources(id)) {
      try {
        const piece = await look()
        if (piece?.kind === kind) return piece as Piece<K>
      } catch (error) { trouble ??= error } // An authored part that won't open still leaves her stand-in.
    }
    if (trouble) throw trouble
    return undefined
  }
  const list = async (prefix: string) => {
    const rows = new Map<PieceId, { id: PieceId; kind: PieceKind; source: Source }>()
    const add = (piece: Piece) => { if ((piece.id === prefix || piece.id.startsWith(`${prefix}/`)) && !rows.has(piece.id)) rows.set(piece.id, { id: piece.id, kind: piece.kind, source: piece.source }) }
    for (const layer of layers) {
      const names = Object.keys(layer.pack.parts).filter((n) => !INDEXES.includes(n) && (n === prefix || n.startsWith(`${prefix}/`)))
      const above = partOf(prefix, layer.pack.parts)
      if (above && !INDEXES.includes(above) && !names.includes(above)) names.push(above)
      for (const name of names) for (const piece of (await layer.part(name)).values()) add(piece)
    }
    const her = split(prefix)
    const rule = her && lends && await hold()
    if (her && rule) for (const piece of (await standIn!.part(`heroine/${ANYONE}`)).values()) {
      if (!isHeld(rule, her.who, piece.id.slice(9 + ANYONE.length))) add({ ...piece, id: `heroine/${her.who}/${piece.id.slice(9 + ANYONE.length)}` })
    }
    const free = await Promise.all([...rows.keys()].map(kept))
    return [...rows.values()].filter((_, i) => !free[i])
  }

  const withRoads = new Set(layers.flatMap((l) => Object.keys(l.pack.parts).flatMap((n) => split(n)?.who ?? [])))
  let met: readonly HeroineId[] = [...withRoads].sort()
  /** Undefined until the rule has been read, and while it can't be. */
  let rule: Hold | undefined
  return {
    layers, find, list,
    versions: async (id) => (await kept(id) ? [] : await Promise.all(sources(id).map((look) => look().catch(() => undefined)))).filter((p): p is Piece => !!p),
    person: async (id) => (await find(personPiece(id), 'person'))?.data,
    place: async (id) => (await find(placePiece(id), 'place'))?.data,
    heroines: () => met,
    friendsOnly: (heroine) => !rule || isFriendOnly(rule, heroine),
    meet: async () => {
      const all = new Set(withRoads)
      rule = await rules()
      if (lends && await hold().catch(() => undefined)) {
        for (const { id, kind } of await list('person').catch(() => [])) {
          const who = id.slice(7)
          if (kind === 'person' && who !== ANYONE && (await find(id, 'person').catch(() => undefined))?.data.party !== undefined) all.add(who)
        }
      }
      // A pack with a road and nobody to walk it is still worth trying.
      met = all.size ? [...all].sort() : lends ? [ANYONE] : []
    },
  }
}

/** Everything wrong with a pack's pieces, in words its author can act on. */
export function checkPieces(pieces: readonly Piece[], others: readonly Piece[] = []): Problem[] {
  const found: Problem[] = []
  const all = new Map([...others, ...pieces].map((p) => [p.id, p]))
  if (new Set(pieces.map((p) => p.id)).size !== pieces.length) {
    const seen = new Set<string>()
    for (const p of pieces) { if (seen.has(p.id)) found.push({ piece: p.id, at: 'id', says: 'is used twice' }); seen.add(p.id) }
  }
  const known = { cast: (id: CastId) => all.has(personPiece(id)), place: (id: PlaceId) => all.has(placePiece(id)) }
  for (const piece of pieces) {
    if (!isPieceId(piece.id)) found.push({ piece: String(piece.id), at: 'id', says: 'is not a piece id' })
    if (piece.kind === 'scene') found.push(...checkScene(piece.id, (piece as Piece<'scene'>).data, known))
    if (piece.kind === 'line') for (const token of unknownTokens((piece as Piece<'line'>).data.line ?? '')) found.push({ piece: piece.id, at: 'line', says: `nothing fills {${token}}` })
    if ((piece.kind === 'person' || piece.kind === 'place') && !(piece as Piece<'person'>).data.name?.trim()) found.push({ piece: piece.id, at: 'name', says: 'is missing' })
  }
  return found
}

/** Packs pieces into the files a game serves. The same input always gives the same bytes. */
export async function buildPack(input: { game: Game; source: Source; release: string; previous?: PackRef; pieces: readonly Piece[]; art?: ArtIndex; sound?: SoundIndex }): Promise<{ ref: PackRef; files: Map<string, Uint8Array> }> {
  const files = new Map<string, Uint8Array>()
  const parts: Pack['parts'] = {}
  const bytes = (value: unknown) => new TextEncoder().encode(`${JSON.stringify(value)}\n`)
  const add = async (name: string, value: unknown, pieces: number) => {
    const body = bytes(value)
    const hash = await sha256(body)
    const path = `files/${name.replaceAll('/', '-')}.${hash}.json`
    files.set(path, body)
    parts[name] = { path, sha256: hash, bytes: body.byteLength, pieces }
  }
  const groups = new Map<string, Piece[]>()
  for (const piece of [...input.pieces].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    if (piece.source !== input.source) throw new Error(`${piece.id} is ${piece.source}, and this pack is ${input.source}`)
    const [first, second] = piece.id.split('/')
    const name = (first === 'heroine' || first === 'party') && second ? `${first}/${second}` : first!
    groups.set(name, [...(groups.get(name) ?? []), piece])
  }
  for (const name of INDEXES) if (groups.has(name)) throw new Error(`"${name}" is an index of files, not a piece`)
  for (const [name, pieces] of groups) await add(name, { schema: 1, pieces } satisfies PartFile, pieces.length)
  if (input.art) await add('art', input.art, Object.keys(input.art.files).length)
  if (input.sound) await add('sound', input.sound, Object.keys(input.sound.files).length)
  const pack: Pack = { schema: 1, game: input.game, source: input.source, release: input.release, ...(input.previous && { previous: input.previous }), parts }
  const manifest = bytes(parsePack(pack))
  const ref = { release: input.release, sha256: await sha256(manifest) }
  files.set(packPath(ref), manifest)
  files.set(pointerPath(input.source), bytes({ schema: 1, pack: ref } satisfies Pointer))
  return { ref, files }
}

/** Reads from files in memory: tests, and the invented pack every game carries. */
export const memoryFiles = (...sets: ReadonlyMap<string, Uint8Array>[]): ReadFile => async (path) => {
  for (const files of sets) { const bytes = files.get(path); if (bytes) return bytes }
  throw new ContentTrouble(`${path} isn't here.`, 'missing')
}

export async function readPointer(read: ReadFile, source: Source): Promise<PackRef | undefined> {
  try { return parsePointer(json(await read(pointerPath(source)))).pack } catch (error) {
    if (error instanceof ContentTrouble && error.kind === 'missing') return undefined
    throw error
  }
}
