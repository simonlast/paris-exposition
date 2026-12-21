import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { grove } from '../src/foliage.ts'

const read = (attribute, i) => new T.Vector3().fromBufferAttribute(attribute, i)
function fixture(angle) {
  const scene = new T.Scene(),
    atlas = new T.Texture()
  const blades = new T.Texture()
  const advance = grove(scene, { atlas, blades, bark: new T.Texture() }, [
    { x: 11.5, z: -21.3, width: 0.86, height: 12, angle },
  ])
  const core = scene.children.find((m) => m.castShadow)
  const shoots = scene.children.filter((m) => m.material.map === blades)
  assert.ok(shoots.length)
  const eye = new T.Vector3(11.5, 4, -21.3)
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  function select(origin = eye, frustum = all) {
    advance(1, origin, frustum)
    const active = []
    for (const mesh of shoots) {
      assert.equal(mesh.visible, mesh.count > 0)
      for (let i = 0; i < mesh.count; i++) {
        const m = new T.Matrix4()
        mesh.getMatrixAt(i, m)
        active.push({ m, p: new T.Vector3().setFromMatrixPosition(m), mesh })
      }
    }
    return active
  }
  return { core, shoots, select, eye, all, scene }
}

test('Individual leaf bases and twig joints remain on their own wood through detail transitions', () => {
  for (const { geometry: g } of fixture(0.11).shoots) {
    const { position, uv, bend } = g.attributes
    const wood = (i) => uv.getX(i) > 0.5 && uv.getY(i) < 0.5
    const roots = [],
      segments = [],
      hit = new T.Vector3()
    const connected = (p) =>
      segments.some((s) => s.closestPointToPoint(p, true, hit).distanceTo(p) < 1e-5)
    let last
    for (let i = 0; i < position.count;) {
      if (!wood(i)) {
        // The first row of each blade is in the first quarter of its UV cell.
        if ((6 * uv.getY(i)) % 1 < 0.25) {
          // Stay on the narrow stem of each scanned mask. A wider crop
          // cuts a straight edge across the base or starts below it.
          const v = (6 * uv.getY(i)) % 1
          assert.ok(v >= 0.08 && v <= 0.09)
          const spans = [i, i + 2, i + 4].map((j) =>
            read(position, j + 1)
              .sub(read(position, j))
              .normalize(),
          )
          // A twist within either quad splits a leaf at grazing incidence.
          for (const span of spans) assert.ok(span.dot(spans[0]) > 0.99999)
          assert.equal(bend.getW(i) + bend.getW(i + 1), 0)
          roots.push(read(position, i).lerp(read(position, i + 1), 0.5))
          i++
        }
        i++
        continue
      }
      // Each wood ring repeats its first vertex at the UV seam.
      let j = i + 1
      while (j < position.count && wood(j) && uv.getX(j) > uv.getX(j - 1)) j++
      const center = new T.Vector3()
      for (let k = i; k < j; k++) {
        assert.equal(bend.getW(k), 0)
        if (k + 1 < j) center.add(read(position, k))
      }
      center.divideScalar(j - i - 1)
      if (!i) assert.ok(center.length() < 1e-5)
      else if (uv.getY(i) > uv.getY(i - 1)) segments.push(new T.Line3(last, center))
      else assert.ok(connected(center), 'Disconnected woody fork')
      last = center
      i = j
    }
    // All parts of a shoot share the same placement. No branch anchor
    // offset may move the vertices away from those joins.
    for (let i = 0; i < bend.count; i++) assert.equal(read(bend, i).lengthSq(), 0)
    assert.ok(roots.length > segments.length && segments.length > 0)
    for (const p of roots) assert.ok(connected(p), 'Disconnected leaf')
    const supported = roots.concat(segments.map((s) => s.start))
    for (const s of segments) assert.ok(supported.some((p) => p.distanceTo(s.end) < 1e-5))
  }
})

