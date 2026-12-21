// `pnpm ranker:plan`: rebuilds the bucket's `plan.json` the way the Ranker's `GET /api/ranker/plan` does, for a change
// that went around the API (Claude's `ranker:push --profiles`, P138). The catalog is built as the API builds it: the
// release (`content/release`, which must be the live one), plus the Ranker's own enemies, imports and hints from the
// bucket. The boards and profiles are the live ones. The plan replaces only the version it read, and lands in the local
// copy too.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  BOARDS, CANON_PATH, buildCatalog, CYBERPUNK_PARTIES_PATH, emptyBoard, emptyLegacy, ENEMY_AUTHORING_PATH, IMPORTED, parseBoard, parseCyberpunkParties, parseEnemyAuthoring,
  parseEnemyCatalog, parseEnemyImport, parseLegacy, parseProfiles, parseRankerCanon, parseRemoved, tierPlan,
  type BoardId, type BoardState, type BoardStates, type EnemyImport,
} from '@uma-platform/tiers'
import { content, gcloud, localRelease, mirror, releaseInputs, REMOTE } from './lib.js'

const work = mkdtempSync(join(tmpdir(), 'ranker-plan-'))
try {
  // The bucket's side, as it is now: boards, profiles, the catalog files, and the plan's generation to replace.
  const generation = gcloud(['objects', 'describe', `${REMOTE}/plan.json`, '--format=value(generation)'], { allowFail: true }).trim() || '0'
  for (const dir of ['boards', 'catalog', 'imports', 'parties']) mkdirSync(join(work, dir))
  for (const { id } of BOARDS) gcloud(['cp', `${REMOTE}/boards/${id}.json`, `${join(work, 'boards')}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/profiles.json`, `${work}/`])
  gcloud(['cp', `${REMOTE}/legacy.json`, `${work}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/catalog/enemies.json`, `${join(work, 'catalog')}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/catalog/removed.json`, `${join(work, 'catalog')}/`], { allowFail: true })
  gcloud(['cp', `${REMOTE}/${ENEMY_AUTHORING_PATH}`, join(work, ENEMY_AUTHORING_PATH)], { allowFail: true })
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
    return [b.id, raw === null ? emptyBoard(b.id) : parseBoard(raw, b.id)]
  })) as BoardStates
  const profiles = parseProfiles(read('profiles.json'))
  const now = new Date().toISOString()
  const savedCanon = optional(CANON_PATH)
  const canon = savedCanon === null ? null : parseRankerCanon(savedCanon)
  const rawCyberpunk = optional(CYBERPUNK_PARTIES_PATH)
  const cyberpunkParties = rawCyberpunk === null ? undefined : parseCyberpunkParties(rawCyberpunk)
  const sharedEnemies = optional(ENEMY_AUTHORING_PATH)
  const plan = tierPlan(catalog, boards, profiles, now, canon, cyberpunkParties,
    sharedEnemies === null ? undefined : parseEnemyAuthoring(sharedEnemies))

  const out = resolve(mirror, 'plan.json')
  mkdirSync(mirror, { recursive: true })
  writeFileSync(out, `${JSON.stringify(plan, null, 2)}\n`)
  mkdirSync(resolve(content, 'authoring/tiers'), { recursive: true })
  writeFileSync(resolve(content, 'authoring/tiers/plan.json'), `${JSON.stringify(plan, null, 2)}\n`)
  gcloud(['cp', `--if-generation-match=${generation}`, out, `${REMOTE}/plan.json`])
  const umas = plan.identities.filter((i) => !i.notUsed)
  console.log(`Rebuilt the plan from release ${release.release}, profiles revision ${plan.profilesRevision}: ${umas.length} Umas in batches, ${umas.filter((i) => i.sister).length} of them sisters.`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
