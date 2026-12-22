// The workshop must hand the builders exactly the shapes they would make, also
// after a stay in the files that a build ships.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'
import { open as unpackFile } from '../src/workshop/stored.ts'
import { pack } from '../tools/shapes.mjs'

const open = () =>
  createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    logLevel: 'error',
  })
const bytes = (a) => a && Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength)
function same(a, b, label) {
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
// Everything the two builders place, in a scene of their own.
async function build(server) {
  const { architecture } = await server.ssrLoadModule('/src/architecture.ts')
  const { flush, rnd } = await server.ssrLoadModule('/src/kit.ts')
  const scene = new T.Scene()
  architecture()
  const next = rnd()
  flush(scene, new T.MeshStandardMaterial())
  const meshes = []
  scene.traverse((o) => o.isMesh && meshes.push(o))
  return { meshes, next }
}

test('Shapes from the workshop match shapes built in place', { timeout: 300000 }, async () => {
  const [plain, ahead, bench] = await Promise.all([open(), open(), open()])
  try {
    const { jobs, run, needsFresh } = await bench.ssrLoadModule('/src/workshop/jobs.ts')
    const { receive } = await ahead.ssrLoadModule('/src/workshop/jobs.ts')
    let reliefs = 0
    for (const job of jobs) {
      // A share gets a worker, and so its module state, to itself.
      const own = needsFresh(job) ? await open() : undefined
      const { result } = own ? (await own.ssrLoadModule('/src/workshop/jobs.ts')).run(job) : run(job)
      reliefs += result.reliefs?.length ?? 0
      const [stored] = await unpackFile(await pack(result))
      assert.deepEqual(stored.pack.arrays, result.pack.arrays)
      receive(structuredClone(stored))
      await own?.close()
    }
    assert.ok(reliefs > 165, 'Too few shapes were prepared: ' + reliefs)
    const [a, b] = [await build(plain), await build(ahead)]
    assert.equal(b.next, a.next, 'The seeded sequence moved')
    assert.equal(b.meshes.length, a.meshes.length)
    a.meshes.forEach((mesh, i) => {
      const other = b.meshes[i]
      assert.ok(bytes(mesh.instanceMatrix).equals(bytes(other.instanceMatrix)), mesh.geometry.name)
      assert.ok(bytes(mesh.instanceColor).equals(bytes(other.instanceColor)), mesh.geometry.name)
      same(mesh.geometry, other.geometry, i + ' ' + mesh.geometry.name)
    })
    const cours = await plain.ssrLoadModule('/src/cours/index.ts')
    for (const job of jobs.filter((j) => j.kind === 'cours')) {
      const { unpack } = await bench.ssrLoadModule('/src/workshop/pack.ts')
      const { result } = run(job)
      const shapes = unpack(result.pack)
      cours.castForm(job.name).forEach(({ finish, geometry, matrix }, i) => {
        assert.equal(result.castings[i].finish, finish)
        assert.deepEqual(result.castings[i].matrix, matrix.toArray())
        same(geometry, shapes[i], job.name + ' ' + finish)
      })
    }
    const { result } = run({ kind: 'monuments' })
    const { monuments, raiseMonument } = await plain.ssrLoadModule('/src/backdrop/index.ts')
    const { unpack } = await bench.ssrLoadModule('/src/workshop/pack.ts')
    const raised = unpack(result.pack)
    Object.keys(monuments).forEach((name, i) => same(raiseMonument(name), raised[i], name))
    assert.equal(raised.length, Object.keys(monuments).length)
    const plants = await plain.ssrLoadModule('/src/bedding.ts')
    const { raisePlants } = await ahead.ssrLoadModule('/src/bedding.ts')
    const grown = raisePlants()
    plants.raisePlants().forEach((g, i) => same(g, grown[i], 'plant ' + i))
  } finally {
    await Promise.all([plain, ahead, bench].map((s) => s.close()))
  }
})
