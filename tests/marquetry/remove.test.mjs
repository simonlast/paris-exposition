import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { joinParts, movesAlone } from '../../src/marquetry/joined.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'
import { storeOf } from '../../src/marquetry/store.ts'
import { card } from './card.mjs'

const stone = new T.MeshStandardMaterial()
const camera = new T.PerspectiveCamera()
function scene() {
  const all = new T.Scene()
  all.add(new T.Mesh(new T.BoxGeometry(), stone))
  all.updateMatrixWorld()
  return all
}

test('what is added and taken out again leaves nothing behind', () => {
  const all = scene()
  const joined = joinParts(card(), all, { fine: true, more: true })
  const drawn = () => all.children.filter(({ name }) => name.startsWith('joined')).length
  const before = [joined.groups.length, drawn()]
  let widest = 0
  for (let k = 0; k < 400; k++) {
    const thing = new T.Group()
    const mesh = new T.Mesh(new T.SphereGeometry(1, 8, 6), stone)
    const child = new T.Mesh(new T.BoxGeometry(), stone)
    mesh.add(child)
    thing.add(mesh)
    movesAlone(thing)
    all.add(thing)
    thing.updateMatrixWorld()
    const place = joined.add(thing)
    while (place.send(1e6));
    place.show()
    joined.prepare(camera, undefined, true)
    assert.equal(mesh.parent, null)
    joined.remove(thing)
    // It is as it was, and three.js could draw it by itself.
    assert.equal(mesh.parent, thing)
    assert.equal(child.parent, mesh)
    assert.equal(thing.children.length, 1)
    all.remove(thing)
    joined.prepare(camera, undefined, true)
    joined.done()
    widest = Math.max(widest, joined.table())
  }
  assert.deepEqual([joined.groups.length, drawn()], before)
  assert.ok(widest < 200, String(widest))
})
test('a scene that is given back can be joined again', () => {
  const all = scene()
  const [mesh] = all.children
  for (let k = 0; k < 3; k++) {
    const joined = joinParts(card(), all, { fine: true, more: true })
    assert.equal(mesh.parent, null)
    joined.end()
    assert.deepEqual(all.children, [mesh])
  }
})
test('a shape that is taken out gives back its room in the store', async () => {
  const ball = new T.SphereGeometry(1, 120, 90)
  const { layout } = sheetOf(ball)
  const { head, body } = await cutShape(jobOf(ball, 0, ball.index.count, 1, layout))
  const store = storeOf(card(), 31, 2 ** 22)
  for (let k = 0; k < 40; k++) {
    const shape = await store.add(head.slice(), (from, to) => body.subarray(from, to))
    for (let n = 0; n < 10; n++) {
      for (let s = 0; s < shape.here.length; s++) store.ask(shape, s, 1)
      store.load(1e9)
    }
    assert.ok(store.used > 0)
    store.remove(shape)
    store.ask(shape, 0, 1)
    assert.equal(store.used, 0)
    assert.equal(store.waits(), false)
  }
})
