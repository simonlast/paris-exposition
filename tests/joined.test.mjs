import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { comesLater } from '../src/renderer/later.ts'
import {
  hasVersions,
  inFormat,
  joinParts,
  movesAlone,
  thinsBy,
  trimsOnly,
} from '../src/renderer/joined.ts'

// Stands in for the card and keeps what it is asked to draw.
function card() {
  const drawn = [],
    shifts = []
  const multi = { multiDrawElementsInstancedWEBGL: (...a) => drawn.push(a.map((v) => v.slice?.() ?? v)) }
  const gl = {
    getExtension: () => multi,
    TRIANGLES: 4,
    getUniformLocation: () => 'shift',
    uniform1i: (_, from) => shifts.push(from),
    UNSIGNED_INT: 5125,
    CULL_FACE: 1,
  }
  return {
    drawn,
    shifts,
    getContext: () => gl,
    initTexture() {},
    state: { enable() {}, disable() {} },
    info: { render: { calls: 0, triangles: 0 } },
    properties: { get: () => ({ currentProgram: { program: gl } }) },
  }
}
function eye(z = 10) {
  const camera = new T.PerspectiveCamera(55, 1.5, 0.1, 1000)
  camera.position.z = z
  camera.updateMatrixWorld()
  return camera
}
const finish = () => new T.MeshStandardMaterial()
// Every copy that a group draws for the eye, as the shader would find it.
function copies({ mesh, colour }) {
  const shader = { vertexShader: 'void main() {}', fragmentShader: '', uniforms: {} }
  mesh.material.onBeforeCompile(shader)
  const { data } = shader.uniforms.joinedTable.value.image
  const first = mesh.geometry.attributes.joinedFirst.getX(0)
  const list = []
  colour.counts.forEach((count, piece) => {
    if (!count) return
    const base = data[first + piece]
    const rows = base < 0 ? 5 : 4
    for (let k = 0; k < colour.copies[piece]; k++) {
      const at = (Math.abs(base) + rows * k) * 4
      const row = (i) => Array.from(data.subarray(at + i * 4, at + i * 4 + 4))
      const place = new T.Matrix4().set(...row(0), ...row(1), ...row(2), 0, 0, 0, 1)
      list.push({ place, colour: row(3), own: row(4), count, start: colour.starts[piece] / 4 })
    }
  })
  return list
}
const corners = (group, { start, count }) => {
  const { index, attributes } = group.mesh.geometry
  return Array.from({ length: count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(attributes.position, index.array[start + i]).toArray(),
  )
}

test('parts of one finish become one object that keeps shape, place and colour', () => {
  const scene = new T.Scene(),
    material = finish()
  const box = new T.BoxGeometry(1, 2, 3),
    ball = new T.SphereGeometry(1, 6, 5)
  const a = new T.InstancedMesh(box, material, 2)
  a.setMatrixAt(0, new T.Matrix4().makeRotationY(0.4).setPosition(1, 0, 0))
  a.setMatrixAt(1, new T.Matrix4().makeTranslation(-1, 0, 0))
  a.setColorAt(0, new T.Color(1, 0, 0))
  a.setColorAt(1, new T.Color(0, 0.5, 0))
  const b = new T.InstancedMesh(ball, material, 1)
  b.setMatrixAt(0, new T.Matrix4().makeScale(2, 1, 1))
  b.setColorAt(0, new T.Color(0, 0, 1))
  scene.add(a, b)
  scene.updateMatrixWorld()
  const flat = box.toNonIndexed().attributes.position
  const round = ball.index.count
  const { groups, prepare } = joinParts(card(), scene)
  assert.equal(groups.length, 1)
  assert.equal(scene.children.length, 1)
  prepare(eye(), undefined, false)
  const found = copies(groups[0])
  assert.equal(found.length, 3)
  const reds = found.filter((c) => c.colour[0] === 1 && !c.colour[2])
  assert.equal(reds.length, 1)
  const want = new T.Matrix4()
  a.getMatrixAt(0, want)
  want.elements.forEach((v, i) => assert.ok(Math.abs(v - reds[0].place.elements[i]) < 1e-6))
  assert.deepEqual(corners(groups[0], reds[0]).flat().map(Math.fround), Array.from(flat.array))
  assert.equal(
    corners(
      groups[0],
      found.find((c) => c.colour[2] === 1),
    ).length,
    round,
  )
})

test('what is hidden, behind or for a mirror leaves the frame, and comes back', () => {
  const scene = new T.Scene(),
    material = finish()
  const [near, aside, mirror] = [0, 500, 0].map((x) => {
    const mesh = new T.Mesh(new T.BoxGeometry(), material)
    mesh.position.x = x
    scene.add(mesh)
    return mesh
  })
  assert.ok(aside)
  mirror.layers.set(4)
  scene.updateMatrixWorld()
  const joined = joinParts(card(), scene)
  const [group] = joined.groups
  const count = (camera = eye(), hidden, casting = false) => {
    joined.prepare(camera, hidden, casting)
    return copies(group).length
  }
  assert.equal(count(), 1)
  assert.equal(
    count(eye(), () => true),
    0,
  )
  near.visible = false
  assert.equal(count(), 0)
  assert.equal(group.mesh.visible, false)
  count(eye(), undefined, true)
  assert.equal(group.mesh.visible, true, 'it may still cast a shadow')
  const back = eye()
  back.layers.set(4)
  assert.equal(count(back), 1)
})

test('each copy takes the version for its own distance', () => {
  const scene = new T.Scene()
  const shapes = [new T.SphereGeometry(1, 16, 12), new T.SphereGeometry(1, 5, 4)]
  const mesh = new T.InstancedMesh(shapes[0], finish(), 2)
  mesh.setMatrixAt(0, new T.Matrix4())
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(0, 0, -300))
  hasVersions(mesh, { shapes, cells: [0, 0.1] })
  scene.add(mesh)
  scene.updateMatrixWorld()
  const joined = joinParts(card(), scene)
  joined.prepare(eye(), undefined, false)
  assert.deepEqual(
    copies(joined.groups[0]).map((c) => c.count),
    shapes.map((g) => g.index.count),
  )
})

