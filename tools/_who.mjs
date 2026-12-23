import { createServer } from 'vite'
import * as T from 'three'
import { assemble } from './assemble.mjs'
const boxes = process.argv.slice(2).map((s) => s.split(',').map(Number)) // x0,x1,y0,y1,z0,z1
const server = await createServer({ server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const mod = (n) => server.ssrLoadModule('/src/' + n + '.ts')
const { scene } = await assemble(mod)
scene.updateMatrixWorld(true)
const m = new T.Matrix4(), o4 = new T.Matrix4(), v = [0, 1, 2].map(() => new T.Vector3()), bb = new T.Box3(), t3 = new T.Triangle(...v)
scene.traverse((o) => {
  const g = o.geometry
  if (!o.isMesh || !g?.attributes.position) return
  g.computeBoundingBox()
  for (const [q, b] of boxes.entries()) {
    const want = new T.Box3(new T.Vector3(b[0], b[2], b[4]), new T.Vector3(b[1], b[3], b[5]))
    let n = 0, lo = 1e9, hi = -1e9
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m.copy(o.matrixWorld); if (o.isInstancedMesh) m.multiply((o.getMatrixAt(k, o4), o4))
      if (!bb.copy(g.boundingBox).applyMatrix4(m).intersectsBox(want)) continue
      const p = g.attributes.position, ix = g.index
      for (let i = 0; i < (ix?.count ?? p.count); i += 3) {
        v.forEach((w, j) => w.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(m))
        if (want.intersectsTriangle(t3)) { n++; for (const w of v) { lo = Math.min(lo, w.y); hi = Math.max(hi, w.y) } }
      }
    }
    if (n) console.log('box', q, JSON.stringify(o.name || g.name || o.parent?.name), n, lo.toFixed(2), hi.toFixed(2), o.isInstancedMesh ? 'inst' : '')
  }
})
process.exit()
