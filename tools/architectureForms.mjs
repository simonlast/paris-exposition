// Regenerate from the ordinary procedural construction, without WebGL.
// --check compares the decoded arrays, not version-dependent gzip output.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { createServer } from 'vite'

const file = new URL('../src/places/architecture.bin', import.meta.url)
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const load = (name) => server.ssrLoadModule('/src/' + name + '.ts')
  const { forms, decodeForms } = await load('places/architectureForms')
  const { reliefTemplate } = await load('kit/kit')
  const { architecture } = await load('places/architecture')
  architecture()
  const parts = []
  function add(array) {
    const view = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    parts.push(view, Buffer.alloc(-view.length & 3))
  }
  add(Uint32Array.of(0x314d5246))
  for (const [key] of forms) {
    const g = reliefTemplate(key)
    add(Uint32Array.of(g.attributes.position.count, g.index?.count ?? 0, g.groups.length))
    for (const { start, count, materialIndex } of g.groups)
      add(Uint32Array.of(start, count, materialIndex))
    for (const attribute of Object.values(g.attributes)) add(attribute.array)
    if (g.index) add(g.index.array)
  }
  const raw = Buffer.concat(parts)
  const check = process.argv.includes('--check')
  const archive = check ? await readFile(file) : gzipSync(raw, { level: 9 })
  const decoded = await new Response(
    new Blob([archive]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const restored = decodeForms(decoded)
  assert.equal(restored.size, forms.length)
  for (const [key, b] of restored) {
    const a = reliefTemplate(key)
    assert.equal(b.name, a.name, key)
    assert.deepEqual(b.groups, a.groups, key)
    assert.deepEqual(b.drawRange, a.drawRange, key)
    assert.deepEqual(b.boundingBox, a.boundingBox, key)
    assert.deepEqual(Object.keys(b.attributes), Object.keys(a.attributes), key)
    for (const [label, q] of Object.entries({ ...b.attributes, index: b.index })) {
      const p = label === 'index' ? a.index : a.attributes[label]
      assert.equal(!!p, !!q, key)
      if (!q) continue
      assert.equal(p.array.constructor, q.array.constructor, key)
      assert.equal(p.itemSize, q.itemSize, key)
      assert.equal(p.normalized, q.normalized, key)
      const bytes = (v) => Buffer.from(v.buffer, v.byteOffset, v.byteLength)
      assert.ok(bytes(p.array).equals(bytes(q.array)), key + ' ' + label)
    }
  }
  assert.ok(Buffer.from(decoded).equals(raw), 'Architecture layout')
  assert.throws(() => decodeForms(decoded.slice(0, -4)))
  assert.throws(() => decodeForms(new ArrayBuffer(decoded.byteLength)))
  if (!check) await writeFile(file, archive)
  console.log(
    restored.size,
    'architecture templates,',
    raw.length,
    'decoded bytes,',
    archive.length,
    'compressed',
  )
} finally {
  await server.close()
}
