import { solidAt } from '../src/world/solidGround.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lambert, lambertPlanting } from '../src/places/lambert/lambert.ts'
import {
  cornerTub,
  eastern,
  gardens,
  half,
  lawnEdge,
  locate,
  place,
  plinths,
  pots,
  shafts,
  shelves,
  trellis,
  tubs,
  tubRadius,
  turf,
  western,
} from '../src/places/lambert/lambertSites.ts'
import { beaconForm, rosetteForm } from '../src/places/lambert/lambertStand.ts'
import { seedlings } from '../src/plants/bedding.ts'
import { flush } from '../src/kit/kit.ts'
import { places, inside, walkable } from '../src/world/model.ts'
import { hitsLife } from '../src/kit/furniture/sites.ts'
import { comparisonViews } from '../src/archive/matches.ts'
import { lens } from '../tools/lens.mjs'

lambert()
lambertPlanting()
// Read the plants before the garden is drawn.
const roots = seedlings().flatMap(({ species: kind, plants }) => plants.map((s) => ({ ...s, kind })))
flush(new T.Scene(), new T.MeshBasicMaterial())

const camera = (id) => {
  const c = lens(comparisonViews.find((m) => m.id === id))
  c.updateMatrixWorld()
  return (x, y, z) => {
    const p = new T.Vector3(x, y, z).project(c)
    return [(1 + p.x) / 2, (1 - p.y) / 2]
  }
}

test('Lambert · every shaft of both gardens meets its bud in the plates', () => {
  // Tips read from the scans, as a share of the width and the height.
  for (const [id, garden, tips] of [
    [
      'A45593S',
      eastern,
      {
        8: [0.6065, 0.4716],
        4: [0.6737, 0.3454],
        5: [0.6974, 0.3],
        0: [0.7937, 0.129],
        1: [0.8358, 0.048],
      },
    ],
    ['A47096S', eastern, { 8: [0.476, 0.195] }],
    [
      'A46194S',
      western,
      {
        7: [0.881, 0.166],
        6: [0.74, 0.229],
        3: [0.7205, 0.141],
        2: [0.634, 0.1885],
        1: [0.507, 0.256],
        0: [0.451, 0.2845],
        5: [0.365, 0.396],
        4: [0.3135, 0.418],
        8: [0.1595, 0.4825],
      },
    ],
  ]) {
    const image = camera(id)
    for (const [i, [u, v]] of Object.entries(tips)) {
      const s = shafts[i]
      const [x, z] = place(garden, s.u, s.v)
      const [a, b] = image(x, s.h, z)
      assert.ok(Math.hypot(1.35 * (a - u), b - v) < 0.013, `${id} shaft ${i} ${a} ${b}`)
    }
  }
})

test('Lambert · the glove pavilion, the pylons and both figures line up as well', () => {
  const june = camera('A45593S'),
    september = camera('A46194S')
  const near = ([a, b], [u, v]) =>
    assert.ok(Math.hypot(1.35 * (a - u), b - v) < 0.017, `${a} ${b} for ${u} ${v}`)
  const hall = places.find((p) => p.ref === '46')
  near(june(hall.x - hall.w / 2, hall.h, hall.z + hall.d / 2), [0.3358, 0.5248])
  near(june(hall.x + hall.w / 2, hall.h, hall.z + hall.d / 2), [0.547, 0.5248])
  assert.ok(Math.abs(june(24.18, 15, 65.58)[0] - 0.55) < 0.006)
  assert.ok(Math.abs(june(-24.2, 15, 70.74)[0] - 0.0526) < 0.006)
  for (const [name, mark] of [
    ['draped', [0.702, 0.7465]],
    ['bowl', [0.2545, 0.741]],
  ]) {
    const p = plinths.find((q) => q.name === name)
    const [x, z] = place(western, p.u, p.v)
    near(september(x, p.top, z), mark)
  }
})

