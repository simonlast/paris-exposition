import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { workshop, acropoleZ } from '../src/boutiques.ts'
import { matches } from '../src/matches.ts'
import { deck, groundHeight, rad, places } from '../src/model.ts'

// Assemble the actual shop in its street frame without a renderer or textures.
const plate = matches.find((m) => m.id === 'A47195')
const frame = new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(8.5, deck(0, acropoleZ), acropoleZ)
const pane = new T.MeshStandardMaterial({ transparent: true })
const meshes = []
function put(shape, material, _color, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.scale.set(w, h, d)
  mesh.applyMatrix4(frame)
  mesh.updateMatrixWorld()
  meshes.push(mesh)
}
const shop = workshop(put, {
  opal: new T.MeshStandardMaterial(),
  glass: { acropole: { material: pane } },
})
shop.acropole()
// Also assemble the real masonry. A wall between the cases and the
// backing would pass a test of the shop alone.
const row = places.find((p) => p.kind === 'shops' && p.x > 0 && Math.abs(p.z - acropoleZ) < p.d / 2)
frame.makeTranslation(row.x, deck(0, row.z), row.z)
const start = meshes.length
shop.core(row, 0)
const core = meshes.slice(start)
test('Only the Acropole bay has a deep pocket. The opposite shop keeps its backing.', () => {
  const ray = new T.Raycaster()
  const distance = (z, direction = 1) => {
    ray.set(new T.Vector3(row.x - (direction * row.w) / 2, 2.2, z), new T.Vector3(direction, 0, 0))
    return ray.intersectObjects(core)[0]?.distance
  }
  assert.ok(distance(acropoleZ) > 3 && distance(acropoleZ) < 3.1)
  for (const z of [acropoleZ - 4, acropoleZ + 4]) {
    assert.ok(Math.abs(distance(z) - 1.82) < 1e-4)
    assert.ok(Math.abs(distance(z, -1) - 1.82) < 1e-4)
  }
  assert.ok(Math.abs(distance(acropoleZ, -1) - 1.82) < 1e-4)
})

