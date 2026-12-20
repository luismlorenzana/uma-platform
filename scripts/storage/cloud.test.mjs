import assert from 'node:assert/strict'
import test from 'node:test'
import { authenticatedStorageRequest } from './cloud.mjs'

const interrupted = new TypeError('fetch failed', { cause: { code: 'ECONNABORTED' } })

test('retries an interrupted generation-pinned upload with the exact same payload', async () => {
  const payload = new Uint8Array([1, 2, 3])
  let calls = 0
  const request = authenticatedStorageRequest(() => 'invented-token', async (url, options) => {
    assert.equal(new URL(url).searchParams.get('ifGenerationMatch'), '0')
    assert.equal(options.body, payload)
    if (calls++ === 0) throw interrupted
    return Response.json({ generation: '9' })
  })
  const result = await request('https://example.test/upload?ifGenerationMatch=0', { method: 'POST', body: payload })
  assert.deepEqual(result, { generation: '9' })
  assert.equal(calls, 2)
})

test('propagates an interrupted unguarded write without resending it', async () => {
  let calls = 0
  const request = authenticatedStorageRequest(() => 'invented-token', async () => { calls++; throw interrupted })
  await assert.rejects(request('https://example.test/upload', { method: 'POST', body: 'test' }), interrupted)
  assert.equal(calls, 1)
})
