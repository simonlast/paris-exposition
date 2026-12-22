import panels from '../src/pomonePanels.json' with { type: 'json' }
import { transom, mosaic } from '../src/pomoneLights.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { OBB } from 'three/addons/math/OBB.js'
import { closeCity, reflectedCity } from '../src/kit.ts'
import { pomone } from '../src/pomone.ts'
import { parisLight } from '../src/parisLight.ts'
import { matches } from '../src/matches.ts'
import { pomoneReceiver } from '../src/walkProbes.ts'
import { groundHeight, pomoneFront, rad, walkable } from '../src/model.ts'
function build() {
  const scene = new T.Scene()
  pomone(
    scene,
    {
      stucco: new T.MeshStandardMaterial(),
      glass: { pomone: { material: new T.ShaderMaterial({ transparent: true, depthWrite: false }) } },
      bronze: new T.MeshStandardMaterial(),
    },
    new T.Texture(),
  )
  scene.updateMatrixWorld()
  assert.equal(scene.children.length, 1)
  return scene.children[0]
}
test('A47152S · verify built transom and name positions against 2560-pixel plate', () => {
  const hall = build()
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  const matrix = new T.Matrix4()
  const backing = [],
    names = []
  for (const mesh of hall.children) {
    if (!(mesh.geometry instanceof T.BoxGeometry)) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const centre = new T.Vector3().setFromMatrixPosition(matrix)
      const size = new T.Vector3().setFromMatrixScale(matrix)
      if (Math.abs(size.x - 5.34) < 0.001 && Math.abs(size.y - 4.35) < 0.001)
        backing.push(matrix.clone())
      if (centre.z > 7.096 && centre.z < 7.104 && size.y > 1.9 && size.y < 2.02 && centre.y > 5.29)
        names.push(matrix.clone())
    }
  }
  assert.equal(backing.length, 1)
  assert.equal(names.length, 1)
  const errors = []
  function sample(matrix, x, y, u, v) {
    const p = new T.Vector3(x, y, 0.5)
      .applyMatrix4(matrix)
      .applyMatrix4(hall.matrixWorld)
      .project(camera)
    errors.push(Math.hypot(1280 * (1 + p.x) - u, 950 * (1 - p.y) - v))
  }
  sample(backing[0], -0.5, 0.5, 940, 741)
  sample(backing[0], 0.5, 0.5, 1503, 709)
  sample(backing[0], 0.5, -0.5, 1498, 1190)
  sample(backing[0], -0.5, -0.5, 940, 1197)
  sample(names[0], 0, -0.5, 1109, 1077)
  sample(names[0], 0, 0.5, 1316, 1070)
  const rms = Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / errors.length)
  assert.ok(rms < 14 && Math.max(...errors) < 18, 'registration errors ' + errors.join(', '))
})
test('Cut glass has real depth, varied normals, bounded coverage and no collapsed panes', () => {
  const hall = build()
  const inscriptions = hall.children.filter((m) => m.geometry.name === 'Pomone transom lettering')
  assert.equal(inscriptions.length, 1)
  assert.equal(inscriptions[0].count, 1)
  // The signs on the walls and doors share one more draw.
  assert.equal(hall.children.filter((m) => m.geometry.name === 'Pomone signs').length, 1)
  // The roof with its opening for the lantern is one more.
  assert.ok(hall.children.length - inscriptions.length <= 10)
  let triangles = 0
  for (const mesh of hall.children) {
    assert.ok(mesh.isInstancedMesh && mesh.receiveShadow && mesh.userData.customFinish)
    assert.equal(mesh.castShadow, mesh.geometry.name !== 'Pomone stair inlay')
    triangles += (mesh.geometry.index.count / 3) * mesh.count
  }
  assert.ok(triangles <= 50000, 'triangles ' + triangles)
  const mesh = hall.children.find((m) => m.material.vertexColors)
  const g = mesh.geometry
  const { position, normal } = g.attributes
  const tri = new T.Triangle(),
    n = new T.Vector3()
  // The ridges sit over the substrate. Summing both counts an overlap
  // twice. Check each layer and the bounds of the assembled chart.
  const ridges = []
  mosaic([], [], [], ridges)
  const start = g.index.count - ridges.length
  let substrate = 0,
    relief = 0
  const orientations = new Set()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  assert.ok(min.z <= 7.03 && max.z >= 7.04 && max.z < 7.05)
  for (let i = 0; i < g.index.count; i += 3) {
    const j = g.index.getX(i)
    tri.a.fromBufferAttribute(position, j)
    tri.b.fromBufferAttribute(position, g.index.getX(i + 1))
    tri.c.fromBufferAttribute(position, g.index.getX(i + 2))
    const size = tri.getArea()
    assert.ok(size > 0)
    tri.getNormal(n)
    assert.ok(n.z > -0.0001)
    if (n.z > 0.7) orientations.add(Math.round(n.y * 1000))
    if (i < start) substrate += size * n.z
    else relief += size * n.z
    assert.ok(Math.abs(n.fromBufferAttribute(normal, j).length() - 1) < 0.0001)
  }
  assert.ok(orientations.size >= 25)
  // 119 outlines with the offset returns by the east jamb. Projected m².
  assert.ok(Math.abs(substrate - 18.71685) < 0.001)
  assert.ok(relief > 4.5 && relief < (5.34 * 4.35) / 4)
  assert.ok(
    min.x >= -2.7 && max.x <= 2.7 && min.y >= 4.17 && max.y <= 8.58,
    JSON.stringify(g.boundingBox),
  )
})

// Each screen has 107 curved rib segments and two stiles at the end of
// the shared metal mesh. Each octagon has eight flat sides and two caps.
const prismSize = 8 * 4 + 2 * 8
const screenStart = (p) => p.count - 2 * 109 * prismSize
// Nine caps of five quads and two pentagons. Eight also have two visible underside returns.
const nosingStart = (p) => screenStart(p) - 9 * 30 - 8 * 8

for (const side of [-1, 1])
  test('The open gate and all its ribs connect to jamb ' + side, () => {
    const hall = build()
    const jamb = [],
      gate = []
    const matrix = new T.Matrix4()
    for (const mesh of hall.children) {
      if (!(mesh.geometry instanceof T.BoxGeometry)) continue
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const centre = new T.Vector3().setFromMatrixPosition(matrix)
        if (
          side * centre.x > 3 ||
          side * centre.x < 2.56 ||
          centre.z < 7.05 ||
          centre.z > 9.45 ||
          centre.y < 1.42 ||
          centre.y > 4.17
        )
          continue
        const size = new T.Vector3().setFromMatrixScale(matrix).multiplyScalar(0.5)
        const obb = new OBB(
          centre,
          size,
          new T.Matrix3().setFromMatrix4(new T.Matrix4().extractRotation(matrix)),
        )
        if (centre.z < 7.09) {
          if (Math.abs(size.y - 1.39) < 0.0001) jamb.push(obb)
        } else gate.push(obb)
      }
    }
    assert.equal(jamb.length, 1)
    assert.equal(gate.length, 4)
    // Recover each actual member from opposite cap corners and edge midpoints.
    const p = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering').geometry
      .attributes.position
    const bars = new Set()
    for (let i = screenStart(p) + 32; i < p.count; i += prismSize) {
      const midpoint = (a, b) =>
        new T.Vector3()
          .fromBufferAttribute(p, i + a)
          .lerp(new T.Vector3().fromBufferAttribute(p, i + b), 0.5)
      const foot = midpoint(0, 4),
        head = midpoint(8, 12)
      const centre = foot.clone().lerp(head, 0.5)
      if (side * centre.x < 0) continue
      const x = midpoint(2, 3).sub(midpoint(6, 7)),
        y = head.sub(foot),
        z = midpoint(0, 1).sub(midpoint(4, 5))
      const half = new T.Vector3(x.length(), y.length(), z.length()).multiplyScalar(0.5)
      // Remove the tiny skew left by Float32 positions on the short axes.
      const u = new T.Vector3().crossVectors(y, z).normalize()
      assert.ok(u.dot(x.normalize()) > 0.99999)
      const basis = new T.Matrix4().makeBasis(u, y.normalize(), z.crossVectors(u, y))
      assert.ok(Math.abs(basis.determinant() - 1) < 1e-5)
      const stile = half.x > 0.02
      assert.ok(Math.abs(half.x - (stile ? 0.0315 : 0.011)) < 1e-6)
      assert.ok(Math.abs(half.z - (stile ? 0.035 : 0.0105)) < 1e-6)
      const bar = new OBB(centre, half, new T.Matrix3().setFromMatrix4(basis))
      for (let j = 0; j < 16; j++) {
        const q = new T.Vector3()
          .fromBufferAttribute(p, i + j)
          .sub(centre)
          .applyMatrix3(bar.rotation.clone().transpose())
        assert.ok(Math.abs(Math.abs(q.x) / half.x + Math.abs(q.z) / half.z - 1.68) < 0.0003)
        assert.ok(Math.abs(Math.abs(q.y) - half.y) < 0.000002)
      }
      bars.add(bar)
      gate.push(bar)
    }
    assert.equal(gate.length, 113)
    // Require actual solid contact, half a millimetre inside the adjacent
    // member, including the diagonal cut of its chamfer.
    function seated(point, g) {
      const { x, y, z } = point.clone().sub(g.center).applyMatrix3(g.rotation.clone().transpose())
      const a = g.halfSize
      return (
        Math.abs(x) < a.x - 0.0005 &&
        Math.abs(y) < a.y - 0.0005 &&
        Math.abs(z) < a.z - 0.0005 &&
        (!bars.has(g) ||
          Math.abs(x) / a.x + Math.abs(z) / a.z < 1.68 - 0.0005 * Math.hypot(1 / a.x, 1 / a.z))
      )
    }
    const ribs = [...bars].filter((g) => g.halfSize.x < 0.02)
    assert.equal(ribs.length, 107)
    const links = []
    const ends = ribs.map((rib) => {
      const axis = new T.Vector3().fromArray(rib.rotation.elements, 3)
      return [-1, 1].map((sign) => {
        const point = rib.center.clone().addScaledVector(axis, sign * (rib.halfSize.y - 0.00125))
        const adjacent = gate.filter((g) => g !== rib && seated(point, g))
        assert.ok(adjacent.length)
        for (const g of adjacent) links.push([rib, g])
        return point
      })
    })
    // Reject collisions between ribs that do not share an elbow.
    for (const [i, a] of ribs.entries())
      for (let j = 0; j < i; j++)
        if (a.intersectsOBB(ribs[j], 1e-6))
          assert.ok(ends[i].some((u) => ends[j].some((v) => u.distanceTo(v) < 1e-5)))
    // Verify both ends of the top and bottom rails and the kick against
    // the real profile. Only the hinge-side stile touches the jamb.
    const stiles = [...bars].filter((g) => g.halfSize.x > 0.02)
    const frames = gate.filter((g) => !bars.has(g))
    const edge = frames.find((g) => g.halfSize.y > 1)
    assert.ok(edge && Math.abs(edge.halfSize.z - 0.012) < 1e-5)
    const free = stiles.find((g) => g.center.z > 9)
    for (const y of [-1.29, 0, 1.29]) {
      const q = new T.Vector3(0, y, 0.0105).applyMatrix3(edge.rotation).add(edge.center)
      assert.ok(seated(q, edge) && seated(q, free))
    }
    links.push([edge, free])
    for (const frame of [...jamb, ...frames.filter((g) => g !== edge)]) {
      let count = 0
      for (const stile of stiles) {
        const center = stile.center.clone().setY(frame.center.y)
        const offsets = [-0.82, -0.46, 0, 0.46, 0.82]
        if (
          !offsets.some((x) =>
            offsets.some((z) => {
              const point = new T.Vector3(x * stile.halfSize.x, 0, z * stile.halfSize.z)
                .applyMatrix3(stile.rotation)
                .add(center)
              return seated(point, stile) && seated(point, frame)
            }),
          )
        )
          continue
        links.push([frame, stile])
        count++
      }
      assert.equal(count, frame === jamb[0] ? 1 : 2)
    }
    const reached = new Set(jamb)
    for (const piece of reached)
      for (const [a, b] of links) {
        if (piece === a) reached.add(b)
        if (piece === b) reached.add(a)
      }
    assert.equal(reached.size, gate.length + 1)
  })

test('Exit open into the hall, entrance glazed, adjacent grille closed', () => {
  const hall = build()
  function depth(x) {
    const origin = new T.Vector3(x, 2.7, 8.3)
    const ray = new T.Raycaster(
      origin.applyMatrix4(hall.matrixWorld),
      new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld),
    )
    return ray.intersectObject(hall)[0].distance
  }
  assert.ok(depth(-1.54) > 12 && depth(-1.54) < 14, depth(-1.54))
  assert.ok(depth(1.54) > 1.2 && depth(1.54) < 1.4)
  assert.ok(depth(-0.7) > 1.2 && depth(-0.7) < 1.4)
})
test('Pomone glazing overlays cover five backed panes, leaving the exit open and the probe clear', () => {
  const hall = build()
  const transparent = hall.children.filter((mesh) => mesh.material.transparent)
  assert.equal(transparent.length, 1)
  const [surface] = transparent
  assert.equal(surface.count, 5)
  assert.ok(surface.layers.isEnabled(closeCity))
  assert.ok(!surface.layers.isEnabled(reflectedCity))
  assert.ok(!surface.layers.isEnabled(0))
  const m = new T.Matrix4(),
    ray = new T.Raycaster()
  const hits = []
  for (let i = 0; i < surface.count; i++) {
    surface.getMatrixAt(i, m)
    const p = new T.Vector3().setFromMatrixPosition(m)
    assert.ok(p.z > 7.04 && p.z < 7.062)
    hits.push(+p.x.toFixed(3))
    const v = new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld)
    ray.set(p.applyMatrix4(hall.matrixWorld), v)
    ray.far = 0.026
    const hitsBack = ray
      .intersectObjects(hall.children)
      .filter((hit) => hit.object.material.isMeshStandardMaterial)
    assert.ok(hitsBack.length, 'No physical backing on glass ' + i)
  }
  assert.deepEqual(
    hits.sort((a, b) => a - b),
    [-2.349, -0.721, 0.721, 1.54, 2.349],
  )
})

test('A47152S · the two diagonals cross the correct door lights and terminate in the stops', () => {
  const hall = build()
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const ray = new T.Raycaster()
  ray.layers.enable(closeCity)
  function visible(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    return ray.intersectObjects(hall.children)[0]
  }
  const matrix = new T.Matrix4()
  function bar(points) {
    const hits = points.map(([x, y]) => visible(x, y))
    const { object, instanceId } = hits[0]
    assert.ok(!object.material.transparent && object.geometry instanceof T.BoxGeometry)
    assert.ok(hits.every((h) => h.object === object && h.instanceId === instanceId))
    object.getMatrixAt(instanceId, matrix)
    // Test both ends against the actual metal in the jambs.
    for (const end of [-0.5, 0.5]) {
      const point = new T.Vector3(0, end, 0).applyMatrix4(matrix)
      let seated = false
      const inv = new T.Matrix4()
      for (let i = 0; i < object.count; i++) {
        if (i === instanceId) continue
        object.getMatrixAt(i, inv)
        const p = point.clone().applyMatrix4(inv.invert())
        if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 0.5) {
          seated = true
          break
        }
      }
      assert.ok(seated, 'unsupported end at ' + point.toArray())
    }
    return instanceId
  }
  const left = bar([
    [1133, 1437],
    [1144, 1425],
    [1157, 1411],
  ])
  const right = bar([
    [1347, 1355],
    [1380, 1388],
    [1419, 1427],
  ])
  assert.notEqual(left, right)
  // Old descending west bar, duplicate east bar and low entrance bar.
  for (const [x, y] of [
    [1133, 1404],
    [1156, 1427],
    [1285, 1418],
    [1305, 1399],
    [1358, 1382],
    [1404, 1427],
  ])
    assert.ok(visible(x, y).object.material.transparent, 'expected clear reflection at ' + [x, y])
})

test('A47152S · both ends of every came intersect another fitted member', () => {
  const pieces = []
  const centre = new T.Vector3(),
    delta = new T.Vector3(),
    axis = new T.Matrix3()
  transom((x, y, z, X, Y, Z, w, d) => {
    if (z > 7.09) return // the applied name frame sits above the leading
    const a = new T.Vector3(x, y, z),
      b = new T.Vector3(X, Y, Z)
    centre.addVectors(a, b).multiplyScalar(0.5)
    delta.subVectors(b, a)
    const h = delta.length()
    assert.ok(h > 0.002)
    axis.set(delta.y / h, delta.x / h, 0, -delta.x / h, delta.y / h, 0, 0, 0, 1)
    const half = new T.Vector3(w / 2, h / 2 + 0.00125, d / 2)
    const slab = new OBB(centre.clone(), half, axis.clone())
    pieces.push({ a, b, slab })
  })
  assert.ok(pieces.length > 440)
  for (const piece of pieces) {
    for (const p of [piece.a, piece.b]) {
      // Cut a slice through the leading at its endpoint, not its whole
      // length. A long overhanging bar can touch something at the middle.
      const tip = piece.slab.clone()
      tip.center.copy(p)
      tip.halfSize.y = 0.00125
      assert.ok(
        pieces.some((q) => q !== piece && tip.intersectsOBB(q.slab, 1e-8)),
        p.toArray().join(),
      )
    }
  }
})

test('A47152S · continuous inset scales seated in the original backing', () => {
  const hall = build()
  const g = hall.children.find((m) => m.material.vertexColors).geometry
  const p = g.attributes.position
  const roots = new Int32Array(p.count).map((_, i) => i)
  function root(i) {
    while (i !== roots[i]) i = roots[i]
    return i
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const j = root(g.index.getX(i))
    roots[root(g.index.getX(i + 1))] = j
    roots[root(g.index.getX(i + 2))] = j
  }
  const parts = new Map()
  for (let i = 0; i < p.count; i++) {
    const id = root(i)
    if (!parts.has(id))
      parts.set(id, { low: Infinity, high: -Infinity, n: 0, foot: false, rim: new T.Box2() })
    const part = parts.get(id)
    const z = p.getZ(i)
    // Orthographic chart in cm, origin at the top left of the frame.
    if (z < 7.03) part.rim.expandByPoint(new T.Vector2(267 + p.getX(i) * 100, 855 - p.getY(i) * 100))
    part.n++
    part.low = Math.min(z, part.low)
    part.high = Math.max(z, part.high)
    if (z < 7.03 && Math.abs(p.getX(i)) <= 2.67 && p.getY(i) >= 4.2 && p.getY(i) <= 8.55)
      part.foot = true
  }
  const cut = [...parts.values()].filter((a) => a.high > 7.046)
  assert.ok(cut.length >= 500)
  assert.ok(cut.filter((a) => a.n >= 33).length >= 65, 'missing ridged sweeps')
  assert.ok(
    cut.every((a) => a.foot),
    'cut does not penetrate backing',
  )
  // The left and right oblique sprays turn in opposing pairs. The
  // staircase beneath the diagonal has wider, nearly horizontal cuts.
  const centre = new T.Vector2()
  const size = new T.Vector2()
  for (const [x, y, width, height] of [
    [51, 88, 2, 9],
    [65, 85, 2, 9],
    [56, 98, 2, 9],
    [93, 311, 3, 9],
    [104, 306, 4, 9],
    [428, 323, 5, 14],
    [437, 322, 3, 14],
    [452, 310, 3, 17],
    [458, 316, 3, 17],
    [136, 266, 6, 16],
    [154, 271, 7, 19],
    [164, 269, 3, 12],
    [172, 278, 7, 10],
    [130, 288, 12, 3],
    [153, 289, 12, 3],
    [206, 240, 11, 2],
    [226, 236, 11, 2],
    [211, 249, 11, 2],
  ]) {
    const hit = cut.some(({ rim }) => {
      rim.getCenter(centre)
      rim.getSize(size)
      return size.x >= width && size.y >= height && Math.hypot(centre.x - x, centre.y - y) < 3.5
    })
    assert.ok(hit, 'missing blade at ' + [x, y])
  }
})

