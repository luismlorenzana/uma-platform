// `pnpm ranker:plan`: rebuilds the bucket's `plan.json` the way the Ranker's `GET /api/ranker/plan` does, for a change
// that went around the API (Claude's `ranker:push --profiles`, P138). The catalog is built as the API builds it: the
// release (`content/release`, which must be the live one), plus the Ranker's own enemies, imports and hints from the
// bucket. The boards and profiles are the live ones. The plan replaces only the version it read, and lands in the local
// copy too.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  BOARDS, CANON_PATH, buildCatalog, CAST_GAMES, emptyBoard, emptyCast, emptyLegacy, emptyQuest, IMPORTED, parseBoard, parseCast, parseEnemyCatalog, parseEnemyImport, parseLegacy, parseProfiles, parseQuestCast, parseRankerCanon, parseRemoved,
  ENEMY_AUTHORING_PATH, parseEnemyAuthoring, CYBERPUNK_PARTIES_PATH, parseCyberpunkParties, ENEMY_RANK_GAMES, enemyRankPath, parseEnemyRankBoard, pools, questAtCanonCutover, questCandidates, rankedIdentities, retireTiers, seedQuestCast, tierPlan, validateCanonCatalog,
  type BoardId, type BoardState, type BoardStates, type EnemyImport,
} from '@uma-platform/tiers'
import { content, gcloud, localRelease, mirror, releaseInputs, REMOTE } from './lib.js'

