// Import public, gender-verified crossover references into the local Ranker mirror.
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname, resolve, relative } from 'node:path'
import { IMPORT_PREFIX, parseEnemyImport, type EnemyImport, type ImportUnit } from '@uma-platform/tiers'
import { encode, type Kind } from './tier-sources.js'

const crossoverImports = ['granblue', 'arknights', 'priconne'] as const
const hosts = new Set([
  'prd-game-a-granbluefantasy.akamaized.net', 'relink.granbluefantasy.jp', 'raw.githubusercontent.com',
  'web-static.hg-cdn.com', 'endfield.gryphline.com', 'redive.estertion.win', 'priconne-redive.jp',
  'cdn.perlica.moe', 'cdn.wikimg.net', 'cdn.endfield.gg', 'endfield.gg', 'images.yuanaruru.com', 'cdn.jsdelivr.net',
  'static.priconne-redive.jp',
])
type CrossoverImport = typeof crossoverImports[number]
interface SourceUnit {
  key: string
  name: string
  title: string
  gender: string
  evidence: string
  face: string[]
  art: string[]
  splash?: string[]
  details?: string[]
}
const safe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const allowed = (url: URL) => url.protocol === 'https:' && !url.username && !url.password &&
  (hosts.has(url.hostname) || (url.hostname === 'img.gamewith.jp' && /^\/article_tools\/pricone-re\/gacha\/\d+_(?:main|t)\.jpg$|^\/article_tools\/pricone-re\/gacha\/\d+_i\.png$/.test(url.pathname))) && (!url.port || url.port === '443')
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const absent = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT'

async function image(urls: string[]): Promise<{ bytes: Buffer; source: string } | undefined> {
  for (const source of urls) {
    const url = new URL(source)
    if (!allowed(url)) throw new Error('Unexpected reference host: ' + url.hostname)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) })
        if (response.ok && response.headers.get('content-type')?.startsWith('image/')) {
          const length = Number(response.headers.get('content-length'))
          if (length > 16 * 1024 * 1024) throw new Error('Source image exceeds the import size limit.')
          return { bytes: Buffer.from(await response.arrayBuffer()), source }
        }
        await response.body?.cancel()
        if (response.status < 429 || response.status > 599) break
      } catch (error) {
        if (attempt === 1 && !(error instanceof TypeError) && !(error instanceof DOMException)) throw error
      }
      await pause(250)
    }
  }
}

async function writeAtomic(file: string, value: unknown) {
  const temporary = file + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temporary, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
    await rename(temporary, file)
  } finally {
    await unlink(temporary).catch(error => { if (!absent(error)) throw error })
  }
}

