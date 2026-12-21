import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { lens } from '../tools/lens.mjs'
import { deck, galleryAt } from '../src/model.ts'
import { shopShift } from '../src/awning.ts'
import { insetShop, quayWindow, quayInset, quayShift } from '../src/quayWindow.ts'

const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const m = {
  stone: new T.MeshBasicMaterial(),
  relief: new T.MeshBasicMaterial(),
  bronze: new T.MeshBasicMaterial(),
  secondaryGlass: new T.MeshBasicMaterial({ transparent: true }),
}
function windowAt(index, avenue = false) {
  const parts = []
  const { piers } = galleryAt(1, -14)
  const pair = index >> 1
  const w = (piers[pair + 1] - piers[pair]) / 2,
    z = piers[pair] + w * (0.5 + (index % 2))
  const frame = new T.Matrix4()
    .makeRotationY(avenue ? Math.PI / 2 : -Math.PI / 2)
    .setPosition(avenue ? -8.5 : -14, deck(0, z), z + (avenue ? shopShift(index) : quayShift(index)))
    .scale(new T.Vector3(w / 5.75, 1, 1))
  const put = (shape, material, _, x, y, d, a, b, c) => {
    const obj = new T.Mesh(shape, material)
    obj.position.set(x, y, d)
    obj.scale.set(a, b, c)
    obj.updateMatrixWorld()
    parts.push(obj)
  }
  if (index === 3 && !avenue) quayInset(put, m, cube, plane, m.secondaryGlass)
  else if (index === 3) insetShop(put, m, cube, plane, m.secondaryGlass)
  else quayWindow(put, m, cube, plane, index, m.secondaryGlass, avenue ? 'avenue' : 'river')
  const ray = new T.Raycaster()
  const surface = (x, y) => {
    ray.set(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1))
    return ray.intersectObjects(parts, false)[0]
  }
  return { parts, surface, frame }
}

test('Pleyel · fanned relief, open counter and inset arcs face the Seine', () => {
  const { parts, surface, frame } = windowAt(2)
  const sign = parts.find((b) => b.geometry.name === 'PLEYEL')
  assert.ok(sign.geometry.index.count <= 3000 * 3)
  const mark = (u, v) => surface(3.604 * (u / 1000 - 0.5), 3.41 - (0.97 * v) / 302).point.z
  // Independent picks on the Maciet chart, including the counter and
  // open right sides of the Es, measured in a 1000 × 302 rectification.
  for (const [u, v] of [
    [94, 181],
    [244, 149],
    [380, 91],
    [575, 133],
    [689, 91],
    [811, 199],
  ])
    assert.ok(mark(u, v) > 0.05, [u, v])
  for (const [u, v] of [
    [135, 152],
    [447, 81],
    [713, 168],
  ])
    assert.ok(mark(u, v) < 0.03, [u, v])
  assert.ok(mark(495, 274) > 0.025 && mark(495, 261) < 0.024)
  assert.equal(surface(-1, 1.96).object.material, m.stone)
  assert.equal(surface(1, 1.96).object.material, m.secondaryGlass)
  const cam = lens('A73764X'),
    bounds = new T.Box2()
  const p = sign.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const q = new T.Vector3().fromBufferAttribute(p, i)
    if (q.z < 8) continue
    q.applyMatrix4(sign.matrixWorld).applyMatrix4(frame).project(cam)
    bounds.expandByPoint(new T.Vector2(1280 * (1 + q.x), 949.5 * (1 - q.y)))
  }
  assert.ok(
    bounds.min.distanceTo(new T.Vector2(922, 880)) < 4 &&
      bounds.max.distanceTo(new T.Vector2(984, 898)) < 5,
    JSON.stringify(bounds),
  )
})