test('A47152S · dark stair strips separate progressively towards the foot', () => {
  const hall = build()
  const m = new T.Matrix4(),
    c = new T.Color(),
    p = new T.Vector3()
  const spacings = Array.from({ length: 9 }, () => [])
  const pale = Array.from({ length: 9 }, () => [])
  for (const mesh of hall.children) {
    if (!(mesh.geometry instanceof T.BoxGeometry)) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      p.setFromMatrixPosition(m)
      if (Math.abs(p.x) > 0.4 || p.z < 9.9 || p.z > 12.2 || p.y > 1.42) continue
      mesh.getColorAt(i, c)
      const k = Math.floor((p.y * 9) / 1.42)
      if (c.r <= 0.08) spacings[k].push(p.x)
      else if (mesh.geometry.name === 'Pomone stair inlay' && c.r > 0.35) pale[k].push(p.x)
    }
  }
  const counts = spacings.map((list) => list.length)
  // Medians of seven repeats on each of the two October plates. Distinguish
  // intermediate substrate between pale stripes from a third dark strip.
  assert.deepEqual(counts, [2, 2, 2, 2, 2, 3, 4, 3, 2])
  assert.deepEqual(
    pale.map((list) => list.length),
    [0, 0, 3, 2, 2, 2, 2, 4, 3],
  )
  for (const [lanes, expected] of [
    [
      spacings.slice(4),
      [
        [-25, 31],
        [-25, 7, 38],
        [-36, -27, 1, 14],
        [-30, -6, 24],
        [-12, 33],
      ],
    ],
    [
      pale.slice(2),
      [
        [-6, 0, 7],
        [-3, 7],
        [-8, 14],
        [-12, 23],
        [-17, 32],
        [-38, -23, 5, 15],
        [-28, -2, 24],
      ],
    ],
  ]) {
    lanes.forEach((row, k) => row.forEach((x, j) => assert.ok(Math.abs(100 * x - expected[k][j]) < 1.6)))
  }
  // Adjacent groups repeat at ~0.80m. Across bottom four risers
  // the paired dark strokes diverge by ~7 cm per step.
  const gaps = spacings.slice(0, 4).map(([x, X]) => X - x)
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(gaps[i] - (0.24 + 0.07 * i)) < 0.022)
})
test('A47152S · dressed treads are seated and platform chevrons meet at both edges', () => {
  const hall = build(),
    m = new T.Matrix4()
  // Roux-Spitz, fig. 26. Two flared widths, four parallel nosings
  // between plinths, three diminishing widths at the head.
  const steps = [],
    half = [4.74, 4.38, 4.026, 4.026, 4.026, 4.026, 3.57, 3.29, 3.01]
  let landing, landingWidth
  const piers = []
  for (const mesh of hall.children) {
    if (!(mesh.geometry instanceof T.BoxGeometry) || mesh.geometry.index.count !== 36) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const size = new T.Vector3().setFromMatrixScale(m)
      const { x, y, z } = new T.Vector3().setFromMatrixPosition(m)
      const level = Math.abs(y + size.y / 2 - 1.42) < 1e-5 && size.y > 1.4
      if (level && Math.abs(x) > 1 && z < 9.65 && Math.abs(z + size.z / 2 - 9.96) < 1e-5)
        piers.push(x - (Math.sign(x) * size.x) / 2)
      if (Math.abs(x) > 0.01 || size.x < 5 || z < 7) continue
      if (level) {
        landing = z + size.z / 2
        landingWidth = size.x
      }
    }
  }
  const caps = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering').geometry
  const pos = caps.attributes.position
  let cursor = nosingStart(pos)
  for (const [k, w] of half.entries()) {
    const step = new T.Box3()
    const end = cursor + (k === 8 ? 30 : 38)
    const front = 12.2 - 0.28 * k
    const tri = new T.Triangle()
    let soffit = 0
    for (let i = 0; i < caps.index.count; i += 3) {
      const a = caps.index.getX(i)
      if (a < cursor || a >= end) continue
      tri.setFromAttributeAndIndices(pos, a, caps.index.getX(i + 1), caps.index.getX(i + 2))
      for (const v of [tri.a, tri.b, tri.c]) step.expandByPoint(v)
      if (tri.getNormal(new T.Vector3()).y < -0.9) {
        const p = tri.getMidpoint(new T.Vector3())
        assert.ok(p.z >= front - 0.01801 || Math.abs(p.x) >= w - 0.00001, 'buried underside')
        soffit += tri.getArea()
      }
    }
    cursor = end
    // Front lip plus two 12.5 mm returns where the cap exceeds its base.
    assert.ok(
      Math.abs(soffit - 2 * w * 0.018 - (k === 8 ? 0 : 0.025 * 0.302)) < 0.00002,
      'open soffit ' + k,
    )
    steps.push({ z: step.max.z, back: step.min.z, w: step.max.x - step.min.x, y: step.max.y })
  }
  steps.sort((a, b) => b.z - a.z)
  assert.equal(steps.length, 9)
  steps.forEach((step, k) => {
    assert.ok(Math.abs(step.w - 2 * half[k] - (k === 8 ? 0 : 0.025)) < 0.002)
    assert.ok(Math.abs(step.y - ((k + 1) * 1.42) / 9) < 0.00001)
    assert.ok(Math.abs(step.z - (12.2 - 0.28 * k)) < 0.00001)
  })
  assert.ok(Math.abs(landing - steps.at(-1).back) < 0.00001, 'landing must abut the top cap')
  assert.equal(piers.length, 2)
  assert.ok(piers[0] * piers[1] < 0)
  for (const x of piers)
    for (const w of [landingWidth, steps.at(-1).w])
      assert.ok(
        Math.abs(Math.abs(x) - w / 2) < 1e-5,
        'both deck and top nosing must meet each level pier',
      )
  const ends = []
  const lanes = Array.from({ length: 9 }, () => [])
  for (const mesh of hall.children) {
    if (mesh.geometry.name !== 'Pomone stair inlay') continue
    // The cap has four vertical returns. Each upper seam must coincide
    // with the tread and its foot must reach below the supporting plane.
    const g = mesh.geometry,
      pos = g.attributes.position
    const ids = new Set(g.index.array)
    const returns = [
      [4, 6],
      [1, 3],
      [5, 7],
      [0, 2],
    ]
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const p = mesh.geometry.attributes.position
      const tread = [8, 9, 10, 11].map((j) => new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(m))
      const { x, y, z } = new T.Vector3().setFromMatrixPosition(m)
      const surface = z < 9.65 ? 1.42 : steps[Math.floor((y * 9) / 1.42)].y
      returns.forEach(([top, foot], i) => {
        const point = (id) => new T.Vector3().fromBufferAttribute(pos, id).applyMatrix4(m)
        assert.ok(ids.has(foot) && ids.has(top))
        assert.ok(point(top).distanceTo(tread[i]) < 1e-5)
        const base = point(foot)
        assert.ok(Math.hypot(base.x - tread[i].x, base.z - tread[i].z) < 1e-5 && base.y < surface)
      })
      if (z < 9.65) {
        assert.ok(
          tread.every(
            (t) => Math.abs(t.x) < 3.125 && t.z >= 6.85 && t.z <= landing && t.y > 1.423 && t.y < 1.425,
          ),
        )
        ends.push(...tread)
      } else {
        const k = Math.floor((y * 9) / 1.42)
        assert.ok(
          tread.every(
            (t) =>
              Math.abs(t.y - ((k + 1) * 1.42) / 9 - 0.002) < 0.00001 && Math.abs(t.x) < half[k] + 0.001,
          ),
        )
        assert.ok(Math.abs(x) < half[k])
        const front = steps[k].z
        const leading = Math.max(...tread.map((t) => t.z))
        assert.ok(front - leading > 0.013 && front - leading < 0.014, 'strip over bevel')
        const rear = Math.min(...tread.map((t) => t.z))
        assert.ok(rear > steps[k].back && rear < steps[k].back + 0.001, 'unsupported rear strip')
        lanes[k].push(tread)
      }
    }
  }
  // All strip edges are linear in z. Disjoint ordered intervals
  // along both ends guarantee no crossing anywhere on a tread.
  for (const lane of lanes) {
    assert.ok(lane.length > 1)
    lane.sort((a, b) => a[0].x - b[0].x)
    for (let i = 1; i < lane.length; i++) {
      for (const j of [0, 2]) assert.ok(lane[i][j].x > lane[i - 1][j + 1].x + 0.001)
    }
  }
  assert.equal(ends.length, 3 * 14 * 4)
  for (const p of ends) {
    if (Math.abs(p.x) > 2.75) continue
    assert.ok(
      ends.some((q) => q !== p && p.distanceTo(q) < 0.00001),
      'open corner at ' + p.toArray(),
    )
  }
})

test('A47152S · folded inner cups meet at the traced hubs on the backing plane', () => {
  const g = build().children.find((m) => m.material.vertexColors).geometry
  const p = g.attributes.position
  const valence = new Uint16Array(p.count)
  for (let j = 0; j < g.index.count; j++) valence[g.index.getX(j)]++
  // Chart centimetres from the upper left. The chart resolves the
  // groups better than any single facet. Allow up to 4 cm to the hub.
  for (const [x, y] of [
    [348.5, 55.5],
    [72, 77],
    [116, 111],
    [284, 94],
    [307, 91],
    [337, 117],
    [204, 282],
    [222, 278],
    [225, 289],
    [337, 270],
    [368, 266],
  ]) {
    assert.ok(
      valence.some(
        (n, i) =>
          n >= 12 &&
          Math.abs(p.getZ(i) - 7.036) < 0.001 &&
          Math.hypot(p.getX(i) * 100 + 267 - x, 855 - p.getY(i) * 100 - y) < 4,
      ),
      'missing hub at ' + [x, y],
    )
  }
})
test('A47152S · closed bevelled lettering, clear counters and seated dividers', () => {
  const hall = build()
  const mesh = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  assert.equal(mesh.count, 1)
  const m = new T.Matrix4()
  mesh.getMatrixAt(0, m)
  assert.ok(m.equals(new T.Matrix4()))
  const g = mesh.geometry,
    p = g.attributes.position
  // The rear came channels share the batch and end at 7.108 m.
  // The inscription ribbons start at 7.109 m.
  const stop = nosingStart(p)
  const edges = new Set()
  const adjacency = Array.from({ length: p.count }, () => new Set())
  for (let j = 0; j < g.index.count; j += 3) {
    const ids = [0, 1, 2].map((k) => g.index.getX(j + k))
    if (ids[0] >= stop || p.getZ(ids[0]) <= 7.1085 || p.getZ(ids[0]) > 10) continue
    for (let k = 0; k < 3; k++) {
      const a = ids[k],
        b = ids[(k + 1) % 3]
      adjacency[a].add(b)
      assert.ok(!edges.has(a * p.count + b))
      edges.add(a * p.count + b)
    }
  }
  for (const [a, neighbors] of adjacency.entries())
    for (const b of neighbors) assert.ok(edges.has(b * p.count + a))
  const parts = [],
    seen = new Set()
  for (let i = 0; i < stop; i++) {
    if (seen.has(i) || p.getZ(i) <= 7.1085 || p.getZ(i) > 10) continue
    const part = new Set([i])
    for (const a of part) {
      seen.add(a)
      for (const b of adjacency[a]) part.add(b)
    }
    const corners = [...part].map((a) => new T.Vector3().fromBufferAttribute(p, a))
    parts.push({ part, box: new T.Box3().setFromPoints(corners), faces: [], volume: 0 })
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const ids = [0, 1, 2].map((k) => g.index.getX(i + k))
    if (ids[0] >= stop || p.getZ(ids[0]) <= 7.1085 || p.getZ(ids[0]) > 10) continue
    const section = parts.find((part) => part.part.has(ids[0]))
    const t = new T.Triangle().setFromAttributeAndIndices(p, ...ids)
    assert.ok(t.getArea() > 1e-9)
    section.faces.push(t)
    section.volume += (t.getNormal(new T.Vector3()).dot(t.a) * t.getArea()) / 3
  }
  for (const piece of parts) assert.ok(piece.volume > 0)
  // Read adjacent occupied x intervals in each band independently of mesh order.
  function glyphs(upper) {
    const spans = parts
      .filter((a) => (upper ? a.box.min.y > 4.8 : a.box.min.y <= 4.8))
      .map((a) => a.box)
      .sort((a, b) => a.min.x - b.min.x)
    const letters = []
    for (const box of spans) {
      if (letters.length && letters.at(-1).max.x >= box.min.x) letters.at(-1).union(box)
      else letters.push(box.clone())
    }
    for (let i = 1; i < letters.length; i++) assert.ok(letters[i].min.x - letters[i - 1].max.x > 0.009)
    return letters
  }
  assert.equal(glyphs(true).length, 6)
  assert.equal(glyphs(false).length, 11)
  // Sweep all bars through their actual local triangles, including turned
  // dividers on the O. Intersecting axis-aligned bounds alone do not prove contact.
  const frame = [],
    tabs = []
  for (const member of hall.children)
    if (member.geometry.type === 'BoxGeometry')
      for (let i = 0; i < member.count; i++) {
        member.getMatrixAt(i, m)
        const c = new T.Vector3().setFromMatrixPosition(m)
        if (c.y > 5.4 || c.y < 4.18) continue
        if (Math.abs(c.z - 7.124) < 0.0001) tabs.push(m.clone().invert())
        if (Math.abs(c.z - 7.1) < 0.0001) frame.push(m.clone().invert())
      }
  assert.equal(tabs.length, 44)
  assert.equal(frame.length, 9)
  const cube = new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5))
  const local = new T.Triangle()
  function cuts(t, inv) {
    local.copy(t)
    for (const point of [local.a, local.b, local.c]) point.applyMatrix4(inv)
    return cube.intersectsTriangle(local)
  }
  const joined = new Set(
    parts.filter((part) => part.faces.some((t) => frame.some((inv) => cuts(t, inv)))),
  )
  // Cross strokes can be supported through neighbouring uprights.
  for (const a of joined)
    for (const b of parts) {
      if (joined.has(b) || !a.box.intersectsBox(b.box)) continue
      const hit = new T.Vector3(),
        ray = new T.Ray()
      if (
        b.faces.some((t) =>
          [t.a, t.b, t.c].some((u, i) => {
            const v = [t.b, t.c, t.a][i]
            ray.origin.copy(u)
            ray.direction.subVectors(v, u).normalize()
            return a.faces.some(
              (q) =>
                ray.intersectTriangle(q.a, q.b, q.c, false, hit) && hit.distanceTo(u) < u.distanceTo(v),
            )
          }),
        )
      )
        joined.add(b)
    }
  assert.equal(joined.size, parts.length)
  // Require actual intersections near both tips of every divider.
  for (const inv of tabs)
    for (const sign of [-1, 1]) {
      const end = new T.Matrix4().makeScale(1 / 0.32, 1, 1)
      end.multiply(new T.Matrix4().makeTranslation(-0.34 * sign, 0, 0)).multiply(inv)
      assert.ok(parts.some((b) => b.faces.some((q) => cuts(q, end))))
    }
})

test('A47152S and A47153S · check the crescent ridges on both sides of the heart', () => {
  const p = [],
    faces = []
  mosaic(p, [], [], faces)
  // Intersect actual raised edges with vertical chart sections. Values in
  // cm from the upper left of the panel, within about two source pixels.
  for (const [x, heights] of [
    [166, [136, 139, 143, 146, 150, 154]],
    [194, [135, 139, 143, 147, 151, 154]],
    [193, [160, 164, 168, 171, 175, 178, 182, 185]],
    [443, [144, 147, 151, 154, 158, 161, 165]],
    [488, [163, 167, 171, 174, 178, 181]],
    [489, [190, 194, 199, 202]],
    [513, [183, 186, 190, 193, 196, 199, 203, 207]],
  ]) {
    const rows = new Set()
    for (let i = 0; i < faces.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = faces[i + j] * 3,
          b = faces[i + ((j + 1) % 3)] * 3
        if (Math.min(p[a + 2], p[b + 2]) < 7.0478 || p[b] <= p[a]) continue
        const u = ((x - 267) * 0.01 - p[a]) / (p[b] - p[a])
        if (u >= 0 && u <= 1) rows.add(855 - 100 * (p[a + 1] + u * (p[b + 1] - p[a + 1])))
      }
    for (const y of heights)
      assert.ok(
        [...rows].some((r) => Math.abs(y - r) < 1.45),
        'missing ridge at ' + [x, y],
      )
  }
})
test('A47152S and A47153S · raised cuts in the O, M and N openings', () => {
  const geometry = build().children.find((m) => m.material.vertexColors).geometry
  // Cast into the glass alone. The alphabet sits on another plane.
  const glass = new T.Mesh(geometry)
  const probe = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, -1))
  for (const [x, y, angle] of [
    [218.7, 335.2, -26],
    [217.1, 340.2, -25],
    [220.4, 346.4, -27],
    [239.6, 352.1, -18],
    [239.4, 356.2, -21],
    [247, 358.4, 102],
    [249.3, 362.8, 109],
    [273, 341.6, 31],
    [275, 338.7, 20],
    [276.1, 335.7, 22],
    [317.2, 363.3, 45],
    [319.3, 360.2, 41],
    [321.8, 358.3, 41],
    [327.1, 353.6, 40],
  ]) {
    const c = Math.cos(angle * rad),
      s = Math.sin(angle * rad)
    function z(u, v) {
      probe.ray.origin.set((x + c * u - s * v) / 100 - 2.67, 8.55 - (y + s * u + c * v) / 100, 7.06)
      return probe.intersectObject(glass, false)[0]?.point.z ?? 0
    }
    const face = Math.min(z(-1, 0), z(1, 0))
    const sides = Math.max(z(0, -1.5), z(0, 1.5))
    assert.ok(face > 7.046 && face - sides > 0.006, 'missing narrow cut near ' + [x, y])
  }
})

test('Pomone · broad raised shoulder above each of the four runs beside the heart', () => {
  const p = [],
    faces = []
  mosaic(p, [], [], faces)
  let crests = 0
  for (let j = 0; j < faces.length; j += 3) {
    const ids = faces.slice(j, j + 3).map((i) => 3 * i)
    const ridge = ids.filter((i) => p[i + 2] >= 7.0478)
    if (ridge.length !== 2) continue
    const [a, b] = ridge.sort((i, k) => p[i] - p[k])
    const x = p[a] * 100 + 267,
      y = 855 - p[a + 1] * 100
    if (x < 150 || x > 212 || y < 125 || y > 190) continue
    const c = ids.find((i) => !ridge.includes(i))
    // Only the upper face of each crest. A sharp crease has a direct
    // drop to the low seam here instead of the wider rolled shoulder.
    if ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) <= (p[b + 1] - p[a + 1]) * (p[c] - p[a])) continue
    assert.ok(p[c + 2] > 7.045 && p[c + 2] < p[a + 2], 'missing shoulder near ' + [x, y])
    crests++
  }
  assert.equal(crests, 33)
})

