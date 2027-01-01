import assert from 'node:assert/strict'
import * as T from 'three'
import {
  pomoneHedge,
  pomoneBorder,
  pomonePots,
  pomoneReturn,
  soilDepth,
} from '../src/places/pomone/pomoneSeats.ts'

// Trace each bloom and fork back to the substrate using actual world matrices.
// Mesh batches and ordering differ from the original placement calls.
export function checkGardenRoots(scene, plants = []) {
  scene.updateMatrixWorld(true)
  const stalks = [],
    blooms = [],
    beds = [],
    pots = [...pomonePots, pomoneBorder].map((p) => ({ ...p, heads: 0, leaves: [], roots: 0 }))
  const border = pots.at(-1)
  const m = new T.Matrix4(),
    p = new T.Vector3(),
    v = new T.Vector3()
  scene.traverse((o) => {
    if (!o.isInstancedMesh) return
    const g = o.geometry
    const garden = o.name === 'Garden' || o.name === 'Pomone · tub flowers',
      box = g instanceof T.BoxGeometry,
      cylinder = g instanceof T.CylinderGeometry
    if (!garden && !box && !cylinder) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      const { x, y, z } = p.setFromMatrixPosition(m)
      const pot = pots.find((a) => Math.hypot(x - a.x, z - a.z) < (a === border ? 1.2 : 0.75))
      if (garden) {
        // The tapered open cylinder runs from −.5 to +.5. The corolla
        // centre is the shared vertex at the base of all its petals.
        if (cylinder)
          stalks.push({
            foot: new T.Vector3(0, -0.5, 0).applyMatrix4(m),
            tip: new T.Vector3(0, 0.5, 0).applyMatrix4(m),
          })
        else if (g instanceof T.PlaneGeometry) {
          if (pot) {
            // Interpolate the visible stalk texel from the actual UVs.
            // The centre of the plane is not a point of contact.
            const { uv, position } = g.attributes
            const base = new T.Vector3().fromBufferAttribute(position, 0)
            const x = (257.5 / 1024 - uv.getX(0)) / (uv.getX(1) - uv.getX(0))
            const y = (17 / 1024 - uv.getY(0)) / (uv.getY(2) - uv.getY(0))
            assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1)
            const foot = base
              .clone()
              .addScaledVector(v.fromBufferAttribute(position, 1).sub(base), x)
              .addScaledVector(v.fromBufferAttribute(position, 2).sub(base), y)
              .applyMatrix4(m)
            pot.leaves.push({
              foot,
              lower: pot === border ? foot.y < pot.rim : Math.hypot(...m.elements.slice(0, 3)) > 0.25,
            })
          }
        } else blooms.push(new T.Vector3().fromBufferAttribute(g.attributes.position, 0).applyMatrix4(m))
      } else if (pot && box && Math.hypot(x - pot.x, z - pot.z) < 0.002) {
        const h = m.elements[5]
        if (h > 0.01 && h < 0.02) pot.soil = m.clone()
      } else if (
        box &&
        Math.hypot(x - pomoneReturn.x, z - pomoneReturn.z) < 1.8 &&
        m.elements[5] < 0.02 &&
        Math.abs(y - 0.34) < 0.01
      ) {
        beds.push({ inv: m.clone().invert() })
      } else if (
        box &&
        Math.hypot(x - pomoneHedge.x, z - pomoneHedge.z) < 0.01 &&
        Math.abs(m.elements[5] - (pomoneHedge.rim - soilDepth)) < 0.001
      ) {
        beds.push({ inv: m.clone().invert() })
      } else if (x > 36.2 && x < 45.2 && z > 126.5 && z < 144.5 && y < 2) {
        // Three circular vessel fills, the low bed attached to the
        // pavilion, and both inclined banks flanking the stair.
        const h = m.elements[5],
          w = Math.hypot(m.elements[0], m.elements[1], m.elements[2])
        if (
          (cylinder && y > 1.8 && h > 0.07 && h < 0.08) ||
          (box &&
            ((w > 8 && Math.abs(h - 0.29) < 0.001) ||
              (w > 1.4 &&
                m.elements[10] > 0.5 &&
                Math.abs(m.elements[1]) > 0.5 &&
                h > 0.27 &&
                h < 0.31)))
        )
          beds.push({ inv: m.clone().invert(), cylinder })
      }
    }
  })
  // Three return beds, three urns, two banks and one low row.
  assert.ok(beds.length >= 9, 'Missing bed, bank or urn soil')
  for (const pot of pots) {
    const soil = pot.soil
    assert.ok(soil, 'Missing planter soil at ' + pot.x)
    const e = soil.elements
    const top = e[13] + e[5] / 2
    if (pot === border) assert.ok(top < pot.rim && top > pot.rim - 0.02)
    else assert.ok(Math.abs(top - (pot.rim - soilDepth)) < 0.0001)
    beds.push({ inv: soil.clone().invert(), pot })
  }
  const hit = (a, b) => a.distanceToSquared(b) < 1e-8
  // A linked but completely airborne flower cluster must also fail.
  const pending = new Set(stalks)
  const rooted = []
  while (pending.size) {
    const count = pending.size
    for (const s of pending) {
      const on = beds.find((b) => {
        v.copy(s.foot).applyMatrix4(b.inv)
        return (
          v.y >= -0.5 &&
          v.y <= (b.pot ? 0.44 : 0.5001) &&
          (b.cylinder ? Math.hypot(v.x, v.z) < 0.98 : Math.max(Math.abs(v.x), Math.abs(v.z)) < 0.5)
        )
      })
      const base = on || rooted.find((t) => hit(t.tip, s.foot))
      if (!base) continue
      if (on) {
        on.used = true
        if (on.pot) on.pot.roots++
      }
      s.pot = base.pot
      rooted.push(s)
      pending.delete(s)
    }
    assert.ok(pending.size < count, 'Unrooted stalk ' + pending.values().next().value?.foot.toArray())
  }
  // Bedding plants grow in one batch, so look for their feet instead.
  for (const b of beds) {
    b.plants = plants.filter(({ x, y, z }) => {
      v.set(x, y, z).applyMatrix4(b.inv)
      const across = b.cylinder
        ? Math.hypot(v.x, v.z) < 0.98
        : Math.max(Math.abs(v.x), Math.abs(v.z)) < 0.5
      // Feet lie within 3 cm of the soil.
      return across && Math.abs(v.y) < 0.5 + 0.03 * Math.abs(b.inv.elements[5])
    }).length
    b.used ||= b.plants > 0
    if (b.pot) b.pot.plants = b.plants
  }
  const bare = beds
    .filter((b) => !b.used)
    .map((b) => new T.Vector3().setFromMatrixPosition(b.inv.clone().invert()).toArray())
  assert.deepEqual(bare, [], 'Unplanted substrate')
  const heads = new Set()
  for (const c of blooms) {
    const s = rooted.find((t) => hit(t.tip, c))
    assert.ok(s && !heads.has(s), 'Detached or duplicate flower at ' + c.toArray())
    heads.add(s)
    if (s.pot) s.pot.heads++
  }
  console.log(
    'Garden',
    stalks.length,
    blooms.length,
    pots.map((p) => [p.roots, p.heads, p.leaves.length]),
  )
  for (const pot of pots) {
    // Planted in the batch: its own tests hold the shape of each plant.
    if (!pot.roots) {
      assert.ok(pot.plants >= 3, 'Too few plants at ' + pot.x)
      continue
    }
    assert.ok(pot.roots >= 2 && pot.heads >= 3)
    const soil = pot.soil.clone().invert()
    const attached = new Set()
    let count = 0
    for (const { foot, lower } of pot.leaves) {
      if (lower) {
        v.copy(foot).applyMatrix4(soil)
        assert.ok(
          Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) <= 0.5001,
          'Frond outside soil ' + foot.toArray(),
        )
        count++
      } else {
        const stem = rooted.find(
          (s) =>
            s.pot === pot && hit(new T.Line3(s.foot, s.tip).closestPointToPoint(foot, true, v), foot),
        )
        assert.ok(stem, 'Frond off stem ' + foot.toArray())
        attached.add(stem)
      }
    }
    if (pot === border) {
      assert.equal(pot.roots, 15)
      assert.equal(count, 14 * pot.roots)
      assert.equal(pot.leaves.length - count, pot.heads)
      for (const root of rooted.filter((s) => s.pot === border && !heads.has(s))) {
        const shoots = rooted.filter((s) => heads.has(s) && hit(s.foot, root.tip))
        assert.ok(
          shoots.every((s) => attached.has(s)),
          'bare upper shoot',
        )
        assert.equal(shoots.length, 5, 'border fork at ' + root.tip.toArray())
      }
      assert.equal(pot.heads, 5 * pot.roots)
      continue
    }
    assert.ok(count >= 60, 'Missing lower frond coverage at ' + pot.x)
    assert.ok(pot.leaves.length - count >= pot.roots + pot.heads, 'Missing flower spray leaves')
  }
  if (pots[0].roots) assert.ok(pots[1].heads > pots[0].heads, 'Missing denser near flowers')
}
