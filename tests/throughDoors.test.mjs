import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { shutAway, standsIn } from '../src/renderer/rooms.ts'

// A room ten metres wide and deep, turned a little, with one door in its front.
const turned = new T.Matrix4().makeRotationY(0.3).setPosition(40, 0, -20)
const at = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(turned)
const door = [
  [-1, 0],
  [1, 0],
  [1, 3],
  [-1, 3],
]
const room = {
  box: new T.Box3(new T.Vector3(-5, 0, -5), new T.Vector3(5, 4, 5)).applyMatrix4(turned),
  doors: [
    {
      corners: door.map(([x, y]) => at(x, y, 5)),
      out: new T.Vector3(0, 0, 1).transformDirection(turned),
    },
  ],
}
const mesh = new T.Mesh()
standsIn(mesh, room)
const around = (p, wide = 0.2) => new T.Box3().setFromCenterAndSize(p, new T.Vector3(wide, wide, wide))

test('Whatever a line through a door reaches stays in the picture', () => {
  let n = 0
  const random = (from, to) => from + ((n = (n * 16807 + 11) % 2147483647) / 2147483647) * (to - from)
  for (let i = 0; i < 2000; i++) {
    const inside = at(random(-5, 5), random(0, 4), random(-5, 4.9)),
      gate = at(random(-1, 1), random(0, 3), 5)
    // On from the thing through the door, a little way or far.
    const eye = inside.clone().lerp(gate, 1 + random(0.01, 40))
    assert.ok(!shutAway(mesh, eye, around(inside)), `${eye.toArray()} to ${inside.toArray()}`)
  }
})

test('From behind, from beside and from high up the room is left out', () => {
  const middle = around(at(0, 2, 0), 6)
  assert.ok(shutAway(mesh, at(0, 45, -300), middle))
  assert.ok(shutAway(mesh, at(60, 2, 4), middle))
  // In front of the door, but far too high to look in to the back wall.
  assert.ok(shutAway(mesh, at(0, 60, 25), around(at(0, 2, -4))))
  assert.ok(!shutAway(mesh, at(0, 1.6, 30), middle))
})

test('Inside a room all of it is there, and other things never count', () => {
  assert.ok(!shutAway(mesh, at(0, 1.6, 0), around(at(4, 1, -4))))
  assert.ok(!shutAway(new T.Mesh(), at(0, 45, -300), around(at(0, 2, 0))))
})