test('A47152S and A47153S · exposed ridges and the narrow diagonal below the right shoulder', () => {
  const hall = build()
  const rail = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  const cuts = hall.children.find((m) => m.material.vertexColors && m !== rail)
  const m = matches.find((m) => m.id === 'A47152S')
  const eye = new T.Vector3(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  const inverse = hall.matrixWorld.clone().invert()
  // Sightlines through the first two ridges, two bright tips, sloping
  // came and the wider arch retained immediately to the right.
  for (const [x, y, metal] of [
    [440.5, 151.2, false],
    [441, 154.7, false],
    [507, 169, false],
    [498.5, 195.5, false],
    [428.7, 180, true],
    [477, 170, true],
    // Right return starts above the lower bow. A continuous arch
    // would cross the upright group at y210 and the slants at y239.
    [327, 199, true],
    [369, 186, true],
    [392, 200, true],
    [421, 223, true],
    [444, 248, true],
  ]) {
    const target = new T.Vector3(x / 100 - 2.67, 8.55 - y / 100, metal ? 7.063 : 7.049)
    const ray = new T.Raycaster(eye, target.applyMatrix4(hall.matrixWorld).sub(eye).normalize())
    const hit = ray.intersectObjects([rail, cuts])[0]
    assert.ok(hit?.object === (metal ? rail : cuts), 'return coverage at ' + [x, y])
    assert.ok(hit.point.applyMatrix4(inverse).z > 7.046, 'missing relief at ' + [x, y])
  }
})

test('A47152S · alternating folds above and beside the heart clear the leading', () => {
  const hall = build()
  const rail = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  const cuts = hall.children.find((m) => m.material.vertexColors && m !== rail)
  const m = matches.find((m) => m.id === 'A47152S')
  const eye = new T.Vector3(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  const inverse = hall.matrixWorld.clone().invert()
  // Pairs of endpoints in centimetres on the A47152S / A47153S chart.
  // Test both ends of each highlight through the assembled glass and leading.
  for (const [x, y, X, Y] of [
    [284.5, 44, 289.5, 38],
    [288, 50, 293, 43],
    [294, 54, 296.5, 50],
    [301.5, 55.5, 304.5, 50],
    [310.5, 52, 313, 46.5],
    [267, 64, 260, 62.5],
    [265, 70.5, 255, 68.5],
    [277, 70.5, 285, 68],
    [289.5, 107.5, 295.5, 103],
    [294, 113, 302.5, 107],
    [312.5, 104, 313, 98],
    [320, 101.5, 320.5, 95],
    [324.5, 137, 324, 128],
    [338.5, 144, 339, 135.5],
    [345.5, 144.5, 346, 134],
    [352, 141, 352.5, 131],
    [301, 173.5, 305, 174],
    // Seven upright cuts, then the separate stepped fields and return.
    [353.5, 205.5, 353.5, 210],
    [356.5, 205, 357, 213],
    [360, 205.5, 360.5, 215],
    [363.5, 207, 364, 216.5],
    [367, 207.5, 367.5, 217],
    [370.5, 207, 371, 216],
    [374, 206, 374.5, 215],
    [397, 238, 403, 247],
    [403, 234, 409, 243],
    [341.5, 249, 341.5, 256],
    [349.5, 262, 355.5, 264],
    [379, 261.5, 384, 262],
    [438, 275.5, 437, 283],
    [458.5, 207, 456.5, 213.5],
  ]) {
    for (const t of [0.2, 0.8]) {
      const u = x + t * (X - x)
      const v = y + t * (Y - y)
      const target = new T.Vector3(u / 100 - 2.67, 8.55 - v / 100, 7.048 + t * 0.001)
      const ray = new T.Raycaster(eye, target.applyMatrix4(hall.matrixWorld).sub(eye).normalize())
      const hit = ray.intersectObjects([rail, cuts])[0]
      assert.ok(
        hit?.object === cuts && hit.point.applyMatrix4(inverse).z > 7.046,
        'hidden cut ' + [u, v],
      )
    }
  }
})

test('Rolled substrate · limit equivalent bow on broad panes, keep the small cuts', () => {
  const sheet = build().children.find((m) => m.material.defines?.POMONE_MOSAIC !== undefined)
  const { normal, position } = sheet.geometry.attributes
  let offset = 0
  for (const [id, ...points] of panels) {
    // Pane vertices alternate between full front and back outlines.
    const face = Array.from({ length: points.length / 2 }, (_, i) => offset + i)
    offset += points.length
    // Independently calibrated centre and wedges retain their established roll.
    if ([10, 74, 95, 104].includes(id)) continue
    for (const [axis, full] of [
      [0, 0.092],
      [1, 0.108],
    ]) {
      const span = (values) => Math.max(...values) - Math.min(...values)
      const length = span(face.map((i) => position.getComponent(i, axis)))
      const slope = span(face.map((i) => normal.getComponent(i, axis) / normal.getZ(i)))
      // Opposite edges on a parabolic bow differ in slope by 8h/L.
      assert.ok((slope * length) / 8 < 0.00201, 'excess bow on ' + id)
      if (length * full <= 0.016)
        assert.ok(Math.abs(slope - full) < 0.0003, 'lost short-axis roll on ' + id)
    }
  }
})

test('Pomone · no cut crosses the fine seam at the tip of the upper fan', () => {
  const pos = [],
    index = []
  mosaic(pos, [], [], index)
  let checked = false
  transom((x, y, z, X, Y, Z, w, d) => {
    if (Math.abs(x + 0.13) > 0.001 || Math.abs(Y - 7.704) > 0.001) return
    checked = true
    // Rotate the folds into the seam frame. Stay inside its mitred ends,
    // allowing 1 mm clearance on either side, including the buried skirt.
    const angle = -Math.atan2(Y - y, X - x)
    const origin = new T.Vector3(x, y, z),
      axis = new T.Vector3(0, 0, 1)
    const box = new T.Box3(
      new T.Vector3(0.012, -w / 2 - 0.001, -d / 2),
      new T.Vector3(Math.hypot(X - x, Y - y) - 0.012, w / 2 + 0.001, d / 2),
    )
    const vertices = Array.from({ length: pos.length / 3 }, (_, i) =>
      new T.Vector3()
        .fromArray(pos, 3 * i)
        .sub(origin)
        .applyAxisAngle(axis, angle),
    )
    const tri = new T.Triangle()
    for (let i = 0; i < index.length; i += 3) {
      tri.set(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
      assert.ok(!box.intersectsTriangle(tri), 'cut intersects upper seam')
    }
  })
  assert.ok(checked)
})

test('A47152S · the upper fans and cups above the name expose their fields and teeth', () => {
  const hall = build()
  const rail = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  const cuts = hall.children.find((m) => m.material.vertexColors && m !== rail)
  const m = matches.find((m) => m.id === 'A47152S')
  const eye = new T.Vector3(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  const inverse = hall.matrixWorld.clone().invert()
  function depth(x, y, z) {
    const target = new T.Vector3(x / 100 - 2.67, 8.55 - y / 100, z)
    const ray = new T.Raycaster(eye, target.applyMatrix4(hall.matrixWorld).sub(eye).normalize())
    const hit = ray.intersectObjects([rail, cuts])[0]
    assert.ok(hit?.object === cuts, 'hidden relief at ' + [x, y])
    return hit.point.applyMatrix4(inverse).z
  }
  // The two long lower tips lean in opposite directions. Check the raised rim
  // near each end, and the hollow immediately to either side.
  for (const [x, y, adjacent] of [
    [203, 286.5, 205],
    [222, 283, 219],
  ]) {
    assert.ok(depth(x, y, 7.042) > 7.041, 'missing taper at ' + [x, y])
    assert.ok(depth(adjacent, y, 7.037) < 7.04, 'filled taper at ' + [adjacent, y])
  }
  // Sample the interiors on each side of the hubs. A flat backing or a crossing ridge fails.
  for (const [x, y] of [
    [196, 287],
    [204, 294],
    [213, 289],
    [218, 271],
    [227, 272],
    [231, 280],
    [230, 294],
    [236, 293],
  ]) {
    const z = depth(x, y, 7.037)
    assert.ok(z > 7.0355 && z < 7.04, 'missing hollow at ' + [x, y, z])
  }
  // Four short returns cross the quiet pane above E. Check both
  // the exposed folds and the open intervals, including the turn back.
  for (const [x, y] of [
    [323.5, 68.5],
    [324.4, 75],
    [325.2, 80],
    [349.5, 73],
    [351, 78],
    [352, 81.8],
    [367.2, 70.6],
    [368.1, 75],
    [369, 80],
    [385.6, 68],
    [384.4, 74],
    [383, 80.5],
  ]) {
    assert.ok(depth(x, y, 7.043) > 7.042, 'missing short return at ' + [x, y])
  }
  for (const x of [335, 359, 378]) {
    assert.ok(depth(x, 76, 7.034) < 7.036, 'filled interval at ' + x)
  }
  // The low fork above E sits in a broad hollow. On the left,
  // the raised field connects the seven slants to the upper chip.
  for (const [x, y] of [
    [339, 54],
    [343, 55],
    [355, 55],
    [361, 56],
  ]) {
    const z = depth(x, y, 7.037)
    assert.ok(z > 7.0355 && z < 7.04, 'missing field above E at ' + [x, y, z])
  }
  assert.ok(depth(351, 57, 7.043) > 7.041, 'fork above E')
  for (const [x, y] of [
    [169, 103],
    [179, 107],
    [186, 104],
  ]) {
    const z = depth(x, y, 7.037)
    assert.ok(z > 7.0355 && z < 7.04, 'missing left field at ' + [x, y, z])
  }
  for (const [x, y, X, Y] of [
    [372, 51.5, 370.5, 58.5],
    [366, 49, 364.5, 56],
    [361, 46, 360.5, 52],
    [357, 44.5, 357, 50],
    [353, 42, 353.5, 48],
    [349.5, 42.5, 350, 47],
    [345.5, 40, 346.5, 47],
    [342, 40.5, 343, 47],
    [338, 40, 338.5, 48],
    [330.5, 44, 335, 47.5],
    [324, 51, 333, 52.5],
    [323, 57, 332.5, 58.5],
    [162.5, 114.5, 166.5, 109.5],
    [165.5, 117.5, 169.5, 112.5],
    [168.5, 119, 171.5, 114.5],
    [172, 121, 175.5, 116],
    [175.5, 122, 178.5, 117.5],
    [179, 122, 182.5, 117],
    [184, 120.5, 187, 116],
    [190.5, 261, 192.5, 259.5],
    [189.5, 270.5, 197, 264],
    [201.5, 273.5, 203, 271.5],
    [179, 308.5, 184, 310.5],
    [182, 316, 183.5, 317.5],
    [230.5, 318, 233.5, 311],
    [188.5, 302, 189, 294],
    [205.5, 310.5, 205.5, 303],
    [219, 302, 219.5, 294],
    [225.5, 307.5, 223.5, 300],
    [236, 304.5, 234, 298],
    [244, 298, 242.5, 291],
    [240, 278, 237.5, 280],
    [239.5, 270, 234, 273.5],
    [229, 265, 226, 268],
    [216.5, 313.5, 219.5, 310.5],
    [234, 318, 237, 312],
    [245.5, 307.5, 246, 304],
    [263.5, 306, 263, 301],
    [265, 320, 270, 320],
  ]) {
    for (const t of [0.2, 0.8])
      assert.ok(
        depth(x + t * (X - x), y + t * (Y - y), 7.048 + t * 0.001) > 7.046,
        'hidden tooth at ' + [x, y],
      )
  }
})

test('Pomone · fluted cuts and pale chips carry no painted crest gradient', () => {
  const sheet = build().children.find((m) => m.material.defines?.POMONE_MOSAIC)
  const { position, color, cutKind } = sheet.geometry.attributes
  assert.equal(cutKind.count, position.count)
  assert.equal(cutKind.array.BYTES_PER_ELEMENT, 1)
  const tones = new Map([
    [1, new Set()],
    [2, new Set()],
  ])
  const levels = [new Set(), new Set(), new Set()]
  for (let i = 0; i < cutKind.count; i++) {
    const kind = cutKind.getX(i)
    assert.ok(kind < 3)
    const mm = Math.round((position.getZ(i) - 7) * 1000)
    levels[kind].add(mm)
    // Exclude skirts buried in the backing. The exposed fluted
    // valleys and raised crests must share their base colour.
    if (mm >= 34 && kind) tones.get(kind).add([color.getX(i), color.getY(i), color.getZ(i)].join())
  }
  for (const [kind, values] of tones) {
    assert.equal(values.size, 1)
    assert.ok(levels[kind].has(29) && levels[kind].has(48) && levels[kind].has(49))
  }
  assert.notDeepEqual(tones.get(1), tones.get(2))
})

test('Pomone · never feed the shared entrance cube into its own capture', () => {
  const scene = new T.Scene()
  const target = new T.WebGLCubeRenderTarget(16)
  const material = new T.ShaderMaterial({
    uniforms: { env: { value: target.texture }, centre: { value: new T.Vector3() } },
  })
  pomone(
    scene,
    {
      stucco: new T.MeshStandardMaterial(),
      bronze: new T.MeshStandardMaterial(),
      glass: { pomone: { material, target } },
    },
    new T.Texture(),
  )
  const cuts = scene.children[0].children.find((m) => m.material.defines?.POMONE_MOSAIC).material
  const shader = { ...T.ShaderLib.standard, uniforms: {} }
  cuts.onBeforeCompile(shader)
  for (const [visible, active] of [
    [true, null],
    [true, target],
    [false, null],
    [true, null],
  ]) {
    material.visible = visible
    cuts.onBeforeRender({ getRenderTarget: () => active })
    assert.equal(shader.uniforms.localGallery.value, visible && !active ? target.texture : null)
    assert.equal(shader.uniforms.useGallery.value, visible && !active)
  }
  target.dispose()
})

test('A47152S · flat paint on the exposed faces, plain interior and caps', async () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const attr = wall.geometry.getAttribute('cladding')
  assert.equal(attr.count, wall.count)
  const turns = []
  const matrix = new T.Matrix4()
  for (let i = 0; i < wall.count; i++) {
    wall.getMatrixAt(i, matrix)
    if (attr.getZ(i) === -2) turns.push({ mat: matrix.clone(), phase: attr.getX(i), cut: attr.getW(i) })
    if (attr.getY(i) > 0) {
      assert.ok(attr.getY(i) <= 1)
      const [x, y, z] = new T.Vector3().setFromMatrixPosition(matrix).toArray()
      const h = new T.Vector3().setFromMatrixScale(matrix).y
      if (y > 9.65) {
        assert.ok(y - h / 2 >= 10.149 && y + h / 2 <= 12.201, 'pigment outside clerestory surrounds')
        continue
      }
      assert.ok(y - h / 2 >= 1.419 && y + h / 2 <= 9.461, 'pigment outside the tiled storeys')
      if (Math.abs(x) < 0.1 && z > 6.5 && z < 7)
        assert.equal(attr.getW(i), 1, 'exclude the inside face of the front wall')
    }
  }
  // Measure the actual exposed back of the bevel. Both seams must
  // preserve arc length within 0.1 mm, including the hidden second turn.
  assert.equal(turns.length, 2)
  const bevel = turns.find((t) => t.cut < 0),
    ret = turns.find((t) => t.cut > 0)
  const tip = new T.Vector3(0.5, 0, -0.5).applyMatrix4(bevel.mat)
  const along = new T.Vector3(-1, 0, 0).transformDirection(bevel.mat)
  const plane = new T.Vector3(0.5, 0, 0).applyMatrix4(ret.mat)
  const join = tip.clone().addScaledVector(along, (plane.x - tip.x) / along.x)
  assert.ok(tip.distanceTo(join) > 0.026 && tip.distanceTo(join) < 0.027)
  function station(p, mat, x, z, offset) {
    const n = new T.Vector3(x, 0, z).transformDirection(mat)
    return p.x * n.z - p.z * n.x + offset
  }
  const onCut = (p) => station(p, bevel.mat, 0, -1, bevel.cut)
  const aligned = (d) => assert.ok(Math.abs(d - 2.94 * Math.round(d / 2.94)) < 0.0001)
  aligned(station(tip, bevel.mat, 1, 0, bevel.phase) - onCut(tip))
  aligned(station(join, ret.mat, 1, 0, ret.phase) - onCut(join))
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const ray = new T.Raycaster()
  const { PNG } = await import('pngjs')
  const { readFileSync } = await import('node:fs')
  const { data, width, height } = PNG.sync.read(
    readFileSync(new URL('../src/pomoneGold.png', import.meta.url)),
  )
  // Mipmaps average across adjacent paintings. A change of bare value
  // here would create a light stripe on a blank face as the eye recedes.
  for (const [left, right] of [
    [270, 280],
    [538, 545],
    [760, 768],
  ])
    for (let y = 0; y < height; y++)
      for (let x = left; x < right; x++)
        assert.equal(data[4 * (y * width + x) + 3], 191, 'unpainted gutter at ' + [x, y])
  // From the landing the cast rays must hit the cut itself. The
  // October station instead sees the bevel overlap the return.
  const eye = hall.localToWorld(new T.Vector3(1.5, 3.04, 8.6))
  assert.ok(walkable(eye.x, eye.z) && Math.abs(eye.y - groundHeight(eye.x, eye.z) - 1.62) < 1e-4)
  for (const f of [0.1, 0.5, 0.9]) {
    const point = tip.clone().lerp(join, f)
    const x = Math.floor(548 + ((onCut(point) - 2 * 2.94 + 10.53152) * 210) / 2.45)
    assert.ok(x >= 547 && x <= 549)
    for (const h of [2.31, 2.62, 2.75, 3.64, 3.92, 4.49, 3.52]) {
      point.y = h
      ray.set(eye, hall.localToWorld(point.clone()).sub(eye).normalize())
      const first = ray.intersectObjects(hall.children)[0]
      assert.ok(first.object === wall && first.face.normal.z < -0.5)
      assert.equal(attr.getW(first.instanceId), bevel.cut)
      const y = Math.floor(((6.14 - h) * height) / 4.48)
      let peak = 0
      for (let j = y - 2; j <= y + 2; j++)
        peak = Math.max(peak, 4 * (191 - data[4 * (j * width + x) + 3]))
      assert.equal(peak > 120, h !== 3.52, 'paint on the cut ' + [x, h, peak])
    }
  }
  let accents = 0
  for (let i = 0; i < data.length; i += 4) if (data[i] > 150) accents++
  assert.ok(
    accents > 0.035 * width * height && accents < 0.085 * width * height,
    'sparse painted accents',
  )
  // The fitted lower end with both positive outward axes is unique.
  // Its separate painting stops at the dark landing band.
  const easternFaces = []
  for (let i = 0; i < wall.count; i++) {
    if (attr.getZ(i) <= 1 || attr.getW(i) > 0) continue
    wall.getMatrixAt(i, matrix)
    const normal = new T.Vector3(1, 0, 0).transformDirection(matrix)
    if (normal.x > 0.5 && normal.z > 0.5) easternFaces.push(i)
  }
  assert.equal(easternFaces.length, 1)
  function mark(x, y, expected = true) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const first = ray.intersectObjects(hall.children)[0]
    assert.ok(
      first.object === wall && attr.getY(first.instanceId) > 0,
      'missing flat tile at ' + x + ', ' + y,
    )
    wall.getMatrixAt(first.instanceId, matrix)
    const n = first.face.normal.clone().transformDirection(matrix)
    const p = hall.worldToLocal(first.point)
    if (
      attr.getZ(first.instanceId) > 1 &&
      attr.getW(first.instanceId) > 0 &&
      first.face.normal.z > 0.99 &&
      n.z > 0.99 &&
      matrix.elements[13] > 11.53
    ) {
      // Front clerestory, two repeats over one broad light. Check the
      // visible signed chart at the first hit, not the older R drawing.
      const local = p.clone().applyMatrix4(matrix.clone().invert())
      const phase = (p.x + attr.getX(first.instanceId)) / attr.getZ(first.instanceId)
      const u = 448 + Math.floor(128 * (phase - Math.floor(phase)))
      const v = attr.getW(first.instanceId) + Math.floor(68 * (0.5 - local.y))
      const tone = data[4 * (v * width + u) + 2]
      assert.ok(expected ? tone > 185 : Math.abs(tone - 128) < 8, 'drum mark ' + [x, y, tone])
      return p.y
    }
    if (expected === 'cheek' || expected === 'high' || expected === 'gap') {
      const cheek = expected === 'cheek'
      assert.ok(first.face.normal.z > 0.99 && n.z > 0.99)
      assert.equal(attr.getZ(first.instanceId), cheek ? 1 : 0)
      const u = cheek ? 204 + (66 * (p.x - 5.85)) / 1.15 : 768 * (0.5 + p.x / 14)
      const v = cheek ? 12 + (744 * (9.46 - p.y)) / 8.04 : 193 + 21 * (9.46 - p.y)
      const value = data[4 * (Math.floor(v) * width + Math.floor(u)) + (cheek ? 2 : 1)]
      assert.ok(
        cheek ? value > 110 : expected === 'gap' ? Math.abs(value - 128) < 9 : value < 88,
        'paint at ' + [x, y] + ' value ' + value,
      )
      return p.y
    }
    const wrap = attr.getZ(first.instanceId) === -2
    const east = attr.getZ(first.instanceId) === -3 && first.face.normal.z > 0.5
    const cut = wrap && first.face.normal.z < -0.5 && attr.getW(first.instanceId) < 0
    const turn = wrap && (first.face.normal.x > 0.5 || cut)
    const fitted = attr.getZ(first.instanceId) > 1
    if (first.instanceId === easternFaces[0]) {
      assert.ok(first.face.normal.x > 0.5)
      // The 35 mm station tolerance becomes two pixels along the
      // long dimension and six across the short dimension.
      const hit = p.clone().applyMatrix4(matrix.clone().invert())
      const u = Math.floor(318 + 258 * (0.5 - hit.y))
      const v = Math.floor(240 + 178 * (0.5 - hit.z))
      if (expected === 'trail' || expected === 'interval') {
        const value = data[4 * (v * width + u) + 1]
        assert.equal(value > 150, expected === 'trail', 'east trail at ' + [x, y, value])
        return p.y
      }
      let peak = 0
      for (let i = -2; i <= 2; i++)
        for (let j = -6; j <= 6; j++) peak = Math.max(peak, data[4 * ((v + j) * width + u + i) + 1])
      assert.equal(peak > 150, expected, 'east stair bevel at ' + [x, y] + ' ' + peak)
      return p.y
    }
    if (fitted && first.face.normal.x < -0.5 && n.z > 0.99 && attr.getW(first.instanceId) < 0) {
      const hit = p.clone().applyMatrix4(matrix.clone().invert())
      const u = 290 + 236 * (0.5 - hit.y),
        v = 428 + 146 * (0.5 + hit.z)
      let peak = 0
      for (let j = -1; j <= 1; j++)
        for (let i = -2; i <= 2; i++) {
          const k = 4 * ((Math.floor(v) + j) * width + Math.floor(u) + i)
          peak = Math.max(peak, 4 * (191 - data[k + 3]))
        }
      assert.equal(peak > 150, expected, 'east salon accent at ' + [x, y] + ' ' + peak)
      return p.y
    }
    const breast = attr.getZ(first.instanceId) === -4 && first.face.normal.z > 0.5
    const pitch = breast ? 4 : fitted ? attr.getZ(first.instanceId) : 2.94
    const useSidePhase = wrap && !turn && attr.getW(first.instanceId) > 0
    let phase = attr.getX(first.instanceId)
    if (breast) phase = 1 + attr.getW(first.instanceId)
    else if (attr.getZ(first.instanceId) === -4) phase = -0.39
    if (cut) phase = attr.getW(first.instanceId) - 2 * pitch
    if (useSidePhase) phase = -attr.getW(first.instanceId)
    const scale = east ? 2.94 / attr.getW(first.instanceId) : 1
    const ySheet = turn ? p.y - 0.051 : east ? p.y * scale + 0.052 : p.y
    const diagonal = turn && !cut && attr.getW(first.instanceId) < 0
    const side = turn && !diagonal
    const station = (p.x * n.z - p.z * n.x) * scale + phase
    const u = side
      ? (548 + (210 * (station + 10.53152)) / 2.45) / width
      : station / pitch - (diagonal ? 22.5 / 320 : 0)
    const v = side
      ? (6.14 - p.y) / 4.48
      : diagonal
        ? (6.4 - p.y) / 5
        : (breast
            ? 2.3 + Math.max(0, 4.284 - p.y - attr.getX(first.instanceId))
            : (fitted ? attr.getW(first.instanceId) : 0) - ySheet) / pitch
    const upper = ySheet > 4.29 && ySheet < 4.87
    const lowerEast = east && ySheet < 3.5
    const cx = (u - Math.floor(u)) * width
    const row = east ? v - (0.3 * Math.max(0, pitch - ySheet)) / pitch : v
    const cy = (row - Math.floor(row)) * height
    if (expected === 'pale' || expected === 'rim' || expected === 'fanGap') {
      assert.ok(breast)
      const tone = data[4 * (Math.floor(cy) * width + Math.floor(cx)) + 1]
      assert.ok(
        expected === 'pale' ? tone < 72 : expected === 'fanGap' ? Math.abs(tone - 128) < 24 : tone > 180,
        'wrong panel accent at ' + [x, y, tone],
      )
      return
    }
    if (expected === 'dash' || expected === 'intervalWest' || expected === 'fanLight') {
      assert.ok(diagonal)
      const tone = 4 * (191 - data[4 * (Math.floor(cy) * width + Math.floor(cx)) + 3])
      assert.ok(
        expected === 'dash' ? tone > 150 : expected === 'fanLight' ? tone < -125 : Math.abs(tone) < 50,
        'western dash at ' + [x, y, tone],
      )
      return
    }
    if (expected === 'dot') {
      // Test the dot mask itself. A neighbouring line also falls inside
      // the ordinary search radius at the third centre.
      assert.ok(east && upper)
      const coverage = 4 * (191 - data[4 * (Math.floor(cy) * width + Math.floor(cx)) + 3])
      assert.ok(coverage > 150, 'missing dot at ' + x + ', ' + y)
      return coverage
    }
    let peak = 0
    // Require a pigment stroke within 3.5 cm of the measured axis.
    const r = Math.round((side ? 210 / 2.45 : width / pitch) * 0.035)
    const scaleY = east && ySheet < pitch ? 0.7 : 1
    const ry = Math.round((height * scaleY * 0.035) / (diagonal ? 5 : side ? 4.48 : pitch))
    for (let j = -ry; j <= ry; j++)
      for (let i = -r; i <= r; i++) {
        const ix = (Math.round(cx) + width + i) % width
        const iy = (Math.round(cy) + height + j) % height
        const k = 4 * (iy * width + ix)
        const extra = turn ? data[k + 1] : 4 * (191 - data[k + 3])
        const stair =
          side || diagonal || lowerEast
            ? 4 * (191 - data[k + 3])
            : Math.max(data[k + (east && (ySheet > 5 || ySheet < 4.1) ? 0 : 2)], upper ? extra : 0)
        const pigment = ((data[k + 1] - 128) * 255) / 127
        peak = Math.max(peak, breast ? pigment : turn || east ? stair : data[k])
      }
    assert.equal(peak > 150, expected, 'accent near ' + x + ', ' + y)
    return p.y
  }
  // Only the front-facing return of the lower west salon carries
  // both strings of dark marks. Check first hits and the intervening
  // bare stone where the ordinary repeat used to leave a dark fan.
  function salon(i) {
    wall.getMatrixAt(i, matrix)
    return (
      attr.getZ(i) > 1 && attr.getW(i) < 0 && new T.Vector3(1, 0, 0).transformDirection(matrix).z > 0.99
    )
  }
  // The wall is laid in pieces round its windows. Each carries the mark.
  assert.ok(Array.from({ length: wall.count }, (_, i) => i).filter(salon).length >= 1)
  function westSalon(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.ok(hit.object === wall && salon(hit.instanceId) && hit.face.normal.x > 0.5)
    const local = hall.worldToLocal(hit.point).applyMatrix4(matrix.invert())
    const u = Math.floor(590 + 160 * (0.5 - local.z))
    const v = Math.floor(234 + 184 * (0.5 - local.y))
    return data[4 * (v * width + u) + 1]
  }
  for (const [x, y] of [
    [424, 1091],
    [437, 1129],
    [401, 1198],
    [446, 1199],
    [443, 1259],
    [405, 1293],
    [418, 1354],
    [437, 1412],
    [442, 1431],
  ])
    assert.ok(westSalon(x, y) > 120, 'missing west salon mark at ' + [x, y])
  for (const [x, y] of [
    [401, 1111],
    [406, 1172],
    [437, 1219],
    [448, 1220],
    [441, 1316],
  ])
    assert.ok(westSalon(x, y) < 30, 'spurious west salon mark at ' + [x, y])
  // The gallery-side run is interrupted by the west tower near x450.
  // The last two dots and the gap land on its outer bevel.
  function outerWest(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.ok(hit.object === wall && attr.getZ(hit.instanceId) === -6 && hit.face.normal.z > 0.5)
    wall.getMatrixAt(hit.instanceId, matrix)
    const local = hall.worldToLocal(hit.point).applyMatrix4(matrix.invert())
    const u = Math.floor(208 + 94 * (0.5 + local.x))
    const v = Math.floor(236 + 186 * (0.5 - local.y))
    return data[4 * (v * width + u) + 1]
  }
  for (const [x, y] of [
    [462, 1195],
    [464, 1211],
    [469, 1234],
    [460, 1063],
    [465, 1405],
  ])
    assert.ok(outerWest(x, y) > 120, 'missing west bevel mark at ' + [x, y])
  for (const [x, y] of [
    [459, 1224],
    [477, 1207],
    [451, 1390],
  ])
    assert.ok(outerWest(x, y) < 30, 'spurious west bevel mark at ' + [x, y] + ' ' + outerWest(x, y))
  // Strips away from the cornices in the two October photographs.
  // The nearest surface changes from a diagonal to sky or a more
  // distant face at both ends of every tier. Allow 4 native pixels.
  for (const [x, y] of [
    [449, 1155],
    [492, 866],
    [532, 782],
    [1936, 1155],
    [1931, 866],
    [1930, 720],
  ]) {
    const s = Math.sign(x - 1280)
    for (const offset of [-4, 4]) {
      ray.setFromCamera(new T.Vector2((x + s * offset) / 1280 - 1, 1 - y / 950), camera)
      const hit = ray.intersectObjects(hall.children)[0]
      let outer = false
      if (hit?.object === wall) {
        wall.getMatrixAt(hit.instanceId, matrix)
        const n = hit.face.normal.clone().transformDirection(matrix)
        outer = s * n.x > 0.4 && n.z > 0.4
      }
      assert.equal(outer, offset < 0, 'tower outline at ' + [x, y, offset])
    }
  }
  // Check the chart directions on the three real
  // first-hit faces, including a light elbow and a dark stitch.
  function stairPanel(x, y, left, row = 76) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.ok(hit.object === wall && hit.face.normal.x > 0.99)
    assert.equal(attr.getZ(hit.instanceId), row === 76 ? -7 : -8)
    assert.equal(attr.getW(hit.instanceId), left)
    wall.getMatrixAt(hit.instanceId, matrix)
    const p = hall.worldToLocal(hit.point).applyMatrix4(matrix.invert())
    const u = Math.floor(100 * (0.5 - p.z)),
      v = Math.floor(116 * (0.5 - p.y))
    return [u, v, data[4 * ((v + row) * width + left + u) + 2]]
  }
  for (const [x, y, left, row, u, v] of [
    [772, 891, 316, 76, 37, 64],
    [1885, 840, 460, 76, 52, 58],
    [1860, 702, 316, 532, 27, 43],
  ]) {
    assert.deepEqual(stairPanel(x, y, left, row).slice(0, 2), [u, v])
    assert.ok(stairPanel(x + 6, y, left, row)[0] > u + 4 && stairPanel(x, y + 6, left, row)[1] > v + 3)
    for (let i = -16; i < 116; i++)
      for (let j = -16; j < 132; j++)
        if (i < 0 || i >= 100 || j < 0 || j >= 116)
          assert.equal(data[4 * ((j + row) * width + left + i) + 2], 128, 'stair bevel gutter')
  }
  assert.ok(stairPanel(772, 891, 316)[2] < 80)
  assert.ok(stairPanel(772, 897, 316)[2] > 170)
  for (const [x, y] of [
    [1876, 831],
    [1870, 846],
    [1873, 868],
    [1885, 857],
    [1890, 825],
    [1895, 837],
    [1903, 858],
  ]) {
    const peak = Math.max(...[-1, 0, 1].map((d) => stairPanel(x, y + d, 460)[2]))
    assert.ok(peak > 180, 'missing stroke at ' + [x, y])
  }
  for (const [x, y] of [
    [1875, 840],
    [1888, 848],
    [1879, 824],
    [1906, 846],
  ])
    assert.ok(Math.abs(stairPanel(x, y, 460)[2] - 128) < 8, 'expected bare field at ' + [x, y])
  for (const [x, y] of [
    [1857, 695],
    [1861, 706],
    [1865, 718],
    [1872, 720],
    [1876, 713],
    [1904, 706],
    [1894, 719],
  ]) {
    const peak = Math.max(...[-1, 0, 1].map((d) => stairPanel(x, y + d, 316, 532)[2]))
    assert.ok(peak > 165, 'upper east stroke at ' + [x, y])
  }
  for (const [x, y] of [
    [1854, 731],
    [1885, 695],
    [1868, 697],
    [1900, 738],
    [1880, 732],
  ])
    assert.ok(Math.abs(stairPanel(x, y, 316, 532)[2] - 128) < 8, 'upper east gap at ' + [x, y])
  // The lower east stair switches R/B at rows 230 and 465. Both
  // filtered transitions stay clear of the saw and new panels.
  for (const edge of [230, 465])
    for (let j = edge - 16; j <= edge + 16; j++)
      for (let i = 285; i < 530; i++) {
        const k = 4 * (j * width + i)
        assert.equal(data[k], data[k + 2])
      }
  // The upper west marks occupy a single bevel. Project into its
  // local box, including the gaps where the generic dark fan used to be.
  assert.equal(
    Array.from({ length: wall.count }, (_, i) => attr.getZ(i)).filter((z) => z === -5).length,
    1,
  )
  function upperWest(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.ok(hit.object === wall && attr.getZ(hit.instanceId) === -5 && hit.face.normal.x > 0.5)
    wall.getMatrixAt(hit.instanceId, matrix)
    const local = hall.worldToLocal(hit.point).applyMatrix4(matrix.invert())
    const u = Math.floor(48 + 144 * (0.5 - local.z))
    const v = Math.floor(244 + 168 * (0.5 - local.y))
    assert.ok(attr.getW(hit.instanceId) > 0.49 && attr.getW(hit.instanceId) <= 1)
    return data[4 * (v * width + u) + 1]
  }
  for (const [x, y] of [
    [814, 769],
    [829, 778],
    [842, 785],
  ])
    assert.ok(upperWest(x, y) > 190)
  const last = upperWest(855, 794)
  assert.ok(last > 70 && last < 180)
  for (const [x, y] of [
    [821, 773],
    [839, 761],
    [829, 763],
    [830, 804],
  ])
    assert.ok(upperWest(x, y) < 5)
  // The old lower control at y1406 is pale in both exposures.
  // At x1887 both instead have a dark peak at y1419–1420.
  // Keep the physical baseline and check the two dark ridges separately.
  const pair = mark(1887, 1019) - mark(1887, 1419)
  assert.ok(Math.abs(pair - 3.13) < 0.03)
  const pitch = mark(1886, 1020) - mark(1887, 1406, false)
  assert.ok(Math.abs(pitch - 3.03) < 0.05)
  // Check the upper and lower diagonal independently. The two
  // historical controls above also constrain the physical bay height.
  mark(1899, 999)
  mark(1886, 1420)
  mark(1901, 1396)
  // The upper and lower fans are clipped by the outer edge.
  // Keep the isolated dashes and the opening left of the column.
  mark(1912, 1097)
  // Read the actual centres and intervals along the almost straight
  // trail. The gaps must stay open across all fourteen dashes.
  for (let i = 0; i <= 26; i++)
    mark(1882 + (32 * i) / 26, 1108 + (117 * i) / 26, i % 2 === 0 ? 'trail' : 'interval')
  mark(1916, 1249)
  mark(1858, 1288)
  mark(1877, 1325)
  mark(1860, 1100, false)
  mark(1873, 1125, false)
  mark(1874, 1209, false)
  mark(1881, 1259, false)
  mark(760, 1102)
  mark(1655, 1213)
  // The upper step and lower angle on both window breasts.
  mark(572, 1196)
  mark(1734, 1168)
  mark(543, 1260)
  mark(1699, 1239)
  mark(603, 1283)
  mark(1767, 1263)
  mark(609, 1281)
  mark(1773, 1261)
  // A47152S and A47153S show pale accents separated by dark rims
  // in both shells below the upturns. October coordinates on 52S.
  mark(622, 1294, 'pale')
  mark(627, 1301, 'pale')
  mark(620, 1300, 'rim')
  mark(1792, 1278, 'pale')
  mark(1797, 1286, 'pale')
  mark(1789, 1284, 'rim')
  // Upper fan only on the western breast. Keep the two strokes
  // between these tips open and the visible east innermost ray bare.
  mark(652, 1189, 'pale')
  mark(654, 1196, 'pale')
  mark(655, 1204, 'pale')
  mark(635, 1199, 'pale')
  mark(641, 1205, 'pale')
  mark(641, 1184, 'rim')
  mark(654, 1215, 'rim')
  mark(653, 1193, 'fanGap')
  mark(655, 1200, 'fanGap')
  mark(1806, 1174, 'fanGap')
  mark(1645, 1141, false)
  mark(1553, 1292)
  // Four separate strokes immediately below the lowest west cap.
  for (const [x, y] of [
    [721, 987],
    [733, 984],
    [746, 980],
    [759, 977],
  ])
    mark(x, y, 'dash')
  for (const [x, y] of [
    [727, 986],
    [739, 982],
    [753, 979],
    [769, 984],
  ])
    mark(x, y, 'intervalWest')
  mark(750, 997)
  mark(769, 992)
  mark(770, 1009)
  // West fan, its turn across the bevel, and the long lower
  // tooth beneath the two eastern fans.
  // The western half-disc and the separate descending line below it.
  for (const [x, y] of [
    [745, 1108],
    [764, 1126],
    [726, 1140],
    [742, 1140],
    [714, 1202],
    [775, 1196],
    [747, 1245],
    [769, 1247],
    [737, 1271],
    [740, 1380],
    [768, 1422],
    [791, 1414],
  ])
    mark(x, y)
  // The pale rays and the dark separators are both on the wall.
  for (const [x, y] of [
    [778, 1238],
    [769, 1351],
    [776, 1381],
    [782, 1389],
    [794, 1374],
    [795, 1381],
    [795, 1388],
  ])
    mark(x, y, 'fanLight')
  mark(765, 1090)
  mark(786, 1105)
  mark(800, 1118)
  mark(810, 1147)
  mark(819, 1151)
  // The rising dotted line crosses the old repeat boundary. There is
  // no second copy at the bottom adjacent to the long diagonal.
  for (const [x, y] of [
    [862, 1089],
    [865, 1082],
    [868, 1077],
    [873, 1065],
    [879, 1057],
    [852, 1031],
    [869, 1034],
  ])
    mark(x, y)
  // October 52S and 53S. A short falling line crosses from the
  // bevel onto the return. The lower group has separate folded tips.
  mark(807, 1199)
  mark(802, 1231)
  mark(807, 1240)
  mark(811, 1248)
  mark(812, 1217, false)
  mark(808, 1259, false)
  mark(796, 1351)
  mark(804, 1346)
  mark(790, 1396)
  mark(795, 1400)
  mark(807, 1386)
  mark(813, 1380, false)
  mark(814, 1396, false)
  mark(810, 1404, false)
  // The final 18 cm of the return must not repeat the first dash.
  mark(887, 1128, false)
  // Keep one eight-texel filter margin clear between the wrapped lower
  // drawing and the upper dot band on the east bevel.
  const edge = Math.floor(height * (2 - 4.87 / 2.94))
  for (let y = edge - 7; y <= edge; y++)
    for (let x = 285; x < 530; x++)
      assert.equal(data[4 * (y * width + x) + 3], 191, 'lower stroke in upper field')
  // Four separate eastern marks above the door, absent in the lower course.
  const dots = [mark(1542, 1071, 'dot'), mark(1553, 1077, 'dot'), mark(1564, 1084, 'dot')]
  assert.ok(mark(1576, 1090, 'dot') < Math.min(...dots), 'lighter end dot')
  mark(1542, 1445, false)
  // Quiet interval above the eastern dot chain. No echo of the west stroke.
  mark(1529, 1082, false)
  mark(1542, 1092, false)
  mark(1550, 1098, false)
  mark(1568, 1113)
  mark(1528, 1145)
  mark(1525, 1257)
  mark(1558, 1299)
  mark(1564, 1330)
  // Hatched centre and fork under the stepped line. The quieter lower
  // course carries a single angle, without the repeated ascending saw.
  mark(1531, 1286)
  mark(1536, 1311)
  mark(1541, 1371)
  mark(1558, 1394, false)
  // The terminal lip and right return are distinct on both exposures.
  // Keep the wells of the two arcs pale, even under the upper dots.
  mark(1534, 1412)
  mark(1545, 1435)
  mark(1566, 1421)
  mark(1575, 1415)
  mark(1544, 1416, false)
  mark(1560, 1416, false)
  // Same rising step and bars on both courses, with the quiet
  // interval by the top foot. Use each real painted face at first hit.
  mark(1973, 1091, 'cheek')
  mark(1976, 1385, 'cheek')
  mark(1991, 1395, 'cheek')
  mark(1021, 642, 'high')
  mark(1041, 665, 'high')
  mark(988, 673, 'gap')
  mark(2059, 1124)
  mark(2095, 1140)
  mark(2052, 1054)
  mark(2054, 1384)
  mark(2080, 1115, false)
  mark(2110, 1094)
  const wing = mark(2088, 1106) - mark(2089, 1436)
  assert.ok(Math.abs(wing - 3.16) < 0.05)
  mark(2047, 1288)
  mark(2093, 1338)
  for (const [x, y] of [
    [1080, 425],
    [1321, 407],
  ])
    assert.ok(Math.abs(mark(x, y) - 11.945) < 0.03)
  // The angular drop, five dashes and lower return occur twice on
  // both October exposures. Check the clear intervals independently.
  for (const [x, y, x2, y2] of [
    [1130, 417, 1372, 399],
    [1147, 432, 1389, 414],
    [1159, 412, 1402, 394],
    [1170, 413, 1414, 395],
    [1182, 415, 1426, 397],
    [1193, 416, 1438, 398],
    [1205, 417, 1450, 399],
    [1222, 441, 1467, 423],
  ])
    assert.ok(Math.abs(mark(x, y) - mark(x2, y2)) < 0.018)
  for (const [x, y] of [
    [1166, 430],
    [1157, 436],
    [1409, 413],
    [1400, 418],
  ])
    mark(x, y, false)
  // Repeat the 16-pixel margin on both sides of the 128-pixel strip.
  for (let y = 516; y < 616; y++) {
    const ink = (x) => data[4 * (y * width + x) + 2]
    for (let x = 432; x < 592; x++) {
      if (y < 532 || y >= 600) assert.equal(ink(x), 128)
      if (x < 464) assert.equal(ink(x), ink(x + 128))
    }
  }
})

test('Pomone · drum surrounds and cornice beads on the exposed lips', () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const attr = wall.geometry.getAttribute('cladding')
  const m = new T.Matrix4()
  const rows = []
  const profile = new T.Box3().setFromBufferAttribute(wall.geometry.attributes.position)
  const lips = []
  const stairLips = []
  let heads = 0,
    jambs = 0
  for (let i = 0; i < wall.count; i++) {
    wall.getMatrixAt(i, m)
    const p = new T.Vector3().setFromMatrixPosition(m)
    const size = new T.Vector3().setFromMatrixScale(m)
    const mode = attr.getY(i)
    if (mode === 0) continue
    if (mode < 0) {
      assert.equal(attr.getZ(i), 0)
      const n = -mode
      assert.ok(Number.isInteger(n) && Math.abs(attr.getX(i) * n - size.x) < 1e-5)
      assert.ok(Math.abs(attr.getX(i) - 0.099) < 0.003)
      assert.ok(size.y >= 0.052 && size.y < 0.075)
      // Diagonal stair rows end at posts, never at an axis-aligned strip.
      if (Math.abs(m.elements[2]) > 0.1 && Math.abs(m.elements[0]) > 0.1) {
        assert.equal(attr.getW(i), Math.fround(0.56))
        const height = [6.14, 7.28, 8.4].find((t) => Math.abs(p.y - t) < 0.12)
        assert.ok(height && p.z > 8 && Math.abs(p.x) > 3)
        assert.ok(Math.abs(p.y + size.y / 2 - (height - (height === 6.14 ? 0.082 : 0.068))) < 1e-5)
        assert.equal(n, Math.abs(p.x) > 5 ? 11 : 10)
        stairLips.push([Math.sign(p.x), height, n].join('/'))
      } else {
        assert.equal(attr.getW(i), Math.fround(p.y > 9 ? 0.68 : 0.93))
        rows.push(n)
        lips.push({ n, box: profile.clone().applyMatrix4(m) })
      }
    } else if (p.y > 9.65) {
      assert.ok(mode <= 1)
      assert.ok(attr.getZ(i) > 2.4 && attr.getZ(i) < 2.7)
      if (p.y > 11.53) {
        assert.ok(
          Math.abs(p.y - size.y / 2 - 11.53) < 0.001 && Math.abs(p.y + size.y / 2 - 12.2) < 0.001,
        )
        heads++
      } else {
        assert.ok(
          Math.abs(p.y - size.y / 2 - 10.15) < 0.001 && Math.abs(p.y + size.y / 2 - 11.53) < 0.001,
        )
        jambs++
      }
    } else continue
    // Look straight back at the exposed chart from just beyond its moulding.
    const front = new T.Vector3(0, 0, 0.5).applyMatrix4(m).applyMatrix4(hall.matrixWorld)
    const outward = new T.Vector3(0, 0, 1).transformDirection(m).transformDirection(hall.matrixWorld)
    const ray = new T.Raycaster(front.clone().addScaledVector(outward, 0.05), outward.negate())
    const first = ray.intersectObjects(hall.children)[0]
    assert.ok(first?.object === wall && first.instanceId === i, 'hidden row or header at ' + p.toArray())
  }
  assert.equal(stairLips.length, 12)
  assert.equal(new Set(stairLips).size, 12)
  // The remaining strips follow the local hall axes. Corners meet across a face,
  // with no gap or coplanar overlap on the exposed underside.
  for (const { n, box } of lips) {
    let joins = 0
    for (const { box: other } of lips) {
      if (box === other) continue
      const span = box.max.clone().min(other.max).sub(box.min.clone().max(other.min))
      const [gap, width] = span.toArray().sort((a, b) => a - b)
      if (gap < -1e-5) continue
      assert.ok(gap < 1e-5 && width > 0.03, 'overlapping or grazing bead strips')
      joins++
    }
    // The twelve-stud returns stop at plain ledges.
    assert.equal(joins, n === 12 ? 0 : n === 30 ? 1 : 2)
  }
  assert.deepEqual([heads, jambs], [8, 16])
  assert.deepEqual(
    rows.sort((a, b) => a - b),
    [12, 12, 12, 12, 12, 12, 30, 30, 30, 30, 30, 30, 85, 85, 85, 141, 141, 142, 142],
  )
})