function camera() {
  const c = new T.PerspectiveCamera(plate.fov, plate.aspect, 0.12, 2500)
  c.position.set(plate.x, groundHeight(plate.x, plate.z) + plate.eye, plate.z)
  c.rotation.set(plate.pitch * rad, -plate.yaw * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = plate.shift * 2
  c.updateMatrixWorld()
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  return c
}
test('A47195 folded glazing meets at the seven photographed head joints', () => {
  // Estimated centres in the native 1520 × 2048 scan, including the two outer stiles.
  const observed = [
    [267, 1048],
    [432, 1065],
    [625, 1060],
    [757, 1048],
    [912, 1062],
    [1110, 1052],
    [1261, 1043],
  ]
  const c = camera()
  const heads = meshes
    .filter((m) => m.material === pane)
    .map((m) => [-0.5, 0.5].map((x) => m.localToWorld(new T.Vector3(x, 0.5, 0))))
  assert.equal(heads.length, 6)
  const joints = [heads[0][0]]
  for (const [a, b] of heads) {
    assert.ok(a.distanceTo(joints.at(-1)) < 1e-6, 'Gap in folded glass')
    joints.push(b)
  }
  const errors = joints.map((p, i) => {
    const { x, y } = p.project(c)
    const [u, v] = observed[i]
    return (760 * (1 + x) - u) ** 2 + (1024 * (1 - y) - v) ** 2
  })
  const rms = Math.sqrt(errors.reduce((a, b) => a + b) / errors.length)
  assert.ok(rms < 8, 'Joint RMS ' + rms + ' px')
})

test('Both L feet and the bottom of E clear the projecting fascia from the plate and pavement', () => {
  const letters = meshes.find((m) => m.geometry.name === 'L ACROPOLE')
  assert.ok(letters)
  const ray = new T.Raycaster()
  for (const [x, z, h] of [
    [plate.x, plate.z, plate.eye],
    [5.58, -26.84, 1.72],
    [5.58, -21.4, 1.72],
    [5.68, -24.125, 1.72],
  ]) {
    const eye = new T.Vector3(x, groundHeight(x, z) + h, z)
    // Sample the lower strokes in normalized local lettering coordinates.
    for (const u of [-0.44, 0.35, 0.47])
      for (const v of [-0.48, -0.44, -0.4]) {
        const target = letters.localToWorld(new T.Vector3(u, v, 0.45))
        ray.set(eye, target.sub(eye).normalize())
        assert.ok(
          ray.intersectObjects(meshes)[0]?.object === letters,
          'Occluded base at ' + [x, z, u, v],
        )
      }
  }
})
test('A47195 rear surround lies behind the wire cap and projects to the recessed opening', () => {
  const c = camera()
  const ray = new T.Raycaster()
  function at(x, y) {
    ray.setFromCamera(new T.Vector2(x / 760 - 1, 1 - y / 1024), c)
    return ray.intersectObjects(meshes.filter((o) => o.material !== pane))[0]?.point.x - 8.5
  }
  // Clear of the foreground stiles. The photograph gives the reveal
  // edges at x692 and x873 and the sill at y1280. Only test depth order.
  for (const y of [1110, 1180, 1200]) {
    for (const [jamb, opening] of [
      [673, 707],
      [885, 856],
    ]) {
      const inner = at(opening, y)
      assert.ok(Number.isFinite(inner) && inner > at(jamb, y) + 0.12)
      assert.ok(inner > at(opening, 1290) + 0.12)
    }
  }
})
test('A47195 · upper shelf envelopes clear the hangers and follow the two light silhouettes', () => {
  const c = camera()
  const forms = meshes.filter((m) => m.geometry.name === 'Acropole upper shelf')
  assert.equal(forms.length, 2)
  const visible = meshes.filter((m) => m.material !== pane)
  const ray = new T.Raycaster()
  // Row limits read from the native scan. Glare and fine dark details
  // obscure the edges, especially at the small upper ends.
  const rows = [
    [1198, 331, 350, 1211, 1226],
    [1207, 327, 343, 1197, 1240],
    [1219, 318, 343, 1192, 1247],
    [1231, 315, 349, 1189, 1247],
    [1240, 314, 349, 1187, 1245],
  ]
  for (const [i, form] of forms.entries()) {
    const delta = []
    for (const [v, ...edges] of rows) {
      const hits = []
      for (let u = edges[2 * i] - 15; u <= edges[2 * i + 1] + 15; u++) {
        ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - (v + 0.5) / 1024), c)
        if (ray.intersectObjects(visible)[0]?.object === form) hits.push(u)
      }
      assert.ok(hits.length)
      delta.push(hits[0] - edges[2 * i], hits.at(-1) - edges[2 * i + 1])
    }
    const rms = Math.sqrt(delta.reduce((a, x) => a + x * x, 0) / delta.length)
    assert.ok(rms < 6, `Shelf ${i} outer silhouette RMS ${rms} px`)
    // The X axis runs into the case. Check the footprint in world XZ.
    const vertices = form.geometry.attributes.position
    const support = new T.Box3()
    const bounds = new T.Box3().setFromObject(form)
    for (let k = 0; k < vertices.count; k++) {
      if (vertices.getY(k) === 0)
        support.expandByPoint(form.localToWorld(new T.Vector3().fromBufferAttribute(vertices, k)))
    }
    assert.ok(!support.isEmpty())
    const rest = visible.filter((m) => m !== form)
    ray.set(support.getCenter(new T.Vector3()).add(new T.Vector3(0, 0.01, 0)), new T.Vector3(0, -1, 0))
    const { object, distance } = ray.intersectObjects(rest)[0]
    assert.ok(Math.abs(distance - 0.01) < 1e-5)
    assert.ok(new T.Box3().setFromObject(object).expandByScalar(1e-5).containsBox(support))
    for (const m of rest.filter((m) => m.geometry.type === 'CylinderGeometry'))
      assert.ok(!bounds.intersectsBox(new T.Box3().setFromObject(m)))
  }
})