async function run(franchise: CrossoverImport, ranker: string, sourceFile: string, retryMissing: boolean) {
  const root = await realpath(ranker)
  const source = JSON.parse(await readFile(sourceFile, 'utf8')) as { source: string; units: SourceUnit[] }
  if (!source.source || !Array.isArray(source.units) || !source.units.length) throw new Error('Expected a populated source roster.')
  const eligible = source.units.filter(unit => unit.gender === 'female')
  if (new Set(eligible.map(unit => unit.key)).size !== eligible.length ||
      eligible.some(unit => !safe.test(unit.key) || unit.key.length > 85 || !unit.name?.trim() ||
       !unit.title?.trim() || !unit.evidence?.trim() || !Array.isArray(unit.face) || !Array.isArray(unit.art) ||
       !unit.art.length)) throw new Error('Each verified woman needs a unique stable ID, title and source art.')
  const target = resolve(root, 'assets/enemies')
  const imports = resolve(root, 'imports')
  for (const folder of [target, imports]) {
    if (relative(folder, await realpath(folder)) || !(await stat(folder)).isDirectory()) throw new Error('Unexpected Ranker mirror directory.')
  }
  const reportDir = resolve(root, 'source-references')
  await mkdir(reportDir).catch(error => { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error })
  if (relative(reportDir, await realpath(reportDir))) throw new Error('Unexpected source reference directory.')

  const path = resolve(imports, franchise + '.json')
  const previous = await readFile(path, 'utf8').then(text => parseEnemyImport(JSON.parse(text))).catch(error => { if (!absent(error)) throw error })
  const eligibleIds = new Set(eligible.map(unit => IMPORT_PREFIX[franchise] + unit.key))
  if (previous?.units.some(unit => !eligibleIds.has(unit.id))) {
    throw new Error('The source roster dropped an existing identity. Review it before replacing an installed catalog.')
  }
  const installed = new Set(retryMissing ? previous?.units.map(unit => unit.id) : [])
  const candidates = eligible.filter(unit => !installed.has(IMPORT_PREFIX[franchise] + unit.key))
  const failures: { id: string; reason: string }[] = []
  const originals: { id: string; evidence: string; art: string; face: string; splash?: string }[] = []
  const units: ImportUnit[] = []
  let next = 0
  async function worker() {
    for (let unit = candidates[next++]; unit; unit = candidates[next++]) {
      const id = IMPORT_PREFIX[franchise] + unit.key
      try {
        const [art, face, splash] = await Promise.all([image(unit.art), image(unit.face), image(unit.splash ?? [])])
        if (!art) {
          failures.push({ id, reason: 'No usable full-size source art' })
          continue
        }
        const portrait = face ?? art
        const selections: [Kind, typeof art][] = [['art', art], ['face', portrait]]
        if (splash) selections.push(['splash', splash])
        const images: ImportUnit['images'] = {}
        for (const [kind, selected] of selections) {
          const output = await encode(selected.bytes, kind === 'art' ? 'trim-figure' : kind)
          const name = id + '-' + kind + '.' + digest(output).slice(0, 8) + '.webp'
          try { await writeFile(resolve(target, name), output, { flag: 'wx' }) }
          catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'EEXIST' ||
                digest(await readFile(resolve(target, name))) !== digest(output)) throw error
          }
          images[kind] = 'assets/enemies/' + name
        }
        units.push({ id, name: unit.name, category: 'playable', details: [unit.title, ...(unit.details ?? [])].slice(0, 4), images })
        originals.push({ id, evidence: unit.evidence, art: art.source, face: portrait.source, ...(splash ? { splash: splash.source } : {}) })
      } catch (error) {
        failures.push({ id, reason: error instanceof Error ? error.message : 'Image validation failed' })
      }
      if ((units.length + failures.length) % 50 === 0) console.log(franchise + ' ' + (units.length + failures.length) + '/' + candidates.length)
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))
  const importedAt = new Date().toISOString()
  const imported: EnemyImport = parseEnemyImport({ schemaVersion: 1, kind: 'enemy-import', franchise, source: source.source,
    filter: 'Verified female playable identities only', importedAt, units: units.sort((a, b) => a.id.localeCompare(b.id)) })
  const selected = new Set(imported.units.map(unit => unit.id))
  const retained = previous?.units.filter(unit => !selected.has(unit.id)) ?? []
  if (!units.length && !retained.length) throw new Error('No usable female references were imported.')
  const reportPath = resolve(reportDir, franchise + '.json')
  const previousReport = await readFile(reportPath, 'utf8').then(text => JSON.parse(text) as { originals: typeof originals })
    .catch(error => { if (!absent(error)) throw error })
  await writeAtomic(reportPath, { importedAt, source: source.source,
    originals: [...(previousReport?.originals.filter(item => !selected.has(item.id)) ?? []), ...originals], failures,
    retained: retained.map(unit => unit.id) })
  await writeAtomic(path, { ...imported, units: [...imported.units, ...retained] })
  console.log(JSON.stringify({ franchise, candidates: candidates.length, imported: units.length, retained: retained.length,
    missingArt: failures.length, splash: originals.filter(item => item.splash).length }))
}

const [franchise, ranker, sourceFile] = process.argv.slice(2)
if (!crossoverImports.includes(franchise as CrossoverImport) || !ranker || !sourceFile) {
  throw new Error('Usage: crossover-import <granblue|arknights|priconne> <ranker-mirror> <source-roster.json>')
}
await run(franchise as CrossoverImport, ranker, sourceFile, process.argv.includes('--retry-missing'))