test('S3 and S6 · sill of transom in both river views and four S6 lights', () => {
  for (const i of [2, 5]) {
    const { surface, frame } = windowAt(i)
    if (i === 5) {
      for (const y of [2.86, 3.3]) {
        for (const x of [-1.36, -0.45, 0.45, 1.36])
          assert.equal(surface(x, y).object.material, m.secondaryGlass)
        for (const x of [-0.906, 0, 0.906]) assert.equal(surface(x, y).object.material, m.bronze)
      }
    }
    const band = surface(0.1, i === 2 ? 2.44 : 2.69).object
    assert.equal(band.material, m.bronze)
    for (const [id, w, h, points] of [
      [
        '751',
        8470,
        6167,
        i === 2
          ? [
              [4660, 2584],
              [4795, 2573],
            ]
          : [
              [5840, 2474],
              [5960, 2465],
            ],
      ],
      [
        'A73764X',
        2560,
        1899,
        i === 2
          ? [
              [924, 899],
              [978, 899],
            ]
          : [
              [1272, 901],
              [1320, 901],
            ],
      ],
    ]) {
      const camera = lens(id)
      const [a, b] = [-0.5, 0.5].map((x) => {
        const q = new T.Vector3(x, 0, 0.5)
          .applyMatrix4(band.matrixWorld)
          .applyMatrix4(frame)
          .project(camera)
        return new T.Vector2((w * (1 + q.x)) / 2, (h * (1 - q.y)) / 2)
      })
      for (const [x, y] of points) {
        const t = (x - a.x) / (b.x - a.x)
        assert.ok(t > 0 && t < 1)
        const dy = a.y + t * (b.y - a.y) - y
        assert.ok(Math.abs(dy) < (id === '751' ? 9 : 2), [id, i, x, y, dy])
      }
    }
  }
})

test('Maciet 309-20-39 · stepped grille, four feet and circular pull at avenue right', () => {
  const { parts, surface, frame } = windowAt(2, true)
  assert.equal(surface(-1, 1.96).object.material, m.secondaryGlass)
  assert.equal(surface(0.915, 1.96).object.material, m.stone)
  // Six upper uprights inside the stiles, only the inner four reach the foot.
  for (const x of [1.068, 1.184, 1.3, 1.416, 1.532, 1.648]) {
    assert.equal(surface(x, 2.19).object.material, m.bronze)
    assert.equal(surface(x, 0.5).object.material, x > 1.1 && x < 1.6 ? m.bronze : m.secondaryGlass)
  }
  const ring = parts.find((p) => p.geometry.name === 'Pleyel circle')
  const bounds = new T.Box3().setFromObject(ring).applyMatrix4(frame).getSize(new T.Vector3())
  assert.ok(Math.abs(bounds.z - bounds.y) < 0.001 && Math.abs(bounds.z - 0.583) < 0.003)
  const pins = parts.filter((p) => p.geometry === cube && p.position.z > 0.04)
  assert.equal(pins.length, 4)
  for (const pin of pins) {
    const box = new T.Box3().setFromObject(pin)
    assert.ok(
      parts.some(
        (p) =>
          p !== pin &&
          p.material === m.bronze &&
          p.geometry === cube &&
          box.intersectsBox(new T.Box3().setFromObject(p)),
      ),
    )
    // Verify the bearing actually reaches the curved hoop, not just its bounds.
    const ray = new T.Raycaster(
      new T.Vector3(pin.position.x, pin.position.y, box.min.z),
      new T.Vector3(0, 0, 1),
      0,
      box.max.z - box.min.z,
    )
    assert.ok(ray.intersectObject(ring).length)
  }
})

test('EALP 1-67 · S4 divided glazing, rounded doorway and cut position in Léon', () => {
  const { surface, frame } = windowAt(3, true)
  for (const x of [-0.6, 0.38])
    for (const y of [1.36, 1.83]) assert.equal(surface(x, y).object.material, m.secondaryGlass)
  for (const [x, y] of [
    [-0.113, 1.37],
    [0.22, 1.56],
    [0.956, 2.139],
    [1.68, 2.139],
  ])
    assert.equal(surface(x, y).object.material, y > 2 ? m.relief : m.stone)
  assert.equal(surface(1.32, 2.04).object.material, m.secondaryGlass)
  const camera = lens('A47154')
  for (const [x, y, u, v] of [
    [-1.015, 2.148, 695, 1288],
    [0.789, 2.148, 741, 1288],
    [-1.015, 0.951, 695, 1387],
    [0.789, 0.951, 741, 1387],
  ]) {
    const q = new T.Vector3(x, y, 0.025).applyMatrix4(frame).project(camera)
    const dx = 1280 * (1 + q.x) - u,
      dy = 950 * (1 - q.y) - v
    assert.ok(Math.abs(dx) < 9 && Math.abs(dy) < 4, [u, v, dx, dy])
  }
})

