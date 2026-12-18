import { createHash } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { loadFarmNeutralFrames, NEUTRAL_SIZE, renderFarmNeutral } from './farm-neutral-crops'

async function main() {
  const [wardrobe, recipe, out, limitFlag, extra] = process.argv.slice(2)
  const count = limitFlag?.match(/^--limit=([1-9]\d*)$/)?.[1]
  if (!wardrobe || !recipe || !out || extra || (limitFlag && !count)) {
    throw new Error('Supply a Farm wardrobe, framing recipe and new ignored review directory. An optional --limit=N generates a pilot.')
  }
  const planned = await loadFarmNeutralFrames(wardrobe, recipe)
  const destination = resolve(out)
  const reserved = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
  function ordinary(path: string) {
    if (!path.split(/[\\/]/).includes('content') || reserved.test(path)) throw new Error('Stage the Farm Neutral review in ordinary ignored content.')
  }
  ordinary(destination)
  await mkdir(destination, { recursive: true })
  const root = await realpath(destination)
  ordinary(root)
  const manifest = resolve(root, 'neutral-crop-review.json')
  const prior = await lstat(manifest).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (prior) throw new Error('The review already has a frozen receipt. Use a new directory for another version.')

  const jobs = count ? planned.jobs.slice(0, Number(count)) : planned.jobs
  const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
  const portraits = []
  for (let offset = 0; offset < jobs.length; offset += 12) {
    portraits.push(...await Promise.all(jobs.slice(offset, offset + 12).map(async job => {
      const { bytes, pixelsSha256 } = await renderFarmNeutral(planned.root, job)
      const hash = sha(bytes)
      const path = `portraits/${job.actorId}/${job.outfit}.${hash.slice(0, 16)}.webp`
      const file = resolve(root, path)
      await mkdir(dirname(file), { recursive: true })
      if (await realpath(dirname(file)) !== dirname(file)) throw new Error('A review path redirects outside its directory.')
      await writeFile(file, bytes, { flag: 'wx' }).catch(async error => {
        if (error.code !== 'EEXIST') throw error
        if (!(await lstat(file)).isFile()) throw new Error('An existing Neutral review image is not a regular file.')
        if (sha(await readFile(file)) !== hash) throw new Error('An existing Neutral review image has different bytes.')
      })
      const { actorId, storyId, outfit, sourceBaseSha256, crop, face } = job
      return { actorId, storyId, outfit, sourceBaseSha256, crop, face, pixelsSha256, path, sha256: hash, bytes: bytes.length }
    })))
    if (portraits.length === jobs.length || Math.floor(offset / 240) < Math.floor((offset + 12) / 240)) {
      console.log(`Recomposed ${portraits.length} of ${jobs.length} Farm Neutral crops`)
    }
  }
  const report = { schemaVersion: 1, kind: 'farm-neutral-review', recipeSha256: planned.recipeSha256, size: NEUTRAL_SIZE, portraits }
  await writeFile(manifest, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
  console.log(JSON.stringify({ receipt: manifest, count: portraits.length, recipeSha256: planned.recipeSha256 }))
}

main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 })
