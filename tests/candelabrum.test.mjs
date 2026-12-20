import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bridgeCandelabra, standard } from '../src/bridgeCandelabrum.ts'
import { matches } from '../src/matches.ts'
import { groundHeight, rad } from '../src/model.ts'
import { closeCity, reflectedCity } from '../src/kit.ts'

function closed(geometry) {
  const { position, normal } = geometry.attributes
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(normal.array.every(Number.isFinite))
  const index = geometry.index.array
  const edges = new Map()
  for (let i = 0; i < index.length; i++) {
    const a = index[i],
      b = index[i % 3 === 2 ? i - 2 : i + 1]
    const id = Math.min(a, b) * position.count + Math.max(a, b)
    edges.set(id, (edges.get(id) ?? 0) + (a < b ? 1 : -1))
  }
  assert.ok(
    [...edges.values()].every((v) => v === 0),
    'A casting has open boundaries or reversed triangles',
  )
}

test('Both standard families have capped sweeps and bounded detail costs', () => {
  for (const large of [true, false]) {
    const ceilings = large ? [3500, 20500, 89000] : [2100, 10500, 41500]
    for (const level of [0, 1, 2]) {
      const lamp = standard(large, level)
      assert.equal(lamp.children.length, large ? 3 : 2)
      let count = 0
      for (const mesh of lamp.children) {
        closed(mesh.geometry)
        count += mesh.geometry.index.count / 3
      }
      assert.ok(count < ceilings[level], String(count))
    }
  }
})

test('Rol 751 · finial and three visible side lanterns of the SW standard', () => {
  const scene = new T.Scene()
  bridgeCandelabra(scene)
  const lamps = scene.children.filter((o) => o.isLOD)
  assert.equal(lamps.length, 4)
  const lamp = lamps.find((o) => o.position.x < 0 && o.position.z > 0)
  const m = matches.find((m) => m.id === '751')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  lamp.update(camera)
  assert.equal(lamp.getCurrentLevel(), 1)
  const [, metal, glass] = lamp.levels[1].object.children
  // Measure from generated vertices, in the 1175 × 1920 crop at 6420,1090.
  const project = (mesh) => {
    const v = mesh.geometry.attributes.position
    return Array.from({ length: v.count }, (_, i) => {
      const p = new T.Vector3().fromBufferAttribute(v, i)
      const y = p.y
      p.applyMatrix4(mesh.matrixWorld).project(camera)
      return [(1 + p.x) * 4235 - 6420, (1 - p.y) * 3083.5 - 1090, y]
    })
  }
  const panes = project(glass)
  const lower = panes.filter(([, , h]) => h > 6.35 && h < 6.93)
  const left = Math.min(...lower.map(([x]) => x))
  const right = Math.max(...lower.map(([x]) => x))
  const top = Math.min(...project(metal).map(([, y]) => y))
  assert.ok(Math.abs(top - 86) < 25)
  assert.ok(Math.abs(left - 271) < 40 && Math.abs(right - 940) < 40)
  const front = lower.filter(([x]) => x > 540 && x < 685)
  const frontTop = Math.min(...front.map(([, y]) => y))
  assert.ok(Math.abs(frontTop - 480) < 30)
  // The southwest has independent geometry. Each reflection must use the
  // coarse mesh of the corresponding casting, including the other three.
  for (const level of lamp.levels) for (const part of level.object.children) closed(part.geometry)
  assert.notEqual(
    lamp.levels[2].object.children[1].geometry,
    lamps[0].levels[2].object.children[1].geometry,
  )
  const mirrors = scene.children.filter((o) => o.layers.isEnabled(reflectedCity))
  assert.equal(mirrors.length, 4)
  for (const mirror of mirrors) {
    const matching = lamps.find((o) => o.position.equals(mirror.position))
    assert.equal(mirror.children[1].geometry, matching.levels[2].object.children[1].geometry)
    assert.ok(!mirror.children[1].layers.isEnabled(closeCity))
  }
})
