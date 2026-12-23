import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { simplify } from '../src/renderer/tiers.ts'

// A shape as the workshop packs it.
function packed(g) {
  const { position, normal } = g.attributes
  const n = new Int8Array(position.count * 4)
  for (let i = 0; i < position.count; i++)
    for (let k = 0; k < 3; k++) n[i * 4 + k] = Math.round(normal.array[i * 3 + k] * 127)
  const out = new T.BufferGeometry()
  out.setAttribute('position', position)
  out.setAttribute('normal', new T.BufferAttribute(n, 4, true))
  out.setAttribute('color', new T.BufferAttribute(new Uint8Array(position.count * 4).fill(255), 4, true))
  out.setIndex(g.index)
  return out
}
// The area a shape shows from one side, with the backs of its faces hidden.
function shown(g, side) {
  const p = g.attributes.position,
    [a, b, c] = [0, 1, 2].map(() => new T.Vector3())
  let sum = 0
  for (let i = 0; i < g.index.count; i += 3) {
    ;[a, b, c].forEach((v, k) => v.fromBufferAttribute(p, g.index.getX(i + k)))
    sum += Math.max(0, b.sub(a).cross(c.sub(a)).dot(side) / 2)
  }
  return sum
}
const one = new T.Vector3(1, 1, 1)
const rod = (turn) => packed(new T.CylinderGeometry(0.008, 0.008, 0.9, 12, 24).rotateZ(turn))

test('a rod far thinner than the grid keeps its width at every distance', () => {
  for (const turn of [0, 0.4, 0.8, 1.2])
    for (const cell of [0.04, 0.1, 0.22, 0.5]) {
      const whole = rod(turn),
        far = simplify(whole, cell, one) ?? whole
      for (const side of [new T.Vector3(0, 0, 1), new T.Vector3(0, 0, -1)]) {
        const share = shown(far, side) / shown(whole, side)
        assert(share > 0.6 && share < 1.4, `turned ${turn}, cell ${cell}: ${share.toFixed(2)}`)
      }
    }
})

test('a broad rounded form still becomes much simpler', () => {
  const whole = packed(new T.SphereGeometry(0.5, 64, 48)),
    far = simplify(whole, 0.1, one)
  assert(far.index.count < whole.index.count / 5)
  assert(shown(far, new T.Vector3(0, 0, 1)) > 0.8 * shown(whole, new T.Vector3(0, 0, 1)))
})

test('a shape with loose normals and colours keeps them when it is made simpler', () => {
  const g = new T.PlaneGeometry(4, 4, 80, 80).rotateX(-Math.PI / 2)
  const { count } = g.attributes.position
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(3 * count).fill(0.4), 3))
  assert.ok(g.attributes.normal.array instanceof Float32Array)
  const less = simplify(g, 0.22, new T.Vector3(1, 1, 1))
  for (let i = 0; i < less.attributes.normal.count; i++) {
    assert.ok(less.attributes.normal.getY(i) > 0.99)
    assert.ok(Math.abs(less.attributes.color.getX(i) - 0.4) < 0.01)
  }
  // All versions of a shape are laid into one list, in the format of the first.
  for (const name of ['normal', 'color']) {
    const [a, b] = [g, less].map(({ attributes }) => attributes[name])
    assert.deepEqual(
      [b.array.constructor, b.itemSize, b.normalized],
      [a.array.constructor, a.itemSize, a.normalized],
    )
  }
})

test('packed colours stay packed', () => {
  const g = packed(new T.SphereGeometry(0.5, 64, 48)),
    less = simplify(g, 0.1, one)
  for (const name of ['normal', 'color']) {
    const [a, b] = [g, less].map(({ attributes }) => attributes[name])
    assert.deepEqual(
      [b.array.constructor, b.itemSize, b.normalized],
      [a.array.constructor, a.itemSize, a.normalized],
    )
    assert.ok(Math.abs(b.getX(5)) <= 1)
  }
})
