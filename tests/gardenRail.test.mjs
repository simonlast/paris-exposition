import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/archive/matches.ts'
import { groundHeight, rad } from '../src/world/model.ts'
import { pomoneGarden } from '../src/places/pomone/pomoneGarden.ts'
import { flush } from '../src/kit/kit.ts'

function project(lens) {
  const c = new T.PerspectiveCamera(lens.fov, 2560 / 1900, 0.12, 2500)
  c.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
  c.rotation.set(lens.pitch * rad, -lens.yaw * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = 2 * lens.shift
  c.updateMatrixWorld()
  return (point) => {
    const p = point.clone().project(c)
    return [1280 * (1 + p.x), 950 * (1 - p.y)]
  }
}

test('Pomone · both guards are seated, keep clear of the vessels and retain the right opening', () => {
  const meshes = []
  pomoneGarden(new T.Scene(), new T.MeshStandardMaterial(), {
    map: new T.Texture(),
    relief: new T.Texture(),
  })
  flush({ add: (...items) => meshes.push(...items) }, null)
  const bars = [],
    curbs = [],
    pots = []
  const centre = (b) => b.getCenter(new T.Vector3())
  const size = (b) => b.getSize(new T.Vector3())
  const zOrder = (a, b) => centre(a).z - centre(b).z
  const overlap = (a, b) => {
    const v = size(a.clone().intersect(b))
    return Math.min(v.x, v.y, v.z)
  }
  const june = project(matches.find((m) => m.id === 'A45587S'))
  let limb = -Infinity
  const m = new T.Matrix4()
  for (const mesh of meshes) {
    const g = mesh.geometry
    if (!(g instanceof T.BoxGeometry || g instanceof T.LatheGeometry)) continue
    g.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const b = g.boundingBox.clone().applyMatrix4(m)
      if (g instanceof T.LatheGeometry) {
        pots.push(b)
        for (let j = 0; j < g.attributes.position.count; j++) {
          const p = new T.Vector3().fromBufferAttribute(g.attributes.position, j).applyMatrix4(m)
          limb = Math.max(limb, june(p)[0])
        }
      } else if (b.min.x > 44.2 && b.max.x < 45.2 && b.min.z > 127.5 && b.max.z < 142.5) {
        if (size(b).z > 2 && Math.abs(b.max.y - 0.732) < 0.001) curbs.push(b)
        else if (size(b).x < 0.2 && b.min.y > 0.72) bars.push(b)
      }
    }
  }
  assert.equal(pots.length, 3)
  assert.equal(curbs.length, 2)
  pots.sort(zOrder)
  for (const [index, bed] of curbs.sort(zOrder).entries()) {
    const run = bars.filter((b) => centre(b).z > bed.min.z && centre(b).z < bed.max.z)
    const posts = run.filter((b) => size(b).y > 0.75).sort(zOrder)
    const caps = run.filter((b) => size(b).y < 0.07).sort(zOrder)
    const rails = run.filter((b) => size(b).z > 1)
    const pickets = run.filter((b) => size(b).y > 0.4 && size(b).y < 0.6).sort(zOrder)
    assert.equal(posts.length, 2)
    assert.equal(caps.length, 2)
    assert.equal(rails.length, 2)
    assert.ok(pickets.length >= 4)
    for (const part of run) {
      // The entire enclosing cylinder, including its widest section, is clear.
      for (const pot of pots) {
        const p = centre(pot)
        p.y = centre(part).y
        assert.ok(part.distanceToPoint(p) > size(pot).x / 2 + 0.01, 'Rail touches pottery')
      }
    }
    for (const [i, post] of posts.entries()) {
      assert.ok(Math.abs(post.min.y - bed.max.y) < 0.0001)
      for (const axis of ['x', 'z'])
        assert.ok(post.min[axis] >= bed.min[axis] && post.max[axis] <= bed.max[axis])
      assert.ok(overlap(post, caps[i]) > 0.001)
    }
    for (const r of rails) for (const upr of [...posts, ...pickets]) assert.ok(overlap(r, upr) > 0.001)
    if (index === 0) continue
    // The right edge is visible at x2292, y1430, beside the post.
    const gap = june(posts[0].min)[0] - limb
    assert.ok(gap > 0 && gap < 15, 'Keep the vessel shoulder exposed')
    const post = centre(posts[0])
    assert.ok(Math.abs(june(post)[0] - 2320) < 8)
    assert.ok(Math.abs(june(centre(caps[0]).setY(caps[0].max.y))[1] - 1374) < 5)
    // A45587S, native rows 1450–1520. Fourth upright crosses the film edge.
    const marks = [2369, 2413, 2457, 2500]
    assert.equal(pickets.length, marks.length)
    for (const [i, p] of pickets.entries()) assert.ok(Math.abs(june(centre(p))[0] - marks[i]) < 8)
    // A47096S is a tentative camera. Compare separation, never global placement.
    const september = project({
      x: 17.578,
      z: 158.77,
      eye: 1.516,
      yaw: 27.243,
      pitch: 0.031,
      fov: 46.129,
      shift: 0.055,
    })
    const separation = september(post)[0] - september(centre(pots[2]))[0]
    assert.ok(Math.abs(separation - 60) < 10)
  }
})
