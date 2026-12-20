// The Ranker's state (RK1, AP16): one file a board, the profiles, each game's enemy casting (P193) and the plan, in the
// store. A save names the revision it started from; a different stored revision, or another save landing between the read
// and the write, is a conflict the page resolves by reloading it. Every save rewrites the plan. An enemy board saved before
// P192 is read on its new scale (A and B unranked) and written that way on its next save.
import {
  BOARDS, CANON_PATH, CAST_GAMES, ENEMY_RANK_GAMES, boardsWithCanon, emptyBoard, emptyCast, emptyEnemyRankBoard, emptyProfiles, emptyQuest,
  CYBERPUNK_PARTIES_PATH, canonEntries, cyberpunkPartyRanks, emptyCyberpunkParties, parseCyberpunkParties, pruneCyberpunkParties, validateCyberpunkParties,
  isActiveCyberpunkParty, enemyRankCandidates, enemyRankPath, identities, identityByOutfit, outfitIndex, parseBoard, parseCast, parseEnemyRankBoard, parseProfiles, parseQuestCast, parseRankerCanon,
  pools, profileProblems, pruneCanonRelationships, questAnchors, questCandidates, questUsed, rankedIdentities, retireTiers, tierPlan, validateCanonCatalog, validateCanonRelationshipChanges,
  type BoardId, type BoardState, type BoardStates, type CastGame, type EnemyCast, type QuestCast, type RankerCanon, type TierCatalog, type UmaProfiles,
  type CyberpunkParties, type EnemyRankBoard, type EnemyRankData, type EnemyRankGame,
} from '@uma-platform/tiers'
import { ENEMY_AUTHORING_PATH, parseEnemyAuthoring, parseEnemyExclusions, parseEnemyPicks, withEnemyRanking } from '@uma-platform/tiers'
import { ABSENT, type BlobStore } from '../../store/blob-store'

export class RankerConflict extends Error {
  constructor(readonly current: unknown) { super('This changed since it was loaded. Reload it before saving.') }
}
export class RankerInvalid extends Error {}

const encoder = new TextEncoder(), decoder = new TextDecoder()
const json = (value: unknown) => encoder.encode(`${JSON.stringify(value, null, 2)}\n`)
const parse = (bytes: Uint8Array): unknown => JSON.parse(decoder.decode(bytes)) as unknown

export const boardPath = (id: BoardId) => `boards/${id}.json`
export const PROFILES = 'profiles.json'
export const castPath = (game: CastGame) => `casts/${game}.json`
export const QUEST_CAST = 'casts/quest.json'
export const PLAN = 'plan.json'

/** Ids a board's entries may name: outfits on Playable Umas, characters on Uma NPCs, units elsewhere (AP16). */
function knownIds(board: BoardId, catalog: TierCatalog): Set<string> {
  if (board === 'umas') return new Set([...outfitIndex(catalog).keys()].map(String))
  if (board === 'npcs') return new Set(catalog.umas.map((u) => u.id))
  return new Set(catalog.enemies.map((u) => u.id))
}

export class RankerStore {
  constructor(private readonly blobs: BlobStore, private readonly now: () => Date = () => new Date(),
    private readonly questBlobs = blobs, private readonly previewBlobs = blobs) {}

  async board(id: BoardId): Promise<{ state: BoardState; generation: string }> {
    const blob = await this.blobs.read(boardPath(id))
    return blob ? { state: parseBoard(retireTiers(parse(blob.bytes)), id), generation: blob.generation } : { state: emptyBoard(id), generation: ABSENT }
  }
  async boards(): Promise<BoardStates> {
    return Object.fromEntries(await Promise.all(BOARDS.map(async (b) => [b.id, (await this.board(b.id)).state] as const))) as BoardStates
  }
  async profiles(): Promise<{ profiles: UmaProfiles; generation: string }> {
    const blob = await this.blobs.read(PROFILES)
    return blob ? { profiles: parseProfiles(parse(blob.bytes)), generation: blob.generation } : { profiles: emptyProfiles(), generation: ABSENT }
  }

