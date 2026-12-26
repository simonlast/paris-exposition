// Run from the repo root. Project the actual downward face, using its four real
// corners. No analytic copy of the board dimensions and no display required.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { createServer } from 'vite'

const { lens } = await import(pathToFileURL('tests/galleryRoof.mjs'))
const { displays } = await import(pathToFileURL('tools/storefront/stock.mjs'))
const vite = await createServer({
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'silent',
})
const scene = new T.Scene()
T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
try {
  const { streetMaterials } = await vite.ssrLoadModule('/src/kit/streetMaterials.ts')
  const { street } = await vite.ssrLoadModule('/src/places/bridge/street.ts')
  street(scene, await streetMaterials(Promise.resolve({ scans: new T.Texture(), wear: new T.Texture() }), displays))
  scene.updateMatrixWorld()
} finally {
  await vite.close()
}

function project(id, sign) {
  const camera = lens(id)
  const faces = [], bulbs = []
  for (const obj of scene.children) {
    const g = obj.geometry
    const board = g?.name === 'Painted soffit'
    if (!obj.isInstancedMesh || (!board && g.type !== 'SphereGeometry')) continue
    const model = new T.Matrix4()
    for (let i = 0; i < obj.count; i++) {
      obj.getMatrixAt(i, model)
      model.premultiply(obj.matrixWorld)
      const p = new T.Vector3().setFromMatrixPosition(model)
      if (sign * p.x < 8 || sign * p.x > 14 || p.y < 5 || Math.abs(p.z) > 11) continue
      if (p.clone().applyMatrix4(camera.matrixWorldInverse).z >= 0) continue
      function uv(v) {
        const q = v.project(camera)
        return [1280 * (1 + q.x), 950 * (1 - q.y)]
      }
      if (!board) {
        if (Math.abs(model.getMaxScaleOnAxis() - .033) < .0001) bulbs.push(uv(p))
        continue
      }
      const { position, normal } = g.attributes
      const corners = []
      for (let k = 0; k < 24; k++) {
        if (normal.getY(k) < -.99)
          corners.push(uv(new T.Vector3().fromBufferAttribute(position, k).applyMatrix4(model)))
      }
      assert.equal(corners.length, 4)
      corners.sort((a,b) => a[1]-b[1])
      const byX = (a,b) => a[0]-b[0]
      faces.push([...corners.slice(0,2).sort(byX), ...corners.slice(2).sort(byX).reverse()])
    }
  }
  return { faces, bulbs }
}
console.log(JSON.stringify({A45530:project('A45530',1), A47154:project('A47154',-1)}))