test('Pomone · the clerestory corner pairs seat in three exposed stone reveals below the coping', () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const matrix = new T.Matrix4()
  let count = 0
  for (let i = 0; i < wall.count; i++) {
    wall.getMatrixAt(i, matrix)
    const size = new T.Vector3().setFromMatrixScale(matrix)
    if (Math.abs(size.x - 0.256) > 1e-5 || Math.abs(size.y - 2.55) > 1e-5) continue
    const base = new T.Vector3(0, 0, 0.5).applyMatrix4(matrix)
    const normal = new T.Vector3(0, 0, 1).transformDirection(matrix)
    const along = new T.Vector3(1, 0, 0).transformDirection(matrix)
    assert.ok(Math.abs(base.y + size.y / 2 - 12.2) < 1e-5)
    const ribs = new Set()
    for (const step of [-2, -1, 0, 1, 2]) {
      const origin = base
        .clone()
        .addScaledVector(along, step * 0.0535)
        .addScaledVector(normal, 0.15)
      const ray = new T.Raycaster(
        hall.localToWorld(origin),
        normal.clone().negate().transformDirection(hall.matrixWorld),
      )
      const hit = ray.intersectObjects(hall.children)[0]
      assert.equal(hit.object, wall)
      if (step % 2 === 0) {
        assert.equal(hit.instanceId, i)
        continue
      }
      ribs.add(hit.instanceId)
      const relief = 0.15 - hit.distance
      wall.getMatrixAt(hit.instanceId, matrix)
      const rib = new T.Vector3().setFromMatrixScale(matrix)
      assert.ok(Math.abs(rib.y - size.y) < 1e-5 && Math.abs(matrix.elements[13] - base.y) < 1e-5)
      assert.ok(relief > 0.035 && relief < rib.z && relief + 0.052 < 0.12)
    }
    assert.equal(ribs.size, 2)
    count++
  }
  assert.equal(count, 16)
})

