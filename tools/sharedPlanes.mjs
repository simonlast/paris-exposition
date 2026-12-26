// node tools/sharedPlanes.mjs x,y,z[,reach] ... • which faces lie in one plane here?
//
// Two overlapping faces in the same plane flicker as the eye moves. Give the
// middle of a flickering patch in site metres and this lists every such pair
// within reach (1.5 m), with where they overlap and one triangle of each. Look
// for those numbers in the source. A thing drawn in two densities lists each
// face twice, and two faces of one colour do no harm.
import { chromium } from 'playwright'
import { createServer } from 'vite'

const spots = process.argv.slice(2).map((a) => a.split(',').map(Number))
if (!spots.length || spots.some((s) => s.length < 3 || s.some(Number.isNaN)))
  throw Error('Give at least one spot as x,y,z')
const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, watch: null },
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  page.setDefaultTimeout(300000)
  await page.route('**/planes.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas id="view"></canvas>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'planes.html')
  const report = await page.evaluate(async (spots) => {
    let scene
    window.__THREE_DEVTOOLS__ = new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => {
      if (e.detail.isScene) scene ??= e.detail
    })
    const T = await import('/node_modules/three/build/three.module.js')
    const { world } = await import('/src/app/world.ts')
    await world(document.getElementById('view'))
    scene.updateMatrixWorld(true)
    const near = spots.map(([x, y, z, reach = 1.5]) => ({
      at: new T.Vector3(x, y, z),
      reach,
      faces: [],
    }))
    const m = new T.Matrix4(),
      one = new T.Matrix4(),
      v = [0, 1, 2].map(() => new T.Vector3()),
      box = new T.Box3(),
      ball = new T.Sphere()
    scene.traverse((o) => {
      const p = o.isMesh && o.geometry?.attributes.position
      if (!p) return
      const g = o.geometry,
        n = g.index?.count ?? p.count
      // Leaves and blades of grass.
      const many = !!o.getMatrixAt
      if (many && (o.count > 3000 || n > 30000)) return
      g.computeBoundingSphere()
      for (let k = 0; k < (many ? o.count : 1); k++) {
        m.copy(o.matrixWorld)
        if (many) {
          o.getMatrixAt(k, one)
          m.multiply(one)
        }
        ball.copy(g.boundingSphere).applyMatrix4(m)
        for (const s of near) {
          if (s.at.distanceTo(ball.center) > ball.radius + s.reach) continue
          for (let i = 0; i < n; i += 3) {
            for (let j = 0; j < 3; j++)
              v[j].fromBufferAttribute(p, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(m)
            if (box.setFromPoints(v).distanceToPoint(s.at) > s.reach) continue
            const normal = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]))
            const area = normal.length() / 2
            if (!(area >= 2e-3)) continue
            normal.divideScalar(2 * area)
            const flip = normal.x + normal.y * 1.01 + normal.z * 1.02 < 0
            if (flip) normal.negate()
            s.faces.push({
              normal,
              flip,
              depth: normal.dot(v[0]),
              corners: v.map((q) => q.clone()),
              name: o.name || o.parent?.name || 'mesh ' + o.id,
            })
          }
        }
      }
    })
    const holds = ({ corners }, q, normal) => {
      const turn = corners.map((a, i) =>
        Math.sign(corners[(i + 1) % 3].clone().sub(a).cross(q.clone().sub(a)).dot(normal)),
      )
      return turn[0] === turn[1] && turn[1] === turn[2]
    }
    const inside = ({ corners: [a, b, c] }, k) => {
      let u = (k * 0.7549) % 1,
        w = (k * 0.5698) % 1
      if (u + w > 1) [u, w] = [1 - u, 1 - w]
      return a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), w)
    }
    const text = (q) =>
      q
        .toArray()
        .map((e) => +e.toFixed(3))
        .join(' ')
    return near.map(({ at, faces }) => {
      faces.sort((a, b) => a.depth - b.depth)
      const pairs = new Map()
      for (let i = 0; i < faces.length; i++)
        for (let j = i + 1; j < faces.length && faces[j].depth - faces[i].depth < 0.002; j++) {
          const a = faces[i],
            b = faces[j]
          if (a.flip !== b.flip || a.normal.dot(b.normal) < 0.9999) continue
          if (a.corners.every((c, k) => c.distanceTo(b.corners[k]) < 1e-4)) continue
          const shared = []
          for (let k = 1; k < 24; k++) {
            const [from, to] = k % 2 ? [a, b] : [b, a]
            const q = inside(from, k)
            if (holds(to, q, a.normal)) shared.push(q)
          }
          if (shared.length < 2) continue
          const key =
            [a.name, b.name].sort().join(' and ') +
            ', facing ' +
            text(a.normal.clone().multiplyScalar(a.flip ? -1 : 1))
          const seen = pairs.get(key) ?? { times: 0, box: new T.Box3(), a, b }
          seen.times++
          for (const q of shared) seen.box.expandByPoint(q)
          pairs.set(key, seen)
        }
      return [
        `At ${text(at)}: ${pairs.size} pairs`,
        ...[...pairs]
          .sort((a, b) => b[1].times - a[1].times)
          .map(
            ([key, s]) =>
              `  ${s.times} × ${key}\n    from ${text(s.box.min)} to ${text(s.box.max)}\n` +
              [s.a, s.b].map((f) => '    ' + f.corners.map(text).join(' | ')).join('\n'),
          ),
      ].join('\n')
    })
  }, spots)
  console.log(report.join('\n'))
} finally {
  await browser.close()
  await server.close()
}
