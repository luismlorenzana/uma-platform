import { createReleaseClient, releasePaths } from '@luismlorenzana/uma-data'
import { syntheticArtIndex, syntheticMasterData } from '@luismlorenzana/uma-data/testing'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { writeDataSets } from './pack'
import { FakeBucket } from './__fixtures__/bucket'
import { moveChannel, publishRelease } from './publish'
import { readLocalManifest, sha256, writeLocalManifest } from './release-dir'

const tempDirs: string[] = []

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

/** A local release with every set, two art files and an art index pointing at them. */
async function localRelease(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'uma-platform-publish-'))
  tempDirs.push(dir)
  const data = syntheticMasterData()
  const base = await writeDataSets({
    releaseDir: dir,
    sources: { 'synthetic/test': '1' },
    sets: {
      characters: data.characters,
      outfits: data.outfits,
      'support-cards': data.supportCards,
      skills: data.skills,
      scenarios: data.scenarios,
      races: data.races,
      tracks: data.tracks,
      courses: data.courses,
      objectives: data.objectives,
    },
  })
  const page = 'atlases/outfit-icons-0.1111111111111111.webp'
  const image = 'art/outfit-portraits/900101.2222222222222222.webp'
  const index = JSON.stringify(syntheticArtIndex(page, image))
  const indexPath = `data/art.${sha256(index).slice(0, 16)}.json`
  await mkdir(resolve(dir, 'atlases'), { recursive: true })
  await mkdir(resolve(dir, 'art/outfit-portraits'), { recursive: true })
  const extra = [[page, 'page'], [image, 'portrait'], [indexPath, index]] as const
  for (const [path, value] of extra) await writeFile(resolve(dir, path), value)
  await writeLocalManifest(dir, {
    sources: base.sources,
    sets: base.sets,
    art: indexPath,
    files: [...base.files, ...extra.map(([path, value]) => ({ path, bytes: Buffer.byteLength(value), sha256: sha256(value) }))],
  })
  return dir
}

