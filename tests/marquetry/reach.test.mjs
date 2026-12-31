import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { reachOf } from '../../src/marquetry/reach.ts'

// The same numbers each time.
let seed = 7
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const between = (a, b) => a + (b - a) * random()

/** A row as the table of copies has it. */
function row(at, size) {
  const m = new T.Matrix4().compose(
    at,
    new T.Quaternion(random() - 0.5, random() - 0.5, random() - 0.5, random()).normalize(),
    new T.Vector3(size, size, size),
  )
  const { elements: e } = m
  return {
    m,
    data: [0, 1, 2].flatMap((k) => [e[k], e[k + 4], e[k + 8], e[k + 12]]).concat(size, 0, 0, 0),
  }
}
function sidesOf(eye) {
  eye.updateMatrixWorld()
  const all = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
  return all.planes.slice(0, 4).flatMap(({ normal: n, constant }) => [n.x, n.y, n.z, constant])
}

test('No group is left out that has a corner in the picture, and most that have none are', () => {
  const reach = reachOf()
  const groups = Array.from({ length: 300 }, (_, group) => {
    const home = new T.Vector3(between(-200, 200), between(0, 20), between(-200, 200))
    const ball = [between(-1, 1), between(-1, 1), between(-1, 1), between(0.1, 2)]
    const middle = new T.Vector3(...ball)
    return Array.from({ length: 5 }, () => {
      const size = between(0.2, 3)
      const { m, data } = row(home.clone().add(new T.Vector3(between(-4, 4), 0, between(-4, 4))), size)
      reach.stands(group, { ball, further: 0 }, data, 0)
      return new T.Sphere(middle.clone().applyMatrix4(m), ball[3] * size)
    })
  })
  let shown = 0,
    left = 0
  for (let k = 0; k < 40; k++) {
    const eye = new T.PerspectiveCamera(55, 1.6, 0.1, 1000)
    eye.position.set(between(-100, 100), between(1, 60), between(-100, 100))
    eye.rotation.set(between(-0.6, 0.2), between(-3, 3), 0, 'YXZ')
    const sides = sidesOf(eye)
    const inView = reach.inView(sides)
    const planes = [0, 1, 2, 3].map(
      (i) => new T.Plane(new T.Vector3(...sides.slice(4 * i, 4 * i + 3)), sides[4 * i + 3]),
    )
    groups.forEach((balls, group) => {
      const any = balls.some((ball) =>
        planes.every((p) => p.distanceToPoint(ball.center) >= -ball.radius),
      )
      if (any) assert.ok(inView(group), `group ${group} is in picture ${k}`)
      shown += +any
      left += +!inView(group)
    })
  }
  assert.ok(left > 0.8 * (40 * 300 - shown), `${left} left out, ${shown} in view`)
})

test('What travels is in view where it goes, and what the shader carries as far as that', () => {
  const reach = reachOf()
  const eye = new T.PerspectiveCamera(40, 1, 0.1, 1000)
  const inView = reach.inView(sidesOf(eye))
  const boat = { ball: [0, 0, 0, 1], further: 0 }
  reach.travels({ at: 10, many: 2, ...boat })
  assert.equal(inView(3), false, 'a group without copies')
  const place = (x, z, size = 1) => row(new T.Vector3(x, 0, z), size).data
  reach.moved(3, 11, place(0, 50), 0)
  assert.equal(inView(3), false, 'behind the eye')
  reach.moved(3, 11, place(0, -50, 0), 0)
  assert.equal(inView(3), false, 'one without a size')
  reach.moved(3, 11, place(0, -50), 0)
  assert.equal(inView(3), true)
  assert.throws(() => reach.moved(3, 12, place(0, 0), 0))
  reach.stands(4, { ...boat, further: 0 }, place(30, -50), 0)
  assert.equal(inView(4), false)
  reach.stands(4, { ...boat, further: 15 }, place(30, -50), 0)
  assert.equal(inView(4), true)
})
