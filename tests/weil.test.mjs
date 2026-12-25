import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { weil } from '../src/places/bridge/shops/weil.ts'
import { bow, head, stage } from '../src/places/bridge/shops/weilPlan.ts'
import { galleryAt } from '../src/world/model.ts'
import { weilStock } from '../tools/storefront/stock.mjs'

const cube = new T.BoxGeometry()
const stone = new T.MeshBasicMaterial({ side: T.DoubleSide }),
  showcase = stone.clone()
const pieces = []
weil(
  (g, m, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    o.updateMatrixWorld()
    pieces.push(o)
  },
  { stone, glass: { weil: { material: showcase } }, weil: weilStock },
  cube,
)
const stock = Object.fromEntries(weilStock.map(({ geometry: g }) => [g.name.split(' · ')[1], g]))
const placed = (name) => pieces.find((o) => o.geometry === stock[name])
const glass = pieces.find((o) => o.material === showcase)
function hits(items, x, y, z = 2) {
  return new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, 0, -1)).intersectObjects(items, false)
}
const points = (name) => {
  const p = stock[name].attributes.position
  return Array.from({ length: p.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).multiplyScalar(6),
  )
}

test('Plan V, plot 5 · two bowed windows seated between sill and head', () => {
  assert.equal(galleryAt(-1, 1).edges[1].toFixed(2), '45.70')
  const box = new T.Box3().setFromObject(glass, true)
  assert.ok(Math.abs(box.min.y - stage) < 1e-6 && Math.abs(box.max.y - head) < 1e-6)
  for (const s of [-1, 1])
    for (let i = 1; i < 12; i++) {
      const [x, z] = bow(s, i / 12)
      const [pane] = hits([glass], x, 1.3)
      assert.ok(pane && Math.abs(pane.point.z - z) < 0.017, x + ' pane')
      // The wooden sill and head follow the same curve just outside it.
      for (const y of [0.41, 2.39]) {
        const [rail] = hits([placed('wood')], x, y)
        assert.ok(rail && rail.point.z > z && rail.point.z < z + 0.16, x + ' rail ' + y)
      }
    }
})

test('Weil · the name, the reeds and five carved panels face the street', () => {
  const wood = placed('wood')
  // The letters stand proud of a dark field.
  for (const x of [-0.728, -0.225, 0.26, 0.434]) {
    const [letter] = hits(pieces, x, 2.72)
    assert.equal(letter.object, wood, 'letter at ' + x)
    assert.ok(letter.point.z > 0.045)
  }
  assert.equal(hits(pieces, 0.65, 2.85)[0].object, placed('gloss'))
  // Each picture is cut back from its own border by about a centimetre.
  for (const [x, y] of [
    [-1.268, 2.8],
    [1.268, 2.8],
    [0, 1.914],
    [0, 1.34],
    [0, 0.77],
  ]) {
    let low = Infinity,
      high = -Infinity
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        const [h] = hits([wood], x + i * 0.0123, y + j * 0.0131)
        assert.ok(h, 'hole in the panel at ' + x + ', ' + y)
        low = Math.min(low, h.point.z)
        high = Math.max(high, h.point.z)
      }
    assert.ok(high - low > 0.009 && high - low < 0.017, x + ', ' + y + ' depth ' + (high - low))
  }
})

test('Weil · furs and figures stay on the stage behind the glass', () => {
  for (const name of ['goods', 'wax', 'cloth', 'fur'])
    for (const p of points(name)) {
      assert.ok(p.y > stage - 0.012 && p.y < 2.47, name + ' height ' + p.y)
      const x = Math.abs(p.x),
        t = 1 - (2 / Math.PI) * Math.asin(T.MathUtils.clamp((1.336 - x) / 0.8, 0, 1))
      assert.ok(x > 0.5 && x < 1.345 && p.z > -1.27, name + ' plan ' + p.toArray())
      assert.ok(p.z < bow(1, t)[1] + 0.006, name + ' through the glass ' + p.toArray())
    }
  const bytes = weilStock.reduce(
    (n, { geometry: g }) => n + g.index.array.byteLength + g.attributes.position.count * 20,
    0,
  )
  assert.ok(bytes < 2.4e6, bytes + ' bytes')
})
