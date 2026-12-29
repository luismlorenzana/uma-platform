import assert from 'node:assert/strict'
import { test } from 'node:test'
import { classifyArtPath } from './legacy-art-audit.mjs'

const copy = { size: '9', md5Hash: 'velkin', crc32c: 'avren' }
const witness = { name: 'vrelko.webp', generation: '42' }
const copies = new Map([['9/velkin/avren', witness]])

test('every generation must be a verified copy or reproducible from the published library', () => {
  assert.deepEqual(classifyArtPath([copy, copy], copies), { kind: 'copies', library: [witness, witness] })
  assert.equal(classifyArtPath([copy, { ...copy, crc32c: 'other' }], copies).kind, 'unmatched')
  assert.equal(classifyArtPath([copy, { size: copy.size }], copies).kind, 'unmatched')
  assert.equal(classifyArtPath([], copies).kind, 'unmatched')
})

test('a derivative requires a supported transform, a published source and the output hash', () => {
  const sha256 = 'a'.repeat(64)
  const derivative = { metadata: { sha256 } }
  const recipe = { sha256, transform: 'resize', library: witness }
  assert.deepEqual(classifyArtPath([copy, derivative], copies, recipe), { kind: 'derived', library: [witness, witness] })
  assert.equal(classifyArtPath([derivative], copies, { ...recipe, transform: 'invented' }).kind, 'unmatched')
  assert.equal(classifyArtPath([{ metadata: { sha256: 'b'.repeat(64) } }], copies, recipe).kind, 'unmatched')
  assert.equal(classifyArtPath([derivative], copies).kind, 'unmatched')
})
