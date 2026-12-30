import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ART_UNIVERSES, type ArtAddress } from '@uma-platform/art-library'
import { blobStore } from '../../store/blob-store'
import { migrate, reconcile, type Move } from './catalog-v2'

/** Operator entry point. No network write route exists in the browser. */
async function run() {
  const [mode, world, file, expected, flag] = process.argv.slice(2)
  const game = ART_UNIVERSES.find(g => g.id === world)?.id
  const dir = process.env.CHARACTER_ART_DIR
  const bucket = process.env.CONTENT_BUCKET
  if (!game || Boolean(dir) === Boolean(bucket)) throw Error('Choose exactly one target')
  const store = blobStore({ bucket, prefix: 'character-art/', dir: resolve(dir ?? '.') })
  if (mode === 'audit') {
    const { images, extra, invalid } = await reconcile(store, game)
    return { selected: images.length, missing: images.filter(i => !i.available).length, extra: extra.length, invalid }
  }
  if (!file || !expected || !/^\d+$|^[a-f0-9]{64}$/.test(expected) ||
      (mode !== 'plan' && mode !== 'stage' && mode !== 'activate')) throw Error('Missing plan')
  const plan = JSON.parse(await readFile(file, 'utf8')) as {
    game: ArtAddress['game']; moves: Move[]; expected: string; readersVerified?: boolean; approved?: boolean
  }
  if (plan.game !== game || plan.expected !== expected || !plan.approved || !Array.isArray(plan.moves)) throw Error('Stale approval')
  if (mode === 'activate' && (flag !== '--verified-readers' || plan.readersVerified !== true)) throw Error('Reader checks required')
  return migrate(store, game, plan.moves, mode, expected)
}

if (require.main === module) {
  void run().then(result => console.log(JSON.stringify(result))).catch(() => {
    console.error('Publication stopped. Verify target, manifest, generations, approvals and reader checks.')
    process.exitCode = 1
  })
}