describe('publishRelease', () => {
  it('uploads files, then the manifest, then moves the channel; a client can then load latest', async () => {
    const dir = await localRelease()
    const manifest = (await readLocalManifest(dir))!
    const bucket = new FakeBucket()
    const result = await publishRelease({ releaseDir: dir, storage: bucket, now: () => new Date('2099-01-02T00:00:00.000Z') })

    expect(result).toMatchObject({ version: manifest.version, channelBefore: null, channelAfter: manifest.version, manifestUploaded: true })
    expect(result.uploadPaths).toHaveLength(manifest.files.length)
    const puts = bucket.log.filter((line) => !line.startsWith('list'))
    const manifestAt = puts.indexOf(`put ${releasePaths.manifest(manifest.version)}`)
    const channelAt = puts.indexOf(`replace ${releasePaths.channel('latest')}`)
    expect(puts.slice(0, manifest.files.length).every((line) => line.startsWith('put files/'))).toBe(true)
    expect(manifestAt).toBe(manifest.files.length)
    expect(channelAt).toBe(manifest.files.length + 1)

    const loaded = await createReleaseClient({ source: bucket.source() }).load()
    expect(loaded.manifest.version).toBe(manifest.version)
    expect(loaded.data.outfits).toEqual(syntheticMasterData().outfits)
    expect(loaded.art?.images['outfit-portraits']?.['900101']?.path).toBe('art/outfit-portraits/900101.2222222222222222.webp')
  })

  it('is a no-op the second time and never deletes or overwrites a published file', async () => {
    const dir = await localRelease()
    const bucket = new FakeBucket()
    await publishRelease({ releaseDir: dir, storage: bucket })
    const before = new Map(bucket.objects)
    bucket.log.length = 0
    const again = await publishRelease({ releaseDir: dir, storage: bucket })
    expect(again).toMatchObject({ uploadPaths: [], manifestUploaded: false })
    expect(bucket.log.filter((line) => !line.startsWith('list'))).toEqual([])
    expect(bucket.objects).toEqual(before)
  })

  it('plans without writing on a dry run', async () => {
    const dir = await localRelease()
    const bucket = new FakeBucket()
    const plan = await publishRelease({ releaseDir: dir, storage: bucket, dryRun: true })
    expect(plan.dryRun).toBe(true)
    expect(plan.uploadPaths.length).toBeGreaterThan(0)
    expect(bucket.objects.size).toBe(0)
  })

  it('refuses a local file that no longer matches the manifest', async () => {
    const dir = await localRelease()
    const manifest = (await readLocalManifest(dir))!
    await writeFile(resolve(dir, manifest.sets.races), '{"set":"races","items":[]}')
    await expect(publishRelease({ releaseDir: dir, storage: new FakeBucket() })).rejects.toThrow(manifest.sets.races)
  })

  it('rolls a channel back to a published release, and refuses one the bucket lacks', async () => {
    const dir = await localRelease()
    const manifest = (await readLocalManifest(dir))!
    const bucket = new FakeBucket()
    await publishRelease({ releaseDir: dir, storage: bucket })
    const channel = releasePaths.channel('latest')
    bucket.objects.set(channel, Buffer.from(JSON.stringify({ ...JSON.parse(bucket.objects.get(channel)!.toString('utf8')), version: 'aaaaaaaaaaaa', manifest: 'manifests/v1/aaaaaaaaaaaa.json' })))

    const plan = await moveChannel({ storage: bucket, channel: 'latest', version: manifest.version, dryRun: true })
    expect(plan).toEqual({ before: 'aaaaaaaaaaaa', after: manifest.version })
    expect(JSON.parse(bucket.objects.get(channel)!.toString('utf8')).version).toBe('aaaaaaaaaaaa')

    await moveChannel({ storage: bucket, channel: 'latest', version: manifest.version })
    expect((await createReleaseClient({ source: bucket.source() }).load()).manifest.version).toBe(manifest.version)
    await expect(moveChannel({ storage: bucket, channel: 'latest', version: 'bbbbbbbbbbbb' })).rejects.toThrow("isn't in the bucket")
  })

  it('uses the captured generation for a guarded promotion and refuses the wrong parent', async () => {
    const dir = await localRelease()
    const bucket = new FakeBucket()
    const { version } = await publishRelease({ releaseDir: dir, storage: bucket })
    const channel = releasePaths.channel('latest')
    const anEarlierVersion = 'aaaaaaaaaaaa'
    const pointer = JSON.parse(bucket.objects.get(channel)!.toString('utf8'))
    bucket.objects.set(channel, Buffer.from(JSON.stringify({ ...pointer, version: anEarlierVersion, manifest: releasePaths.manifest(anEarlierVersion) })))
    const replace = bucket.replace.bind(bucket)
    const generations: (string | undefined)[] = []
    const storage = Object.assign(bucket, {
      async generation() { return '73' },
      async replace(entry: Parameters<typeof replace>[0], _cache: string, generation?: string) {
        generations.push(generation)
        await replace(entry)
      },
    })
    await expect(moveChannel({ storage, channel: 'latest', version, expectedBase: 'bbbbbbbbbbbb' })).rejects.toThrow('Expected latest bbbbbbbbbbbb')
    expect(generations).toEqual([])
    await moveChannel({ storage, channel: 'latest', version, expectedBase: anEarlierVersion })
    expect(generations).toEqual(['73'])
    expect((await createReleaseClient({ source: bucket.source() }).channel()).version).toBe(version)
  })

  it('refuses retired derivative files on publish and channel rollback, while accepting a newer identity-bound file', async () => {
    const dir = await localRelease()
    const base = (await readLocalManifest(dir))!
    const bucket = new FakeBucket()
    await mkdir(resolve(dir, 'art/dialogue-portraits'), { recursive: true })
    const addDerivative = async (body: string) => {
      const digest = sha256(body)
      const path = 'art/dialogue-portraits/9001-face.' + digest.slice(0, 16) + '.webp'
      await writeFile(resolve(dir, path), body)
      await writeLocalManifest(dir, { ...base, files: [...base.files, { path, bytes: Buffer.byteLength(body), sha256: digest }] })
      return { path, sha256: digest }
    }
    const retiredFile = await addDerivative('invented old face')
    const old = await publishRelease({ releaseDir: dir, storage: bucket })
    bucket.objects.set('retirements/v1/derived-art.json', Buffer.from(JSON.stringify({
      schemaVersion: 1, kind: 'master-derived-art-retirement', files: [retiredFile],
    })))
    const before = new Map(bucket.objects)
    await expect(publishRelease({ releaseDir: dir, storage: bucket })).rejects.toThrow('still declares a retired derived art file')
    expect(bucket.objects).toEqual(before)

    await addDerivative('invented replacement face')
    const current = await publishRelease({ releaseDir: dir, storage: bucket })
    await expect(moveChannel({ storage: bucket, channel: 'latest', version: old.version })).rejects.toThrow('still declares a retired derived art file')
    expect((await createReleaseClient({ source: bucket.source() }).channel()).version).toBe(current.version)
  })

  it('refuses to publish over a different manifest with the same version', async () => {
    const dir = await localRelease()
    const manifest = (await readLocalManifest(dir))!
    const bucket = new FakeBucket()
    const forged = { ...manifest, files: manifest.files.map((file, index) => (index === 0 ? { ...file, bytes: file.bytes + 1 } : file)) }
    bucket.objects.set(releasePaths.manifest(manifest.version), Buffer.from(JSON.stringify(forged)))
    await expect(publishRelease({ releaseDir: dir, storage: bucket })).rejects.toThrow('already exists with different files')
  })
})
