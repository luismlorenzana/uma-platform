// pnpm next:publish [farm|quest|cyberpunk …] [--from <folder>] [--yes]
// Builds the stand-in stories, checks them, and says what would change in each game's private `next/` folder. With --yes it
// uploads: the files first, the pointer last, so nobody ever reads half a pack. Files from before stay, for saves made on them.
// The packs hold the 200 names: private buckets only, never git.
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bucketURL, cloudClient, listObjects, mapLimit, query } from '../storage/cloud.mjs'
import { packProblems, PLACES, planOf, POINTER, readPack } from './packs.mjs'

const args = process.argv.slice(2).filter((a) => a !== '--'), yes = args.includes('--yes'), from = args.includes('--from') ? args[args.indexOf('--from') + 1] : undefined
const games = args.filter((a) => a in PLACES), wanted = games.length ? games : Object.keys(PLACES)
const ROOT = resolve(import.meta.dirname, '../..'), temporary = from ? undefined : await mkdtemp(join(tmpdir(), 'uma-next-packs-')), folder = from ? resolve(from) : temporary

try {
  if (!from) execFileSync(process.execPath, ['--no-warnings', 'scripts/build.ts', '--names', '--out', folder], { cwd: join(ROOT, 'packages/stand-in-story'), stdio: ['ignore', 'ignore', 'inherit'] })
  const engine = await import('../../packages/engine/dist/esm/index.js'), { HELD } = await import('../../packages/life/dist/esm/held.js')
  const packs = await Promise.all(wanted.map(async (game) => { const files = await readPack(join(folder, game)); return { game, files, problems: await packProblems(engine, game, files, HELD) } }))
  const bad = packs.flatMap(({ game, problems }) => problems.slice(0, 5).map((p) => `✗ ${game}: ${p}`))
  if (bad.length) { console.error(bad.join('\n')); console.error('Nothing was uploaded.'); process.exitCode = 1 } else {
    const cloud = cloudClient()
    for (const { game, files } of packs) {
      const { bucket, folder: at } = PLACES[game], objects = await listObjects(cloud, bucket, { prefix: at })
      const now = objects.find((o) => o.name === at + POINTER), fetchPointer = () => cloud(`${bucketURL(bucket)}/o/${encodeURIComponent(at + POINTER)}?alt=media`, { binary: true })
      const plan = planOf(files, new Set(objects.map((o) => o.name.slice(at.length))), now && await fetchPointer())
      const release = JSON.parse(files.get(POINTER)).pack.release
      if (plan.same && !plan.upload.length) { console.log(`= ${game}: ${release} is already there`); continue }
      const says = `${plan.upload.length} new files, ${Math.round(plan.bytes / 1024)} KB, then the pointer, in gs://${bucket}/${at}`
      if (!yes) { console.log(`· ${game}: ${release} would add ${says}`); continue }
      const put = (path, generation) => cloud(query(`https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o`, { uploadType: 'media', name: at + path, ifGenerationMatch: generation }), { method: 'POST', body: new Uint8Array(files.get(path)) })
      await mapLimit(plan.upload, 6, (path) => put(path, '0'))
      // Fails if somebody else published in the meantime, instead of undoing theirs.
      await put(POINTER, now?.generation ?? '0')
      if (Buffer.compare(Buffer.from(await fetchPointer()), files.get(POINTER))) throw new Error(`${game}: the pointer read back isn't the one just written`)
      console.log(`✓ ${game}: ${release}, ${says}`)
    }
    if (!yes) console.log('Nothing was uploaded. Add --yes to publish.')
  }
} finally { if (temporary) await rm(temporary, { recursive: true, force: true }) }
