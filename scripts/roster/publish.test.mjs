import assert from 'node:assert/strict'
import { test } from 'node:test'
import { names, publish, snapshot } from './publish.mjs'

const original = { rosterRevision: 2, placementRevision: 1 }
const next = { rosterRevision: 3, placementRevision: 1 }
const archive = names.map(file => 'revisions/r2-p1/' + file)
const candidate = [next, { ...next, editions: [] }]
function storage() {
  let count = 0
  const entries = new Map()
  const put = (name, value) => entries.set(name, { generation: String(++count), bytes: Buffer.from(JSON.stringify(value)) })
  put(names[0], original)
  put(names[1], { ...original, editions: [] })
  const cloud = async (url, request = {}) => {
    const { pathname, searchParams } = new URL(url)
    const data = request.method === 'POST' && request.body.toString().split('\r\n\r\n')
    const key = data ? JSON.parse(data[1].split('\r\n')[0]).name : decodeURIComponent(pathname.split('/o/')[1])
    const name = key.slice('neutral-roster/'.length)
    const object = entries.get(name)
    if (searchParams.has('ifGenerationMatch') && searchParams.get('ifGenerationMatch') !== (object?.generation ?? '0')) {
      throw Object.assign(new Error('Generation changed'), { status: 412 })
    }
    if (request.method === 'POST') {
      const body = data
      assert.equal(JSON.parse(body[1].split('\r\n')[0]).cacheControl, 'no-store')
      entries.set(name, { generation: String(++count), bytes: Buffer.from(body[2].split('\r\n--')[0]) })
    }
    return searchParams.get('alt') === 'media' ? object.bytes : { generation: entries.get(name).generation }
  }
  return { cloud, entries, put }
}

test('archives both old objects before advancing the roster, and refuses to advance twice', async () => {
  const { cloud, entries } = storage()
  const before = await snapshot(cloud)
  await publish(cloud, before, candidate)
  for (const [i, name] of names.entries()) {
    assert.deepEqual(entries.get(archive[i]).bytes, before[i].bytes)
    assert.deepEqual(JSON.parse(entries.get(name).bytes), candidate[i])
  }
  await assert.rejects(publish(cloud, await snapshot(cloud), candidate), /revision changed/)
})

test('refuses stale heads and conflicting archives without replacing either live object', async () => {
  for (const key of [names[0], names[1], ...archive]) {
    const { cloud, entries, put } = storage()
    const before = await snapshot(cloud)
    put(key, { test: true })
    const live = names.map(k => entries.get(k))
    await assert.rejects(publish(cloud, before, candidate))
    assert.deepEqual(names.map(k => entries.get(k)), live)
    assert.deepEqual(JSON.parse(entries.get(key).bytes), { test: true })
  }
})

test('a rejected second write restores only the staged object; a retry can reuse verified archives', async () => {
  const { cloud, entries } = storage()
  const before = await snapshot(cloud)
  const interrupted = (url, opts) => {
    if (opts?.method === 'POST' && JSON.parse(opts.body.toString().split('\r\n\r\n')[1].split('\r\n')[0]).name === 'neutral-roster/' + names[0]) throw new Error('interrupted')
    return cloud(url, opts)
  }
  await assert.rejects(publish(interrupted, before, candidate), /interrupted/)
  for (const [i, name] of names.entries()) assert.deepEqual(entries.get(name).bytes, before[i].bytes)
  await publish(cloud, await snapshot(cloud), candidate)
  assert.deepEqual((await snapshot(cloud)).map(o => JSON.parse(o.bytes)), candidate)
})