test('a set that thins with distance draws the first part of its list', () => {
  const scene = new T.Scene()
  const mesh = new T.Mesh(new T.SphereGeometry(1, 16, 12), finish())
  thinsBy(mesh, () => 0.25)
  mesh.onBeforeRender = () => {}
  scene.add(mesh)
  scene.updateMatrixWorld()
  const joined = joinParts(card(), scene)
  joined.prepare(eye(), undefined, false)
  const all = mesh.geometry.index.count
  assert.equal(copies(joined.groups[0])[0].count, 3 * Math.ceil(all / 12))
})

test('a set filled again and a mesh on a hinge are written into the table again', () => {
  const scene = new T.Scene()
  const beds = new T.InstancedMesh(new T.BoxGeometry(), finish(), 3)
  beds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  beds.boundingSphere = new T.Sphere(new T.Vector3(), 5)
  beds.geometry.setAttribute(
    'dim',
    new T.InstancedBufferAttribute(new Uint8Array(12), 4, true).setUsage(T.DynamicDrawUsage),
  )
  beds.count = 0
  const hinge = new T.Group(),
    leaf = new T.Mesh(new T.BoxGeometry(), finish())
  hinge.add(leaf)
  movesAlone(hinge)
  scene.add(beds, hinge)
  scene.updateMatrixWorld()
  const joined = joinParts(card(), scene)
  const bed = joined.groups.find((g) => g.items[0].mesh === beds)
  const door = joined.groups.find((g) => g.items[0].mesh === leaf)
  joined.prepare(eye(), undefined, false)
  assert.equal(copies(bed).length, 0)
  beds.count = 2
  beds.setMatrixAt(0, new T.Matrix4().makeTranslation(1, 0, 0))
  beds.setMatrixAt(1, new T.Matrix4().makeTranslation(2, 0, 0))
  beds.geometry.attributes.dim.array.set([255, 0, 0, 0, 0, 255, 0, 0])
  beds.instanceMatrix.needsUpdate = true
  hinge.position.x = 3
  hinge.updateMatrixWorld()
  joined.prepare(eye(), undefined, false)
  assert.deepEqual(
    copies(bed).map((c) => [c.place.elements[12], ...c.own]),
    [
      [1, 1, 0, 0, 0],
      [2, 0, 1, 0, 0],
    ],
  )
  assert.equal(copies(door)[0].place.elements[12], 3)
})

