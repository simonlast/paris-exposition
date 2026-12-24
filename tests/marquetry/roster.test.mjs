import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { roster, watch } from '../../src/marquetry/roster.ts'

test('a thing that moves is looked for where it is now', () => {
  const all = roster()
  const things = [0, 1].map((x) => {
    const mesh = new T.Mesh()
    return { mesh, chain: [mesh], box: new T.Box3(new T.Vector3(x, 0, 0), new T.Vector3(x + 1, 1, 1)) }
  })
  all.add(things)
  // As its owner does: the box stays the same object.
  things[1].box.translate(new T.Vector3(50, 0, 0))
  all.moved(1)
  assert.deepEqual([...all.boxes().subarray(0, 12)], [0, 0, 0, 1, 1, 1, 51, 0, 0, 52, 1, 1])
})

test('all who watch one property hear of it, and each object keeps its own value', () => {
  const [a, b] = [new T.Object3D(), new T.Object3D()]
  const heard = []
  watch(a, 'visible', (before) => heard.push(['first', before]))
  watch(a, 'visible', (before) => heard.push(['second', before]))
  watch(b, 'visible', () => heard.push(['b']))
  a.visible = true
  a.visible = false
  assert.deepEqual(heard, [
    ['first', true],
    ['second', true],
  ])
  assert.equal(a.visible, false)
  assert.equal(b.visible, true)
})

test('an object that had the property before it could be watched tells of it too', () => {
  const old = { visible: true }
  const heard = []
  watch(old, 'visible', (before) => heard.push(before))
  old.visible = false
  assert.deepEqual(heard, [true])
  assert.equal(old.visible, false)
})
