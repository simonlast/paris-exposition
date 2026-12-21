import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { workshop, acropoleZ } from '../src/boutiques.ts'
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
}).acropole()
const opaque = shop.filter((m) => m.material !== clear)
const named = (name) => opaque.find((o) => o.geometry.name === 'Acropole ' + name)
const turn = named('pale turn')
const objects = [turn, named('dark rim'), named('white flask'), named('blue shoulder'), named('cap')]
const ray = new T.Raycaster()

test('A47195 centre case · exposed pale turn, opening and narrow-rimmed objects', () => {
  const p = matches.find((m) => m.id === 'A47195')
  const c = new T.PerspectiveCamera(p.fov, p.aspect, 0.12, 2500)
  c.position.set(p.z - acropoleZ, groundHeight(p.x, p.z) + p.eye - deck(0, acropoleZ), 8.5 - p.x)
  c.rotation.set(p.pitch * rad, (90 - p.yaw) * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = 2 * p.shift
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  c.updateMatrixWorld()
  const hit = (u, v) => {
    ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - (v + 0.5) / 1024), c)
    return ray.intersectObjects(opaque)[0]?.object
  }
  // Pale runs above 178 after σ1.18 px blur. Only the outer exposed edges are fitted.
  const err = []
  for (const [v, a, b] of [
    [1336, 772, 786],
    [1356, 771, 795],
    [1376, 772, 804],
    [1388, 772, 808],
    [1400, 772, 809],
    [1416, 772, 788],
    [1432, 773, 791],
  ]) {
    const xs = []
    for (let x = 760; x <= 820; x++) if (hit(x, v) === turn) xs.push(x)
    err.push(xs[0] - a, xs.at(-1) - b)
  }
  const rms = Math.sqrt(err.reduce((s, v) => s + v * v, 0) / err.length)
  assert.ok(rms < 4, 'Pale silhouette RMS ' + rms)
  for (const v of [1388, 1396, 1400]) assert.notEqual(hit(795, v), turn, 'Filled aperture')
  for (const [name, x, y] of [
    ['dark rim', 826, 1371],
    ['white flask', 675, 1436],
    ['blue shoulder', 831, 1452],
    ['cap', 831, 1428],
  ])
    assert.equal(hit(x, y)?.geometry.name, 'Acropole ' + name)
})

test('Central V · stock clears glass, stands and plinth bear the feet', () => {
  const down = new T.Vector3(0, -1, 0)
  for (const [i, item] of objects.entries()) {
    const box = new T.Box3().setFromObject(item)
    const p = box.getCenter(new T.Vector3())
    // The support is defined by the lowest ring, not the broadest part of the object.
    const a = item.geometry.attributes.position
    const foot = new T.Box3()
    for (let j = 0; j < a.count; j++) {
      p.fromBufferAttribute(a, j).applyMatrix4(item.matrixWorld)
      if (p.y < box.min.y + 1e-6) foot.expandByPoint(p)
      const pane = 0.085 - (0.404 * Math.abs(p.x)) / (p.x < 0 ? 0.509 : 0.538)
      assert.ok(p.z < pane - 0.015, 'Front intersects folded glass')
    }
    foot.getCenter(p)
    p.y += 0.003
    ray.set(p, down)
    const [seat] = ray.intersectObjects(opaque.filter((o) => o !== item))
    assert.ok(Math.abs(seat.distance - 0.003) < 0.0001, item.geometry.name + ' missing seat')
    if (i === 4) assert.equal(seat.object, objects[3])
    else {
      assert.ok(new T.Box3().setFromObject(seat.object).expandByScalar(0.0001).containsBox(foot))
    }
  }
})

test('Pale turn · every folded lobe joins the supported core', () => {
  const g = turn.geometry,
    n = g.attributes.position.count
  const leader = Array.from({ length: n }, (_, i) => i)
  const root = (i) => (leader[i] === i ? i : (leader[i] = root(leader[i])))
  const idx = g.index.array
  for (let i = 0; i < idx.length; i += 3) {
    const a = root(idx[i])
    leader[root(idx[i + 1])] = a
    leader[root(idx[i + 2])] = a
  }
  const groups = new Map()
  for (let i = 0; i < idx.length; i++) {
    const r = root(idx[i])
    if (!groups.has(r)) groups.set(r, [])
    groups.get(r).push(idx[i])
  }
  const pieces = Array.from(groups.values(), (indices) => {
    const mesh = new T.BufferGeometry().setAttribute('position', g.attributes.position)
    return mesh.setIndex(indices)
  })
  const [core, ...lobes] = pieces
  const tree = new MeshBVH(core)
  for (const lobe of lobes)
    assert.ok(tree.intersectsGeometry(lobe, new T.Matrix4()), 'Disconnected fold')
})
