// Trees out of the picture draw nothing, but the wood of those close by has to be there when the
// visitor turns.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'
import * as T from 'three'

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
after(() => server.close())
const { plantCrowns } = await server.ssrLoadModule('/src/plants/treeCrown.ts')
const { readTrees } = await server.ssrLoadModule('/src/plants/treeMesh.ts')

test('The wood of a tree beside the visitor is listed before a turn shows it', () => {
  const bytes = new Uint8Array(gunzipSync(readFileSync('src/plants/trees.bin')))
  const [tree] = readTrees(bytes.buffer)
  const scene = new T.Scene()
  const site = (z) => ({ x: 0, z, height: 12.9, width: 1, angle: 0 })
  const show = plantCrowns(
    scene,
    [tree],
    [[site(-10), site(10), site(60)]],
    new T.MeshBasicMaterial(),
    { value: 0 },
    ({ x, z }) => new T.Matrix4().makeTranslation(x, 0, z),
  )
  const camera = new T.PerspectiveCamera(55, 1.6, 0.1, 500)
  const eye = new T.Vector3(0, 1.62, 0)
  camera.position.copy(eye)
  const listed = (yaw) => {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const away = (centre, reach) => Math.max(0, Math.hypot(centre.x, centre.z) - reach)
    show(
      (box, centre, reach) => (frustum.intersectsBox(box) ? away(centre, reach) : -1),
      (box, centre, reach) =>
        away(centre, reach) < 30 && !frustum.intersectsBox(box) ? away(centre, reach) : -1,
      eye,
      frustum,
      1,
    )
    const out = []
    scene.traverse((mesh) => {
      if (!mesh.name.endsWith('wood')) return
      const m = new T.Matrix4()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        out.push(m.elements[14] + ' by ' + mesh.geometry.index.count)
      }
    })
    return out.sort()
  }
  const ahead = listed(0),
    back = listed(Math.PI)
  // Two on each side of the visitor either way, each once, and in the same wood.
  assert.deepEqual(
    ahead.map((name) => name.split(' ')[0]),
    ['-10', '10'],
  )
  for (const one of ahead) assert.ok(back.includes(one), `${one} is not in ${back}`)
  assert.equal(back.length, 3)
})