test('Pomone · eight joined facets and the two visible tripartite lights', () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const attr = wall.geometry.getAttribute('cladding')
  const glazing = hall.children.find((m) => m.material.roughness === 0.147)
  const m = new T.Matrix4()
  const heads = [],
    openings = Array.from({ length: 8 }, () => [])
  for (let i = 0; i < wall.count; i++) {
    wall.getMatrixAt(i, m)
    if (attr.getY(i) <= 0 || m.elements[13] < 9.65) continue
    const j = (8 + Math.round((-Math.atan2(m.elements[8], m.elements[10]) * 4) / Math.PI)) % 8
    if (m.elements[13] > 11.53) heads[j] = m.clone()
    else
      openings[j].push(
        new T.Vector3(-0.5, 0.5, 0.5).applyMatrix4(m),
        new T.Vector3(0.5, 0.5, 0.5).applyMatrix4(m),
      )
  }
  const vertex = (j, x, y) => new T.Vector3(x, y, 0.5).applyMatrix4(heads[j])
  for (let j = 0; j < 8; j++) {
    assert.ok(vertex(j, -0.5, 0.5).distanceTo(vertex((j + 1) % 8, 0.5, 0.5)) < 1e-4)
    // The painted return ends at a continuous, plain vertical corner.
    const turn = vertex(j, 0.5, 0)
    const bisect = new T.Vector3(0, 0, 1)
      .transformDirection(heads[j])
      .add(new T.Vector3(0, 0, 1).transformDirection(heads[(j + 7) % 8]))
      .normalize()
    const edge = new T.Vector3(bisect.z, 0, -bisect.x)
    const seen = new Set()
    for (const t of [-0.056, 0, 0.056]) {
      const start = turn.clone().addScaledVector(bisect, 0.2).addScaledVector(edge, t)
      const ray = new T.Raycaster(
        hall.localToWorld(start),
        bisect.clone().negate().transformDirection(hall.matrixWorld),
      )
      const hit = ray.intersectObjects(hall.children)[0]
      assert.ok(hit.object === wall && attr.getY(hit.instanceId) === 0)
      assert.ok(Math.abs(hit.distance - 0.11) < 1e-4)
      seen.add(hit.instanceId)
    }
    assert.equal(seen.size, 1)
    const origin = vertex(j, 0, 0).setY(10.85)
    const normal = new T.Vector3(0, 0, 1).transformDirection(heads[j])
    const right = new T.Vector3(1, 0, 0).transformDirection(heads[j])
    for (const x of j % 2 ? [0] : [-1.45, 0, 1.45]) {
      const near = origin.clone().addScaledVector(normal, 0.08).addScaledVector(right, x)
      const ray = new T.Raycaster(
        hall.localToWorld(near),
        normal.clone().negate().transformDirection(hall.matrixWorld),
      )
      const hit = ray.intersectObjects(hall.children)[0]
      assert.ok(hit?.object === glazing && hit.distance > 0.22 && hit.distance < 0.32)
    }
  }

  // Native inner corners of the painted jambs. The June left edge is
  // foreshortened and remains the least certain of the four controls.
  for (const [id, j, target] of [
    [
      'A47152S',
      0,
      [
        [1043, 474],
        [1476, 438],
      ],
    ],
    [
      'A45587S',
      6,
      [
        [231, 427],
        [592, 364],
      ],
    ],
  ]) {
    const m = matches.find((a) => a.id === id)
    const cam = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    cam.position.set(m.x, m.eye, m.z)
    cam.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
    cam.projectionMatrix.elements[9] = 2 * m.shift
    cam.updateMatrixWorld()
    const corners = openings[j].map((p) => hall.localToWorld(p).project(cam)).sort((a, b) => a.x - b.x)
    assert.equal(corners.length, 4)
    for (const [k, [x, y]] of target.entries()) {
      const p = corners[k + 1]
      const error = Math.hypot(1280 * (p.x + 1) - x, 950 * (1 - p.y) - y)
      assert.ok(error < (id === 'A45587S' && k === 0 ? 36 : 14), id + ' window error ' + error)
    }
  }
})

test('A45587S · upper salon copings step back on both sides', () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const m = matches.find((m) => m.id === 'A45587S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  // Native lower edges. The outer shelf, wall return and projecting lip
  // are distinct in both exposures (also A45588S, offset ~12,−8).
  const errors = []
  for (const [side, degrees, observed] of [
    [
      1,
      270,
      [
        [643, 630],
        [520, 648],
        [425, 615],
      ],
    ],
    [
      -1,
      180,
      [
        [1080, 675],
        [1150, 701],
        [1268, 694],
        [1495, 809],
      ],
    ],
    [0, 90, []],
  ]) {
    const toHall = new T.Matrix4().makeRotationY(-degrees * rad)
    const local = toHall.clone().invert()
    const pieces = []
    for (let i = 0; i < wall.count; i++) {
      const transform = new T.Matrix4()
      wall.getMatrixAt(i, transform)
      const b = new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5)).applyMatrix4(
        transform.premultiply(local),
      )
      if (b.max.z > 7.01 && b.min.y >= 5.99 && b.min.y < 8.3) pieces.push(b)
    }
    const top = pieces.find((b) => b.min.x < 0 && b.max.x > 0 && b.min.y > 8)
    const room = pieces.find((b) => b.min.x < 0 && b.max.x > 0 && b.min.y < 6.1)
    assert.ok(top && room && Math.abs(top.min.y - room.max.y) < 1e-4)
    const ends = pieces.filter((b) => b.max.y > 8.3 && Math.abs(b.min.x + b.max.x) > 1)
    assert.equal(ends.length, 2)
    for (const end of ends) assert.ok(end.intersectsBox(top) && end.min.z < 7)
    if (!side) continue
    const end = ends.find((b) => b.max.x * side > 0)
    const corners = [
      side > 0 ? end.max.x : end.min.x,
      side * top.max.x,
      side * top.max.x,
      -side * top.max.x,
    ]
    for (const [k, [u, v]] of observed.entries()) {
      const p = new T.Vector3(corners[k], top.min.y, k < 2 ? end.max.z : top.max.z)
      hall.localToWorld(p.applyMatrix4(toHall)).project(camera)
      errors.push(Math.hypot(1280 * (1 + p.x) - u, 950 * (1 - p.y) - v))
    }
  }
  const rms = Math.sqrt(errors.reduce((s, v) => s + v * v, 0) / errors.length)
  console.log('Salon return RMS', rms.toFixed(2), 'px')
  assert.ok(rms < 9 && Math.max(...errors) < 15)
})

test('A47152S · only the long upper windows carry sixteen chevron pairs', () => {
  const hall = build()
  const glass = hall.children.find((m) => m.geometry.hasAttribute('repeats'))
  const n = glass.geometry.getAttribute('repeats')
  const m = new T.Matrix4()
  let long = 0
  for (let j = 0; j < glass.count; j++) {
    glass.getMatrixAt(j, m)
    const broad = m.elements[13] > 10 && new T.Vector3().setFromMatrixScale(m).x > 4
    assert.equal(n.getX(j), broad ? 16 : 0)
    if (broad) long++
  }
  assert.equal(long, 4)
  const shader = { ...T.ShaderLib.standard }
  glass.material.onBeforeCompile(shader)
  assert.ok(
    shader.fragmentShader.includes('fwidth(vHead)') &&
      shader.fragmentShader.includes('reflectedLight.indirectSpecular'),
  )
})

test('Pomone · reflected sightlines clear the assembled clerestory heads and jambs', () => {
  const hall = build()
  const glass = hall.children.find((m) => m.geometry.hasAttribute('repeats'))
  const frames = glass.geometry.getAttribute('reveal')
  const receiver = new T.Sphere(new T.Vector3().copy(pomoneReceiver), pomoneReceiver.radius)
  let stairs = 0,
    dining = 0
  const m = new T.Matrix4()
  let count = 0
  for (let i = 0; i < glass.count; i++) {
    glass.getMatrixAt(i, m)
    const reveal = new T.Vector4().fromBufferAttribute(frames, i)
    if (m.elements[13] < 10) {
      if (m.elements[14] > 8.5 && Math.abs(m.elements[12]) > 3.8) {
        stairs++
        const bounds = new T.Box3(new T.Vector3(-0.5, -0.5, -0.5), new T.Vector3(0.5, 0.5, 0.5))
          .applyMatrix4(m)
          .applyMatrix4(glass.matrixWorld)
        assert.ok(Math.abs(reveal.x - 0.6895) < 1e-5 && Math.abs(reveal.y - 0.02) < 1e-5)
        assert.ok(Math.abs(reveal.w + 0.069) < 1e-5)
        const axis = Math.sign(m.elements[12]) * 4.645
        assert.ok(Math.abs(m.elements[12] - axis - reveal.z) < 1e-5)
        for (const x of [bounds.min.x, bounds.max.x])
          for (const z of [bounds.min.z, bounds.max.z])
            for (const y of [bounds.min.y, bounds.max.y])
              assert.ok(receiver.containsPoint(new T.Vector3(x, y, z)), 'stair outside probe receiver')
      } else if (Math.abs(m.elements[12] - 9.832) < 0.001 && Math.abs(m.elements[14]) < 0.001) {
        dining++
        assert.ok(Math.abs(reveal.x - 1.528) < 1e-5 && Math.abs(reveal.z - 0.075) < 1e-5)
        assert.equal(reveal.w, 0)
        const matrix = m.clone().premultiply(glass.matrixWorld)
        const axes = new T.Matrix4().extractRotation(matrix)
        // Reflected side. ±4 mm at the head, outer and inner stiles and bottom rail.
        const blocked = (x, y, dx, dy) => {
          const p = new T.Vector3(x / 3.12, (y - 2.9875) / 2.505, 0.5).applyMatrix4(matrix)
          const dir = new T.Vector3(dx, dy, 1).transformDirection(axes)
          return new T.Raycaster(p, dir, 0.0001, 0.32).intersectObjects(hall.children).length > 0
        }
        for (const u of [-0.004, 0.004]) {
          assert.equal(blocked(0.4, 4.18, 0, (0.06 + u) / reveal.z), u > 0)
          for (const sign of [-1, 1]) {
            assert.equal(blocked(sign * (reveal.x - 0.06), 3.22, (sign * (0.06 + u)) / 0.073, 0), u > 0)
            assert.equal(
              blocked(sign * (0.775 - 0.017 - 0.06), 3.22, (sign * (0.06 + u)) / 0.054, 0),
              u > 0,
            )
          }
          assert.equal(blocked(0.4, 2.03, 0, (0.06 + u) / 0.03), u > 0)
        }
      } else assert.deepEqual(reveal.toArray(), [0, 0, 0, 0])
      continue
    }
    count++
    const size = new T.Vector3().setFromMatrixScale(m)
    assert.ok(Math.abs(size.x / 2 - reveal.x - 0.009) < 1e-5)
    const toWorld = m.clone().premultiply(glass.matrixWorld)
    const axes = new T.Matrix4().extractRotation(toWorld)
    // Pass specifically 4 mm to either side of each projected trim edge.
    function ray(x, drop, dx, dy) {
      const p = new T.Vector3(x / size.x, 0.5 - drop / size.y, 0.5).applyMatrix4(toWorld)
      const direction = new T.Vector3(dx, dy, 1).transformDirection(axes)
      return new T.Raycaster(p, direction, 0.0001, 0.42).intersectObjects(hall.children).length > 0
    }
    for (const offset of [-0.004, 0.004]) {
      assert.equal(ray(0, reveal.y + 0.12, 0, (0.12 + offset) / reveal.w), offset > 0)
      for (const sign of [-1, 1])
        assert.equal(
          ray(sign * (reveal.x - 0.13), 0.42, (sign * (0.13 + offset)) / reveal.z, 0.23),
          offset > 0,
        )
    }
  }
  assert.equal(count, 8)
  assert.equal(stairs, 14)
  assert.equal(dining, 1)
})