  /** Saves a board the page edited from `value.revision`; the stored copy gets the next revision. */
  async saveBoard(id: BoardId, value: unknown, catalog: TierCatalog): Promise<BoardState> {
    if (id === 'umas' && (await this.canon()).canon) throw new RankerInvalid('Edit Uma rankings from the Ranker home.')
    let requested: BoardState
    try { requested = parseBoard(value, id) } catch (error) { throw new RankerInvalid((error as Error).message) }
    const ids = knownIds(id, catalog), units = new Map(catalog.enemies.map((u) => [u.id, u]))
    if (requested.entries.some((e) => !ids.has(e.id))) throw new RankerInvalid('An entry names something this board doesn’t rank. No changes were saved.')
    const franchise = BOARDS.find((b) => b.id === id)?.franchise
    if (requested.out?.some((m) => units.get(m)?.franchise !== franchise)) throw new RankerInvalid('Only this board’s own units can be left out.')
    const current = await this.board(id)
    if (current.state.revision !== requested.revision) throw new RankerConflict(current.state)
    const saved: BoardState = { ...requested, revision: requested.revision + 1, updatedAt: this.now().toISOString() }
    if (await this.blobs.write(boardPath(id), json(saved), current.generation) === null) throw new RankerConflict((await this.board(id)).state)
    return saved
  }

  /** Saves the profiles edited from `value.revision` (the owner's default-outfit picks; the sisters are Claude's). */
  async saveProfiles(value: unknown, catalog: TierCatalog): Promise<UmaProfiles> {
    let requested: UmaProfiles
    try { requested = parseProfiles(value) } catch (error) { throw new RankerInvalid((error as Error).message) }
    const problems = profileProblems(requested, catalog)
    if (problems.length) throw new RankerInvalid(problems.join(' '))
    const current = await this.profiles()
    if (current.profiles.revision !== requested.revision) throw new RankerConflict(current.profiles)
    const saved: UmaProfiles = { ...requested, revision: requested.revision + 1, updatedAt: this.now().toISOString() }
    if (await this.blobs.write(PROFILES, json(saved), current.generation) === null) throw new RankerConflict((await this.profiles()).profiles)
    return saved
  }

  async cast(game: CastGame): Promise<{ cast: EnemyCast; generation: string }> {
    const blob = await this.blobs.read(castPath(game))
    return blob ? { cast: parseCast(parse(blob.bytes), game), generation: blob.generation } : { cast: emptyCast(game), generation: ABSENT }
  }
  async casts(): Promise<Record<CastGame, EnemyCast>> {
    return Object.fromEntries(await Promise.all(CAST_GAMES.map(async (g) => [g, (await this.cast(g)).cast] as const))) as Record<CastGame, EnemyCast>
  }

  /**
   * Saves a game's casting edited from `value.revision` (P193): every pick must be an enemy of the catalog, and the file's
   * own checks (factions, three Sub-bosses, nobody cast twice) hold.
   */
  async saveCast(game: CastGame, value: unknown, catalog: TierCatalog): Promise<EnemyCast> {
    let requested: EnemyCast
    try { requested = parseCast(value, game) } catch (error) { throw new RankerInvalid((error as Error).message) }
    const units = new Set(catalog.enemies.map((u) => u.id))
    if (requested.umas.some((e) => [e.boss, ...e.subBosses].some((u) => u !== null && !units.has(u)))) throw new RankerInvalid('A slot names an enemy the catalog doesn’t have. No changes were saved.')
    const current = await this.cast(game)
    if (current.cast.revision !== requested.revision) throw new RankerConflict(current.cast)
    const saved: EnemyCast = { ...requested, revision: requested.revision + 1, updatedAt: this.now().toISOString() }
    if (await this.blobs.write(castPath(game), json(saved), current.generation) === null) throw new RankerConflict((await this.cast(game)).cast)
    return saved
  }

  async quest(): Promise<{ cast: QuestCast | null; generation: string }> {
    const blob = await this.questBlobs.read(QUEST_CAST)
    return blob ? { cast: parseQuestCast(parse(blob.bytes)), generation: blob.generation } : { cast: null, generation: ABSENT }
  }

  async canon(): Promise<{ canon: RankerCanon | null; generation: string }> {
    const blob = await this.questBlobs.read(CANON_PATH)
    return blob ? { canon: parseRankerCanon(parse(blob.bytes)), generation: blob.generation } : { canon: null, generation: ABSENT }
  }

