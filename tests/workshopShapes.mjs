import assert from 'node:assert/strict'
import { createServer } from 'vite'

// For the two tests of the workshop.
export const open = () =>
  createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    logLevel: 'error',
  })
export const bytes = (a) => a && Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength)
export function same(a, b, label) {
  assert.equal(b.name, a.name, label)
  assert.deepEqual(b.groups, a.groups, label)
  assert.deepEqual(b.drawRange, a.drawRange, label)
  assert.deepEqual(Object.keys(b.attributes), Object.keys(a.attributes), label)
  for (const [key, p] of Object.entries({ ...a.attributes, index: a.index })) {
    const q = key === 'index' ? b.index : b.attributes[key]
    assert.equal(!q, !p, label + ' ' + key)
    if (!p) continue
    assert.equal(q.array.constructor, p.array.constructor, label + ' ' + key)
    assert.equal(q.itemSize, p.itemSize, label)
    assert.equal(q.normalized, p.normalized, label)
    assert.equal(!!q.isFloat16BufferAttribute, !!p.isFloat16BufferAttribute, label)
    assert.ok(bytes(p).equals(bytes(q)), label + ' ' + key + ' differs')
  }
}