test('Each lower spray and replacement share a stationary pivot across the entire fade', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const { core, select } = fixture(angle)
    const { position, fromStem, bend, uv } = core.geometry.attributes
    const m = new T.Matrix4()
    core.getMatrixAt(0, m)
    const active = select().filter((a) => !a.mesh.material.defines.TERMINAL)
    assert.ok(active.length)
    let pivot
    for (let i = 0; i < position.count; i++) {
      // Core leaves are paired rows in the upper half of the original atlas.
      if (uv.getY(i) < 0.5) continue
      if (uv.getY(i) < 0.54) {
        pivot = null
        if (read(fromStem, i).lengthSq()) {
          assert.equal(bend.getW(i) + bend.getW(i + 1), 0)
          const root = read(position, i)
            .lerp(read(position, i + 1), 0.5)
            .applyMatrix4(m)
          const j = active.findIndex(({ p }) => p.distanceTo(root) < 1e-4)
          assert.ok(j >= 0, 'No matching shoot at ' + root.toArray())
          pivot = active.splice(j, 1)[0].p
        }
      }
      for (const k of [i, i + 1]) {
        const offset = read(fromStem, k)
        if (!pivot) assert.equal(offset.lengthSq(), 0)
        else
          assert.ok(
            read(position, k).sub(offset).applyMatrix4(m).distanceTo(pivot) < 1e-4,
            'Unshared branch anchor',
          )
      }
      i++
    }
    assert.equal(active.length, 0)
  }
})

test('Each low fork retires into the same point as its replacement shoot', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const { select, scene } = fixture(angle)
    const active = select().filter((a) => a.mesh.material.defines.TERMINAL)
    const fine = scene.children.find((m) => !m.castShadow && !m.material.defines.DETAILS && m.count)
    const { position, uv, bend } = fine.geometry.attributes
    const matrix = new T.Matrix4()
    fine.getMatrixAt(0, matrix)
    let forks = 0
    const pin = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const p = read(position, i).sub(read(bend, i))
      const root = uv.getX(i) > 0.5 && uv.getX(i) < 0.52 && uv.getY(i) < 0.02
      if (root) {
        pin.copy(p)
        assert.ok(Math.abs(p.y - 6.4) > 1e-4)
        if (p.y >= 6.4) continue
        const world = p.clone().applyMatrix4(matrix)
        const j = active.findIndex(({ p }) => p.distanceTo(world) < 1e-4)
        assert.ok(j >= 0, 'Missing terminal shoot')
        active.splice(j, 1)
        forks++
      }
      assert.ok(p.distanceTo(pin) < 1e-5, 'Split fade origin')
    }
    assert.ok(forks >= 26)
    assert.equal(active.length, 0)
  }
})

test('The 10 m and 16 m limits act per shoot in 3D, including off-axis sprigs entering the frustum', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const { select, all, eye } = fixture(angle),
      full = select()
    const dir = new T.Vector3(0.81, -0.46, 0.34).normalize()
    const range = (a) => (a.mesh.material.defines.TERMINAL ? 10 : 16)
    for (const b of full)
      for (const d of [range(b) - 0.01, range(b) + 0.01]) {
        const origin = b.p.clone().addScaledVector(dir, d)
        const selected = select(origin)
        for (const a of full) {
          const r = origin.distanceTo(a.p)
          if (Math.abs(r - range(a)) < 0.0001) continue
          const found = selected.some((b) => b.mesh === a.mesh && b.m.equals(a.m))
          assert.equal(found, r < range(a))
        }
      }
    // Slice just inside each extreme leaf. The tree origin and all
    // attachment points may lie outside the crop.
    for (const [axis, sign] of [
      ['x', -1],
      ['x', 1],
      ['y', -1],
    ]) {
      let extreme = -Infinity,
        witness
      for (const a of full) {
        const pos = a.mesh.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const x = sign * read(pos, i).applyMatrix4(a.m)[axis]
          if (x > extreme) {
            extreme = x
            witness = a
          }
        }
      }
      const f = all.clone()
      f.planes[0].setComponents(axis === 'x' ? sign : 0, axis === 'y' ? sign : 0, 0, 0.001 - extreme)
      assert.ok(!f.containsPoint(witness.p))
      assert.ok(select(eye, f).some((b) => b.mesh === witness.mesh && b.m.equals(witness.m)))
    }
  }
})

