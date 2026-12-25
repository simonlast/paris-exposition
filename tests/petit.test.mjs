import { test } from 'node:test'
import { ok } from 'node:assert/strict'
import { petitDrum, petitSlate, petitZinc, petitRoof } from '../src/places/petit/petitDome.ts'
import { drum, petitBack, petitCorner, petitRound, petitSide } from '../src/places/petit/sides.ts'
import * as T from 'three'
import { matches } from '../src/archive/matches.ts'
import { groundHeight, places, rad } from '../src/world/model.ts'

test('Petit Palais drum, zinc and slate have finite outward faces within the roof silhouette budget', () => {
  const solids = [petitDrum(), petitSlate(), petitZinc()]
  let tris = 0
  for (const shape of solids) {
    const { position, normal } = shape.attributes
    const p = (i) => new T.Vector3().fromBufferAttribute(position, i)
    const idx = shape.index.array
    for (let i = 0; i < position.count; i++)
      ok(Math.abs(new T.Vector3().fromBufferAttribute(normal, i).length() - 1) < 1e-6)
    for (let i = 0; i < idx.length; i += 3)
      ok(new T.Triangle(p(idx[i]), p(idx[i + 1]), p(idx[i + 2])).getArea() > 1e-6)
    tris += idx.length / 3
  }
  ok(tris < 8100)
  function hit(angle, y, part) {
    const axis = new T.Vector3(Math.sin(angle), 0, Math.cos(angle))
    const eye = axis.clone().multiplyScalar(20).setY(y)
    const ray = new T.Raycaster(eye, axis.negate())
    return ray.intersectObject(new T.Mesh(solids[part]))[0]?.point.lengthSq() - y * y
  }
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI * k) / 4
    ok(hit(a, 22.3, 0) > 10 ** 2)
    ok(hit(a, 26, 1) > 8.8 ** 2)
    ok(hit(a + Math.PI / 8, 35.4, 2) > 2.7 ** 2)
    ok(Number.isNaN(hit(a, 35.4, 2)))
    ok(hit(a, 35.4, 1) < 1.6 ** 2)
  }
  solids[2].computeBoundingBox()
  ok(Math.abs(solids[2].boundingBox.max.y - 43.56) < 1e-5)
})

test('Rol 751 measures the left roof silhouette in the surveyed bridge frame', () => {
  const m = matches.find((m) => m.id === '751')
  const c = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  c.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  c.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  c.projectionMatrix.elements[9] = 2 * m.shift
  c.updateMatrixWorld()
  const pp = places.find((p) => p.kind === 'petit')
  const axis = new T.Vector3(petitRoof.x, 0, petitRoof.z)
  ok(Math.abs(axis.x - pp.x) + 10.86 * petitRoof.width <= pp.w / 2)
  ok(Math.abs(axis.z - pp.z) + 10.86 * petitRoof.width <= pp.d / 2)
  function toPlate(v) {
    const t = v
      .multiply(new T.Vector3(petitRoof.width, petitRoof.height, petitRoof.width))
      .add(axis)
      .project(c)
    return [((1 + t.x) * 8470) / 2, ((1 - t.y) * 6167) / 2]
  }
  const central = toPlate(new T.Vector3(0, 40, 0))[0]
  const radii = [
    [2000, 4],
    [2012, 11],
    [2028, 17],
    [2046, 9],
    [2070, 13],
    [2092, 48],
    [2106, 57],
    [2126, 54],
    [2146, 51],
    [2166, 48],
    [2184, 59],
    [2197, 71],
    [2208, 70],
    [2227, 95],
    [2252, 154],
    [2265, 169],
    [2302, 183],
    [2318, 196],
    [2346, 211],
    [2366, 218],
  ]
  const left = radii.map(() => Infinity)
  for (const shape of [petitDrum(), petitSlate(), petitZinc()]) {
    const points = shape.attributes.position
    const screen = Array.from({ length: points.count }, (_, i) =>
      toPlate(new T.Vector3().fromBufferAttribute(points, i)),
    )
    const indices = shape.index.array
    for (let i = 0; i < indices.length; i++) {
      const [x1, y1] = screen[indices[i]]
      const [x2, y2] = screen[indices[i % 3 === 2 ? i - 2 : i + 1]]
      for (const [j, [y]] of radii.entries()) {
        if (y >= Math.min(y1, y2) && y < Math.max(y1, y2))
          left[j] = Math.min(left[j], x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
      }
    }
  }
  const meanError = (x) =>
    radii.reduce((sum, [, r], i) => sum + Math.abs(left[i] - (x - r)), 0) / left.length
  ok(meanError(central) < 13)
  console.log(
    '751 Petit Palais silhouette MAE',
    meanError(central).toFixed(1),
    meanError(2888).toFixed(1),
  )
  ok(meanError(2888) < 13)
})

test('The sides and round corners of the Petit Palais meet and stay inside their budget', () => {
  const shapes = { side: petitSide(), drum: petitCorner(), back: petitBack() }
  let tris = 0
  for (const form of Object.values(shapes))
    for (const part of form.parts.values()) {
      tris += part.count / 3
      ok(part.p.subarray(0, part.count * 3).every(Number.isFinite))
      ok(part.n.subarray(0, part.count * 3).every(Number.isFinite))
    }
  ok(tris < 500000)
  // Both walls run on until they touch the drum.
  const far = (form, x) => {
    const { p, count } = form.parts.get('stone')
    let most = 0
    for (let i = 0; i < count; i++) most = Math.max(most, x * p[3 * i])
    return most
  }
  for (const { name, x, z, turn } of petitRound) {
    if (name === 'Petit Palais drum') continue
    const end = far(name === 'Petit Palais side' ? shapes.side : shapes.back, z < -300 ? -1 : 1)
    const s = z < -300 ? -1 : 1
    const [ex, ez] = [x + s * end * Math.cos(turn * rad), z - s * end * Math.sin(turn * rad)]
    const q = ez > -268 ? 1 : -1
    ok(Math.hypot(ex - drum.x, ez - (-268 + q * drum.z)) < drum.r + 0.7, `${name} ${ex} ${ez}`)
  }
})