test('a large plant that stands alone is drawn whole once it has its place', () => {
  const scene = new T.Scene()
  // Large enough to be cut in runs, were it fixed.
  const fir = new T.InstancedMesh(new T.SphereGeometry(1, 90, 60), finish(), 1)
  fir.instanceMatrix.setUsage(T.DynamicDrawUsage)
  fir.boundingSphere = new T.Sphere(new T.Vector3(3, 0, 0), 1)
  fir.instanceMatrix.array.fill(0)
  scene.add(fir)
  scene.updateMatrixWorld()
  const { groups, prepare } = joinParts(card(), scene)
  fir.setMatrixAt(0, new T.Matrix4().makeTranslation(3, 0, 0))
  fir.instanceMatrix.needsUpdate = true
  prepare(eye(), undefined, false)
  const [plant, ...rest] = copies(groups[0])
  assert.equal(rest.length, 0)
  assert.equal(plant.count, fir.geometry.index.count)
  assert.equal(plant.place.elements[12], 3)
})

test('meshes with hooks of their own, glass and numbers that change stay apart', () => {
  const scene = new T.Scene()
  const mesh = (change) => {
    const m = new T.Mesh(new T.BoxGeometry(), finish())
    change(m)
    scene.add(m)
    return m
  }
  const kept = [
    mesh((m) => (m.onBeforeRender = () => {})),
    mesh((m) => (m.material.transparent = true)),
    mesh((m) => m.geometry.setAttribute('handoff', m.geometry.attributes.normal)),
  ]
  const trimmed = mesh((m) => {
    m.onBeforeRender = () => {}
    trimsOnly(m.onBeforeRender)
  })
  scene.updateMatrixWorld()
  joinParts(card(), scene)
  assert.deepEqual(
    kept.map((m) => m.parent),
    [scene, scene, scene],
  )
  assert.equal(trimmed.parent, null)
})

test('the normal map of a statue turns with its own piece', () => {
  const scene = new T.Scene()
  const statue = new T.Mesh(new T.BoxGeometry(), finish())
  statue.rotation.y = 1.2
  scene.add(statue)
  scene.updateMatrixWorld(true)
  joinParts(card(), scene)
  const [mesh] = scene.children
  const { vertexShader, fragmentShader } = T.ShaderLib.standard
  const shader = { vertexShader, fragmentShader, uniforms: {} }
  mesh.material.onBeforeCompile(shader)
  // Three turns this kind of map in the pixel, where its own normalMatrix is
  // that of the whole joined object.
  assert.match(shader.vertexShader, /joinedTurn=joinedNormal/)
  assert.match(
    shader.fragmentShader,
    /#define normalMatrix joinedTurn\s+#endif\s+#include <normal_fragment_maps>\s+#undef normalMatrix/,
  )
})

test('a shape kept in short whole numbers leaves the view when it is out of it', () => {
  const scene = new T.Scene()
  const g = new T.BoxGeometry(1, 1, 1)
  const short = Int16Array.from(g.attributes.position.array, (v) => Math.round(v * 32767))
  g.setAttribute('position', new T.BufferAttribute(short, 3, true))
  const mesh = new T.Mesh(g, finish())
  scene.add(mesh)
  scene.updateMatrixWorld()
  const joined = joinParts(card(), scene)
  const [{ boxes, colour }] = joined.groups
  assert.ok(Math.abs(boxes[0].max.x - 0.505) < 1e-3 && Math.abs(boxes[0].min.y + 0.505) < 1e-3)
  joined.prepare(eye(), undefined, false)
  assert.equal(colour.triangles, 12)
  const away = eye()
  away.position.x = 100
  away.updateMatrixWorld()
  joined.prepare(away, undefined, false)
  assert.equal(colour.triangles, 0)
})