test('Pomone · the upper pane reflects its head above the open patches on the two plates', () => {
  const hall = build()
  const glass = hall.children.find((m) => m.geometry.hasAttribute('reveal'))
  const ray = new T.Raycaster()
  const transform = new T.Matrix4()
  for (const [id, x, shaded, clear] of [
    ['A47152S', 1265, 463, 493],
    ['A47152S', 922, 525, 539],
    ['A47152S', 1667, 479, 491],
    ['A45587S', 415, 416, 423],
  ]) {
    const m = matches.find((m) => m.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    for (const y of [shaded, clear]) {
      ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
      const hit = ray.intersectObjects(hall.children)[0]
      assert.equal(hit?.object, glass)
      glass.getMatrixAt(hit.instanceId, transform)
      const normal = new T.Vector3(0, 0, 1).transformDirection(transform.premultiply(glass.matrixWorld))
      const local = new T.Raycaster(hit.point, ray.ray.direction.clone().reflect(normal), 0.0001, 0.7)
      assert.equal(local.intersectObjects(hall.children).length > 0, y === shaded, `${id} ${x},${y}`)
    }
  }
})

test('A47152S and A47153S · east fork and clipped fans beside the E reach the jamb', () => {
  const hall = build()
  const rail = hall.children.find((o) => o.geometry.name === 'Pomone transom lettering')
  const glass = hall.children.find((o) => o.material.defines?.POMONE_MOSAIC)
  const m = matches.find((m) => m.id === 'A47152S')
  const eye = new T.Vector3(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  const inverse = hall.matrixWorld.clone().invert()
  // Sightlines from the archive eye to the mounted geometry, in chart cm.
  function first(x, y) {
    const p = new T.Vector3(x / 100 - 2.67, 8.55 - y / 100, 7.048).applyMatrix4(hall.matrixWorld)
    const ray = new T.Raycaster(eye, p.sub(eye).normalize())
    const hit = ray.intersectObjects(hall.children, false)[0]
    assert.ok(hit, 'no surface at ' + [x, y])
    return [hit.object, hit.point.applyMatrix4(inverse).z]
  }
  for (const [x, y] of [
    [493, 280],
    [524, 299],
    [501, 314],
    [514, 330],
    [522, 359],
    [521, 389],
  ]) {
    const [object, z] = first(x, y)
    assert.ok(object === rail && z > 7.06, 'missing lead at ' + [x, y])
  }
  for (const [x, y] of [
    [488, 239],
    [503.5, 233.5],
    [494, 321],
    [506.5, 331.5],
    [529, 316],
    [527, 335.5],
    [512.5, 353.5],
    [516, 372.5],
    [500.5, 382],
    [505, 409],
  ]) {
    const [object, z] = first(x, y)
    assert.ok(object === glass && z > 7.046, 'occluded glass cut at ' + [x, y])
  }
  const [gap, z] = first(501, 321)
  assert.ok(gap === glass && z < 7.037, 'keep the opening below the top teeth')
})

test('A47152S · five stair pitches seat their folds and screen the wall at oblique angles', () => {
  const hall = build()
  const glass = hall.children.find((m) => m.geometry.hasAttribute('reveal'))
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const matrix = new T.Matrix4()
  const tiers = [
    // foot, glass face, probe heights above and below the joints
    [4.24, 10.155, [4.21, 4.29, 4.93, 5.88]],
    [6.14, 9.356, [6.158, 6.63, 7.05]],
    [7.28, 8.586, [7.298, 7.77, 8.19]],
  ]
  for (const side of [-1, 1])
    for (const [sill, face, probes] of tiers) {
      const lower = sill < 6
      const panes = [],
        folds = []
      for (const m of hall.children) {
        if (!(m.geometry instanceof T.BoxGeometry)) continue
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, matrix)
          const p = new T.Vector3().setFromMatrixPosition(matrix)
          if (
            p.x * side < 3.8 ||
            p.x * side > 5.8 ||
            Math.abs(p.z - face) > 0.025 ||
            p.y < sill - 0.14 ||
            p.y > probes.at(-1) + 0.05
          )
            continue
          if (m === glass) panes.push(matrix.clone())
          else if (new T.Vector3().setFromMatrixScale(matrix).x < 0.025) folds.push(matrix.clone())
        }
      }
      assert.equal(panes.length, lower ? 5 : 1)
      assert.equal(folds.length, lower ? 65 : 60)
      const size = new T.Vector3().setFromMatrixScale(panes[0])
      const centre = panes.reduce((x, m) => x + m.elements[12], 0) / panes.length
      // Inverse rays through the folded lights give ~28 cm per pitch.
      const pitch = (size.x * panes.length) / 5
      assert.ok(pitch > 0.27 && pitch < 0.29)
      assert.ok(Math.abs(centre * side - 4.645) < 0.03)
      assert.ok(Math.abs(panes[0].elements[13] - size.y / 2 - sill) < 0.02)
      // Every fold is in front of its support but embedded in it.
      const backing = panes.map((m) => m.clone().invert())
      const cube = new T.Box3().setFromCenterAndSize(new T.Vector3(), new T.Vector3(1, 1, 1))
      for (const m of folds)
        for (const t of [-0.42, 0, 0.42]) {
          const p = new T.Vector3(0, t, -0.5).applyMatrix4(m)
          assert.ok(
            backing.filter((inv) => cube.containsPoint(p.clone().applyMatrix4(inv))).length === 1,
            'fold back must sit on precisely one pane',
          )
          const front = new T.Vector3(0, t, 0.5).applyMatrix4(m)
          assert.ok(
            backing.every((inv) => !cube.containsPoint(front.clone().applyMatrix4(inv))),
            'fold buried',
          )
        }
      function covered(x, y, z, d) {
        const target = new T.Vector3(x, y, z).applyMatrix4(hall.matrixWorld)
        const ray = new T.Raycaster(target.clone().addScaledVector(d, -0.19), d, 0, 0.22)
        const hit = ray.intersectObjects(hall.children)[0]
        assert.ok(hit && hit.object !== wall, 'bare cladding at window join')
      }
      // Check visible coverage across four seams and both outer jambs.
      for (const angle of [-55, 0, 55]) {
        const d = new T.Vector3(Math.tan(angle * rad), 0, -1).transformDirection(hall.matrixWorld)
        for (const y of probes)
          for (let j = 0; j <= 5; j++) {
            covered(centre + (j - 2.5) * pitch, y, face, d)
          }
        // Cover the outer posts as well as the strips immediately beside the jambs.
        for (const x of [-0.88, -0.78, 0.78, 0.88])
          covered(4.66 * side + x, lower ? 4.9 : sill < 7 ? 6.5 : 7.55, face - 0.003, d)
      }
    }
})

test('Pomone · folded octagons seat on the two cases and read at grazing incidence', () => {
  const hall = build()
  hall.updateMatrixWorld()
  const mesh = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  const g = mesh.geometry,
    p = g.attributes.position
  const points = new Map(),
    edges = new Set()
  for (let i = 0; i < g.index.count; i += 3) {
    const f = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(p, g.index.getX(i + j)))
    if (f[0].z < 10 || g.index.getX(i) >= nosingStart(p)) continue
    assert.ok(new T.Triangle(...f).getArea() > 1e-6)
    for (let j = 0; j < 3; j++) {
      const v = f[j],
        w = f[(j + 1) % 3]
      const a = v.toArray().join(),
        b = w.toArray().join()
      if (f.some((q) => q.y < 1.4))
        assert.ok(Math.abs(v.x) >= 4 && Math.abs(v.x) < 5.33 && v.z > 10.68 && v.z < 11.73)
      else assert.ok(Math.abs(v.x) > 4 && Math.abs(v.x) < 5.4 && v.z > 10.5 && v.z < 11.62)
      const edge = a + '>' + b
      assert.ok(!edges.has(edge))
      edges.add(edge)
      if (!points.has(a)) points.set(a, { v, neighbours: [] })
      points.get(a).neighbours.push(b)
    }
  }
  for (const e of edges) assert.ok(edges.has(e.split('>').reverse().join('>')))
  const folds = [],
    cases = [],
    skirts = []
  function component(key, vs) {
    const point = points.get(key)
    if (!point) return
    points.delete(key)
    vs.push(point.v)
    for (const b of point.neighbours) component(b, vs)
  }
  while (points.size) {
    const vs = []
    component(points.keys().next().value, vs)
    const bounds = new T.Box3().setFromPoints(vs)
    if (bounds.min.y < 1.4) {
      assert.equal(vs.length, 12)
      assert.ok(Math.abs(bounds.max.y - 1.42) < 0.001 && Math.abs(bounds.min.y - 1.3) < 0.001)
      skirts.push(bounds)
    } else if (bounds.min.y < 2) {
      assert.equal(vs.length, 16)
      assert.ok(Math.abs(bounds.max.y - 2.388) < 0.001 && Math.abs(bounds.min.y - 1.42) < 0.001)
      cases.push(bounds)
    } else {
      const tip = vs.reduce((a, b) => (a.y > b.y || (a.y === b.y && a.z > b.z) ? a : b))
      folds.push({ tip, toes: vs.filter((v) => v.y === bounds.min.y) })
    }
  }
  assert.equal(skirts.length, 2)
  assert.equal(cases.length, 2)
  assert.equal(folds.length, 32)
  const ray = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0)
  let grazing = 0
  for (const { tip, toes } of folds) {
    assert.ok(tip.y > 2.77 && tip.y < 3.05)
    assert.equal(toes.length, 10)
    // Each toe penetrates the lid, which in turn stands on the plinth or the landing.
    for (const v of toes) {
      ray.set(v.clone().setY(2.45).applyMatrix4(hall.matrixWorld), down)
      const hits = ray.intersectObjects(hall.children)
      assert.ok(
        hits.some((h) => h.object === mesh && Math.abs(h.point.y - 2.388) < 0.001 && h.point.y > v.y),
      )
      assert.ok(
        hits.some(
          (h) =>
            (h.object === mesh || h.object.geometry.hasAttribute('cladding')) &&
            h.face.normal.y > 0.99 &&
            Math.abs(h.point.y - 1.42) < 0.001,
        ),
      )
    }
    if (tip.z < 11.3) continue
    const aim = tip.clone().add(new T.Vector3(0, -0.075, -0.02))
    for (const side of [-1, 1]) {
      const eye = aim
        .clone()
        .add(new T.Vector3(2.8 * side, -0.6, 1.2))
        .applyMatrix4(hall.matrixWorld)
      ray.set(eye, aim.clone().applyMatrix4(hall.matrixWorld).sub(eye).normalize())
      const hit = ray.intersectObjects(hall.children)[0]
      assert.ok(hit?.object === mesh && hit.point.y > 2.39)
      grazing++
    }
  }
  assert.equal(grazing, 24)
})
test('A47152S · case hips, stepped nosings and tower skirts meet at the landing', () => {
  const hall = build()
  const hip = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  const stone = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0)
  function hit(x, y, z, d = down) {
    ray.set(hall.localToWorld(new T.Vector3(x, y, z)), d)
    return ray.intersectObjects(hall.children)[0]
  }
  for (const side of [-1, 1]) {
    // A vertical through each sloping face hits above the 1.30 m base.
    for (const [x, z] of [
      [4.06, 11.1],
      [5.26, 11.1],
      [4.66, 11.66],
    ]) {
      const h = hit(side * x, 1.57, z)
      assert.ok(h.object === hip && h.point.y > 1.34 && h.point.y < 1.38)
      assert.ok(h.face.normal.y > 0.6 && h.face.normal.y < 0.8)
      const b = hit(side * x, 1.309, z)
      assert.ok(b.object === stone && Math.abs(b.point.y - 1.3) < 0.001)
    }
    // The inner edge of the straight pier buries the four nosings.
    for (let k = 2; k <= 5; k++) {
      const z = 12.12 - 0.28 * k
      const cap = hit(side * 4.01, 1.25, z)
      const inlay = cap.object.geometry.name === 'Pomone stair inlay' ? 0.002 : 0
      assert.ok(Math.abs(cap.point.y - inlay - ((k + 1) * 1.42) / 9) < 0.001)
      const across = new T.Vector3(side, 0, 0).transformDirection(hall.matrixWorld)
      const sideHit = hit(side * 4, 1.05, z, across)
      assert.ok(sideHit.object === stone && Math.abs(sideHit.distance - 0.015) < 0.001)
    }
    // Look back through the strip between case and wall. The darker
    // course ends 24 cm above the landing, clear of the case.
    const back = new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld)
    for (const [x, z] of [
      [2.93, 7.04],
      [3.61, 10.4],
      [4.66, 10.4],
      [5.7, 10.4],
      [6.67, 7.25],
      [8.3, 4.45],
    ]) {
      for (const y of [1.64, 1.68]) {
        const h = hit(side * x, y, z, back)
        assert.equal(h.object, stone)
        assert.equal(stone.geometry.attributes.cladding.getY(h.instanceId) > 0, y > 1.66)
      }
    }
    assert.ok(Math.abs(hit(side * 4.66, 1.49, 10.38).point.y - 1.42) < 0.001)
  }
})

test('A47152S · exposed shoulders of the two octagonal case crowns', () => {
  const hall = build(),
    m = matches.find((m) => m.id === 'A47152S')
  const cam = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  cam.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  cam.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  cam.projectionMatrix.elements[9] = 2 * m.shift
  cam.updateMatrixWorld()
  const mesh = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering')
  const p = mesh.geometry.attributes.position
  const tips = [],
    seen = new Set()
  // Include the side tips visible in the more oblique western sightline.
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    if (v.z < 11 || v.y < 2.77 || (v.y > 2.85 && v.y < 2.99)) continue
    const key = v.toArray().join()
    if (seen.has(key)) continue
    seen.add(key)
    v.applyMatrix4(hall.matrixWorld)
    const ray = new T.Raycaster(cam.position, v.clone().sub(cam.position).normalize())
    const hit = ray.intersectObjects(hall.children)[0]
    if (!hit || hit.distance < cam.position.distanceTo(v) - 0.025) continue
    v.project(cam)
    tips.push([1280 * (1 + v.x), 950 * (1 - v.y)])
  }
  // The centre line is indistinct, particularly on the west case.
  for (const [x, y] of [
    [490, 1326],
    [609, 1325],
    [506, 1296],
    [598, 1300],
    [1655, 1308],
    [1754, 1308],
    [1667, 1277],
    [1738, 1278],
  ]) {
    const d = Math.min(...tips.map(([u, v]) => Math.hypot(x - u, y - v)))
    assert.ok(d < (x < 700 ? 12 : 7), 'case peak at ' + [x, y] + ' missed by ' + d)
  }
})

test('A47152S · paired stair openings on all three tiers at the fixed lens', () => {
  const hall = build()
  const glass = hall.children.find((m) => m.geometry.hasAttribute('reveal'))
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  const matrix = new T.Matrix4()
  // Entire lit openings measured between the two stiles. The October
  // exposures agree on both sides after a local 7–9 px plate offset.
  for (const [h, left, right] of [
    [5.1, [523, 674], [1619, 1800]],
    [6.6, [564, 713], [1628, 1805]],
    [7.8, [602, 746], [1636, 1808]],
  ])
    for (const side of [-1, 1]) {
      const xs = []
      for (let i = 0; i < glass.count; i++) {
        glass.getMatrixAt(i, matrix)
        const { x, y, z } = new T.Vector3().setFromMatrixPosition(matrix)
        if (x * side < 3.7 || x * side > 5.6 || z < 8 || Math.abs(y - h) > 0.3) continue
        for (const edge of [-0.5, 0.5]) {
          const p = new T.Vector3(edge, 0, 0.5).applyMatrix4(matrix)
          xs.push(1280 * (1 + hall.localToWorld(p).project(camera).x))
        }
      }
      const [a, b] = side < 0 ? left : right
      assert.ok(Math.abs(Math.min(...xs) - a) < 6 && Math.abs(Math.max(...xs) - b) < 6, 'stile ' + h)
    }
})

test('Pomone · the two outer stair bevels continue through landing height', () => {
  const hall = build()
  const stone = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const ray = new T.Raycaster(),
    mat = new T.Matrix4()
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  // A47152S and A47153S. On either side of each painted breast the
  // dark band retains its width down from the sill. Bracket both edges.
  for (const [left, right] of [
    [485, 517],
    [674, 707],
    [1584, 1616],
    [1806, 1837],
  ]) {
    for (const y of [1175, 1280]) {
      for (const x of [left - 7, left + 7, right - 7, right + 7]) {
        ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
        const hit = ray.intersectObjects(hall.children)[0]
        assert.ok(hit, 'missing return')
        assert.equal(hit.object === stone, x < left || x > right, 'breast jamb ' + [x, y])
      }
    }
  }
  // Both October scans. The same exposed plane fills x1855–1948,
  // from y1472 to the planting. The original landing was at y1494.
  let face
  for (const y of [1475, 1488, 1496, 1517]) {
    for (const x of [1860, 1850, 1890, 1942, 1954]) {
      ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
      const hit = ray.intersectObjects(hall.children)[0]
      face ??= hit
      const same =
        hit.object === stone &&
        hit.instanceId === face.instanceId &&
        hit.face.normal.dot(face.face.normal) > 0.999
      assert.equal(same, x >= 1860 && x <= 1942, 'cheek edge ' + [x, y])
    }
  }
  assert.equal(face.object, stone)
  // The dark upper course remains visible above the bevel.
  ray.setFromCamera(new T.Vector2(1890 / 1280 - 1, 1 - 1468 / 950), camera)
  assert.notEqual(ray.intersectObjects(hall.children)[0].instanceId, face.instanceId)
  for (const s of [-1, 1]) {
    ray.set(hall.localToWorld(new T.Vector3(5.76 * s, 1.75, 10.6)), new T.Vector3(0, -1, 0))
    const top = ray.intersectObjects(hall.children)[0]
    assert.equal(top.object, stone)
    assert.ok(Math.abs(top.point.y - 1.58) < 0.02)
    stone.getMatrixAt(top.instanceId, mat)
    assert.ok(Math.abs(mat.elements[13] * 2 - top.point.y) < 0.001)
  }
})

test('Pomone · both diagonal returns seat the top flight against the straight piers', () => {
  const hall = build(),
    ray = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0)
  const stone = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  function top(x, z) {
    ray.set(hall.localToWorld(new T.Vector3(x, 1.55, z)), down)
    const h = ray.intersectObjects(hall.children)[0]
    assert.ok(h, 'missing stair surface')
    return h.point.y - (h.object.geometry.name === 'Pomone stair inlay' ? 0.002 : 0)
  }
  for (const side of [-1, 1]) {
    const across = new T.Vector3(side, 0, 0).transformDirection(hall.matrixWorld)
    for (const k of [6, 7]) {
      const y = ((k + 1) * 1.42) / 9
      for (const depth of [0.025, 0.14, 0.24]) {
        const z = 12.2 - 0.28 * k - depth,
          x = 3.01 + z - 9.96
        ray.set(hall.localToWorld(new T.Vector3(side * (x - 0.06), y + 0.055, z)), across)
        const h = ray.intersectObjects(hall.children)[0]
        assert.ok(h?.object === stone && Math.abs(h.distance - 0.06) < 0.001)
        assert.ok(Math.abs(top(side * (x - 0.002), z) - y) < 0.001)
        assert.ok(Math.abs(top(side * (x + 0.002), z) - 1.42) < 0.001)
      }
    }
    // Sweep either side of the transverse join, including the space
    // between the inner and outer bearings. Only the last 12 mm slope.
    for (const z of [9.944, 9.958, 9.962])
      for (const x of [3.009, 3.013, 4.85]) {
        const level = z > 9.96 && x < 3.01 ? (1.42 * 8) / 9 : 1.42
        const cut = z === 9.958 && x < 3.01 ? 0.0025 : 0
        assert.ok(Math.abs(top(side * x, z) - (level - cut)) < 0.001)
      }
  }
})

