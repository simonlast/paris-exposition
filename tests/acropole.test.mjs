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
const paintedGlass = new T.MeshStandardMaterial()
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
  paintedGlass,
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
    [5.58, acropoleZ - 2.715, 1.72],
    [5.58, acropoleZ + 2.725, 1.72],
    [5.68, acropoleZ, 1.72],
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
    assert.ok(rms < 3, `Shelf ${i} outer silhouette RMS ${rms} px`)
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
      [136, right ? 0.132 : 0.183],
      [145, 0.89],
      [146, 0.497],
      [right ? 158 : 149, right ? 0.12 : 0.185],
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
      // Daylight between the final feet and the lower rail.
      [136, right ? 0.065 : 0.09],
      [149, right ? 0.065 : 0.09],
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
      [-601, 1562],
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
      [7.78, acropoleZ + (leaf ? 0.904 : -0.869)],
      [5.58, acropoleZ + (leaf ? 2.725 : -2.715)],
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

test('A47195 · the rear vessel follows the October shoulder and rests on the ledge', () => {
  const vessel = meshes.find((m) => m.geometry.name === 'Acropole rear vessel')
  assert.ok(vessel)
  const c = camera()
  const ray = new T.Raycaster()
  const opaque = meshes.filter((m) => m.material !== pane)
  const delta = []
  // Fixed scan, 8-bit luma <126 after 1.45 px Gaussian blur.
  // Stay above the script. The foot shape and material are estimates.
  for (const [v, a, b] of [
    [1178, 981, 1005],
    [1186, 981, 1005],
    [1194, 978, 1009],
    [1202, 974, 1011],
    [1210, 974, 1013],
    [1218, 974, 1014],
  ]) {
    const xs = []
    for (let u = 965; u < 1025; u++) {
      ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - (v + 0.5) / 1024), c)
      if (ray.intersectObjects(opaque)[0]?.object === vessel) xs.push(u)
    }
    assert.ok(xs.length)
    delta.push(xs[0] - a, xs.at(-1) - b)
  }
  const rms = Math.sqrt(delta.reduce((sum, d) => sum + d * d, 0) / delta.length)
  assert.ok(rms < 4, 'Rear silhouette RMS ' + rms)
  const bounds = new T.Box3().setFromObject(vessel)
  const other = opaque.filter((m) => m !== vessel)
  const p = bounds.getCenter(new T.Vector3())
  p.y = bounds.min.y + 0.005
  ray.set(p, new T.Vector3(0, -1, 0))
  const { object, distance } = ray.intersectObjects(other)[0]
  assert.ok(Math.abs(distance - 0.005) < 0.0001)
  const top = new T.Box3().setFromObject(object)
  assert.ok(Math.abs(top.max.y - deck(0, acropoleZ) - 1.491) < 0.0001)
  bounds.max.y = bounds.min.y
  assert.ok(top.expandByScalar(0.0001).containsBox(bounds))
})

test('A47195 · the pale right cheek turns forward from the inner post', () => {
  const ray = new T.Raycaster()
  const c = camera()
  const opaque = meshes.filter((m) => m.material !== pane)
  function depth(x, y) {
    ray.setFromCamera(new T.Vector2((x + 0.5) / 760 - 1, 1 - (y + 0.5) / 1024), c)
    return ray.intersectObjects(opaque)[0].point.x - 8.5
  }
  // Upper case only. Below the wire, the pale streak may include glare.
  for (const y of [1115, 1155, 1170]) {
    const post = depth(1034, y)
    const inside = depth(1047, y)
    const nose = depth(1056, y)
    assert.ok(post > inside && inside - nose > 0.14)
    assert.ok(nose > 1.6 && post < 2.3)
  }
})

test('A47195 · the broad pale strip at left is a flat face of the rear case', () => {
  const c = camera()
  const ray = new T.Raycaster()
  const opaque = meshes.filter((m) => m.material !== pane)
  function hit(x) {
    ray.setFromCamera(new T.Vector2((x + 0.5) / 760 - 1, 1 - 1155.5 / 1024), c)
    return ray.intersectObjects(opaque)[0].point.x - 8.5
  }
  const centre = hit(527)
  assert.ok(centre > 1.72 && centre < 2.03)
  for (const x of [514, 542]) assert.ok(Math.abs(hit(x) - centre) < 0.01)
  for (const x of [498, 564]) assert.ok(hit(x) - centre > 0.12)
})