test('only the pieces that hold something go to the card', () => {
  const scene = new T.Scene(),
    material = finish()
  for (let i = 0; i < 3000; i++) {
    const mesh = new T.Mesh(new T.BoxGeometry(), material)
    // The first and the last few stand before the eye, the rest behind it.
    mesh.position.set(0, 0, i < 3 || i > 2995 ? 0 : 500)
    scene.add(mesh)
  }
  scene.updateMatrixWorld()
  const { drawn, shifts, ...renderer } = card()
  const joined = joinParts(renderer, scene)
  const [{ mesh }] = joined.groups
  const camera = eye()
  joined.prepare(camera, undefined, false)
  const draw = () => {
    mesh.onBeforeRender(renderer, scene, camera)
    mesh.onAfterRender(renderer, scene, camera, mesh.geometry, mesh.material)
  }
  draw()
  assert.deepEqual(shifts, [-1])
  const [[, counts, at, , starts, , copies, , many]] = drawn
  assert.equal(many, 7)
  // The lists of the view say what the choice says, and lead to the same places.
  const shader = { vertexShader: 'void main() {}', fragmentShader: '', uniforms: {} }
  mesh.material.onBeforeCompile(shader)
  const { joinedOrder, joinedTable } = shader.uniforms
  const first = mesh.geometry.attributes.joinedFirst.getX(0)
  const [{ colour }] = joined.groups
  const chosen = [...colour.counts.keys()].filter((i) => colour.counts[i])
  chosen.forEach((i, k) => {
    assert.deepEqual(
      [counts[at + k], starts[at + k], copies[at + k]],
      [colour.counts[i], colour.starts[i], colour.copies[i]],
    )
    assert.equal(joinedOrder.value.image.data[at + k], joinedTable.value.image.data[first + i])
  })
  // Whoever chooses while it draws sends stretches of the full lists.
  joined.done()
  draw()
  assert.deepEqual(shifts, [-1, 0, 2996])
  assert.deepEqual(
    drawn.map((a) => a[8]),
    [7, 3, 4],
  )
})

test('neighbours in one shape go to the card as one piece', () => {
  const scene = new T.Scene()
  // Large enough to be kept in several cuts.
  scene.add(new T.Mesh(new T.SphereGeometry(1, 160, 90), finish()))
  scene.updateMatrixWorld()
  const { drawn, ...renderer } = card()
  const joined = joinParts(renderer, scene)
  const [{ mesh, colour }] = joined.groups
  const camera = eye()
  joined.prepare(camera, undefined, false)
  mesh.onAfterRender(renderer, scene, camera, mesh.geometry, mesh.material)
  assert.ok(colour.counts.filter((n) => n).length > 1)
  assert.equal(drawn[0][8], 1)
  assert.equal(drawn[0][1][drawn[0][2]], 3 * colour.triangles)
})

test('a place that comes later is joined by itself and drawn once it is shown', () => {
  const scene = new T.Scene(),
    material = finish()
  const shape = new T.BoxGeometry()
  const at = (x) => {
    const mesh = new T.Mesh(shape, material)
    mesh.position.x = x
    mesh.updateMatrixWorld()
    return mesh
  }
  scene.add(at(1))
  const { drawn, shifts, ...renderer } = card()
  const joined = joinParts(renderer, scene, false, true)
  const place = new T.Group().add(at(2), at(3))
  const later = joined.add(place)
  const camera = eye()
  joined.prepare(camera, undefined, false)
  const seen = () =>
    joined.groups
      .filter(({ mesh }) => mesh.parent)
      .flatMap((group) => copies(group).map(({ place }) => place.elements[12]))
  assert.deepEqual(seen(), [1])
  assert.equal(place.children.length, 0)
  // The same finish, so there is nothing to compile.
  assert.equal(later.groups[0].mesh.material, joined.groups[0].mesh.material)
  later.show()
  joined.prepare(camera, undefined, false)
  assert.deepEqual(seen(), [1, 2, 3])
  // Nothing was let go of while more could come.
  assert.ok(shape.attributes.position.array.length)
  joined.forget()
  assert.equal(shape.attributes.position.array.length, 0)
})