test('Pomone · the stair front is eased above the riser without overhanging strips', () => {
  const hall = build()
  const { foot, tread, landing, widths } = pomoneFront
  const ray = new T.Raycaster()
  const inward = new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld)
  const down = new T.Vector3(0, -1, 0)
  for (const k of widths.keys()) {
    const front = foot - k * tread
    const y = ((k + 1) * landing) / widths.length
    for (const x of [-1.33, 0, 1.33]) {
      // A square lip, proud inlay or a missing front all fail this pair.
      ray.set(hall.localToWorld(new T.Vector3(x, y - 0.0015, front + 0.01)), inward)
      const h = ray.intersectObjects(hall.children)[0]
      assert.ok(h && Math.abs(h.distance - 0.016) < 0.00001)
      assert.ok(Math.abs(h.face.normal.z - 1 / Math.sqrt(17)) < 0.0001)
      ray.set(hall.localToWorld(new T.Vector3(x, y - 0.004, front + 0.01)), inward)
      assert.ok(Math.abs(ray.intersectObjects(hall.children)[0].distance - 0.01) < 0.00001)
      // No lid or original square corner can cover the bevel.
      ray.set(hall.localToWorld(new T.Vector3(x, y + 0.01, front - 0.002)), down)
      ray.far = 0.012
      assert.equal(ray.intersectObjects(hall.children).length, 0)
      ray.far = Infinity
      assert.ok(Math.abs(ray.intersectObjects(hall.children)[0].distance - 0.0125) < 0.00001)
    }
  }
})

function frontCamera() {
  const m = matches.find((m) => m.id === 'A47152S')
  const cam = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  cam.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  cam.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  cam.projectionMatrix.elements[9] = 2 * m.shift
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  return cam
}

test('A47152S · visible free stiles and daylight between the five west ribs', () => {
  const hall = build(),
    cam = frontCamera(),
    ray = new T.Raycaster()
  function screen(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), cam)
    const h = ray.intersectObjects(hall.children)[0]
    return h?.object.geometry.name === 'Pomone transom lettering' && hall.worldToLocal(h.point).z > 7.15
  }
  assert.ok(screen(838, 1189) && screen(1490, 1175))
  // Distinct supports at the shoulder and near the kick plate.
  for (const [y, xs] of [
    [1260, [859, 872, 884, 894, 903]],
    [1375, [848, 853, 857.5, 862, 866]],
    // The lower returns gather at the hinge. At 1425 only the
    // outer loop remains, with two descending lines on the left.
    [1390, [891, 898, 907, 912, 918, 923]],
    [1425, [895, 902, 913, 920]],
  ])
    for (const [i, x] of xs.entries()) {
      assert.ok(screen(x, y))
      if (i) assert.ok(!screen((x + xs[i - 1]) / 2, y))
    }
})

test('A47152S · the visible top nosing ends near both measured limits', () => {
  const hall = build(),
    cam = frontCamera()
  const ray = new T.Raycaster(),
    c = new T.Color()
  // Native endpoints on the aligned plates are approximately 822,1500.
  // Sample along the model's lip. The landing projects 5 px too high.
  function cap(x) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - 1494 / 950), cam)
    const h = ray.intersectObjects(hall.children)[0]
    h.object.getColorAt(h.instanceId, c)
    const tones = h.object.geometry.attributes.color
    if (tones && h.object.material.vertexColors)
      c.multiply(new T.Color().fromBufferAttribute(tones, h.face.a))
    return c.getHex()
  }
  // Preserve a shared axis with the doors. That leaves a larger
  // residual on the left, where the open gate projects farther inward.
  for (const [x, side, tolerance] of [
    [822, -1, 34],
    [1500, 1, 12],
  ]) {
    assert.equal(cap(x + side * tolerance), 0x3c3533)
    assert.equal(cap(x - side * tolerance), 0xb6aa96)
  }
})

test('Pomone · stair and landing first hits across the full walking lane', () => {
  const hall = build(),
    ray = new T.Raycaster()
  const { foot, tread, widths, landing, caseX, caseZ, hip } = pomoneFront
  const at = (d, r, y = 0) => hall.localToWorld(new T.Vector3(d, y, r))
  function limit(side, r) {
    let lo = 0,
      hi = 5
    for (let i = 0; i < 15; i++) {
      const mid = (lo + hi) / 2,
        p = at(side * mid, r)
      if (walkable(p.x, p.z)) lo = mid
      else hi = mid
    }
    assert.ok(lo > 2)
    return side * lo
  }
  // Walk plane through each tread centre. Allow 2 mm for inlays.
  for (const r of [7.62, 8.68, 9.3, 9.8, ...widths.map((_, i) => foot - (i + 0.5) * tread)]) {
    for (const d of [0, limit(-1, r), limit(1, r)]) {
      const p = at(d, r),
        h = groundHeight(p.x, p.z)
      assert.ok(walkable(p.x, p.z))
      ray.set(p.setY(h + 2.05), new T.Vector3(0, -1, 0))
      const hit = ray.intersectObject(hall)[0]
      assert.ok(hit && Math.abs(hit.point.y - h) < 0.003, 'headroom or tread at ' + [d, r])
    }
  }
  // Aim at the raised door moulding, screen kick, 45-degree cheek and
  // the overhanging lower edge of the folded case. Check both directions.
  for (const side of [-1, 1]) {
    for (const [r, y, angle] of [
      [7.62, 1.93, 90],
      [8.62, 1.53, 0],
      [10.69, 1.26, 45],
      [10.98, 1.26, 45],
      [11.45, 1.3002, 0],
      [12.1, 1.3002, null],
    ]) {
      const d = angle === 90 ? side * 1.067 : limit(side, r)
      const direction =
        angle === null
          ? new T.Vector3(side * (caseX - hip + 0.002) - d, 0, caseZ + hip - 0.002 - r)
          : new T.Vector3(side * Math.cos(angle * rad), 0, -Math.sin(angle * rad))
      direction.transformDirection(hall.matrixWorld)
      ray.set(at(d, r, y), direction)
      const hit = ray.intersectObject(hall)[0]
      assert.ok(
        hit && hit.distance >= 0.449 && hit.distance < 0.85,
        'clearance ' + [d, r, hit?.distance],
      )
    }
  }
  // Every corner of the four gate feet bears directly on the stone.
  const stone = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const p = hall.children.find((m) => m.geometry.name === 'Pomone transom lettering').geometry.attributes
    .position
  let feet = 0
  for (let i = screenStart(p) + 32; i < p.count; i += prismSize) {
    if (Math.abs(p.getY(i) - landing) > 0.001) continue
    feet++
    for (let k = i; k < i + 8; k++) {
      ray.set(at(p.getX(k), p.getZ(k), landing + 0.01), new T.Vector3(0, -1, 0))
      const h = ray.intersectObject(stone)[0]
      assert.ok(h && Math.abs(h.point.y - p.getY(k)) < 0.0001)
    }
  }
  assert.equal(feet, 4)
})
test('A47152S · the pale upper faces stop at each dark return and first landing', () => {
  const hall = build()
  const probe = new T.Raycaster(),
    c = new T.Color()
  function hit(x, y, z, dx = 0) {
    probe.set(
      new T.Vector3(x, y, z).applyMatrix4(hall.matrixWorld),
      new T.Vector3(dx, 0, dx ? 0 : -1).transformDirection(hall.matrixWorld),
    )
    const first = probe.intersectObjects(hall.children, false)[0]
    first.object.getColorAt(first.instanceId, c)
    return c.g
  }
  // The outer trim (first 12 pixels of the pale field) and the
  // projecting post share a finish on both upper levels.
  const camera = frontCamera()
  for (const y of [680, 792]) {
    const strip = [1814, 1829].map((x) => {
      probe.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
      const h = probe.intersectObjects(hall.children)[0]
      h.object.getColorAt(h.instanceId, c)
      return [h.instanceId, c.g]
    })
    assert.notEqual(strip[0][0], strip[1][0])
    assert.equal(strip[0][1], strip[1][1])
  }
  // Match the centre fascia of the lowest opening. The two narrow
  // caps remain intermediate between the dark reveal and the light post.
  const fascia = hit(4.66, 6.14 - 0.05, 10.45)
  for (const wing of [-1, 1])
    for (const x of [wing * 3.775, wing * 5.545]) {
      const low = hit(x, 5, 10.45)
      assert(low < fascia && fascia < 2 * low)
      for (const [z, y, top] of [
        [8.65, 6.72, 7.28],
        [7.88, 7.85, 8.4],
      ]) {
        const upper = hit(x, top - 0.38, z + 1)
        const lower = hit(x, top - 0.73, z + 1)
        if (Math.abs(x) > 5) assert(upper > 1.8 * lower)
        else assert.equal(upper, lower)
        assert(hit(x, y, z + 1) > 2 * low)
        assert.equal(hit(x, top - 0.05, z + 1), fascia)
        // The middle of the post alone misses a pale sliver at the cap end.
        for (const offset of [-0.067, 0.067]) {
          assert(hit(x + offset, top - 0.16, z + 1) > 2 * low)
          assert.equal(hit(x + offset, top - 0.14, z + 1), fascia)
        }
        assert.equal(hit(x + 0.105, y, z + 0.725, -1), low)
      }
    }
})

test('Pomone · upper plaster sun mask agrees with the projecting octagon on every face', () => {
  const hall = build()
  const faces = []
  let cap
  const m = new T.Matrix4()
  for (const mesh of hall.children) {
    const a = mesh.geometry.attributes.cladding
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      if (Math.abs(m.elements[13] - 12.2525) < 1e-4 && mesh.geometry.attributes.position.count === 48) {
        cap = new T.Mesh(mesh.geometry, new T.MeshBasicMaterial())
        cap.matrixWorld.multiplyMatrices(hall.matrixWorld, m)
      }
      if (a && a.getZ(i) > 1 && a.getW(i) > 0)
        faces.push(new T.Matrix4().multiplyMatrices(hall.matrixWorld, m))
    }
  }
  assert.ok(cap)
  assert.equal(faces.length, 24)
  const shader = { ...T.ShaderLib.standard, uniforms: {} }
  hall.children.find((mesh) => mesh.geometry.hasAttribute('cladding')).material.onBeforeCompile(shader)
  assert.ok(shader.fragmentShader.includes('reflectedLight.directDiffuse*=light'))
  assert.ok(shader.fragmentShader.includes('reflectedLight.directSpecular*=light'))
  assert.ok(!shader.fragmentShader.includes('reflectedLight.indirectDiffuse*=light'))
  const ray = new T.Raycaster()
  const p = new T.Vector3()
  const { sun } = parisLight('walk')
  const reverse = new T.Vector3(-sun.x, sun.y, -sun.z)
  for (const light of [sun, reverse, ...matches.map((m) => parisLight(m.id).sun)]) {
    let lit = 0,
      blocked = 0
    for (const face of faces)
      for (const x of [-0.498, -0.38, 0, 0.38, 0.498])
        for (const y of [0.495, 0.44, 0.4, 0.35, 0.25, 0, -0.49]) {
          p.set(x, y, 0.5).applyMatrix4(face)
          const travel = (12.2 - p.y) / light.y
          const u = Math.abs(p.x - hall.position.x + travel * light.x)
          const v = Math.abs(p.z - hall.position.z + travel * light.z)
          const inside = u + v < 5.3 * Math.SQRT2 && Math.max(u, v) < 8.25 / Math.SQRT2
          ray.set(p, light)
          const hit = ray.intersectObject(cap, false)[0]
          assert.equal(!!hit, inside)
          if (hit) {
            assert.ok(hit.face.normal.y < -0.999 && Math.abs(hit.distance - travel) < 2e-5)
            blocked++
          } else lit++
        }
    assert.ok(lit && blocked)
  }
})

test('A45587S · separate interrupted and stepped heads above the garden openings', async () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const { cladding } = wall.geometry.attributes
  const { PNG } = await import('pngjs')
  const { readFileSync } = await import('node:fs')
  const { data, width, height } = PNG.sync.read(
    readFileSync(new URL('../src/pomoneGold.png', import.meta.url)),
  )
  assert.equal(width, 768)
  assert.equal(height, 768)
  const matrix = new T.Matrix4()
  const m = matches.find((m) => m.id === 'A45587S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const ray = new T.Raycaster()

  const rows = []
  for (let i = 0; i < wall.count; i++) {
    if (cladding.getZ(i) > 1 && cladding.getW(i) >= 512) rows.push(cladding.getW(i))
  }
  assert.deepEqual(rows.sort(), [532, 533, 644])
  function tone(x, y, row) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.ok(hit.object === wall && hit.face.normal.z > 0.99)
    const i = hit.instanceId
    assert.equal(cladding.getW(i), row)
    wall.getMatrixAt(i, matrix)
    const p = hall.worldToLocal(hit.point)
    const n = hit.face.normal.clone().transformDirection(matrix)
    const u = (p.x * n.z - p.z * n.x + cladding.getX(i)) / cladding.getZ(i)
    const v = 0.5 - p.applyMatrix4(matrix.clone().invert()).y
    const a = 448 + Math.floor(128 * (u - Math.floor(u)))
    const b = row + Math.floor(68 * v)
    return data[4 * (b * width + a) + 2]
  }
  for (const [x, y] of [
    [733.76, 317.19],
    [779.43, 321.9],
    [830.82, 320.11],
    [842.16, 331.88],
    [861.66, 323.52],
    [885.36, 330.84],
  ])
    assert.ok(tone(x, y, 533) > 185, 'curl at ' + [x, y])
  for (const [x, y] of [
    [760.6, 334.12],
    [856.03, 336.71],
    [874.45, 343.14],
  ])
    assert.ok(Math.abs(tone(x, y, 533) - 128) < 8, 'gap at ' + [x, y])
  // Two repeats, anchored to the level head. The photographed left
  // and right edges retain the common June camera error.
  for (const [x, y] of [
    [288.52, 387.83],
    [318.28, 377.37],
    [350.29, 375.27],
    [379.72, 363.84],
    [488.77, 343.89],
    [521.17, 332.68],
    [556.03, 330.17],
    [588.12, 317.93],
  ])
    assert.ok(tone(x, y, 644) > 185, 'step at ' + [x, y])
  for (const [x, y] of [
    [372.98, 358.36],
    [580.77, 312.28],
    [305.89, 375.2],
    [336.63, 388.13],
    [321.95, 399.19],
    [507.68, 330.54],
    [541.15, 343.73],
    [525.16, 355.41],
  ])
    assert.ok(Math.abs(tone(x, y, 644) - 128) < 8, 'gap at ' + [x, y])
  for (const [x, y] of [
    [385.74, 377.47],
    [594.68, 332.1],
  ])
    assert.ok(tone(x, y, 644) > 200, 'descending bend at ' + [x, y])
  // Repeat the neutral guard and the horizontal wrap for the broad saw.
  for (let y = 628; y < 728; y++) {
    const ink = (x) => data[4 * (y * width + x) + 2]
    for (let x = 432; x < 592; x++) {
      if (y < 644 || y >= 712) assert.equal(ink(x), 128)
      if (x < 464) assert.equal(ink(x), ink(x + 128))
    }
  }
})

test('A45587S · signed scallops and four dots recur on the three garden walls', async () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const { cladding, gardenChart: chart } = wall.geometry.attributes
  const { PNG } = await import('pngjs')
  const { readFileSync } = await import('node:fs')
  const { data, width, height } = PNG.sync.read(
    readFileSync(new URL('../src/pomoneGold.png', import.meta.url)),
  )
  assert.equal(width, 768)
  assert.equal(height, 768)
  const matrix = new T.Matrix4()
  const m = matches.find((m) => m.id === 'A45587S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const ray = new T.Raycaster()
  // The two sides of the new window and the outer end of the
  // projecting salon have the same orientation and pitch. Only
  // the full-height outer face receives the dark shell repeat.
  const turnAt = (i, z) => cladding.getZ(i) > 1 && z < -4
  const faces = []
  for (let i = 0; i < wall.count; i++) {
    if (chart.getZ(i) <= 0 || cladding.getZ(i) <= 1) continue
    wall.getMatrixAt(i, matrix)
    if (new T.Vector3(1, 0, 0).transformDirection(matrix).z > -0.99) continue
    const { z } = new T.Vector3(0.5, 0, 0).applyMatrix4(matrix)
    faces.push([Math.round(100 * z), turnAt(i, z)])
  }
  assert.deepEqual(
    faces.sort((a, b) => a[0] - b[0]),
    [
      [-420, true],
      [-157, false],
      [157, false],
    ],
  )
  function sample(x, y, dark = false, faded = false) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    if (hit?.object !== wall) return
    const i = hit.instanceId
    wall.getMatrixAt(i, matrix)
    const n = hit.face.normal.clone().transformDirection(matrix)
    if (chart.getZ(i) <= 0 || cladding.getY(i) <= 0) return
    const p = hall.worldToLocal(hit.point)
    const turn = hit.face.normal.x > 0.99 && turnAt(i, p.z)
    const back = hit.face.normal.z < -0.99 && cladding.getW(i) < -0.99
    if (dark ? n.z >= -0.99 || !(turn || back) : n.x <= 0.99) return
    const station = p.x * n.z - p.z * n.x
    const u = dark
      ? (station + (turn ? 9.92 : 7)) * 1.073 + (turn ? 0.62 : 0.29)
      : station * chart.getZ(i) + chart.getX(i)
    const v = dark ? p.y - (turn ? 7.88 : 9.445) : p.y * chart.getW(i) + chart.getY(i)
    const col = T.MathUtils.euclideanModulo(
      Math.floor(256 * (T.MathUtils.euclideanModulo(u / 2.49, 1) - 0.5)),
      width,
    )
    const row = Math.floor(T.MathUtils.euclideanModulo(-v / 6.34, 1) * height)
    const value = data[4 * (row * width + col) + 2]
    if (faded && dark && back && value < 128)
      return 128 + (value - 128) * (1 - 0.85 * T.MathUtils.smoothstep(p.y, 6.3, 7.2))
    return value
  }
  // The descending saw repeats above the hedge and below the
  // four-dot group, then changes polarity on each turning face.
  for (const [x, y, dark] of [
    [1173, 772, false],
    [1186, 784, false],
    [1221, 775, false],
    [221, 722, false],
    [233, 737, false],
    [775, 1270, false],
    [793, 1213, false],
    [454, 1044, true],
    [465, 1063, true],
    [973, 1257, true],
    [981, 1274, true],
  ]) {
    assert.ok(sample(x, y, dark, true) < 65, 'lost saw or dash at ' + [x, y])
    assert.ok(Math.abs(sample(x + 6, y, dark) - 128) < 16, 'filled beside ' + [x, y])
  }
  // Fixed native picks, including both halves of the rear return.
  for (const [x, y] of [
    [741, 628],
    [740, 742],
    [759, 667],
    [772, 673],
    [787, 679],
    [800, 685],
    [742, 1000],
    [740, 1114],
    [759, 1040],
    [772, 1047],
    [787, 1055],
    [800, 1061],
    [1229, 1199],
    [1227, 1307],
    [1247, 1237],
    [1261, 1245],
    [1276, 1252],
    [1290, 1259],
    [319, 965],
    [317, 1088],
    [337, 1008],
    [350, 1015],
    [365, 1023],
    [379, 1030],
    [327, 678],
    [340, 685],
    [354, 691],
    [366, 696],
  ])
    assert.ok(sample(x, y) < 65, 'missing bright mark at ' + [x, y])
  for (const [x, y] of [
    [719, 691],
    [769, 710],
    [700, 734],
    [719, 1062],
    [1205, 1256],
    [1258, 1280],
    [296, 1031],
    [290, 703],
  ])
    assert.ok(Math.abs(sample(x, y) - 128) < 31, 'unexpected mark at ' + [x, y])
  // A45587S. These are the same dots and half-shells on the two
  // perpendicular faces. The low channel now represents a dark accent.
  for (const [x, y] of [
    [538, 986],
    [535, 1102],
    [551, 1031],
    [561, 1041],
    [572, 1052],
    [583, 1061],
    [451, 1213],
    [463, 1223],
    [475, 1233],
    [487, 1241],
    [961, 1000],
    [959, 1113],
    [971, 1043],
    [980, 1053],
    [988, 1063],
    [996, 1072],
    [1042, 881],
    [1049, 891],
    [1057, 901],
    [1065, 910],
  ])
    assert.ok(sample(x, y, true, true) < 65, 'missing dark turn at ' + [x, y])
  // Native June centroids and intervening plaster. Check the short
  // ledge, both repeats of the descending chain, the tall return
  // and the same marks in positive on the sunlit wall.
  for (const [x, y, gx, gy, dark] of [
    [455, 1121, 460, 1122, true],
    [476, 1122, 481, 1122, true],
    [578, 1090, 579, 1094, true],
    [588, 1133, 588, 1137, true],
    [601, 1192, 600, 1188, true],
    [480, 1263, 481, 1268, true],
    [494, 1325, 495, 1330, true],
    [993, 1100, 993, 1104, true],
    [1009, 1192, 1009, 1196, true],
    [775, 951, 781, 950, false],
    [802, 1116, 803, 1120, false],
    [821, 1182, 823, 1186, false],
  ]) {
    assert.ok(sample(x, y, dark, true) < 60, 'missing garden dab at ' + [x, y])
    assert.ok(Math.abs(sample(gx, gy, dark) - 128) < 32, 'closed garden interval at ' + [gx, gy])
  }
  // Both scans retain a dark separator and a much weaker ledge
  // accent. Even with the reversed polarity the ledge stays fainter.
  assert.ok(sample(476, 1122, true) > sample(494, 1325, true) + 10)
  assert.ok(sample(775, 951) > sample(802, 1116) + 10)
  // The same four dots on the high course have weak centres on both
  // exposures. Preserve their positions, only reduce coverage.
  for (const [x, y] of [
    [971, 672],
    [980, 683],
    [988, 695],
    [996, 706],
  ]) {
    assert.ok(sample(x, y, true) < 65)
    const v = sample(x, y, true, true)
    assert.ok(v >= 108 && v < 120, 'unexpected upper accent at ' + [x, y])
  }
  for (const [x, y] of [
    [419, 1234],
    [512, 1059],
    [508, 1089],
    [606, 1260],
    [941, 1070],
    [938, 1100],
    [1012, 1050],
  ])
    assert.ok(Math.abs(sample(x, y, true) - 128) < 31, 'unexpected turn mark at ' + [x, y])
  assert.equal(sample(741, 628, true), undefined)
  for (const [x, y] of [
    [562, 1086],
    [467, 1184],
    [1033, 919],
  ])
    assert.equal(sample(x, y), undefined)
})