const argument = (name: string) => {
  const at = process.argv.indexOf(name)
  if (at === -1) return null
  const path = process.argv[at + 1]
  if (!path || path.startsWith('--')) throw new Error(`${name} requires a canon snapshot path.`)
  return resolve(path)
}
const checkCanon = argument('--check-canon')
const lockCanon = argument('--lock-canon')
if (checkCanon && lockCanon) throw new Error('Select one canon action.')
const work = mkdtempSync(join(tmpdir(), 'ranker-plan-'))
try {
  // The bucket's side, as it is now: boards, profiles, the catalog files, and the plan's generation to replace.
  const generation = gcloud(['objects', 'describe', `${REMOTE}/plan.json`, '--format=value(generation)'], { allowFail: true }).trim() || '0'
  const questGeneration = gcloud(['objects', 'describe', `${REMOTE}/casts/quest.json`, '--format=value(generation)'], { allowFail: true }).trim() || '0'
  for (const dir of ['boards', 'catalog', 'imports', 'casts', 'enemy-ranks', 'parties']) mkdirSync(join(work, dir))
  gcloud(['cp', `${REMOTE}/boards/*.json`, `${join(work, 'boards')}/`])
  gcloud(['cp', `${REMOTE}/profiles.json`, `${work}/`])
  gcloud(['cp', `${REMOTE}/legacy.json`, `${work}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/catalog/enemies.json`, `${join(work, 'catalog')}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/catalog/removed.json`, `${join(work, 'catalog')}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/casts/*.json`, `${join(work, 'casts')}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/${ENEMY_AUTHORING_PATH}`, join(work, ENEMY_AUTHORING_PATH)], { allowFail: true })
  gcloud(['cp', `${REMOTE}/enemy-ranks/*.json`, `${join(work, 'enemy-ranks')}/`], { allowFail: true })
  const rankerPaths = gcloud(['ls', `${REMOTE}/`]).trim().split(/\r?\n/)
  if (rankerPaths.includes(`${REMOTE}/parties/`)) {
    const partyFiles = gcloud(['ls', `${REMOTE}/parties/`]).trim().split(/\r?\n/)
    const cyberpunkFile = `${REMOTE}/${CYBERPUNK_PARTIES_PATH}`
    if (partyFiles.includes(cyberpunkFile)) gcloud(['cp', cyberpunkFile, join(work, CYBERPUNK_PARTIES_PATH)])
  }
  gcloud(['cp', `${REMOTE}/${CANON_PATH}`, join(work, CANON_PATH)], { allowFail: true })
  gcloud(['cp', `${REMOTE}/imports/*.json`, `${join(work, 'imports')}/`], { allowFail: true })
  const read = (path: string): unknown => JSON.parse(readFileSync(join(work, path), 'utf8')) as unknown
  const optional = (path: string): unknown => (existsSync(join(work, path)) ? read(path) : null)

  const release = await releaseInputs(localRelease())
  const enemies = optional('catalog/enemies.json'), legacy = optional('legacy.json'), removed = optional('catalog/removed.json')
  const imports = IMPORTED.map((f) => optional(`imports/${f}.json`)).filter((v) => v !== null).map((v) => parseEnemyImport(v)) as EnemyImport[]
  const catalog = buildCatalog({ ...release, enemies: enemies === null ? null : parseEnemyCatalog(enemies), imports, legacy: legacy === null ? emptyLegacy() : parseLegacy(legacy),
    removed: removed === null ? [] : parseRemoved(removed).units.map((u) => u.id) })
  const boards = Object.fromEntries(BOARDS.map((b): [BoardId, BoardState] => {
    const raw = optional(`boards/${b.id}.json`)
    return [b.id, raw === null ? emptyBoard(b.id) : parseBoard(retireTiers(raw), b.id)]
  })) as BoardStates
  const casts = Object.fromEntries(CAST_GAMES.flatMap((g) => { const raw = optional(`casts/${g}.json`); return raw === null ? [] : [[g, parseCast(raw, g)]] }))
  const enemyRanks = Object.fromEntries(ENEMY_RANK_GAMES.flatMap((game) => {
    const raw = optional(enemyRankPath(game))
    return raw === null ? [] : [[game, parseEnemyRankBoard(raw, game)]]
  }))
  const profiles = parseProfiles(read('profiles.json'))
  const now = new Date().toISOString()
  const existingQuest = optional('casts/quest.json')
  let quest = existingQuest === null ? null : parseQuestCast(existingQuest)
  const previousCanon = optional(CANON_PATH)
  let canon = previousCanon === null ? null : parseRankerCanon(previousCanon)
  const requested = checkCanon ?? lockCanon
  if (requested) {
    const incoming = parseRankerCanon(JSON.parse(readFileSync(requested, 'utf8')) as unknown)
    validateCanonCatalog(incoming, catalog, profiles)
    if (canon && JSON.stringify(canon) !== JSON.stringify(incoming)) throw new Error('A different canon revision is already published.')
    if (!canon) {
      canon = incoming
      const aligned = questAtCanonCutover(canon, catalog, boards, profiles, quest ?? emptyQuest())
      const same = quest && JSON.stringify([quest.parties, quest.categories]) === JSON.stringify([aligned.parties, aligned.categories])
      if (!same) quest = aligned
      if (lockCanon) {
        const backup = join(work, 'cutover.json')
        writeFileSync(backup, JSON.stringify({ canon, previousQuest: existingQuest, previousPlanGeneration: generation }))
        const archive = `${REMOTE}/archive/canon/r${canon.revision}-${canon.publishedAt.toLowerCase().replace(/[:.]/g, '-')}.json`
        if (!gcloud(['ls', archive], { allowFail: true }).trim()) gcloud(['cp', '--if-generation-match=0', backup, archive])
        if (!same) {
          const path = join(work, 'casts/quest.json')
          writeFileSync(path, `${JSON.stringify(quest, null, 2)}\n`)
          gcloud(['cp', `--if-generation-match=${questGeneration}`, path, `${REMOTE}/casts/quest.json`])
        }
        gcloud(['cp', '--if-generation-match=0', requested, `${REMOTE}/${CANON_PATH}`])
      }
    }
  }
  if (!requested && !quest && process.argv.includes('--seed-quest')) {
    const candidates = questCandidates(catalog, boards, profiles, pools(catalog, boards, profiles))
    const ranked = rankedIdentities(catalog, boards, profiles)
    quest = { ...seedQuestCast(ranked, candidates, casts.cyberpunk ?? emptyCast('cyberpunk')), revision: 1, updatedAt: now }
    const path = join(work, 'casts/quest.json')
    writeFileSync(path, `${JSON.stringify(quest, null, 2)}\n`)
    gcloud(['cp', '--if-generation-match=0', path, `${REMOTE}/casts/quest.json`])
    console.log('Initialized Quest’s party cast from Cyberpunk suggestions.')
  }
  const rawCyberpunk = optional(CYBERPUNK_PARTIES_PATH)
  const cyberpunkParties = rawCyberpunk === null ? undefined : parseCyberpunkParties(rawCyberpunk)
  const sharedEnemies = optional(ENEMY_AUTHORING_PATH)
  const plan = tierPlan(catalog, boards, profiles, now, casts, quest, canon, enemyRanks, cyberpunkParties,
    sharedEnemies === null ? undefined : parseEnemyAuthoring(sharedEnemies))

  const out = resolve(mirror, checkCanon ? 'canon-review-plan.json' : 'plan.json')
  mkdirSync(mirror, { recursive: true })
  writeFileSync(out, `${JSON.stringify(plan, null, 2)}\n`)
  if (!checkCanon) {
    mkdirSync(resolve(content, 'authoring/tiers'), { recursive: true })
    writeFileSync(resolve(content, 'authoring/tiers/plan.json'), `${JSON.stringify(plan, null, 2)}\n`)
    gcloud(['cp', `--if-generation-match=${generation}`, out, `${REMOTE}/plan.json`])
  }
  const umas = plan.identities.filter((i) => !i.notUsed)
  console.log(`Rebuilt the plan from release ${release.release}, profiles revision ${plan.profilesRevision}: ${umas.length} Umas in batches, ${umas.filter((i) => i.sister).length} of them sisters.`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