test('A47195 · both wire scrolls span the door beads and keep the two opposed pitches', () => {
  const screen = meshes.find((m) => m.geometry.name === 'Acropole scrolls')
  assert.ok(screen)
  const c = camera()
  const vertices = screen.geometry.attributes.position
  const points = Array.from({ length: vertices.count }, (_, i) =>
    screen.localToWorld(new T.Vector3().fromBufferAttribute(vertices, i)),
  )
  const rails = meshes.filter(
    (m) => m.geometry.type === 'BoxGeometry' && Math.abs(m.scale.x - 0.026) < 1e-6 && m.scale.y > 1.8,
  )
  const ray = new T.Raycaster()
  // The photograph gives the two slopes, curls, crossed ends and base lines.
  // Exterior seating is inferred. Check against the physical frame separately.
  for (const [j, probes] of [
    [
      [465, 1222],
      [531, 1238],
      [553, 1243],
      [488, 1205],
      [501, 1210],
      [481, 1251],
      [596, 1245],
      [520, 1275],
    ],
    [
      [951, 1251],
      [996, 1240],
      [1068, 1220],
      [959, 1227],
      [973, 1230],
      [1080, 1203],
      [1055, 1258],
      [979, 1272],
    ],
  ].entries()) {
    const door = meshes.filter((m) => m.material === pane)[j ? 4 : 1]
    const sides = rails
      .map((m) => new T.Box3().setFromObject(m))
      .filter((box) => box.min.z > acropoleZ === Boolean(j))
    assert.equal(sides.length, 2)
    const wire = points.filter((p) => p.x < 9 && p.z > acropoleZ === Boolean(j))
    for (const p of wire) assert.ok(door.position.x - p.x > 0.004 && door.position.x - p.x < 0.015)
    for (const side of sides) {
      const contacts = wire.filter((p) => side.containsPoint(p))
      assert.ok(new T.Box3().setFromPoints(contacts).getSize(new T.Vector3()).y > 0.055)
    }
    // Nearest visible stroke within the uncertainty in the local stile positions.
    const offsets = probes.map(([u, v]) => {
      for (let r = 0; r <= 7; r++)
        for (let y = -r; y <= r; y++)
          for (let x = -r; x <= r; x++) {
            if (Math.max(Math.abs(x), Math.abs(y)) !== r) continue
            ray.setFromCamera(new T.Vector2((u + x) / 760 - 1, 1 - (v + y) / 1024), c)
            if (ray.intersectObjects(meshes)[0]?.object === screen) return r
          }
      return Infinity
    })
    const rms = Math.sqrt(offsets.reduce((a, r) => a + r * r, 0) / offsets.length)
    assert.ok(rms <= 2.5, 'Visible stroke residuals ' + offsets)
  }
})

test('Acropole scrolls meet their rails and the rear frame rests on the stepped ledge', () => {
  const screen = meshes.find((m) => m.geometry.name === 'Acropole scrolls')
  const { index, attributes } = screen.geometry
  // Each merged tube has its own consecutive vertices. Work on copies so
  // building the BVH cannot change the index order in the shop.
  const parts = []
  let begin = 0,
    lo = 0,
    hi = -1
  for (let i = 0; i < index.count; i += 3) {
    hi = Math.max(hi, index.getX(i), index.getX(i + 1), index.getX(i + 2))
    if (i + 3 < index.count && index.getX(i + 3) <= hi) continue
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.BufferAttribute(attributes.position.array.slice(3 * lo, 3 * (hi + 1)), 3),
    )
    g.setIndex(Array.from(index.array.slice(begin, i + 3), (n) => n - lo))
    g.applyMatrix4(screen.matrixWorld)
    g.computeBoundingBox()
    parts.push(g)
    begin = i + 3
    lo = hi + 1
  }
  const identity = new T.Matrix4()
  const front = parts.filter((g) => g.boundingBox.max.x < 9)
  for (const right of [false, true]) {
    const leaf = front.filter((g) => g.boundingBox.min.z > acropoleZ === right)
    assert.ok(leaf.length > 1)
    // Added members extend the traversal. A detached mark cannot pass
    // on the strength of a nearby silhouette or overlapping box.
    const seen = new Set([leaf[0]])
    for (const piece of seen) {
      const bvh = new MeshBVH(piece)
      for (const other of leaf)
        if (
          !seen.has(other) &&
          piece.boundingBox.intersectsBox(other.boundingBox) &&
          bvh.intersectsGeometry(other, identity)
        )
          seen.add(other)
    }
    assert.equal(seen.size, leaf.length)
  }
  const boxes = meshes.filter((m) => m.geometry.type === 'BoxGeometry')
  const top = new T.Box3().setFromObject(boxes.find((m) => m.scale.x === 2.894))
  const rear = new T.Box3().setFromObject(boxes.find((m) => m.scale.x === 2.849 && m.scale.y === 0.102))
  const middle = parts.filter((g) => g.boundingBox.min.x > 9)
  assert.equal(middle.length, 1)
  assert.ok(new MeshBVH(middle[0]).intersectsBox(top, identity))
  const posts = boxes.filter(
    (m) => m.scale.y > 0.93 && m.scale.y < 0.96 && m.position.x > 9.9 && m.position.x < 10.8,
  )
  assert.equal(posts.length, 7)
  for (const post of posts) {
    const foot = new T.Box3().setFromObject(post)
    const seat = foot.min.x > top.max.x ? rear : top
    assert.ok(Math.abs(seat.max.y - foot.min.y) < 0.002)
    assert.ok(seat.intersectsBox(foot.expandByScalar(1e-7)))
  }
})

