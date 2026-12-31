import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readPieces } from '../src/marquetry/file.ts'
import { chosen } from '../src/marquetry/measure.ts'
import { cutShape, jobOf } from '../src/marquetry/shape.ts'
import { sheetOf } from '../src/marquetry/sheet.ts'
import { putRight, storeOf } from '../src/marquetry/store.ts'
import { raiseNear } from '../src/plants/bedding.ts'
import { card } from './marquetry/card.mjs'

// What may be off by this many dots (`error` in joined.ts).
const allowed = 0.75

test('a small rose is more than a triangle or two for as long as one can see its shape', async () => {
  const rose = raiseNear('lowRose', 0)
  rose.userData.massed = { by: 'data', at: 2, mixes: { data: 1, tone: 3, normal: 3 } }
  const { head, body } = await cutShape(jobOf(rose, 0, rose.index.count, 1, sheetOf(rose).layout))
  const { x, y, z } = new T.Box3()
    .setFromBufferAttribute(rose.attributes.position)
    .getSize(new T.Vector3())
  const wide = Math.max(x, y, z)
  const store = storeOf(card(), 31)
  const add = (wide) => store.add(head.slice(), (from, to) => body.subarray(from, to), undefined, wide)
  const triangles = (shape, dots) =>
    chosen(shape, (allowed * wide) / dots).reduce((sum, i) => sum + shape.count[i] / 3, 0)
  const told = await add()
  assert.ok(triangles(told, 12) < 20, 'as it was cut it falls to a few triangles too early')
  const rightly = await add(wide)
  assert.ok(triangles(rightly, 12) > 128)
  // It is still cheap where it is a few dots wide, and close by nothing has changed.
  assert.ok(triangles(rightly, 7) < 20)
  for (const dots of [60, 120, 400]) assert.equal(triangles(rightly, dots), triangles(told, dots))
  // What was read stays as it was, as a head can be taken in again.
  assert.deepEqual((await add()).steps, readPieces(head).steps)
})

test('of small plants only what comes down to a few triangles is put right', async () => {
  const feather = raiseNear('feather', 0)
  feather.userData.massed = { by: 'data', at: 2, mixes: { data: 1, tone: 3, normal: 3 } }
  const { head } = await cutShape(jobOf(feather, 0, feather.index.count, 1, sheetOf(feather).layout))
  const shape = readPieces(head)
  const wide = 0.5
  const steps = putRight(shape, wide)
  const errors = (list) => list.filter((_, i) => i % 5 === 4)
  const triangles = (v) => chosen(shape, v).reduce((sum, i) => sum + shape.count[i] / 3, 0)
  const [told, now] = [errors(shape.steps), errors(steps)]
  let [kept, more] = [0, 0]
  told.forEach((v, i) => {
    const few = 48 * v > wide && triangles(v) < 100
    assert.equal(now[i], few ? Math.fround(1.5 * v) : v)
    if (few) more++
    else if (48 * v > wide) kept++
  })
  assert.ok(more > 0 && kept > 0)
})
