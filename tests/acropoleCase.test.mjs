import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { workshop, acropoleZ } from '../src/places/bridge/shops/boutiques.ts'
import { acropoleStock } from '../tools/storefront/stock.mjs'
import { matches } from '../src/archive/matches.ts'
import { deck, groundHeight, rad } from '../src/world/model.ts'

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
  const first = (u, v) => {
    ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - (v + 0.5) / 1024), c)
    return ray.intersectObjects(opaque)[0]
  }
  return Object.assign((u, v) => first(u, v)?.object, { first })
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
  assert.ok(hit(795, 1396) !== goods.wax, 'Filled space between arm and body')
  for (const [name, x, y] of [
    ['glaze', 675, 1436],
    ['glaze', 831, 1452],
    ['glaze', 831, 1428],
    ['lustre', 822, 1371],
    ['lustre', 848, 1385],
    ['glaze', 330, 1235],
    ['gloss', 388, 1430],
    ['glaze', 1218, 1230],
    ['lustre', 1180, 1380],
  ])
    // Printing two meshes side by side would fill the memory.
    assert.ok(hit(x, y) === goods[name], `No ${name} at ${[x, y]}`)
})

test('A47195 · two rounded backs behind the doors, clear of the foreground case', () => {
  const first = throughGlass()
  // The chairs are baked with the other matt goods, at the back of the shop.
  const chair = (u, v) => {
    const hit = first.first(u, v)
    return hit?.object === goods.wax && hit.point.z < -1.1
  }
  // Fitted six-pixel drops on the October Autochrome, before the horizontal glare.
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
    let v = y - 8
    while (v < y + 8 && !chair(x, v)) v++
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
    assert.ok(!chair(u, v), 'Unexpected upholstery')
  // The end of the table top shows beside the gilt nude.
  const tip = first(881, 1397)
  assert.ok(tip.position.z < -1.5 && tip.scale.x < 0.9 && tip.scale.y < 0.06)
})

test('Acropole · chairs and desk stand on the floor, clear of each other and of the wall', () => {
  const bounds = (o) => new T.Box3().setFromObject(o)
  const boxes = opaque.filter((o) => o.geometry.type === 'BoxGeometry')
  const apron = boxes.find((o) => o.scale.x > 2.8 && o.position.y > 1.05 && o.position.y < 1.2)
  const desk = boxes.filter((o) => o.position.z < -1.6 && o.scale.z < 0.45 && Math.abs(o.position.x) < 0.5 && o.position.y < 1 && o.scale.x < 0.8 && o.scale.z > 0.3) // prettier-ignore
  assert.equal(desk.length, 6)
  const whole = desk.reduce((b, o) => b.union(bounds(o)), new T.Box3())
  assert.ok(Math.abs(whole.min.y - 0.227) < 1e-3)
  assert.ok(whole.min.z > bounds(apron).max.z + 0.01)
  const p = goods.wax.geometry.attributes.position
  const at = new T.Vector3()
  for (const side of [-1, 1]) {
    const seat = new T.Box3()
    for (let i = 0; i < p.count; i++) {
      at.fromBufferAttribute(p, i).applyMatrix4(goods.wax.matrixWorld)
      if (at.z > -1.08 || at.y > 1.2 || at.x * side < 0 || whole.containsPoint(at)) continue
      if (whole.min.x < at.x && at.x < whole.max.x && at.y > 0.98) continue
      seat.expandByPoint(at)
      assert.ok(at.z > bounds(apron).max.z, 'Chair in the wall')
    }
    assert.ok(seat.max.y > 1.05 && seat.min.y > 0.227)
  }
})
