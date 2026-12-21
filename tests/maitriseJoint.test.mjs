import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { createServer } from 'vite'

test('Gallery 50 · the eastern infill reaches the southern return without occupying the aisle', async () => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { architecture } = await server.ssrLoadModule('/src/architecture.ts')
    const { flush } = await server.ssrLoadModule('/src/kit.ts')
    const { maitriseArcade: a, walkable } = await server.ssrLoadModule('/src/model.ts')
    const scene = new Scene()
    architecture()
    flush(scene, new MeshBasicMaterial())
    scene.updateMatrixWorld()
    const east = new Vector3(1, 0, 0)
    // Probe the rear before the first pier. Foreground infill and generic
    // east windows must not conceal a slit in the masonry itself.
    const x = a.rear - 1
    for (const dz of [0.02, 0.15, (a.first - a.start) / 2, a.first - a.start - 0.04]) {
      const z = a.start + dz
      const ray = new Raycaster(new Vector3(x, 2.3, z), east, 0, 1.01)
      assert.ok(Math.abs(ray.intersectObject(scene)[0]?.point.x - a.rear) < 0.002, 'Open seam at Z' + z)
    }
    const z = a.first + 0.5 * a.pitch
    assert.ok(walkable(x, z))
    const clear = new Raycaster(new Vector3(a.x, 2.3, z), east, 0, x - a.x)
    assert.equal(clear.intersectObject(scene).length, 0)
  } finally {
    await server.close()
  }
})
