import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { workshop, acropoleZ } from '../src/boutiques.ts'
import { acropoleStock } from '../tools/storefront/stock.mjs'
import { matches } from '../src/matches.ts'
import { deck, groundHeight, rad } from '../src/model.ts'

// Assemble the shop in its own frame. Rays pass through the lower panes only.
const clear = new T.MeshStandardMaterial({ transparent: true })
const shop = []
function put(g, m, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const item = new T.Mesh(g, m)
  item.position.set(x, y, z)
  item.rotation.set(rx, ry, rz)
  item.scale.set(w, h, d)
  item.updateMatrixWorld()
  shop.push(item)
}
workshop(put, {
  opal: new T.MeshStandardMaterial(),
  glass: { acropole: { material: clear } },
  acropole: acropoleStock,
}).acropole()
const opaque = shop.filter((m) => m.material !== clear)
const goods = Object.fromEntries(
  acropoleStock.map(({ geometry }) => [
    geometry.name.split(' · ')[1],
    opaque.find((o) => o.geometry === geometry),
  ]),
)
const ray = new T.Raycaster()

function throughGlass() {
  const p = matches.find((m) => m.id === 'A47195')
  const c = new T.PerspectiveCamera(p.fov, p.aspect, 0.12, 2500)
  c.position.set(p.z - acropoleZ, groundHeight(p.x, p.z) + p.eye - deck(0, acropoleZ), 8.5 - p.x)
  c.rotation.set(p.pitch * rad, (90 - p.yaw) * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = 2 * p.shift
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  c.updateMatrixWorld()
  return (u, v) => {
    ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - (v + 0.5) / 1024), c)
    return ray.intersectObjects(opaque)[0]?.object
  }
}

test('A47195 centre case · the white youth, the bottle and the blue jar stand where they are seen', () => {
  const hit = throughGlass()
  // Outer edges of the pale figure, read above 178 after a blur of 1.18 px.
  const err = []
  for (const [v, a, b] of [
    [1356, 771, 795],
    [1376, 772, 804],
    [1388, 772, 808],
    [1400, 772, 809],
    [1416, 772, 788],
    [1432, 773, 791],
  ]) {
    const xs = []
    for (let x = 760; x <= 820; x++) if (hit(x, v) === goods.wax) xs.push(x)
    err.push(xs[0] - a, xs.at(-1) - b)
  }
  const rms = Math.sqrt(err.reduce((s, v) => s + v * v, 0) / err.length)
  assert.ok(rms < 5, 'Pale silhouette ' + err)
  assert.notEqual(hit(795, 1396), goods.wax, 'Filled space between arm and body')
  for (const [name, x, y] of [
    ['glaze', 675, 1436],
    ['glaze', 831, 1452],
    ['glaze', 831, 1428],
    ['lustre', 822, 1371],
    ['gloss', 848, 1385],
    ['glaze', 330, 1235],
    ['gloss', 388, 1430],
    ['glaze', 1218, 1230],
    ['lustre', 1180, 1380],
  ])
    assert.equal(hit(x, y), goods[name], 'Nothing at ' + [x, y])
})

test('A47195 · two rounded backs behind the doors, clear of the foreground case', () => {
  const first = throughGlass()
  // Fitted six-pixel drops on the October Autochrome, before the horizontal glare.
  const chairs = opaque.filter((o) => o.geometry.name === 'Acropole chair')
  assert.equal(chairs.length, 2)
  const edges = [
    [585, 1378],
    [590, 1376],
    [595, 1375],
    [600, 1374],
    [940, 1386],
    [945, 1381],
    [950, 1378],
    [955, 1376],
    [960, 1374],
    [965, 1372],
    [970, 1371],
    [975, 1370],
    [980, 1371],
    [985, 1371],
    [990, 1372],
    [995, 1374],
    [1010, 1386],
  ]
  let sum = 0
  for (const [x, y] of edges) {
    const chair = chairs.find((o) => Math.sign(o.position.x) === Math.sign(x - 760))
    assert.ok(chair)
    let v = y - 8
    while (v < y + 8 && first(x, v) !== chair) v++
    assert.ok(Math.abs(v - y) <= 5, 'Crest at ' + x)
    sum += (v - y) ** 2
  }
  assert.ok(Math.sqrt(sum / edges.length) < 3)
  for (const [u, v] of [
    [605, 1373],
    [975, 1362],
    [530, 1400],
    [1045, 1400],
  ])
    assert.ok(!chairs.includes(first(u, v)), 'Unexpected upholstery')
  // The end of the table top shows beside the gilt nude.
  const tip = first(881, 1397)
  assert.ok(tip.position.z < -1.5 && tip.scale.x < 0.9 && tip.scale.y < 0.06)
})

test('Acropole · furniture rests on the floor between the cases and the apron', () => {
  const bounds = (o) => new T.Box3().setFromObject(o)
  const boxes = opaque.filter((o) => o.geometry.type === 'BoxGeometry')
  const legs = boxes.filter(
    (o) => Math.abs(bounds(o).min.y - 0.227) < 1e-5 && o.scale.x < 0.05 && o.position.z < -1.1,
  )
  assert.equal(legs.length, 12)
  const apron = boxes.find((o) => o.scale.x > 2.8 && o.position.y > 1.05 && o.position.y < 1.2)
  const seats = opaque.filter((o) => o.geometry.name === 'Acropole chair')
  const table = boxes.find(
    (o) =>
      o.scale.x > 0.7 &&
      o.scale.x < 0.8 &&
      o.position.z < -1.1 &&
      o.position.y > 0.94 &&
      o.position.y < 1.02,
  )
  for (const object of [...seats, table]) {
    const bounds3 = bounds(object)
    if (object !== table) assert.ok(!bounds3.intersectsBox(bounds(table)))
    assert.ok(bounds3.min.z > bounds(apron).max.z + 0.01 && bounds3.max.z < -1.08)
    const under = legs.filter((l) =>
      bounds3.containsPoint(
        new T.Vector3(l.position.x, object === table ? table.position.y : 0.6, l.position.z),
      ),
    )
    assert.equal(under.length, 4)
    for (const sign of [-1, 1])
      for (const leg of under) {
        const p = leg.position.clone()
        ray.set(p, new T.Vector3(0, sign, 0))
        const [hit] = ray.intersectObjects(boxes.filter((o) => o !== leg))
        assert.ok(Math.abs(hit.distance - leg.scale.y / 2) < 0.0001, 'Unsupported furniture')
        if (sign > 0) {
          const support = bounds(hit.object)
          assert.ok(support.max.y >= bounds3.min.y - 1e-6)
          assert.ok(support.max.y < bounds3.min.y + 0.01)
        }
      }
  }
})
