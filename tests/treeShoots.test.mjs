import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { grove } from '../src/foliage.ts'

const read = (attribute, i) => new T.Vector3().fromBufferAttribute(attribute, i)
function fixture(angle) {
  const scene = new T.Scene(),
    atlas = new T.Texture()
  const blades = new T.Texture()
  const advance = grove(scene, { atlas, blades }, [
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
  return { core, shoots, select, eye, all }
}

test('Individual leaf bases and twig joints remain on their own wood during contraction', () => {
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
    // One scalar about the instance origin preserves these joins for every
    // nonzero detail scale. No bend offset is allowed to move a rooted vertex.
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
    const active = select()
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
            'Unshared contraction origin',
          )
      }
      i++
    }
    assert.equal(active.length, 0)
  }
})

test('The 16 m limit acts per shoot in 3D, including off-axis sprigs entering the frustum', () => {
  for (const angle of [0.11, 2.56, 5.23]) {
    const { select, all, eye } = fixture(angle),
      full = select()
    const dir = new T.Vector3(0.81, -0.46, 0.34).normalize()
    for (const { p } of full)
      for (const d of [15.99, 16.01]) {
        const origin = p.clone().addScaledVector(dir, d)
        const selected = select(origin)
        for (const a of full) {
          const r = origin.distanceTo(a.p)
          if (Math.abs(r - 16) < 0.0001) continue
          const found = selected.some((b) => b.mesh === a.mesh && b.m.equals(a.m))
          assert.equal(found, r < 16)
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
