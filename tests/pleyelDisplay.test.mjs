import * as T from 'three'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pleyelDisplay } from '../src/pleyelDisplay.ts'
import { galleryAt } from '../src/model.ts'

const { piers } = galleryAt(1, -1)
const sx = (piers[2] - piers[1]) / 2 / 5.75
const cube = new T.BoxGeometry(),
  pieces = []
const put = (g, _, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial())
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.rotation.set(rx, ry, rz)
  mesh.updateMatrix()
  mesh.matrixAutoUpdate = false
  mesh.matrix.premultiply(new T.Matrix4().makeScale(sx, 1, 1))
  mesh.updateMatrixWorld()
  mesh.box = new T.Box3().setFromObject(mesh, true)
  pieces.push(mesh)
}
pleyelDisplay(put, {}, cube)
const timber = pieces.find((p) => p.geometry.name === 'Pleyel rosewood')
const text = pieces.find((p) => p.geometry.name === 'Pleyel card')
const hit = (x, y, z, zSign, objects = pieces) =>
  new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, 0, zSign)).intersectObjects(objects)[0]

test('Pleyel fits the S3 lining and leaves the doorway clear, with a continuous veneer chart', () => {
  const unique = new Set(pieces.map((p) => p.geometry))
  let bytes = pieces.length * 76
  for (const g of unique) {
    bytes += g.index.array.byteLength
    for (const a of Object.values(g.attributes)) bytes += a.array.byteLength
  }
  assert.ok(bytes < 100000)
  for (const { box } of pieces) {
    assert.ok(box.min.x > -1.835 * sx && box.max.x < 0.821 * sx)
    assert.ok(box.min.z > -1.56 && box.max.z < -0.02)
    assert.ok(box.min.y > 0.22999 && box.max.y < 2.42)
  }
  const {
    index,
    attributes: { position, uv },
  } = timber.geometry
  assert.equal(uv.count, position.count)
  const at = (i) => new T.Vector2().fromBufferAttribute(uv, index.getX(i))
  for (let i = 0; i < index.count; i += 3) {
    const area = at(i + 1)
      .sub(at(i))
      .cross(at(i + 2).sub(at(i)))
    assert.ok(Math.abs(area) > 1e-9, 'collapsed veneer')
  }
})

test('three metal shoes on the stage, taper and pedal socket reach the case', () => {
  const stage = pieces.find((p) => p.box.min.y < 0.231)
  const floor = stage.box.max.y
  const shoes = pieces.filter(
    (p) =>
      Math.abs(p.box.min.y - floor) < 1e-5 && p.box.max.y > floor + 0.025 && p.box.max.y < floor + 0.06,
  )
  assert.equal(shoes.length, 3)
  const socket = pieces.find((p) => p.box.min.y > 0.47 && p.box.max.y > 0.51 && p.box.max.y < 0.52)
  for (const part of [...shoes, socket]) {
    const { x, z } = part.box.getCenter(new T.Vector3())
    for (const y of [part.box.max.y - 0.001, 0.71, 0.97]) {
      const side = hit(x, y, z + 0.2, -1, [timber])
      assert.ok(side && Math.abs(side.point.z - z) < 0.12, 'interrupted upright')
    }
    const head = new T.Raycaster(new T.Vector3(x, 0.98, z), new T.Vector3(0, 1, 0)).intersectObject(
      timber,
    )[0]
    assert.ok(head && head.distance < 0.02, 'no seat under case')
  }
  assert.ok(!hit(-0.975, 0.7, 0, -1, [timber]))
})

test('card faces the street and its ink stays on the oblique front leaf', () => {
  const { position } = text.geometry.attributes
  const card = hit(
    -0.055,
    0.53,
    0,
    -1,
    pieces.filter((p) => p !== text),
  ).object
  assert.ok(Math.abs(card.box.min.y - 0.418) < 1e-5)
  for (let i = 0; i < position.count; i++) {
    const a = new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(text.matrixWorld)
    const { distance, object } = hit(a.x, a.y, 0, -1, [card])
    assert.equal(object, card)
    assert.ok(distance + a.z > 0.0002 && distance + a.z < 0.0015)
  }
  const { index } = text.geometry
  const at = (i) => new T.Vector3().fromBufferAttribute(position, index.getX(i))
  for (let i = 0; i < index.count; i += 3)
    assert.ok(
      at(i + 1)
        .sub(at(i))
        .cross(at(i + 2).sub(at(i))).z > 0,
      'reversed card stroke',
    )
})

test('Maciet 309-20-39 · the study still frames the nine S3 landmarks', async () => {
  const { lens } = await import('../tools/lens.mjs')
  const { pleyel } = await import('../tools/studies.mjs')
  const { pleyelFrame: frame } = await import('../src/pleyelDisplay.ts')
  const eye = lens(pleyel)
  const points = [
    [193, 1103],
    [190, 1561],
    [177, 2625],
    [1370, 1000],
    [1367, 1524],
    [1344, 2734],
    [1841, 959],
    [1831, 1503],
    [1801, 2778],
  ]
  const errors = []
  for (const x of [-1.802, 0.834, 1.802]) {
    for (const y of [3.41, 2.44, 0.4145]) {
      const p = new T.Vector3(frame.x + 0.01, frame.y + y, frame.z - frame.scale * x).project(eye)
      const [u, v] = points.shift()
      errors.push(1000 * (p.x + 1) - u, 1525 * (1 - p.y) - v)
    }
  }
  // In-sample landmark fit only. Keep the oblique lens out of the scored grid.
  const rms = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length)
  assert.ok(rms < 17 && Math.max(...errors.map(Math.abs)) < 30, 'window fit ' + rms)
})
