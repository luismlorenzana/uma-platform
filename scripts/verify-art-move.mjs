import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { assertMoveInventory } from './art-move-inventory.mjs'

const [inventory, mirror, receipt, incremental] = process.argv.slice(2)
if (!inventory || !mirror || !receipt || !resolve(receipt).split(/[\\/]/).includes('.cache')) {
  throw new Error('Provide the inventory, the published mirror, and a receipt under .cache.')
}
const inventoryBytes = await readFile(inventory)
const { moves } = JSON.parse(inventoryBytes)
assertMoveInventory(moves)

const contentBucket = 'uma-platform-content'
const masterBucket = 'uma-platform-master-data'
const cloud = (object, query, bucket) => `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(object)}${query}`
let token
function accessToken(expired) {
  if (token && token !== expired && Date.now() - token.issued < 45 * 60_000) return token
  const config = { encoding: 'utf8', windowsHide: true, env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-rpg' } }
  const run = process.platform === 'win32'
    ? spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', 'gcloud.cmd auth print-access-token'], config)
    : spawnSync('gcloud', ['auth', 'print-access-token'], config)
  const value = run.stdout?.trim()
  if (run.status !== 0 || !value || /\s/.test(value)) throw new Error('Failed to obtain the owner’s Cloud Storage credentials')
  token = { value, issued: Date.now() }
  return token
}
async function get(object, query, bucket = contentBucket) {
  let expired
  for (let attempt = 0; attempt < 4; attempt++) {
    let response
    const auth = accessToken(expired)
    try {
      response = await fetch(cloud(object, query, bucket), {
        headers: { Authorization: `Bearer ${auth.value}` }, signal: AbortSignal.timeout(60_000),
      })
    } catch (error) {
      if (attempt === 3) throw error
    }
    if (response?.ok) return response
    await response?.body?.cancel()
    if (attempt < 3 && response?.status === 401) {
      expired = auth
      continue
    }
    if ((response && response.status < 500 && response.status !== 429) || attempt === 3) {
      throw new Error(`Read failed (HTTP ${response?.status ?? 'connection failure'})`)
    }
    await new Promise(resolveDelay => setTimeout(resolveDelay, 250 * 2 ** attempt))
  }
}

const fields = '?fields=name,generation,size,md5Hash'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const md5 = bytes => createHash('md5').update(bytes).digest('base64')
const recoveryFile = resolve(dirname(resolve(inventory)), 'profile-recovery.json')
const recovery = await readFile(recoveryFile, 'utf8').then(JSON.parse).catch(error => {
  if (error.code === 'ENOENT') return []
  throw error
})
const profileRecovery = new Map(recovery.map(item => [item.from, item]))
const prior = await readFile(receipt, 'utf8').then(JSON.parse).catch(error => {
  if (error.code === 'ENOENT') return null
  throw error
})
const priorRows = new Map((prior?.report ?? []).map(item => [item.from, item]))
const staged = new Map()
if (incremental === '--incremental') {
  for (const world of ['uma-farm', 'uma-cyberpunk']) {
    const response = await get(`character-art/${world}/source-layout.json`, '?alt=media')
    const layout = await response.json()
    assertMoveInventory(layout.moves)
    if (layout.kind !== 'uma-art-source-layout' || layout.schemaVersion !== 1 || layout.world !== world ||
        layout.moves.some(move => !move.to.startsWith(`character-art/${world}/`))) throw new Error('Invalid live source layout')
    const pending = new Set(layout.pending ?? [])
    for (const move of layout.moves) {
      if (pending.has(move.from)) staged.set(move.from, move)
      else priorRows.set(move.from, { ...move, generation: '0', proof: 'existing-canonical' })
    }
  }
}
const report = moves.flatMap(move => {
  const row = priorRows.get(move.from)
  if (row?.proof === 'existing-canonical') {
    if (row.to !== move.to || row.bytes !== move.bytes || row.sha256 !== move.sha256) {
      throw new Error('An existing canonical art object changed identity or group')
    }
    return [{ ...move, generation: '0', proof: row.proof }]
  }
  return row && row.to === move.to && row.bytes === move.bytes && row.sha256 === move.sha256 &&
    /^\d+$/.test(row.generation) && ['published-mirror', 'generation-checked-cloud-read'].includes(row.proof)
    ? [{ ...move, generation: row.generation, md5Hash: row.md5Hash, proof: row.proof }] : []
})
const done = new Set(report.map(move => move.from))
const unchecked = moves.filter(move => !done.has(move.from))
let next = 0
let checked = report.length
if (checked) console.log(`Resuming from ${checked} verified source generations.`)
const failures = []
async function worker() {
  while (next < unchecked.length) {
    const move = unchecked[next++]
    try {
      const fallback = profileRecovery.get(move.from)
      const candidate = staged.get(move.from)
      const alreadyMoved = await (candidate ? get(move.from, fields).then(() => false).catch(async error => {
        if (!error.message.endsWith('(HTTP 404)') || candidate.to !== move.to ||
            candidate.sha256 !== move.sha256 || candidate.bytes !== move.bytes) throw error
        const response = await get(move.to, '?alt=media')
        const bytes = new Uint8Array(await response.arrayBuffer())
        return bytes.byteLength === move.bytes && sha(bytes) === move.sha256
      }) : false)
      if (alreadyMoved) {
        report.push({ ...move, generation: '0', proof: 'existing-canonical' })
        continue
      }
      let bucket = contentBucket
      let object = move.from
      const source = await (await get(object, fields).catch(error => {
        if (!fallback || !error.message.endsWith('(HTTP 404)') || !move.from.startsWith('art/universes/farm-life/profiles/') ||
            fallback.sha256 !== move.sha256 || fallback.bytes !== move.bytes ||
            !/^art\/dialogue-portraits\/[a-z0-9-]+\.[a-f0-9]{16}\.webp$/.test(fallback.path) ||
            fallback.path.split('.')[1] !== move.sha256.slice(0, 16)) throw error
        bucket = masterBucket
        object = 'files/' + fallback.path
        return get(object, fields, bucket)
      })).json()
      if (source.name !== object || !/^\d+$/.test(source.generation) || Number(source.size) !== move.bytes) {
        throw new Error('Source does not match the approved name or size')
      }
      const local = bucket === masterBucket ? null : await readFile(resolve(mirror, move.from)).catch(error => {
        if (error.code === 'ENOENT') return null
        throw error
      })
      let proof = 'published-mirror'
      if (!local || !source.md5Hash || local.byteLength !== move.bytes || md5(local) !== source.md5Hash || sha(local) !== move.sha256) {
        const data = await get(object, `?alt=media&ifGenerationMatch=${source.generation}`, bucket)
        const bytes = new Uint8Array(await data.arrayBuffer())
        if (bytes.byteLength !== move.bytes || sha(bytes) !== move.sha256) throw new Error('Published bytes differ from the approved hash')
        proof = 'generation-checked-cloud-read'
      }
      report.push({ ...move, generation: source.generation, md5Hash: source.md5Hash,
        proof: bucket === masterBucket ? 'pinned-master-profile' : proof,
        ...(bucket === masterBucket ? { recoveryObject: object } : {}) })
    } catch (error) {
      failures.push({ from: move.from, message: error.message })
    }
    finally {
      if (++checked % 1000 === 0) console.log(`Checked ${checked}/${moves.length}; ${failures.length} failed.`)
    }
  }
}
await Promise.all(Array.from({ length: 24 }, worker))
await mkdir(dirname(resolve(receipt)), { recursive: true })
await writeFile(receipt, JSON.stringify({ schemaVersion: 1, checkedAt: new Date().toISOString(), inventorySha256: sha(inventoryBytes), report, failures }) + '\n')
console.log(`Approved files checked: ${report.length}/${moves.length}. Already canonical: ${report.filter(row => row.proof === 'existing-canonical').length}. Failures: ${failures.length}.`)
if (failures.length) process.exitCode = 1