  /** The app edits the published lanes; the original candidate list, art batches and source provenance stay with them. */
  async saveCanon(value: unknown, catalog: TierCatalog): Promise<RankerCanon> {
    const current = await this.canon()
    if (!current.canon) throw new RankerInvalid('The initial canon has not been published.')
    if (typeof value !== 'object' || value === null || !('revision' in value) || !('state' in value)) {
      throw new RankerInvalid('Expected a canon revision and its ranking state.')
    }
    if (value.revision !== current.canon.revision) throw new RankerConflict(current.canon)
    let next: RankerCanon
    try {
      const state = value.state && typeof value.state === 'object' && !Array.isArray(value.state)
        ? { franchiseRankings: current.canon.state.franchiseRankings, franchiseExcluded: current.canon.state.franchiseExcluded,
          relationshipPicks: current.canon.state.relationshipPicks, ...value.state }
        : value.state
      const { profiles } = await this.profiles()
      const uma = [...new Set([...current.canon.candidates.uma, ...identityByOutfit(catalog, profiles).keys()].map(String))]
      next = parseRankerCanon({ ...current.canon, candidates: { ...current.canon.candidates, uma }, state,
        revision: current.canon.revision + 1, publishedAt: this.now().toISOString() })
      validateCanonCatalog(next, catalog, profiles, current.canon.state)
      validateCanonRelationshipChanges(current.canon.state.links, next.state.links)
      next = pruneCanonRelationships(next, catalog, profiles)
    } catch (error) {
      throw new RankerInvalid((error as Error).message)
    }
    if (await this.questBlobs.write(CANON_PATH, json(next), current.generation) === null) throw new RankerConflict((await this.canon()).canon)
    await this.reconcileCyberpunkParties(catalog)
    return next
  }

  async saveQuest(value: unknown, catalog: TierCatalog): Promise<QuestCast> {
    let requested: QuestCast
    try { requested = parseQuestCast(value) } catch (error) { throw new RankerInvalid((error as Error).message) }
    const current = await this.quest()
    if ((current.cast?.revision ?? 0) !== requested.revision) throw new RankerConflict(current.cast ?? emptyQuest())
    const [{ profiles }, boards, { canon }] = await Promise.all([this.profiles(), this.boards(), this.canon()])
    const anchors = new Set(identities(catalog, profiles).map(({ id }) => id))
    const known = new Set([...catalog.umas, ...catalog.enemies].map(({ id }) => id))
    if (requested.parties.some(({ uma }) => !anchors.has(uma)) || Object.keys(requested.categories).some((id) => !known.has(id))) {
      throw new RankerInvalid('The Quest cast or categories name an unknown character.')
    }
    const used = questUsed(requested)
    const previousPicks = questUsed(current.cast ?? emptyQuest())
    const active = questAnchors(rankedIdentities(catalog, boardsWithCanon(boards, canon), profiles))
    if (active.some(({ uma }) => used.has(uma.id) && !previousPicks.has(uma.id))) {
      throw new RankerInvalid('A party’s Uma cannot also fill a Quest slot.')
    }
    const saved = { ...requested, revision: requested.revision + 1, updatedAt: this.now().toISOString() }
    if (await this.questBlobs.write(QUEST_CAST, json(saved), current.generation) === null) {
      throw new RankerConflict((await this.quest()).cast ?? emptyQuest())
    }
    return saved
  }

  private async enemyRankBoard(game: EnemyRankGame) {
    const blob = await this.previewBlobs.read(enemyRankPath(game))
    return blob ? { board: parseEnemyRankBoard(parse(blob.bytes), game), generation: blob.generation } :
      { board: emptyEnemyRankBoard(game), generation: ABSENT }
  }

  async enemyRankBoards(): Promise<Record<EnemyRankGame, EnemyRankBoard>> {
    return Object.fromEntries(await Promise.all(ENEMY_RANK_GAMES.map(async (game) => [game, (await this.enemyRankBoard(game)).board] as const))) as
      Record<EnemyRankGame, EnemyRankBoard>
  }

