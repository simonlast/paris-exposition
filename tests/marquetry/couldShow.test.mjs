// What a wall hands on can be cut down to what could show if nothing stood before it. Nothing that shows may be
// missing for that, in any picture until it is asked again.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { couldShow, covers, neverMissing } from './couldShow.js'

let seed = 7
const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const V = (x, y, z) => new T.Vector3(x, y, z)

/** Triangles of a shape that stands at a place. */
function standing(kind, shape, oneSided, at, turn = 0) {
  const g = shape.index ? shape.toNonIndexed() : shape
  g.applyMatrix4(new T.Matrix4().makeRotationY(turn).setPosition(at))
  const p = g.attributes.position
  return Array.from({ length: p.count / 3 }, (_, i) => ({
    kind,
    oneSided,
    at: [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, 3 * i + k)),
  }))
}
const things = []
for (let i = 0; i < 26; i++) {
  const a = 2 * Math.PI * chance(),
    far = 2 + 38 * chance() ** 2
  const at = V(far * Math.sin(a), 0, far * Math.cos(a))
  // A round column, whose sides come round one by one, a wall of large stones, and a shrub.
  things.push(
    ...standing('column', new T.CylinderGeometry(0.4, 0.5, 5, 24, 3), true, at.clone().setY(2.5)),
  )
  things.push(
    ...standing('wall', new T.BoxGeometry(4, 3, 0.3, 4, 3, 1), true, at.clone().add(V(3, 1.5, 0)), a),
  )
  for (let k = 0; k < 25; k++) {
    const leaf = at.clone().add(V(chance() - 0.5, 1.5 * chance(), 2 + chance()))
    const way = () => V(chance() - 0.5, chance() - 0.5, chance() - 0.5).multiplyScalar(0.12)
    things.push({
      kind: 'leaf',
      oneSided: false,
      at: [leaf, leaf.clone().add(way()), leaf.clone().add(way())],
    })
  }
}

const look = (x, y, z, yaw, pitch = 0, zoom = 1) => ({
  place: V(x, y, z),
  sight: new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')),
  tan: [0.78 / zoom, 0.52 / zoom],
})
// Each with how far one comes in the seven pictures until a piece has its turn again.
const ways = [
  ['walking', (k) => look(0, 1.6, -0.03 * k, 0.3), { go: 0.22, turn: 0.001 }],
  ['walking past', (k) => look(0.1 * k, 1.6, 0, 0.1), { go: 0.71, turn: 0.001 }],
  ['turning', (k) => look(0, 1.6, 0, 0.05 * k), { go: 0.001, turn: 0.351 }],
  ['flying and turning', (k) => look(0.4 * k, 9 + 0.1 * k, 0, 0.02 * k, -0.5), { go: 2.9, turn: 0.15 }],
  [
    'round a column',
    (k) => look(3 * Math.sin(0.04 * k), 1.6, 3 * Math.cos(0.04 * k), 0.04 * k),
    { go: 0.85, turn: 0.29 },
  ],
  ['with a long lens', (k) => look(0.05 * k, 1.6, 0, 1 + 0.004 * k, 0, 6), { go: 0.36, turn: 0.03 }],
]

test('Nothing that shows is missing until it is asked again, however one moves', () => {
  const told = neverMissing(couldShow, things, ways)
  assert.equal(told.missing, 0, told.first)
  // Every picture was looked at, none was let off for going too far.
  assert.equal(told.pictures, 5 * 8 * ways.length)
  // And it is worth asking.
  assert.ok(told.leftOut > 0.5 * told.asked, `${told.leftOut} of ${told.asked}`)
})

test('The check finds a margin that is wrong, each of them by itself', () => {
  const wrong = {
    'no way to go': (at, one, eye, { turn }) => couldShow(at, one, eye, { go: 0, turn }),
    'half the way to go': (at, one, eye, { go, turn }) => couldShow(at, one, eye, { go: go / 2, turn }),
    'no turn': (at, one, eye, { go }) => couldShow(at, one, eye, { go, turn: 0 }),
    'half the turn': (at, one, eye, { go, turn }) => couldShow(at, one, eye, { go, turn: turn / 2 }),
    'backs on both sides': (at, _, eye, margin) => couldShow(at, true, eye, margin),
    'the other side': ([p, q, r], one, eye, margin) => couldShow([p, r, q], one, eye, margin),
  }
  for (const [name, rule] of Object.entries(wrong))
    assert.ok(neverMissing(rule, things, ways, { first: true }).missing > 0, name)
})

test('No margin helps for what falls between the dots: it may show in the very next picture', () => {
  const small = (at, one, eye, margin, size) =>
    couldShow(at, one, eye, margin) && covers(at, one, eye, size)
  const leaves = things.filter(({ kind }) => kind === 'leaf')
  // Asked again in every other picture, so only the next one counts.
  assert.ok(neverMissing(small, leaves, ways, { pictures: 2 }).missing > 0)
})

test('The brute force itself sees what stands before the eye, and not its back or what is beside it', () => {
  const eye = look(0, 0, 0, 0),
    at = (x, z) => [V(x - 1, -1, z), V(x + 1, -1, z), V(x, 1, z)]
  const turned = ([p, q, r]) => [p, r, q]
  const size = [96, 64]
  assert.ok(covers(at(0, -5), true, eye, size))
  assert.ok(!covers(turned(at(0, -5)), true, eye, size))
  assert.ok(covers(turned(at(0, -5)), false, eye, size))
  assert.ok(!covers(at(0, 5), false, eye, size) && !covers(at(9, -5), false, eye, size))
  // One that reaches from behind the eye to far before it.
  assert.ok(covers([V(-1, -1, 3), V(1, -1, 3), V(0, -1, -30)], false, eye, size))
})