test('Both rear display returns stand on the ledge and carry their heads', () => {
  const c = camera()
  const ray = new T.Raycaster()
  const opaque = meshes.filter((m) => m.material !== pane)
  for (const u of [527, 1049]) {
    ray.setFromCamera(new T.Vector2((u + 0.5) / 760 - 1, 1 - 1155.5 / 1024), c)
    const face = ray.intersectObjects(opaque)[0].object
    const box = new T.Box3().setFromObject(face)
    assert.ok(Math.abs(box.min.y - deck(0, acropoleZ) - 1.491) < 0.0001)
    const others = opaque.filter((m) => m !== face)
    for (const sign of [-1, 1]) {
      const y = sign < 0 ? box.min.y : box.max.y
      const p = box.getCenter(new T.Vector3())
      p.y = y - sign * 0.005
      ray.set(p, new T.Vector3(0, sign, 0))
      const { object, distance } = ray.intersectObjects(others)[0]
      assert.ok(Math.abs(distance - 0.005) < 0.0001)
      const joint = box.clone()
      joint.min.y = joint.max.y = y
      assert.ok(new T.Box3().setFromObject(object).expandByScalar(0.0001).containsBox(joint))
    }
  }
})

test('A47195 · six folded painted lights keep the source orientation and rebate allowance', () => {
  // Projected joints used in tools/acropole.py, not the smaller visible openings.
  const top = [
    [261, 777],
    [432, 801],
    [625, 800],
    [761, 775],
    [908, 799],
    [1106, 798],
    [1266, 773],
  ]
  const bottom = [
    [261, 1050],
    [432, 1059],
    [625, 1059],
    [761, 1049],
    [908, 1059],
    [1106, 1058],
    [1266, 1048],
  ]
  const c = camera()
  const lights = meshes.filter((m) => m.material === paintedGlass)
  assert.equal(lights.length, 6)
  for (const [i, mesh] of lights.entries()) {
    const { position, uv } = mesh.geometry.attributes
    for (let j = 0; j < 4; ++j) {
      const p = mesh.localToWorld(new T.Vector3().fromBufferAttribute(position, j)).project(c)
      const [x, y] = (j < 2 ? top : bottom)[i + (j % 2)]
      assert.ok(
        Math.hypot(760 * (1 + p.x) - x, 1024 * (1 - p.y) - y) < 1,
        'Reproject painted glass after geometry or lens changes',
      )
      assert.ok(Math.abs(1920 * uv.getX(j) - 320 * i - (j % 2 ? 312 : 8)) < 0.001)
      assert.ok(Math.abs(448 * uv.getY(j) - (j < 2 ? 440 : 8)) < 0.001)
    }
  }
})

test('A47195 head · metal strokes, counters and open terminals of L ACROPOLE', () => {
  const letters = meshes.find((m) => m.geometry.name === 'L ACROPOLE')
  const ray = new T.Raycaster()
  const direction = new T.Vector3(0, 0, -1).transformDirection(letters.matrixWorld)
  // Fixed stations across the 1090 px plate band, measured up from the
  // sill. Check the solid mesh, including any accidental filled counters.
  for (const [name, strokes, clear] of [
    [
      'L',
      [
        [118, 26],
        [168, 3],
      ],
      [[145, 30]],
    ],
    [
      'A',
      [
        [229, 23],
        [263, 10],
        [249, 54],
      ],
      [
        [249, 21],
        [250, 3],
      ],
    ],
    [
      'C',
      [
        [317, 24],
        [375, 42],
      ],
      [
        [345, 26],
        [378, 28],
      ],
    ],
    [
      'R',
      [
        [418, 26],
        [473, 6],
      ],
      [
        [440, 36],
        [440, 9],
      ],
    ],
    [
      'O',
      [
        [518, 28],
        [570, 28],
      ],
      [[545, 20]],
    ],
    [
      'P',
      [
        [619, 30],
        [642, 20],
      ],
      [
        [645, 38],
        [674, 7],
      ],
    ],
    [
      'O',
      [
        [716, 28],
        [770, 28],
      ],
      [[744, 30]],
    ],
    [
      'L',
      [
        [817, 20],
        [867, 3],
      ],
      [[861, 29]],
    ],
    [
      'E',
      [
        [922, 26],
        [971, 39],
        [971, 53],
        [971, 3],
      ],
      [
        [971, 28],
        [971, 46],
      ],
    ],
  ])
    for (const [expected, samples] of [
      [true, strokes],
      [false, clear],
    ]) {
      for (const [x, y] of samples) {
        const pt = letters.localToWorld(new T.Vector3((x - 547.5) / 873.8, (y - 28) / 56.8, 1))
        ray.set(pt, direction)
        assert.equal(ray.intersectObject(letters).length > 0, expected, name + ' at ' + [x, y])
      }
    }
})