  private async enemyRankPool(game: EnemyRankGame, catalog: TierCatalog) {
    const localPreview = this.questBlobs !== this.blobs
    const [raw, { profiles }, { canon }, { cast }, referenceCanon, referenceCast] = await Promise.all([
      this.boards(), this.profiles(), this.canon(), this.quest(),
      localPreview ? this.blobs.read(CANON_PATH) : null, localPreview ? this.blobs.read(QUEST_CAST) : null,
    ])
    const ranked = canon ?? (referenceCanon && parseRankerCanon(parse(referenceCanon.bytes)))
    const boards = boardsWithCanon(raw, ranked)
    const pool = pools(catalog, boards, profiles)
    return enemyRankCandidates(game, catalog, boards, pool, questCandidates(catalog, boards, profiles, pool),
      ranked, [cast, referenceCast && parseQuestCast(parse(referenceCast.bytes))])
  }

  async enemyRankData(game: EnemyRankGame, catalog: TierCatalog): Promise<EnemyRankData> {
    const [{ board }, candidates] = await Promise.all([this.enemyRankBoard(game), this.enemyRankPool(game, catalog)])
    return { board, candidates }
  }

  async saveEnemyRanks(game: EnemyRankGame, value: unknown, catalog: TierCatalog): Promise<EnemyRankBoard> {
    let requested: EnemyRankBoard
    try { requested = parseEnemyRankBoard(value, game) } catch (error) { throw new RankerInvalid((error as Error).message) }
    const current = await this.enemyRankBoard(game)
    if (requested.revision !== current.board.revision) throw new RankerConflict(current.board)
    const eligible = new Set((await this.enemyRankPool(game, catalog)).filter(({ eligible }) => eligible).map(({ id }) => id))
    if (Object.entries(requested.slots).some(([key, pick]) => pick && pick.id !== current.board.slots[key]?.id && !eligible.has(pick.id))) {
      throw new RankerInvalid('An enemy rank names an unknown or unavailable character.')
    }
    const saved = { ...requested, revision: current.board.revision + 1 }
    if (await this.previewBlobs.write(enemyRankPath(game), json(saved), current.generation) === null) {
      throw new RankerConflict((await this.enemyRankBoard(game)).board)
    }
    return saved
  }

  private async enemyAuthoringSnapshot() {
    const blob = await this.previewBlobs.read(ENEMY_AUTHORING_PATH)
    return blob ? { board: parseEnemyAuthoring(parse(blob.bytes)), generation: blob.generation } : null
  }

  async enemyAuthoringData(catalog: TierCatalog) {
    const saved = await this.enemyAuthoringSnapshot()
    if (!saved) return null
    const candidates = catalog.enemies.filter(unit => unit.franchise === 'nikke').map(({ id, name, images }) => ({
      id, name, face: images.face ?? images.art ?? null, art: images.art ?? images.splash ?? images.face ?? null,
    }))
    return { board: saved.board, candidates }
  }

  async saveEnemyAuthoring(value: unknown, catalog: TierCatalog) {
    const current = await this.enemyAuthoringSnapshot()
    if (!current) throw new RankerInvalid('The shared enemy roster has not been installed.')
    if (!value || typeof value !== 'object' || !('revision' in value) || !('sharedPicks' in value) || !('wontRank' in value)) {
      throw new RankerInvalid('An enemy authoring save needs a revision, slot picks, and Won’t Rank candidates.')
    }
    if (value.revision !== current.board.revision) throw new RankerConflict(current.board)
    let picks, wontRank
    try {
      picks = parseEnemyPicks(value.sharedPicks, current.board.roster)
      wontRank = parseEnemyExclusions(value.wontRank, picks)
    } catch (error) { throw new RankerInvalid((error as Error).message) }
    const eligible = new Set(catalog.enemies.filter(unit => unit.franchise === 'nikke').map(unit => unit.id))
    if (Object.entries(picks).some(([slot, id]) => id !== current.board.sharedPicks[slot] && !eligible.has(id)) ||
        wontRank.some(id => !eligible.has(id) && !current.board.wontRank.includes(id))) {
      throw new RankerInvalid('Only known Nikke candidates can be added to Enemies Authoring.')
    }
    const board = withEnemyRanking({ ...current.board, revision: current.board.revision + 1 }, picks, wontRank)
    if (await this.previewBlobs.write(ENEMY_AUTHORING_PATH, json(board), current.generation) === null) {
      throw new RankerConflict((await this.enemyAuthoringSnapshot())?.board)
    }
    if (this.previewBlobs === this.blobs) await this.writePlan(catalog)
    return board
  }