test('Lower limb collars close inside the bole and branch frames wrap without a shading seam', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const g = fixture(angle).core.geometry
    const { position, normal, uv, bend } = g.attributes
    const triangles = g.index.array
    // Isolate each connected strip of wood from the intervening leaf pairs.
    const strips = []
    for (let k = 0; k < triangles.length; k += 3) {
      const ids = Array.from(triangles.slice(k, k + 3))
      if (uv.getX(ids[0]) < 0.5 || uv.getY(ids[0]) > 0.5) continue
      const start = Math.min(...ids)
      if (!strips.length || start > strips.at(-1).end) strips.push({ start, end: start, faces: [] })
      const row = strips.at(-1)
      row.end = Math.max(row.end, ...ids)
      row.faces.push(ids)
    }
    const triangle = (ids) => new T.Triangle(...ids.map((i) => read(position, i)))
    const bole = strips[0].faces.map(triangle)
    const ray = new T.Ray(undefined, new T.Vector3(0.963, 0.0123, 0.215).normalize())
    const tmp = new T.Vector3()
    let arms = 0
    for (const { start, end, faces } of strips) {
      let stride = 1
      while (uv.getX(start + stride) > uv.getX(start + stride - 1)) stride++
      if (stride <= 4) continue // fine triangular sticks
      assert.equal((end + 1 - start) % stride, 0)
      for (let first = start; first <= end; first += stride) {
        const last = first + stride - 1
        for (const attr of [position, normal])
          assert.ok(read(attr, first).distanceTo(read(attr, last)) < 1e-6)
        assert.equal(uv.getY(first), uv.getY(last))
      }
      for (const ids of faces) {
        const t = triangle(ids)
        const n = new T.Vector3()
        for (const i of ids) {
          n.add(read(normal, i))
          assert.equal(bend.getW(i), 0)
        }
        assert.ok(t.getArea() > 1e-7)
        assert.ok(t.getNormal(tmp).dot(n.normalize()) > 0.7)
      }
      if (start === 0) continue
      arms++
      // A transverse ray from a buried root exits the bole exactly once.
      for (let k = start; k < start + stride - 1; k++) {
        for (let step = 0; step < 8; step++) {
          ray.origin.copy(read(position, k)).lerp(read(position, k + 1), step / 8)
          let exits = 0
          for (const t of bole) {
            if (ray.intersectTriangle(t.a, t.b, t.c, false, tmp)) exits++
            assert.ok(t.closestPointToPoint(ray.origin, tmp).distanceTo(ray.origin) > 0.02)
          }
          assert.equal(exits, 1)
        }
      }
    }
    assert.equal(arms, 3)
  }
})

test('Low terminal forks start separately inside the woody support', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const { core, select } = fixture(angle)
    const tips = select()
      .filter((a) => a.mesh.material.defines.TERMINAL)
      .map((a) => a.p)
    const m = new T.Matrix4()
    core.getMatrixAt(0, m)
    m.invert()
    const wood = new T.Mesh(core.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    const ray = new T.Raycaster()
    ray.far = 0.075
    const dir = new T.Vector3(0.2, 1, 0.3).normalize()
    assert.ok(tips.length)
    for (const p of tips) {
      assert.ok(!tips.some((q) => p !== q && q.distanceTo(p) < 0.005), 'Stacked terminal forks')
      for (const sign of [-1, 1]) {
        ray.set(p.clone().applyMatrix4(m), dir.clone().multiplyScalar(sign))
        assert.ok(
          ray.intersectObject(wood).some(({ uv }) => uv.x > 0.5 && uv.y < 0.5),
          'Fork exposed outside bark',
        )
      }
    }
    wood.material.dispose()
  }
})

test('Every upper fan with a detail transition shares its pivot with a projecting woody tip', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const { core, scene } = fixture(angle)
    const { position, bend, fromStem, uv } = core.geometry.attributes
    const fine = scene.children.find((m) => m.count && !m.castShadow && !m.material.defines.DETAILS)
    const detail = fine.geometry.attributes
    assert.ok(
      detail.color.normalized && detail.color.array instanceof Uint8Array && detail.color.itemSize === 4,
    )
    const tips = []
    for (let i = 0; i < detail.position.count; i++) {
      const offset = read(detail.bend, i)
      // The two original side forks are shorter than the new continuation.
      if (detail.uv.getX(i) > 0.5 && detail.uv.getY(i) < 0.5 && offset.length() > 1.4)
        tips.push(read(detail.position, i).sub(offset))
    }
    let pivot
    let fans = 0
    for (let i = 0; i < position.count; i++) {
      if (uv.getY(i) < 0.5) continue
      if (uv.getY(i) < 0.54) {
        pivot = null
        if (read(bend, i).lengthSq() > 0) {
          pivot = read(position, i).lerp(read(position, i + 1), 0.5)
          assert.ok(tips.some((tip) => tip.distanceTo(pivot) < 1e-5))
          fans++
        }
      }
      for (const j of [i, i + 1]) {
        if (pivot) {
          assert.equal(read(fromStem, j).lengthSq(), 0)
          assert.ok(read(position, j).sub(read(bend, j)).distanceTo(pivot) < 1e-5)
        } else assert.equal(read(bend, j).lengthSq(), 0)
      }
      i++
    }
    assert.ok(fans > 0)
  }
})
