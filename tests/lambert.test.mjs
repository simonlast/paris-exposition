import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lambert, lambertPlanting } from '../src/lambert.ts'
import {
  bronzes,
  footPots,
  freestanding,
  lastSpire,
  paired,
  pots,
  shelves,
  spires,
  standPots,
  tubs,
} from '../src/lambertSites.ts'
import { beaconForm, rosetteForm } from '../src/lambertStand.ts'
import { seedlings } from '../src/bedding.ts'
import { flush } from '../src/kit.ts'
import { walkable } from '../src/model.ts'
import { hitsLife } from '../src/life/sites.ts'

const scene = new T.Scene()
lambert()
lambertPlanting()
// Read the plants before the garden is drawn.
const roots = seedlings().slice()
flush(scene, new T.MeshBasicMaterial())
const masonry = scene.children.slice()
// The painted forms are drawn through distance tiers, which a ray cannot
// meet. Stand their templates in the same places.
const stood = new T.MeshBasicMaterial()
function stands(shape, x, y, z) {
  const m = new T.Mesh(shape, stood)
  m.position.set(x, y, z)
  m.updateMatrixWorld()
  masonry.push(m)
}
for (const [i, z] of spires.entries())
  stands(
    i ? beaconForm(7.22, 0.5, 0.41, 0.4) : beaconForm(7.54, 0.75, 0.55, 0.5),
    i ? paired : freestanding,
    0,
    z,
  )
for (let i = 0; i < 7; i++) stands(rosetteForm(), 21.57 + i * 0.96, 1.093, 139.211)
const downward = new T.Vector3(0, -1, 0)
function hits(x, y, z, dir = downward) {
  return new T.Raycaster(new T.Vector3(x, y, z), dir).intersectObjects(masonry, false)
}
function near(v, target, tolerance = 0.002) {
  assert.ok(Math.abs(v - target) < tolerance, `${v} vs ${target}`)
}

test('Lambert · both tubs bear on the turf and every root meets soil or lawn', () => {
  for (const [x, z] of tubs) {
    const [soil, turf] = hits(x + 0.1, 1, z)
    near(soil.point.y, 0.416)
    // Earth lies just beneath the grass, whose surface is at 0.137.
    near(turf.point.y, 0.129)
    assert.ok(!walkable(x, z))
  }
  const count = {},
    potted = new Set()
  for (const { species, plants } of roots)
    for (const { x, y, z } of plants) {
      // Stems that spill from a tub leave over its rim.
      const spill = Math.min(...tubs.map(([a, b]) => Math.abs(Math.hypot(x - a, z - b) - 0.8)))
      if (spill < 0.02 && y > 0.42) {
        // Rooted within the lip, so nothing grows out of the staves.
        assert.ok(y < 0.43, `${x} ${y} ${z}`)
        continue
      }
      const pot = pots.find((p) => Math.hypot(p.x - x, p.z - z) < p.r && Math.abs(p.y - y) < 0.05)
      if (pot) {
        potted.add(pot)
        continue
      }
      const top = hits(x, y + 0.04, z)[0]
      assert.ok(top && y - top.point.y < 0.102 && y - top.point.y > -0.012, `${x} ${y} ${z}`)
      assert.ok(!walkable(x, z))
      count[species] = (count[species] ?? 0) + 1
    }
  // No pot of the stand is left empty.
  assert.equal(potted.size, pots.length)
  // Both plates name a plant for every part of the garden.
  for (const [species, least] of Object.entries({ pelargonium: 60, olive: 5, bronze: 2, laurel: 20, privet: 25, bedding: 5, nasturtium: 180, hollyhock: 120 }))
    assert.ok(count[species] >= least, `${species} ${count[species]}`)
})

test('Lambert · seven pots sit above the plinth on a continuous corner shelf', () => {
  const [base] = hits(freestanding - 0.37, 0.49, spires[0] - 0.33)
  near(base.point.y, 0.445)
  const feet = [
    ...[-0.262, 0, 0.262, 0.524].map((z) => [-0.502, z]),
    ...[-0.24, 0.022, 0.284].map((x) => [x, 0.524]),
  ]
  for (const [x, z] of feet) {
    const [cup, ledge] = hits(freestanding + x + 0.002, 0.75, spires[0] + z)
    near(cup.point.y - ledge.point.y, 0.224)
    assert.ok(cup.point.y - 0.226 > base.point.y)
  }
})

