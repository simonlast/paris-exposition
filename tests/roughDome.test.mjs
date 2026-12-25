// The dome of the Invalides is made of open shells laid against each other. Its rough steps, which
// show for a moment after a quick turn, once came apart there.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { clusters, ready } from '../src/marquetry/cut.ts'
import { chosen } from '../src/marquetry/measure.ts'

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
const { raiseMonument } = await server.ssrLoadModule('/src/places/city/index.ts')
test.after(() => server.close())
await ready

test('The dome of the Invalides stays closed in its rough steps', () => {
  const { attributes, index } = raiseMonument('Invalides')
  // Where its axis stands, and how wide the drum and dome are.
  const [x0, z0, wide] = [-1.2, 977.4, 30]
  const p = attributes.position
  const corners = Uint32Array.from({ length: (index ?? p).count }, (_, t) => index?.getX(t) ?? t)
  const kept = Array.from({ length: p.count }, (_, v) => v)
  const places = new Float32Array(kept.flatMap((v) => [p.getX(v) - x0, p.getY(v), p.getZ(v) - z0]))
  const n = attributes.normal
  const normal = new Float32Array(kept.flatMap((v) => [n.getX(v), n.getY(v), n.getZ(v)]))
  const dome = clusters(places, corners, normal, [0, 0, 0], [6, 6, 6])
  const at = (v, k) =>
    3 * v < places.length ? places[3 * v + k] : dome.stand[3 * v - places.length + k]
  // Whether a triangle is of the drum or the dome.
  const near = (_, t, list) =>
    [0, 1, 2].some((k) => {
      const v = list[t - (t % 3) + k]
      return at(v, 1) > 36 && Math.hypot(at(v, 0), at(v, 2)) < wide
    })
  // How many of the ways out from the axis find no wall.
  const open = (list) => {
    let out = 0
    for (let i = 0; i < 60; i++)
      for (let y = 42; y < 72; y++) {
        const a = 0.05 + (i * Math.PI) / 30
        // Along the way, across it and up.
        const seen = (v) => [
          at(v, 0) * Math.cos(a) + at(v, 2) * Math.sin(a),
          at(v, 2) * Math.cos(a) - at(v, 0) * Math.sin(a),
          at(v, 1) - y,
        ]
        let shut = false
        for (let t = 0; t < list.length && !shut; t += 3) {
          const three = [seen(list[t]), seen(list[t + 1]), seen(list[t + 2])]
          const turns = three.map(([, x, h], k) => {
            const [, u, w] = three[(k + 1) % 3]
            return x * w - h * u
          })
          shut =
            three.some(([far]) => far > 0) && (turns.every((n) => n >= 0) || turns.every((n) => n <= 0))
        }
        if (!shut) out++
      }
    return out / 1800
  }
  for (const error of [4, 12]) {
    const list = chosen(dome, error)
      .flatMap((i) => [...dome.index.subarray(dome.first[i], dome.first[i] + dome.count[i])])
      .filter(near)
    assert.equal(open(list), 0, `open at an error of ${error} m`)
  }
})