test('A45587S · one four-light garden opening, short inscription and stepped upper reveal', () => {
  const hall = build()
  const stone = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const glass = hall.children.find((m) => m.geometry.hasAttribute('repeats'))
  const metal = hall.children.find(
    (m) => m.geometry instanceof T.BoxGeometry && m !== stone && m !== glass,
  )
  const ray = new T.Raycaster()
  // Fig. 26, salle à manger. Four lights behind three narrow uprights.
  // Check the actual joints on both halves, including the one off plate.
  // A45587S and A45588S agree on darker bars against a pale last light.
  const tints = new Map()
  for (const s of [-1, 1]) {
    for (const [u, surface] of [
      [0, metal],
      [0.38, glass],
      [0.775, metal],
      [1.16, glass],
      [1.55, metal],
      [1.63, stone],
    ]) {
      ray.set(
        hall.localToWorld(new T.Vector3(11, 3.25, -s * u)),
        new T.Vector3(-1, 0, 0).transformDirection(hall.matrixWorld),
      )
      const hit = ray.intersectObjects(hall.children)[0]
      assert.equal(hit?.object === surface, true, 'garden surface at ' + s * u)
      const depth = hall.worldToLocal(hit.point).x
      if (surface === glass) assert.ok(depth > 9.79 && depth < 9.89)
      tints.set(surface, surface.instanceColor.getY(hit.instanceId))
    }
    assert.ok(tints.get(metal) < tints.get(glass) && tints.get(glass) < tints.get(stone))
  }
  const m = matches.find((m) => m.id === 'A45587S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  function check(x, y, surface) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.equal(hit?.object === surface, true, 'first hit at ' + [x, y])
    return hall.worldToLocal(hit.point).x
  }
  // The jamb ends near x154. No second light or letter over the scallops.
  check(89, 1091, metal)
  check(148, 1089, glass)
  check(160, 1090, stone)
  check(220, 1105, stone)
  check(206, 980, stone)
  check(105, 1164, metal)
  check(144, 1333, metal)
  const sign = hall.children.find((m) => m.geometry.name === 'Pomone signs')
  // Open C, stem and bar of the H, E with a clear gap below its middle arm.
  check(97, 1055, sign)
  check(109, 1055, stone)
  check(119, 1058, sign)
  check(129, 1053, sign)
  check(141, 1059, sign)
  check(150, 1058, stone)
  const face = check(125, 766, stone)
  const surround = check(150, 766, stone)
  const back = check(175, 766, stone)
  assert.ok(face > surround + 0.04 && surround > back + 0.05)
})
test('Pomone · upper light crosses the corner and rear apertures continuously', () => {
  const hall = build()
  const glass = hall.children.find((m) => m.geometry.hasAttribute('reveal'))
  const shader = { ...T.ShaderLib.standard, uniforms: {} }
  glass.material.onBeforeCompile(shader)
  const fs = shader.fragmentShader
  assert.ok(fs.includes('drumOpening(min(sharedGap,mainGap))*(1.-blocked)'))
  const blur = Number(fs.match(/passageBlur=([.\d]+)/)?.[1])
  const through = Number(fs.match(/transmission=([.\d]+)\*front/)?.[1])
  assert.ok(blur > 0 && through > 0 && through < 1)
  // Recover the two exit intervals from their actual glazing and reveals.
  const lights = []
  for (let i = 0; i < glass.count; i++) {
    const m = new T.Matrix4()
    glass.getMatrixAt(i, m)
    const p = new T.Vector3().setFromMatrixPosition(m)
    const s = new T.Vector3().setFromMatrixScale(m)
    const v = new T.Vector4().fromBufferAttribute(glass.geometry.getAttribute('reveal'), i)
    const depth = Math.hypot(p.x, p.z)
    lights.push({
      p,
      s,
      m,
      half: v.x,
      near: depth - 0.012,
      far: depth + s.z / 2 + v.z,
      head: p.y + s.y / 2 - v.y,
      sill: p.y - s.y / 2,
    })
  }
  const pane = lights.find(({ p }) => p.x > 4 && p.z > 8.5 && p.y > 7.28)
  const corner = lights.find(({ p }) => p.x > 3.5 && p.z < 0 && p.y > 10)
  const rear = lights.find(({ p }) => p.z < -4.9 && p.y > 10)
  assert.ok(pane && corner && rear)
  // Independent slope calculation, excluding the screen-space derivative
  // term and foreground lead. Heights of the two stair stops are estimates.
  const open = (gap) => T.MathUtils.smoothstep(gap, -blur, blur)
  const sheet = (cosine) => {
    const f = 0.04 + 0.96 * (1 - cosine) ** 5
    return (1 - f) / (1 + f)
  }
  const D = Math.SQRT2
  function ray({ x, y, z }, eye) {
    const dx = (x - eye.x) / (eye.z - z),
      dy = (y - eye.y) / (eye.z - z)
    const L = Math.hypot(dx, dy, 1)
    const t = (x + z - D * corner.near) / (1 - dx)
    const cap = z - 6.93,
      throat = x + cap * dx
    const side = Math.min(
      (1.612 - Math.abs((x - z + t * (1 + dx)) / D)) / t,
      (throat - 3.115) / cap,
      (6.345 - throat) / cap,
    )
    const roof = Math.min((9.12 - y) / t, (8.25 - y) / cap) - dy
    function aperture(light, nx, nz) {
      let a = side,
        b = roof
      for (const plane of [light.near, light.far]) {
        const run = (plane - nx * x - nz * z) / (nx * dx - nz)
        const u = (x + dx * run) * nz - (z - run) * nx,
          h = y + dy * run
        a = Math.min(a, (light.half - Math.abs(u)) / run)
        b = Math.min(b, (light.head - h) / run, (h - light.sill) / run)
      }
      return open(a / L) * open(b / L)
    }
    const bar = z + rear.near + 0.054
    const u = Math.abs(x + bar * dx) - 0.725
    const r = 0.0225 + 0.0345 * Math.abs(dx)
    const blocked = open((u + r) / (bar * L)) - open((u - r) / (bar * L))
    const cut = aperture(corner, 1 / D, -1 / D),
      wide = aperture(rear, 0, -1) * (1 - blocked)
    return through * sheet(1 / L) * (cut * sheet((dx + 1) / (L * D)) + wide * sheet(1 / L))
  }
  const samples = Array.from({ length: 24 * 16 }, (_, i) =>
    new T.Vector3(((i % 24) + 0.5) / 24 - 0.5, (Math.floor(i / 24) + 0.5) / 16 - 0.5, 0.5).applyMatrix4(
      pane.m,
    ),
  )
  const m = matches.find((m) => m.id === 'A47152S')
  const eye = hall.worldToLocal(new T.Vector3(m.x, m.eye + groundHeight(m.x, m.z), m.z))
  const mean = (x, z) => samples.reduce((s, p) => s + ray(p, { x, y: eye.y, z }), 0) / samples.length
  assert.ok(mean(eye.x, eye.z) > 0.04 && mean(eye.x, eye.z) < 0.1)
  assert.equal(mean(-eye.x, eye.z), 0)
  assert.equal(mean(eye.x, 18), 0)
  assert.ok(mean(11.5, 33) > 0.14)
  const prior = new Float64Array(samples.length)
  for (let j = 584; j <= 1800; j++) {
    const station = { x: 0.01 * j, y: 1.62, z: 33 }
    let change = 0
    for (let i = 0; i < samples.length; i++) {
      const next = ray(samples[i], station),
        delta = Math.abs(next - prior[i])
      assert.ok(next >= 0 && next <= through)
      if (j > 584) assert.ok(delta < 0.06)
      prior[i] = next
      change += delta
    }
    if (j > 584) assert.ok(change / samples.length < 0.005)
  }
})
test('A47152S · light behind the cut glass reaches two openings above the dark heart', () => {
  const hall = build()
  const front = hall.children.find((m) => m.geometry.hasAttribute('cutKind'))
  const glass = hall.children.find((m) => m.geometry.hasAttribute('reveal'))
  const shader = { ...T.ShaderLib.standard, uniforms: {} }
  front.material.onBeforeCompile(shader)
  const source = shader.fragmentShader
  const base = Number(source.match(/wide\.x=min\(wide\.x,d.y\+\(p.y-([.\d]+)\)/)?.[1])
  assert.ok(base > 10.24 && base < 10.28)
  assert.match(source, /wide=rearMargin\(p,d,blocked\)/)
  assert.match(source, /gap=drumMargin\(t,u,/)
  assert.match(source, /reliefOpening\(gap\)/)
  assert.match(source, /refract\(internal,section.xyz,1.5\)/)
  assert.match(source, /smoothstep\(0.,.002,section.w\)/)
  assert.ok(
    !source.includes('refract(-geometryViewDir,normal,'),
    'derivative-based specular normal in transmission',
  )
  // Nominal intersection planes derived independently from the assembled
  // window boxes. Inside the light, check above the lower frame and
  // clear of the two muntins. This test excludes optical blur.
  const lights = []
  for (let i = 0; i < glass.count; i++) {
    const matrix = new T.Matrix4()
    glass.getMatrixAt(i, matrix)
    const p = new T.Vector3().setFromMatrixPosition(matrix)
    if (p.y < 10 || p.z >= -3) continue
    const size = new T.Vector3().setFromMatrixScale(matrix)
    const trim = new T.Vector4().fromBufferAttribute(glass.geometry.attributes.reveal, i)
    const n = new T.Vector3(0, 0, 1).transformDirection(matrix)
    const depth = p.dot(n)
    lights.push({
      n,
      near: depth - 0.012,
      far: depth + size.z * 0.5 + trim.z,
      half: trim.x,
      head: p.y + size.y * 0.5 - trim.y,
      sill: p.y - size.y * 0.5,
    })
  }
  assert.equal(lights.length, 3)
  function visible(p, eye) {
    const d = p.clone().sub(eye)
    return lights.findIndex(({ n, near, far, half, head, sill }) => {
      if (d.dot(n) <= 0) return false
      const at = (t) => p.clone().addScaledVector(d, (t - p.dot(n)) / d.dot(n))
      if (
        half > 2 &&
        Math.abs(Math.abs(at(near + 0.054).x) - 0.725) < 0.0225 + 0.0345 * Math.abs(d.x / d.z)
      )
        return false
      return [near, far].every((t) => {
        const q = at(t)
        return (
          q.y >= (half > 2 && t === near ? base : sill) &&
          q.y < head &&
          Math.abs(n.z * q.x - n.x * q.z) < half
        )
      })
    })
  }
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  const ray = new T.Raycaster()
  const eye = hall.worldToLocal(camera.position.clone())
  for (const [x, y, exit] of [
    [1100, 799, 'corner'],
    [1185, 809, null],
    [1300, 809, 'broad'],
    [1300, 826, null],
    [1365, 809, null],
    [1435, 799, 'broad'],
    [1425, 831, null],
  ]) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const hit = ray.intersectObjects(hall.children)[0]
    assert.ok(hit?.object === front, 'exposed glass at ' + [x, y])
    const p = hall.worldToLocal(hit.point)
    const i = visible(p, eye)
    assert.equal(i < 0 ? null : lights[i].half > 2 ? 'broad' : 'corner', exit, 'aperture at ' + [x, y])
    assert.equal(visible(p, new T.Vector3(eye.x, eye.y, 18)), -1, 'near approach')
  }
})
test('Pomone · a single finish across the face and relief of each stair cap', () => {
  const hall = build()
  // Test the visible planes, not the exact estimated pigment.
  for (const side of [-1, 1])
    for (const [top, z] of [
      [6.14, 9.45],
      [7.28, 8.65],
      [8.4, 7.88],
    ]) {
      const probe = (x, drop) => {
        const start = new T.Vector3(x * side, top - drop, z + 1).applyMatrix4(hall.matrixWorld)
        const ray = new T.Raycaster(start, new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld))
        const hit = ray.intersectObjects(hall.children)[0]
        const tint = new T.Color()
        hit.object.getColorAt(hit.instanceId, tint)
        return { z: hall.worldToLocal(hit.point).z, tint }
      }
      const upper = probe(4.66, 0.04),
        strip = probe(4.66, 0.096),
        lower = probe(4.66, 0.133)
      for (const panel of [upper, lower]) {
        assert.ok(Math.abs(panel.z - z - 0.775) < 1e-5)
        assert.ok(Math.abs(strip.z - panel.z - 0.0075) < 1e-5)
        assert.ok(strip.tint.equals(panel.tint))
      }
      const edge = probe(5.545, 0.17)
      assert.ok(!edge.tint.equals(strip.tint), 'jamb remains a separate finish')
    }
})
test('October · the left arch ends at the fork and exposes nested flutes above the thin lead', () => {
  const hall = build()
  const rail = hall.children.find((o) => o.geometry.name === 'Pomone transom lettering')
  const glass = hall.children.find((o) => o.material.defines?.POMONE_MOSAIC)
  const m = matches.find((m) => m.id === 'A47152S')
  const eye = new T.Vector3(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  const inverse = hall.matrixWorld.clone().invert()
  // Chart cm along both arms, across the thin lead and inside each
  // surviving cut. A continuous heavy return would obscure the upper cup.
  for (const [expected, kind, points] of [
    [
      rail,
      'broad',
      [
        [86, 47],
        [100, 60],
        [137, 93],
        [91, 94],
        [103, 82],
        [114, 75],
      ],
    ],
    [
      rail,
      'fine',
      [
        [130, 74],
        [144, 71],
        [158, 67.5],
      ],
    ],
    [
      glass,
      0,
      [
        [120, 64],
        [125, 69],
        [137, 65],
        [140, 78],
      ],
    ],
    [
      glass,
      1,
      [
        [115, 57],
        [138, 41],
        [137, 54],
        [147, 53],
        [149, 58],
        [153, 77],
      ],
    ],
    [glass, 2, [[129, 59]]],
  ]) {
    for (const [x, y] of points) {
      const p = new T.Vector3(x / 100 - 2.67, 8.55 - y / 100, 7.048).applyMatrix4(hall.matrixWorld)
      const ray = new T.Raycaster(eye, p.sub(eye).normalize())
      const hit = ray.intersectObjects(hall.children, false)[0]
      assert.ok(hit && hit.object === expected, 'unexpected first surface at ' + [x, y])
      const z = hit.point.applyMatrix4(inverse).z
      if (expected === rail) {
        assert.ok(Math.abs(z - (kind === 'broad' ? 7.108 : 7.063)) < 1e-4)
      } else {
        assert.equal(glass.geometry.attributes.cutKind.getX(hit.face.a), kind)
        assert.ok(z > (kind ? 7.037 : 7.031))
      }
    }
  }
})

test('Gate transfer is confined to the two stair faces and two rear returns', () => {
  const hall = build()
  const stone = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const chart = stone.geometry.attributes.gardenChart
  const touched = [],
    returns = []
  for (let i = 0; i < chart.count; i++) {
    if (chart.getZ(i) >= 0) continue
    const sign = chart.getW(i)
    const m = new T.Matrix4()
    stone.getMatrixAt(i, m)
    if (!sign) {
      const side = Math.sign(m.elements[12])
      for (const x of [-0.5, 0.5])
        for (const y of [-0.5, 0.5]) {
          const p = new T.Vector3(x, y, 0.5).applyMatrix4(m)
          assert.ok(Math.abs(p.x - side * 3.542 - x * 1.764) < 1e-5)
          assert.ok(Math.abs(p.y - (y < 0 ? 1.42 : 4.171)) < 1e-6)
          assert.ok(Math.abs(p.z - 7) < 1e-6)
        }
      assert.ok(Math.abs(chart.getX(i) - 0.57) < 1e-5)
      assert.equal(chart.getY(i), 1)
      returns.push(side)
      continue
    }
    assert.equal(Math.abs(sign), 1)
    for (const y of [-0.5, 0.5]) {
      for (const z of [-0.5, 0.5]) {
        const p = new T.Vector3(0.5 * sign, y, z).applyMatrix4(m)
        assert.ok(Math.abs(p.x + sign * 3.115) < 1e-5)
        assert.ok(Math.abs(p.z - (8.225 + z * 2.45)) < 1e-5)
        assert.ok(Math.abs(p.y - (3.9 + y * 4.48)) < 1e-5)
      }
    }
    assert.ok(Math.abs(chart.getX(i) - 0.61) < 1e-5)
    assert.equal(chart.getY(i), 1)
    touched.push(sign)
  }
  assert.deepEqual(returns.sort(), [-1, 1])
  assert.deepEqual(touched.sort(), [-1, 1])
})

test('Painted gate returns have a single continuous face through the joint under the transom', () => {
  const hall = build()
  const wall = hall.children.find((m) => m.geometry.hasAttribute('cladding'))
  const ray = new T.Raycaster()
  ray.layers.enableAll()
  ray.far = 0.05
  for (const sign of [-1, 1])
    for (const x of [2.78, 2.93, 3.09]) {
      for (const y of [4.17, 4.172, 4.19, 4.219, 4.221]) {
        ray.set(
          new T.Vector3(sign * x, y, 7.04).applyMatrix4(hall.matrixWorld),
          new T.Vector3(0, 0, -1).transformDirection(hall.matrixWorld),
        )
        const hits = ray.intersectObject(wall)
        assert.equal(hits.length, 1, `return at ${sign * x}, ${y}`)
        assert.ok(Math.abs(hits[0].distance - 0.04) < 1e-6)
        assert.equal(wall.geometry.attributes.gardenChart.getZ(hits[0].instanceId) < 0, y < 4.171)
      }
    }
})