test('Both head leads turn clear of the lip and connect to the shop fittings', () => {
  const leads = meshes.filter((m) => m.geometry.name === 'Acropole head lead')
  assert.equal(leads.length, 2)
  for (const lead of leads) {
    const bvh = new MeshBVH(lead.geometry)
    const inv = lead.matrixWorld.clone().invert()
    const local = (m) => inv.clone().multiply(m.matrixWorld)
    const hits = (m) => bvh.intersectsGeometry(m.geometry, local(m))
    const contacts = meshes.filter(
      (m) => m !== lead && m.position.y > deck(0, acropoleZ) + 0.7 && hits(m),
    )
    assert.ok(
      contacts.some((m) => m.scale.y === 3.568),
      'floating above tube',
    )
    assert.ok(
      contacts.some((m) => m.scale.x === 0.012),
      'missing ball',
    )
    assert.ok(
      contacts.some((m) => m.scale.x === 0.041),
      'missed retainer',
    )
    const lip = meshes.find((m) => m.scale.x === 3.582)
    assert.ok(bvh.closestPointToGeometry(lip.geometry, local(lip)).distance > 0.002)
    if (lead.geometry.boundingBox.min.y < 1)
      assert.ok(
        contacts.some((m) => m.scale.z === 0.098),
        'missed lower retainer',
      )
  }
})

test('A47195 · shelf mounts bear on the ledge, right oval rises towards the right', () => {
  const c = camera()
  const mounts = meshes.filter((m) => m.geometry.name === 'Acropole slant')
  assert.equal(mounts.length, 2)
  for (const mount of mounts) {
    const p = mount.geometry.attributes.position,
      foot = new T.Box3()
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getY(i)) < 1e-6) foot.expandByPoint(new T.Vector3().fromBufferAttribute(p, i))
    }
    const size = foot.getSize(new T.Vector3())
    assert.ok(size.x > 0.04 && size.z > 0.02, 'A bevel must not lift one end off the shelf')
  }
  const oval = meshes.find((m) => m.geometry.name === 'Acropole inclined oval')
  const box = (m) => new T.Box3().setFromObject(m)
  const ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0)
  for (const m of [...mounts, oval]) {
    const bounds = box(m)
    const support = bounds.getCenter(new T.Vector3())
    support.y = bounds.min.y + 0.001
    ray.set(support, down)
    const hit = ray.intersectObjects(meshes.filter((o) => o !== m && o.material !== pane))[0]
    assert.ok(Math.abs(hit.distance - 0.001) < 0.00001, 'Foot seats exactly on shelf')
    assert.ok(box(hit.object).getSize(new T.Vector3()).z > 0.48)
    for (const o of meshes.filter((o) => o.geometry.type === 'CylinderGeometry'))
      assert.ok(!bounds.intersectsBox(box(o)), 'Hanger clears the mount')
  }
  // The back foot reaches the inclined rim and the shelf beneath it.
  const foot = meshes.find(
    (m) =>
      m.geometry.type === 'BoxGeometry' &&
      Math.abs(m.scale.x - 0.032) < 1e-6 &&
      Math.abs(m.scale.z - 0.018) < 1e-6,
  )
  assert.ok(foot)
  const base = box(foot),
    mid = base.getCenter(new T.Vector3())
  assert.ok(Math.abs(base.min.y - box(oval).min.y) < 1e-6)
  ray.set(new T.Vector3(base.max.x + 0.001, base.max.y, mid.z), new T.Vector3(-1, 0, 0))
  const contact = ray.intersectObject(oval)[0]
  assert.ok(contact && contact.point.x >= base.min.x - 0.0001 && contact.point.x <= base.max.x)
  const v = oval.geometry.attributes.position
  // Check the balance in plan. At the centre of the dish the support
  // polygon joins the back foot to the single low point on the rim.
  const low = new T.Vector3(0, Infinity, 0)
  const position = new T.Vector3()
  for (let i = 0; i < v.count; i++) {
    position.fromBufferAttribute(v, i)
    if (position.y < low.y) low.copy(position)
  }
  oval.localToWorld(low)
  const weight = box(oval).getCenter(new T.Vector3())
  const t = (weight.x - low.x) / (base.min.x - low.x)
  assert.ok(t > 0 && t < 1)
  assert.ok(
    weight.z > low.z + t * (base.min.z - low.z) && weight.z < low.z + t * (base.max.z - low.z),
    'Shelf rest under the middle of the oval',
  )

  const projected = new T.Box2()
  const points = []
  for (let i = 0; i < v.count; i++) {
    const a = oval.localToWorld(new T.Vector3().fromBufferAttribute(v, i)).project(c)
    const p = new T.Vector2((1 + a.x) * 760, (1 - a.y) * 1024)
    projected.expandByPoint(p)
    points.push(p)
  }
  const { min, max } = projected
  assert.ok(Math.abs(min.x - 1200) < 6 && Math.abs(max.x - 1235) < 6)
  assert.ok(Math.abs(min.y - 1288) < 5 && Math.abs(max.y - 1318) < 3)
  const centre = projected.getCenter(new T.Vector2())
  const cov = points.reduce((s, p) => s + (p.x - centre.x) * (centre.y - p.y), 0) / points.length
  assert.ok(cov > 8, 'Rim turns up to the right in October')
})