  async partyCanon(): Promise<RankerCanon | null> {
    const { canon } = await this.canon()
    if (canon || this.questBlobs === this.blobs) return canon
    const reference = await this.blobs.read(CANON_PATH)
    return reference ? parseRankerCanon(parse(reference.bytes)) : null
  }

  async cyberpunkParties(): Promise<{ cast: CyberpunkParties; generation: string }> {
    const blob = await this.previewBlobs.read(CYBERPUNK_PARTIES_PATH)
    return blob ? { cast: parseCyberpunkParties(parse(blob.bytes)), generation: blob.generation } :
      { cast: emptyCyberpunkParties(), generation: ABSENT }
  }

  private async reconcileCyberpunkParties(catalog: TierCatalog): Promise<CyberpunkParties> {
    for (;;) {
      const [{ cast, generation }, canon, { profiles }] = await Promise.all([
        this.cyberpunkParties(), this.partyCanon(), this.profiles(),
      ])
      if (!canon || generation === ABSENT) return cast
      const cleaned = pruneCyberpunkParties(cast, cyberpunkPartyRanks(canon.state), canonEntries(catalog, profiles))
      if (cleaned === cast) return cast
      const saved = { ...cleaned, revision: cast.revision + 1, updatedAt: this.now().toISOString() }
      if (await this.previewBlobs.write(CYBERPUNK_PARTIES_PATH, json(saved), generation) !== null) return saved
    }
  }

  async saveCyberpunkParties(value: unknown, catalog: TierCatalog): Promise<CyberpunkParties> {
    let requested: CyberpunkParties
    try { requested = parseCyberpunkParties(value) } catch (error) { throw new RankerInvalid((error as Error).message) }
    const current = await this.cyberpunkParties()
    if (requested.revision !== current.cast.revision) throw new RankerConflict(current.cast)
    const [canon, { profiles }] = await Promise.all([this.partyCanon(), this.profiles()])
    try {
      validateCyberpunkParties(requested, cyberpunkPartyRanks(canon?.state), canonEntries(catalog, profiles))
    } catch (error) {
      throw new RankerInvalid((error as Error).message)
    }
    const parties = [...requested.parties.filter(({ number }) => isActiveCyberpunkParty(number)),
      ...current.cast.parties.filter(({ number }) => !isActiveCyberpunkParty(number))]
    const saved = { ...requested, parties, revision: current.cast.revision + 1, updatedAt: this.now().toISOString() }
    if (await this.previewBlobs.write(CYBERPUNK_PARTIES_PATH, json(saved), current.generation) === null) {
      throw new RankerConflict((await this.cyberpunkParties()).cast)
    }
    const reconciled = await this.reconcileCyberpunkParties(catalog)
    // Keep the local cast isolated from the mirrored Story plan.
    if (this.previewBlobs === this.blobs) await this.writePlan(catalog)
    return reconciled
  }

  /** Re-read the inputs after a competing plan write so the mirror catches the most recent saves. */
  async writePlan(catalog: TierCatalog): Promise<ReturnType<typeof tierPlan>> {
    for (;;) {
      const current = await this.questBlobs.read(PLAN)
      const [boards, { profiles }, casts, { cast }, { canon }, enemyRanks, { cast: cyberpunkParties }, enemyAuthoring] = await Promise.all([
        this.boards(), this.profiles(), this.casts(), this.quest(), this.canon(), this.enemyRankBoards(), this.cyberpunkParties(), this.enemyAuthoringSnapshot(),
      ])
      const plan = tierPlan(catalog, boards, profiles, this.now().toISOString(), casts, cast, canon, enemyRanks, cyberpunkParties, enemyAuthoring?.board)
      if (await this.questBlobs.write(PLAN, json(plan), current?.generation ?? ABSENT) !== null) return plan
    }
  }
}
