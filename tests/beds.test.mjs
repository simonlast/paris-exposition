import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { grow, plantBedding } from '../src/plants/bedding.ts'

const kinds = ['salvia', 'yew', 'ivy']
const plants = Array.from({ length: 240 }, (_, i) => ({
  x: 13 * (i % 20) - 130,
  y: 0,
  z: 17 * Math.floor(i / 20) - 100,
  size: 1,
  height: 1,
  turn: i,
  tilt: new T.Vector3(0, 1, 0),
  colour: 0xffffff,
  shade: 1,
}))

test('On a page without WebGPU each plant of a bed is drawn once, with as many leaves as its distance asks', () => {
  for (const kind of kinds) grow(kind, plants)
  const scene = new T.Scene()
  const show = plantBedding(scene, { value: 0 })
  const all = new T.Frustum()
  for (const plane of all.planes) plane.constant = 1e4
  const matrix = new T.Matrix4(),
    at = new T.Vector3()
  for (const eye of [
    [-130, 1.6, -98],
    [0, 1.6, 0],
    [0, 80, 0],
  ].map((p) => new T.Vector3(...p))) {
    show(eye, 1, all)
    for (const kind of kinds) {
      const found = scene.children
        .filter((m) => m.visible && m.name.startsWith(`Bedding · ${kind}`) && !/others/.test(m.name))
        .flatMap((m) =>
          Array.from({ length: m.count }, (_, i) => {
            m.getMatrixAt(i, matrix)
            return [at.setFromMatrixPosition(matrix).distanceTo(eye), m.geometry.index.count / 3]
          }),
        )
        .sort((a, b) => a[0] - b[0])
      assert.equal(found.length, plants.length, kind)
      const near = found.filter(([away]) => away < 2).map(([, n]) => n),
        far = found.filter(([away]) => away > 60).map(([, n]) => n)
      for (const n of near) assert.ok(n > 8 * Math.max(...far), `${kind}: ${n} near by`)
    }
  }
})