test('shapes go to the card a part at a time, whole and in order', () => {
  const scene = new T.Scene()
  scene.add(new T.Mesh(new T.SphereGeometry(1, 20, 10), finish()))
  const { drawn, shifts, ...renderer } = card()
  const joined = joinParts(renderer, scene)
  const { index, attributes } = joined.groups[0].mesh.geometry
  // Normals are kept as short numbers.
  const lists = [index, ...['normal', 'position', 'uv'].map((k) => attributes[k])].map((a) => a.array)
  assert.ok(lists[1] instanceof Int16Array)
  const wanted = lists.map((a) => Array.from(a))
  const all = lists.reduce((sum, a) => sum + a.byteLength, 0)
  let bound
  const own = 'the lists of whatever was drawn last'
  let list = own
  Object.assign(renderer.getContext(), {
    ARRAY_BUFFER: 1,
    ELEMENT_ARRAY_BUFFER: 2,
    createBuffer: () => ({}),
    getParameter: () => list,
    bindVertexArray: (a) => (list = a),
    bindBuffer: (target, buffer) => {
      assert.equal(list, null)
      bound = buffer
      buffer.target = target
    },
    bufferData: (_, bytes) => (bound.data = new Uint8Array(bytes)),
    bufferSubData: (_, at, from, start, n) => {
      const each = from.BYTES_PER_ELEMENT
      bound.data.set(new Uint8Array(from.buffer, start * each, n * each), at)
    },
  })
  renderer.initTexture = () => {}
  let left = joined.send(1000)
  assert.equal(left, all - 1000)
  while (left) {
    const next = joined.send(1000)
    assert.equal(next, Math.max(0, left - 1000))
    left = next
  }
  assert.equal(list, own)
  const { geometry } = joined.groups[0].mesh
  const { normal, position, uv } = geometry.attributes
  assert.deepEqual(
    [geometry.index, normal, position, uv].map(({ buffer: { data, target } }, i) =>
      Array.from(new lists[i].constructor(data.buffer)).concat(target),
    ),
    wanted.map((list, i) => [...list, i ? 1 : 2]),
  )
})

test('each run of a long shape has true bounds, also with a spare fourth number', () => {
  // A row of boxes long enough to be cut in several runs.
  const boxes = 1200
  const box = new T.BoxGeometry(1, 1, 1)
  const n = box.attributes.position.count
  const bounds = (size) => {
    const place = new Int16Array(boxes * n * size)
    const index = []
    for (let b = 0; b < boxes; b++) {
      for (let i = 0; i < n; i++) {
        const at = (b * n + i) * size
        place[at] = Math.round(((box.attributes.position.getX(i) + b) / boxes) * 32767)
        place[at + 1] = Math.round((box.attributes.position.getY(i) / boxes) * 32767)
        place[at + 2] = Math.round((box.attributes.position.getZ(i) / boxes) * 32767)
      }
      index.push(...Array.from(box.index.array, (v) => v + b * n))
    }
    const g = new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position', new T.BufferAttribute(place, size, true))
    const mesh = new T.Mesh(g, finish())
    mesh.scale.setScalar(boxes)
    const scene = new T.Scene()
    scene.add(mesh)
    scene.updateMatrixWorld()
    return joinParts(card(), scene).groups[0].boxes
  }
  const [three, four] = [bounds(3), bounds(4)]
  assert.ok(four.length > 2)
  assert.equal(four.length, three.length)
  four.forEach((box, i) => {
    assert.ok(box.min.distanceTo(three[i].min) < 0.01 && box.max.distanceTo(three[i].max) < 0.01)
  })
  assert.ok(four[0].max.x < boxes / 2)
})
test('the normal map of a statue also turns with its own piece in a shared shader', () => {
  const scene = new T.Scene()
  const cast = (more) =>
    new T.MeshStandardMaterial({
      normalMap: new T.Texture(),
      normalMapType: T.ObjectSpaceNormalMap,
      ...more,
    })
  for (const material of [cast(), cast({ map: new T.Texture() })]) {
    const statue = new T.Mesh(new T.BoxGeometry(), material)
    statue.rotation.y = 1.2
    scene.add(statue)
  }
  scene.updateMatrixWorld(true)
  joinParts(card(), scene)
  assert.equal(scene.children.length, 2)
  for (const { material } of scene.children) {
    assert.match(material.customProgramCacheKey(), /^shared/)
    const { vertexShader, fragmentShader } = T.ShaderLib.standard
    const shader = { vertexShader, fragmentShader, uniforms: {} }
    material.onBeforeCompile(shader)
    assert.match(shader.vertexShader, /joinedTurn=joinedNormal/)
    assert.match(shader.fragmentShader, /normalize\( joinedTurn \* normal \)/)
    assert.doesNotMatch(shader.fragmentShader, /normalMatrix \*/)
  }
})