test('S4 quay · framed plaque and four lights registered on the May elevation', () => {
  const { surface, frame } = windowAt(3)
  const panel = surface(0, 2.97).object
  assert.equal(panel.material, m.stone)
  const pane = surface(0.45, 1.75).point.z
  for (const [x, y] of [
    [1.6, 1.75],
    [-1.6, 1.75],
    [0.45, 2.17],
  ]) {
    assert.ok(surface(x, y).point.z - pane > 0.003, 'glass must sit behind the stone rebate')
  }
  for (const x of [-1.67, -0.54, 0.54, 1.67]) assert.equal(surface(x, 2.97).object.material, m.stone)
  for (const x of [-1.25, -0.45, 0.45, 1.25]) {
    for (const y of [1.28, 1.75]) assert.equal(surface(x, y).object.material, m.secondaryGlass)
    assert.equal(surface(x, 1.54).object.material, m.stone)
  }
  for (const x of [-1.65, -0.94, 0, 0.94, 1.65]) assert.equal(surface(x, 1.76).object.material, m.stone)
  const camera = lens('A73764X')
  const pick = (p, u, v) => {
    p.applyMatrix4(frame).project(camera)
    assert.ok(Math.hypot(1280 * (1 + p.x) - u, 949.5 * (1 - p.y) - v) < 2.5, [u, v])
  }
  for (const side of [-1, 1]) {
    pick(
      new T.Vector3(side * 0.5, side * 0.5, 0.5).applyMatrix4(panel.matrixWorld),
      side < 0 ? 1042 : 1063,
      side < 0 ? 901 : 879,
    )
    const opening = surface(side * 1.25, 1.75).object
    pick(
      new T.Vector3(side * 0.5, 0.5, 0).applyMatrix4(opening.matrixWorld),
      side < 0 ? 1020 : 1085,
      909,
    )
  }
  pick(surface(-0.24, 1.54).point, 1048, 923)
})

test('S5 and S6 · divided transom and shared return on the west quay', () => {
  const { surface, frame } = windowAt(4)
  for (const y of [2.55, 2.96]) {
    for (let i = -3; i <= 3; i++) assert.equal(surface(i * 0.45, y).object.material, m.bronze)
    for (let i = -4; i < 4; i++)
      assert.equal(surface((i + 0.5) * 0.45, y).object.material, m.secondaryGlass)
  }
  for (const x of [-0.9, 0.9]) assert.equal(surface(x, 1.9).object, surface(x, 2.95).object)
  for (const x of [-1.35, 0, 1.35]) {
    assert.equal(surface(x, 1.9).object.material, m.secondaryGlass)
    assert.equal(surface(x + 0.12, 2.77).object.material, m.bronze)
  }

  const next = windowAt(5)
  const point = (f, p, id = 'A73764X') => {
    const q = p.applyMatrix4(f).project(lens(id))
    return id === '751'
      ? new T.Vector2(4235 * (1 + q.x), 3083.5 * (1 - q.y))
      : new T.Vector2(1280 * (1 + q.x), 949.5 * (1 - q.y))
  }
  // On either side of the dark head, the light band and the eight
  // windows retain their own front planes and projected top edges.
  for (const x of [-1.7, 0.18, 1.7]) {
    const band = surface(x, 3.43)
    const head = surface(x, 3.41)
    const opening = surface(x, 3.04)
    assert.equal(band.object.material, m.stone)
    assert.equal(head.object.material, m.stone)
    assert.ok(Math.abs(head.point.z - 0.025) < 1e-6)
    assert.equal(opening.object.material, m.secondaryGlass)
    assert.ok(Math.abs(band.point.z - 0.05) < 1e-6)
    assert.ok(Math.abs(point(frame, band.point).y - 882.5) < 1.65)
    assert.ok(Math.abs(point(frame, opening.point).y - 891) < 1.65)
  }
  // A73764X · both dark uprights, the transom foot and the near
  // subdivision in the adjacent window. Keep the common camera.
  for (const [x, u] of [
    [-0.9, 1175],
    [0.9, 1214],
  ]) {
    const q = point(frame, surface(x, 2.43).point)
    assert.ok(Math.abs(q.x - u) < 3 && Math.abs(q.y - 905) < 2, q.toArray())
  }
  assert.ok(Math.abs(point(next.frame, next.surface(-0.252, 1.93).point).x - 1284) < 3)
  // Rol x5618–5709 y2420. Compare separation, since the two
  // jambs share an offset of roughly 35 px from the April camera.
  const a = point(frame, surface(1.784, 3.2).point, '751')
  const b = point(next.frame, next.surface(-1.784, 3).point, '751')
  assert.ok(Math.abs(b.x - a.x - 91) < 12, [a.x, b.x])
})
