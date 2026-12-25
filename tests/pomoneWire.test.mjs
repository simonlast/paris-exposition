import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { wireChairs } from '../src/places/pomone/pomoneWire.ts'
import { hitsPomoneGarden } from '../src/places/pomone/pomoneSeats.ts'
import { flush } from '../src/kit/kit.ts'
import { matches } from '../src/archive/matches.ts'
import { groundHeight, rad } from '../src/world/model.ts'

const scene = new T.Scene()
wireChairs()
flush(scene, new T.MeshStandardMaterial())
const frame = scene.children.find((o) => o.geometry.name === 'Pomone · wire frame')
const seat = scene.children.find((o) => o.geometry.name === 'Pomone · round seat')
function placement(o, i) {
  const m = new T.Matrix4()
  o.getMatrixAt(i, m)
  return m
}

test('three separate garden armchairs touch the path and block the walk', () => {
  assert.equal(frame.count, 3)
  assert.equal(seat.count, 3)
  const geometry = frame.geometry.clone()
  const frameTree = new MeshBVH(geometry)
  geometry.boundsTree = frameTree
  for (let i = 0; i < 3; i++) {
    const a = placement(frame, i)
    assert.ok(a.equals(placement(seat, i)))
    const p = new T.Vector3().setFromMatrixPosition(a)
    assert.ok(hitsPomoneGarden(p.x, p.z))
    const feet = new Set()
    for (let j = 0; j < geometry.attributes.position.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(geometry.attributes.position, j)
      const atFloor = v.y < 1e-5
      if (atFloor) feet.add(Math.sign(v.x) + ',' + Math.sign(v.z))
      v.applyMatrix4(a)
      if (atFloor) assert.ok(Math.abs(v.y - groundHeight(v.x, v.z)) < 1e-5)
      assert.ok(v.y >= groundHeight(v.x, v.z) - 1e-5)
      assert.ok(hitsPomoneGarden(v.x, v.z))
    }
    assert.equal(feet.size, 4)
    for (let k = 0; k < i; k++) {
      const relative = a.clone().invert().multiply(placement(frame, k))
      assert.ok(frameTree.closestPointToGeometry(geometry, relative).distance > 0.012)
    }
  }
  assert.ok(!hitsPomoneGarden(19.2, 107))
})

test('every bend shares a physical join with the assembly, including both arm returns', () => {
  // Split the indexed steelwork at disjoint vertices. Joins between separate
  // wires must actually intersect, not just overlap in profile.
  const { index, attributes } = frame.geometry
  const groups = []
  for (let i = 0; i < index.count; i += 3) {
    const face = Array.from(index.array.slice(i, i + 3))
    const hits = groups.filter((g) => face.some((k) => g.has(k)))
    const g = hits.shift() ?? new Set()
    if (!groups.includes(g)) groups.push(g)
    for (const old of hits) {
      for (const v of old) g.add(v)
      groups.splice(groups.indexOf(old), 1)
    }
    for (const k of face) g.add(k)
  }
  const parts = groups.map((g) =>
    new T.BufferGeometry()
      .setAttribute('position', attributes.position)
      .setIndex(Array.from(index.array).filter((i) => g.has(i))),
  )
  assert.equal(parts.length, 17)
  const connected = [seat.geometry.clone()]
  for (const part of connected) {
    const bvh = new MeshBVH(part)
    for (const other of parts)
      if (!connected.includes(other) && bvh.intersectsGeometry(other, new T.Matrix4()))
        connected.push(other)
  }
  assert.equal(connected.length, parts.length + 1)
})

test('October plate A47152S round seats and double upper bows', () => {
  const m = matches.find((m) => m.id === 'A47152S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.setViewOffset(2560, 1900, 0, -m.shift * 1900, 2560, 1900)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.updateMatrixWorld()
  // Native pixels. Left bow merges into the neighbouring slatted chair.
  const control = [
    [2105, 1783],
    [2234, 1788],
    [2418, 1801],
  ]
  for (let i = 0; i < 3; i++) {
    const a = placement(frame, i)
    const project = (v) => {
      const p = v.applyMatrix4(a).project(camera)
      return [(p.x + 1) * 1280, (1 - p.y) * 950]
    }
    const [x, y] = project(new T.Vector3(0, 0.436, 0))
    const [u, v] = control[i]
    assert.ok(Math.hypot(x - u, y - v) < 5)
    const pos = frame.geometry.attributes.position
    const points = Array.from({ length: pos.count }, (_, k) =>
      new T.Vector3().fromBufferAttribute(pos, k),
    )
    const high = points.filter((p) => p.y > 0.76).map(project)
    const picks = [
      [],
      [
        [2173, 1669],
        [2193, 1677],
      ],
      [
        [2376, 1676],
        [2438, 1686],
        [2396, 1697],
      ],
    ][i]
    for (const [u, v] of picks) {
      const gap = Math.min(...high.map(([x, y]) => Math.hypot(x - u, y - v)))
      assert.ok(gap < 10, `chair ${i} misses upper bow by ${gap} px`)
    }
  }
})
