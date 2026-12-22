import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { deck, eastAxis, eastCentral, galleryAt } from '../src/model.ts'
import { delzaFrame } from '../src/drapery.ts'
import { tetard, tetardDoor } from '../src/tetard.ts'

import { tetard as pose } from '../tools/studies.mjs'
import { lens } from '../tools/lens.mjs'
import { future } from '../src/future.ts'

const wall = eastAxis + eastCentral.half
const parts = [],
  cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const mat = () => new T.MeshBasicMaterial()
const m = {
  glass: { tetard: { material: mat() } },
  secondaryGlass: mat(),
  bronze: mat(),
  stone: mat(),
  ceramic: mat(),
}
tetard(
  (g, material, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
    assert.ok(material && w > 0 && h > 0 && d > 0)
    const o = new T.Mesh(g, material)
    o.rotation.set(rx, ry, rz)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.updateMatrixWorld()
    parts.push(o)
  },
  m,
  cube,
  plane,
)
const bounds = (o) => new T.Box3().setFromObject(o, true)
const lights = parts.filter((o) => o.geometry === plane)
test('Tétard has five connected lights, with only the recessed door facing the opposite sign in the mirror pass', () => {
  const { rear, half, h, sill } = tetardDoor
  assert.equal(lights.length, 5)
  const front = lights.filter((o) => o.material === m.glass.tetard.material)
  assert.equal(front.length, 1)
  const [door] = front
  assert.ok(door.position.distanceTo(new T.Vector3(0, (h + sill) / 2, rear)) < 1e-6)
  assert.ok(Math.abs(door.scale.x - 2 * half) < 1e-6)
  const edge = (o, x) => o.localToWorld(new T.Vector3(x, 0, 0))
  const inOrder = [...lights].sort((a, b) => a.position.x - b.position.x)
  for (const [i, o] of inOrder.entries()) {
    if (o !== door) assert.equal(o.material, m.secondaryGlass)
    assert.ok(o.getWorldDirection(new T.Vector3()).z > 0.6)
    if (i) assert.ok(edge(o, -0.5).distanceTo(edge(inOrder[i - 1], 0.5)) < 1e-6)
  }
  // EALP 0 221. Fit width, hanger pitch, hanger rail and reveal depth,
  // then predict the diameter, centre, lower rail and the oblique crossbar.
  const separation = galleryAt(21, 11.25).edges[0] - (delzaFrame.z + 0.205)
  const s = 1716 / 2.944,
    S = 121 / 0.838
  const horizon = (1010 - S * (4.095 - (3.882 + delzaFrame.mount) + 154 / s)) / (1 - S / s)
  const k = (805 - 752) / (horizon - 805)
  const D = separation / (s / S - 1 - 2 * k)
  const scale = (D * s) / (D + separation - 2 * door.position.z)
  const reflected = (y) => horizon + scale * ((154 - horizon) / s + 4.095 - (y + delzaFrame.mount))
  assert.ok(Math.abs(D * k + rear) < 0.04)
  assert.ok(Math.abs(scale * 1.41 - 202) < 5)
  assert.ok(Math.abs(reflected(3.13) - 1118) < 8)
  assert.ok(Math.abs(reflected(2.496) - 1205) < 9)
  assert.ok(Math.abs(horizon + ((960 - horizon) * D) / (D - rear) - 994) < 8)
})
test('TETARD Fres reads in relief with open counters from the registered station', () => {
  const source = future.find((t) => t.id === pose.id)
  assert.equal(source.related, 'A45530')
  assert.equal(source.full, undefined)
  const camera = lens(pose)
  const ray = new T.Raycaster()
  const local = new T.Matrix4().makeRotationY(Math.PI).setPosition(11.25, deck(0, wall), wall).invert()
  function first(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1000 - 1, 1 - (2 * y) / 1491), camera)
    ray.ray.applyMatrix4(local)
    return ray.intersectObjects(parts, false)[0]?.object.geometry
  }
  for (const [x, y] of [
    [595, 454],
    [685, 421],
    [821, 460],
    [921, 410],
    [1015, 441],
    [1151, 450],
    [1340, 448],
    [1425, 430],
  ])
    assert.equal(first(x, y)?.name, 'TETARD Fres')
  for (const [x, y] of [
    [630, 464],
    [921, 464],
    [1170, 459],
  ])
    assert.equal(first(x, y), cube)
})
test('Tétard shelves and mounts remain connected, within the reveal, with a clear aisle', () => {
  const rest = [],
    anchors = []
  const aisle = new T.Box3(new T.Vector3(-0.35, 0.24, -1.51), new T.Vector3(0.35, 2.1, -0.7))
  for (const o of parts) {
    const b = bounds(o)
    assert.ok(
      b.min.x >= -1.476 &&
        b.max.x <= 1.476 &&
        b.min.z >= -1.562 &&
        b.max.z <= 0.06 &&
        b.min.y >= 0.22 &&
        b.max.y <= 4.1,
    )
    assert.ok(!aisle.intersectsBox(b))
    if (b.min.y < 0.231 || b.min.z <= -1.56 || b.max.y >= 4.095) anchors.push(b)
    else rest.push(b)
  }
  while (rest.length) {
    const j = rest.findIndex((b) =>
      anchors.some((a) => a.clone().expandByScalar(0.00001).intersectsBox(b)),
    )
    assert.ok(j >= 0, 'detached assembly')
    anchors.push(rest.splice(j, 1)[0])
  }
  const silver = parts.filter((o) => o.geometry.name === 'Tétard · silver')
  assert.equal(silver.length, 24)
  for (const o of silver) {
    const hit = new T.Raycaster(
      o.position.clone().setY(bounds(o).min.y + 0.0001),
      new T.Vector3(0, -1, 0),
      0,
      0.0002,
    ).intersectObjects(
      parts.filter((p) => p !== o),
      false,
    )[0]
    assert.equal(hit?.object.geometry, cube, 'missing shelf under the foot')
  }
  const shapes = new Set(parts.map((o) => o.geometry))
  shapes.delete(cube)
  shapes.delete(plane)
  let bytes = parts.length * 76
  for (const g of shapes)
    bytes +=
      g.index.array.byteLength + Object.values(g.attributes).reduce((v, a) => v + a.array.byteLength, 0)
  assert.ok(bytes < 45000 && shapes.size <= 6)
})