test('Lambert · seven openwork panels and the paired lamps stay clear of September', () => {
  const n = new T.Vector3(0, 0, -1)
  for (let i = 0; i < 7; i++) {
    const x = 21.57 + i * 0.96
    const [rose, ...behind] = hits(x, 1.09, 143, n)
    const rail = behind.find((h) => h.point.z < 139.19)
    assert.ok(rose.point.z - rail.point.z > 0.18)
    assert.ok(rose.face.normal.z > 0.9)
    // The low square beside each rosette has no filled backing.
    assert.equal(hits(x - 0.36, 0.55, 143, n).filter((h) => h.distance < 5).length, 0)
  }
  // Native A45593S and A47096S controls reduced to 950 px wide.
  function project(p, [cx, cy, cz, yaw, pitch, fov, shift]) {
    const a = (yaw * Math.PI) / 180,
      b = (pitch * Math.PI) / 180
    const x = p.x - cx,
      z = p.z - cz,
      y = p.y - cy
    const w = x * Math.sin(a) - z * Math.cos(a)
    const h = (950 * 1900) / 2560
    const f = (0.5 * h) / Math.tan((fov * Math.PI) / 360) / (w * Math.cos(b) + y * Math.sin(b))
    return [
      475 + (x * Math.cos(a) + z * Math.sin(a)) * f,
      h * (0.5 + shift) + (w * Math.sin(b) - y * Math.cos(b)) * f,
    ]
  }
  const june = [16.1859, 1.6247, 174.5504, 1.5363, 0.0199, 38.5547, 0.1979]
  const september = [7.9227, 1.4752, 159.4317, 31.8732, -0.0638, 36.6443, 0.0633]
  const tips = [
    [575, 330],
    // The four paired buds are read to the pale flame, not its foot.
    [639, 245],
    [662, 209],
    [756, 90],
    [792, 36],
  ]
  assert.equal(spires.length, tips.length)
  for (const [i, z] of spires.entries()) {
    const x = i === 0 ? freestanding : paired
    const [tip] = hits(x + 0.002, 8, z)
    const [u, v] = project(tip.point, june)
    near(u, tips[i][0], 8)
    near(v, tips[i][1], 8)
    const [s, t] = project(tip.point, september)
    if (i === 0) {
      near(s, 452, 9)
      near(t, 139, 8)
    } else {
      // The nearest base corner, not just the tip, must clear this frame.
      const [corner] = hits(x - 0.45, 1, z - 0.45)
      near(corner.point.y, 0.445)
      assert.ok(s > 950 && project(corner.point, september)[0] > 950)
    }
  }
})
test('Lambert · preserve the lateral route, both photo stations and avenue', () => {
  for (const z of [136.87, 142.13, 144.41, 147.93, 168.15])
    for (let x = 0; x < 30; x += 0.2)
      // The loose chairs of A47096S are checked in life.test.mjs.
      assert.ok(walkable(x, z) || hitsLife(x, z), `blocked at ${x} ${z}`)
  for (const x of [0, 9.85, 30.46])
    for (let z = 137; z < 169; z += 0.2) assert.ok(walkable(x, z) || hitsLife(x, z))
  assert.ok(walkable(7.9227, 159.4317))
  assert.ok(walkable(16.1859, 174.5504))
})

test('Lambert · every pot stands on a shelf of the stand, clear of shafts and bronzes', () => {
  assert.equal(pots.length, standPots.length + footPots.length)
  for (const { x, y, z, r } of standPots) {
    const shelf = shelves.find(
      (s) =>
        Math.abs(s.x - x) < 0.03 && z > s.north - 0.03 && z < s.south + 0.03 && y > s.y && y < s.y + 0.2,
    )
    assert.ok(shelf, `${x} ${y} ${z}`)
    for (const s of [...spires.slice(1), lastSpire])
      assert.ok(
        Math.hypot(x - paired, z - s) > r + 0.2 || x + r < paired - 0.2,
        `pot in a shaft ${x} ${z}`,
      )
  }
  for (const { x, z } of pots) assert.ok(!walkable(x, z))
  const g = beaconForm(7.22, 0.5, 0.41, 0.4)
  assert.ok(g.index.count / 3 < 2600 && rosetteForm().index.count / 3 < 3000)
})
test('Lambert · walkers go round the plinth and trellis outside the lawns', () => {
  const [, far] = bronzes
  assert.ok(!walkable(far.x, far.z))
  assert.ok(walkable(far.x - far.w / 2 - 0.6, far.z) && walkable(far.x + far.w / 2 + 0.6, far.z))
})
