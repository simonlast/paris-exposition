// The workshop must hand the builders exactly the shapes they would make, also
// after a stay in the files that a build ships. The castings, monuments and plants
// have a test of their own beside this one, so that both run at once.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { open as unpackFile } from '../src/loading/workshop/stored.ts'
import { pack } from '../tools/shapes.mjs'
import { bytes, open, same } from './workshopShapes.mjs'

// Everything the two builders place, in a scene of their own.
async function build(server) {
  const { architecture } = await server.ssrLoadModule('/src/places/architecture.ts')
  const { flush, rnd } = await server.ssrLoadModule('/src/kit/kit.ts')
  const scene = new T.Scene()
  architecture()
  const next = rnd()
  flush(scene, new T.MeshStandardMaterial())
  const meshes = []
  scene.traverse((o) => o.isMesh && meshes.push(o))
  return { meshes, next }
}

test('Shapes from the workshop match shapes built in place', { timeout: 600000 }, async () => {
  const [plain, ahead, bench] = await Promise.all([open(), open(), open()])
  try {
    const { jobs, run, needsFresh } = await bench.ssrLoadModule('/src/loading/workshop/jobs.ts')
    const { receive } = await ahead.ssrLoadModule('/src/loading/workshop/jobs.ts')
    let reliefs = 0
    for (const job of jobs) {
      // A share gets a worker, and so its module state, to itself.
      const own = needsFresh(job) ? await open() : undefined
      const { result } = own
        ? (await own.ssrLoadModule('/src/loading/workshop/jobs.ts')).run(job)
        : run(job)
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
  } finally {
    await Promise.all([plain, ahead, bench].map((s) => s.close()))
  }
})
