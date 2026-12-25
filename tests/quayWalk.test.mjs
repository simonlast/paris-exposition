import test from 'node:test'
import assert from 'node:assert/strict'
import { eyeLevel, standHeight, walkable, walkingEye, walkStep } from '../src/world/model.ts'
import { landing, look, move } from '../src/app/flight.ts'
import { route } from '../src/app/route.ts'

// Each stair from the street to the low quay by the river, corner by corner.
const stairs = {
  'south-west': [
    [-17, 77],
    [-25, 77.5],
    [-29, 78.6],
    [-44, 80],
    // Round the shrubs at the foot, which plan V draws.
    [-47.6, 79.6],
    [-48, 76],
    [-50, 72.5],
  ],
  'south-east': [
    [17, 71],
    [35, 71],
    [45, 71.4],
    [52, 69],
  ],
  'north-west': [
    [-17, -75],
    [-30, -75.2],
    [-33, -73],
    [-43, -71.3],
    [-50, -69],
  ],
  'north-east': [
    [17, -80],
    [31, -80.3],
    [44, -80.3],
    [48.5, -80],
    [48.5, -72],
  ],
}
const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

for (const [name, way] of Object.entries(stairs))
  for (const [direction, path] of [
    ['down', way],
    ['up', way.toReversed()],
  ])
    for (const stride of [0.03, 0.055, 0.2])
      test(`The ${name} stairs lead ${direction} in strides of ${stride} m`, () => {
        const v = { x: path[0][0], z: path[0][1], y: walkingEye, yaw: 0, pitch: 0 }
        const eyes = []
        for (const to of path.slice(1))
          for (let i = 0; i < 4000 && away([v.x, v.z], to) > stride; i++) {
            const d = away([v.x, v.z], to)
            const before = { ...v }
            walkStep(v, ((to[0] - v.x) / d) * stride, ((to[1] - v.z) / d) * stride)
            assert.ok(away([v.x, v.z], [before.x, before.z]) > stride * 0.2, `caught at ${v.x}, ${v.z}`)
            eyes.push(eyeLevel(v) - walkingEye)
          }
        const change = eyes.at(-1) - eyes[0]
        assert.ok(Math.abs(Math.abs(change) - 6) < 0.25, 'six metres, not ' + change)
        for (let i = 1; i < eyes.length; i++)
          assert.ok(Math.abs(eyes[i] - eyes[i - 1]) < stride * 0.9 + 0.01, 'the eye jumps')
      })

test('A click finds the way down to the quay', () => {
  for (const [name, way] of Object.entries(stairs)) {
    const [from, to] = [way[0], way.at(-1)].map(([x, z]) => ({ x, z }))
    assert.ok(route(from, to), name)
  }
})
test('A click from the air lands on the quay itself', () => {
  // Down onto the quay between the south-western stairs and the posts of plot 55.
  const v = { x: -48, z: 50, y: 60, yaw: 180, pitch: -75 }
  const hit = look(v, 0, 0, 55, 1.6)
  const to = landing(v, hit)
  assert.ok(standHeight(hit.x, hit.z) < -5.5, JSON.stringify(hit))
  assert.deepEqual([to.x, to.z], [hit.x, hit.z])
  assert.ok(Math.abs(eyeLevel(to) - walkingEye + 6) < 0.2)
})
test('No stride leads over the edge of the street', () => {
  // The street wall above the south-western quay, away from the stairs.
  const v = { x: -100, z: 95, y: walkingEye }
  for (let i = 0; i < 1500; i++) walkStep(v, 0, -0.05)
  assert.ok(standHeight(v.x, v.z) > -0.5, `fell to ${standHeight(v.x, v.z)} at ${v.x}, ${v.z}`)
})
test('Low flight over the edge of a quay stays level', () => {
  for (const y of [5, 8, 20]) {
    const v = { x: -100, z: 90, y }
    let last = eyeLevel(v)
    for (let i = 0; i < 300; i++) {
      v.z -= 0.1
      const eye = eyeLevel(v)
      assert.ok(Math.abs(eye - last) < 0.12, `${y}: ${eye - last} at ${v.z}`)
      assert.ok(eye > standHeight(v.x, v.z) + 1.5)
      last = eye
    }
  }
})
test('Old links to a camera low over the river keep their height', () => {
  const v = { x: -100, z: 69, y: -4.25, yaw: 0, pitch: 0 }
  assert.ok(walkable(v.x, v.z))
  assert.equal(eyeLevel(v), -4.25)
  move(v, 0.05, 0)
  assert.equal(v.y, walkingEye)
})