test('Lambert · every root meets turf, soil or a pot and nobody walks among them', () => {
  assert.ok(roots.length > 1500)
  for (const { x, y, z, kind } of roots) {
    const garden = gardens.find((g) => g.side * (x - g.x) > 0)
    const [u, v] = locate(garden, x, z)
    const floor = turf(u, v)
    assert.ok(y > floor - 0.09 && y < 4, `${kind} ${u} ${y} ${v}`)
    if (kind !== 'sward') assert.ok(!walkable(x, z), `${kind} on the walk at ${x} ${z}`)
    // Flowers rooted above the lawn stand in a tub, in a pot or on the shaft.
    if ((kind !== 'pelargonium' && kind !== 'foliage') || y < floor + 0.1) continue
    const seat =
      [...tubs[garden.name], ...(garden === eastern ? [cornerTub] : [])].some(
        (t) => Math.hypot(u - t.u, v - t.v) < tubRadius * 1.1,
      ) ||
      pots.some((p) => Math.hypot(u - p.u, v - p.v) < 0.2 && Math.abs(y - p.y) < 0.1) ||
      Math.hypot(u - shafts[8].u, v - shafts[8].v) < 0.8
    assert.ok(seat, `flower in the air at ${u} ${y} ${v}`)
  }
})

test('Lambert · pots stand on their shelves, clear of the shafts', () => {
  assert.ok(pots.length > 90 && pots.length < 150)
  for (const { u, v, y, r } of pots) {
    assert.ok(shelves.some((s) => y > s.y && y < s.y + 0.2))
    for (const s of shafts) assert.ok(Math.hypot(u - s.u, v - s.v) > r + 0.3, `pot in a shaft ${u} ${v}`)
  }
  for (const [h, tall] of [
    [10.1, true],
    [8, false],
  ]) {
    const g = beaconForm(h, tall)
    // The bud is smooth enough for a visitor under it. Farther off it has tiers.
    assert.ok(g.index.count / 3 < 8000)
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.max.y - h) < 0.02)
  }
  assert.ok(rosetteForm().index.count / 3 < 8500)
})

test('Lambert · the trellis stands on the lawns and off the shafts', () => {
  for (const { a, b, blooms } of [...trellis(eastern), ...trellis(western)]) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (const t of blooms) assert.ok(t > 0.35 && t < length - 0.3)
    for (const s of shafts) {
      const t = Math.min(
        1,
        Math.max(0, ((s.u - a[0]) * (b[0] - a[0]) + (s.v - a[1]) * (b[1] - a[1])) / length ** 2),
      )
      const gap = Math.hypot(s.u - a[0] - t * (b[0] - a[0]), s.v - a[1] - t * (b[1] - a[1]))
      assert.ok(gap > 0.42, `trellis through a shaft at ${s.v}`)
    }
  }
})

test('Lambert · the street between the gardens, both walks and the stations stay open', () => {
  for (const g of gardens)
    for (let v = -half; v <= half; v += 0.1) {
      const [x, z] = place(g, lawnEdge(v, g.kerb)[0] - 1.6, v)
      // A lamp post stands on the eastern walk, with room on both sides.
      const round = solidAt(x, z) && walkable(x - 0.8, z) && walkable(x + 0.8, z)
      // The loose chairs of A45591S stand on the edge of the western one.
      const seat = [-0.4, 0.4].some((d) => hitsLife(x + d, z))
      assert.ok(walkable(x, z) || hitsLife(x, z) || seat || round, `blocked at ${x} ${z}`)
      // The flowers before the stand hold, and the lawn beside the kerb is open.
      if (Math.abs(v) < 8) assert.ok(!walkable(...place(g, 20.9, v)), `through the flowers at ${v}`)
    }
  for (const z of [152.8, 157, 187])
    for (let x = -30; x < 30; x += 0.2)
      assert.ok(
        walkable(x, z) || hitsLife(x, z) || places.some((p) => inside(p, x, z)),
        `blocked at ${x} ${z}`,
      )
  for (const id of ['A45593S', 'A47096S', 'A46194S']) {
    const m = comparisonViews.find((v) => v.id === id)
    assert.ok(walkable(m.x, m.z), id)
  }
})
