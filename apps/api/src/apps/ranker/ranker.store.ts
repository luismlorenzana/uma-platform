// The Ranker's state (RK1, AP16): the five boards (`canon.json`), the Umas' own boards, the profiles, the parties, the
// enemy roster and the plan, in the store. A save names the revision it started from; a different stored revision, or
// another save landing between the read and the write, is a conflict the page resolves by reloading it. Every save rewrites
// the plan. The old boss boards and castings (UC60) stay in the store as history; nothing reads them.
import {
  BOARDS, CANON_PATH, CYBERPUNK_PARTIES_PATH, canonEntries, cyberpunkPartyRanks, emptyBoard, emptyCyberpunkParties, emptyProfiles, identityByOutfit,
  isActiveCyberpunkParty, parseBoard, parseCyberpunkParties, parseProfiles, parseRankerCanon, profileProblems, pruneCanonRelationships, pruneCyberpunkParties,
  tierPlan, validateCanonCatalog, validateCanonRelationshipChanges, validateCyberpunkParties,
  type BoardId, type BoardState, type BoardStates, type CyberpunkParties, type RankerCanon, type TierCatalog, type UmaProfiles,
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
export const PLAN = 'plan.json'

export class RankerStore {
  constructor(private readonly blobs: BlobStore, private readonly now: () => Date = () => new Date(),
    private readonly questBlobs = blobs, private readonly previewBlobs = blobs) {}

  async board(id: BoardId): Promise<{ state: BoardState; generation: string }> {
    const blob = await this.blobs.read(boardPath(id))
    return blob ? { state: parseBoard(parse(blob.bytes), id), generation: blob.generation } : { state: emptyBoard(id), generation: ABSENT }
  }
  async boards(): Promise<BoardStates> {
    return Object.fromEntries(await Promise.all(BOARDS.map(async (b) => [b.id, (await this.board(b.id)).state] as const))) as BoardStates
  }
  async profiles(): Promise<{ profiles: UmaProfiles; generation: string }> {
    const blob = await this.blobs.read(PROFILES)
    return blob ? { profiles: parseProfiles(parse(blob.bytes)), generation: blob.generation } : { profiles: emptyProfiles(), generation: ABSENT }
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
      throw new RankerInvalid('Only candidates in the enemy catalog can be added to Enemies Authoring.')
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
      const [boards, { profiles }, { canon }, { cast: cyberpunkParties }, enemyAuthoring] = await Promise.all([
        this.boards(), this.profiles(), this.canon(), this.cyberpunkParties(), this.enemyAuthoringSnapshot(),
      ])
      const plan = tierPlan(catalog, boards, profiles, this.now().toISOString(), canon, cyberpunkParties, enemyAuthoring?.board)
      if (await this.questBlobs.write(PLAN, json(plan), current?.generation ?? ABSENT) !== null) return plan
    }
  }
}