test('a light version is drawn whole in every place until the full shape takes over', async () => {
  // Large enough for several pieces, so that they are left out one by one.
  const full = new T.SphereGeometry(1, 120, 60)
  const light = new T.SphereGeometry(1, 8, 6)
  const corners = full.index.count
  comesLater(light, {
    file: 0,
    at: 0,
    vertices: full.attributes.position.count,
    corners,
    error: 0.05,
    far: 0,
  })
  const scene = new T.Scene(),
    set = new T.InstancedMesh(light, finish(), 3)
  for (let i = 0; i < 3; i++) set.setMatrixAt(i, new T.Matrix4().makeTranslation(3 * i - 3, 0, 0))
  scene.add(set, new T.Mesh(new T.BoxGeometry(), finish()))
  scene.updateMatrixWorld()
  const sent = []
  const renderer = card()
  Object.assign(renderer.getContext(), {
    createBuffer: () => ({}),
    getParameter: () => null,
    bindVertexArray() {},
    bindBuffer() {},
    bufferData() {},
    bufferSubData: (_, at, list) => sent.push([at, list]),
  })
  const joined = joinParts(renderer, scene)
  const group = joined.groups.find(({ items }) => items[0].mesh === set)
  const [wait] = joined.waits
  joined.prepare(eye(), undefined, false)
  const drawn = () => copies(group).map(({ place, count }) => [place.elements[12], count])
  assert.deepEqual(
    drawn(),
    [-3, 0, 3].map((x) => [x, light.index.count]),
  )
  const show = await joined.fill(wait, full, async () => {})
  // The corners go behind the ones that are there, and count from their own vertices.
  const [at, list] = sent.at(-1)
  assert.equal(at, 4 * wait.start)
  assert.deepEqual(
    Array.from(list, (v) => v - wait.base),
    Array.from(full.index.array),
  )
  joined.prepare(eye(), undefined, false)
  assert.equal(drawn().length, 3)
  show()
  joined.prepare(eye(), undefined, false)
  const total = new Map()
  for (const [x, count] of drawn()) total.set(x, (total.get(x) ?? 0) + count)
  assert.deepEqual([...total.values()], [corners, corners, corners])
})
test('numbers of a late shape take the format that lies on the card', () => {
  const g = new T.SphereGeometry(1, 8, 6)
  const format = { type: Int16Array, size: 4, normalized: true, half: false, plain: [0, 0, 0] }
  const list = inFormat(g, 'normal', format, 2, 9)
  for (let i = 0; i < 7; i++)
    for (let k = 0; k < 3; k++)
      assert.ok(Math.abs(list[i * 4 + k] / 32767 - g.attributes.normal.getComponent(i + 2, k)) < 1e-4)
  // What it lacks is as its light version had it.
  const white = { type: Float32Array, size: 3, normalized: false, half: false, plain: [1, 0.5, 1] }
  assert.deepEqual([...inFormat(g, 'color', white, 0, 2)], [1, 0.5, 1, 1, 0.5, 1])
})

test('a coarser version that keeps its colours in bytes is not drawn white', () => {
  const scene = new T.Scene()
  const shapes = [new T.SphereGeometry(1, 16, 12), new T.SphereGeometry(1, 5, 4)]
  const [fine, coarse] = shapes.map((g) => g.attributes.position.count)
  shapes[0].setAttribute('color', new T.Float32BufferAttribute(new Float32Array(fine * 3).fill(0.2), 3))
  const bytes = Array.from({ length: coarse }, () => [51, 51, 51, 255]).flat()
  shapes[1].setAttribute('color', new T.BufferAttribute(new Uint8Array(bytes), 4, true))
  const mesh = new T.InstancedMesh(shapes[0], finish(), 1)
  mesh.setMatrixAt(0, new T.Matrix4())
  hasVersions(mesh, { shapes, cells: [0, 0.1] })
  scene.add(mesh)
  scene.updateMatrixWorld()
  const { color } = joinParts(card(), scene).groups[0].mesh.geometry.attributes
  assert.equal(color.count, fine + coarse)
  for (let i = 0; i < color.count; i++) assert.ok(Math.abs(color.getX(i) - 0.2) < 1e-6)
})