test('L’ACROPOLE reads in the same direction from the street on both door leaves', () => {
  const screen = meshes.find((m) => m.geometry.name === 'Acropole scrolls')
  const ray = new T.Raycaster()
  for (const right of [false, true]) {
    // Sample the assembled wire in a common inclined lettering frame.
    // Opposite pitches and tracking are specific to these two leaves.
    function ink(u, v) {
      const rise = (n) => (right ? 15 + (44 * n) / 161 : 56 - (37 * n) / 155)
      const a = right ? 1 + 0.95 * u : 0.985 * u
      const s = a + (right ? 0.222 : 0.181) * rise(a) * v
      const z = acropoleZ + (right ? 0.615 + (0.577 * s) / 161 : -1.152 + (0.566 * s) / 155)
      const y = deck(0, acropoleZ) + (right ? 1.556 : 1.548) + (rise(s) * v) / 270
      ray.set(new T.Vector3(8, y, z), new T.Vector3(1, 0, 0))
      return ray.intersectObject(screen).some((hit) => hit.point.x < 9)
    }
    // L, punctuation, A bar, C, R stem and kick, oval, P, oval, L, E.
    for (const [u, v] of [
      [right ? 7 : 9.5, 0.5],
      [21.8, 0.898],
      [32, 0.357],
      [42.2, 0.504],
      [59, 0.7],
      [68.5, 0.226],
      [76.7, 0.341],
      [89.1, 0.634],
      [95, 0.27],
      [107, 0.659],
      [111.7, 0.341],
      [124.1, 0.634],
      [130, 0.46],
      [136, 0.132],
      [145, 0.89],
      [146, 0.497],
      [right ? 158 : 149, right ? 0.12 : 0.13],
    ]) {
      assert.ok(ink(u, v), 'missing wire at ' + [right, u, v])
    }
    // Keep the counters open, distinguish C from O and P from R.
    for (const [u, v] of [
      [32, 0.57],
      [53, 0.48],
      [65, 0.68],
      [83, 0.56],
      [102, 0.23],
      [101, 0.63],
      [118, 0.5],
      [146, 0.33],
    ]) {
      assert.ok(!ink(u, v), 'filled opening at ' + [right, u, v])
    }
  }
})

test('The second O and all three E tips on each door are visible from the street', () => {
  const screen = meshes.find((m) => m.geometry.name === 'Acropole scrolls')
  const ray = new T.Raycaster()
  // Construction controls in mm from the bay centre and deck. These
  // are fixed points on the reconstructed rods, not photographic picks.
  for (const [leaf, marks] of [
    [
      [-744, 1585],
      [-694, 1609],
      [-599, 1613],
      [-613, 1586],
      [-601, 1558],
    ],
    [
      [1011, 1613],
      [1065, 1672],
      [1169, 1745],
      [1144, 1658],
      [1167, 1581],
    ],
  ].entries()) {
    for (const [x, z] of [
      [5.68, acropoleZ],
      [7.78, leaf ? -23.221 : -24.994],
      [5.58, leaf ? -21.4 : -26.84],
    ]) {
      const eye = new T.Vector3(x, groundHeight(x, z) + 1.62, z)
      for (const [u, v] of marks) {
        const target = new T.Vector3(8.81, deck(0, acropoleZ) + v / 1000, acropoleZ + u / 1000)
        ray.set(eye, target.clone().sub(eye).normalize())
        const hit = ray.intersectObjects(meshes)[0]
        assert.ok(
          hit?.object === screen && hit.point.distanceTo(target) < 0.007,
          'Obscured door stroke at ' + [u, v] + ' from ' + [x, z],
        )
      }
    }
  }
})
