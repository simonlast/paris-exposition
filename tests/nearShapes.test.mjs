import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { keepPlants, nursery, raiseNear, raisePlants } from '../src/plants/bedding.ts'
import { leavesOf } from '../src/plants/nearLeaves.ts'
import { nearShape } from '../src/plants/nearShapes.ts'

// What the published page has of a plant: lists that know their length and hold no number.
function emptied(g) {
  const bare = new T.BufferGeometry()
  for (const [name, { array, itemSize, normalized, count }] of Object.entries(g.attributes))
    bare.setAttribute(
      name,
      Object.assign(new T.BufferAttribute(new array.constructor(0), itemSize, normalized), { count }),
    )
  return bare
}

test('A shrub whose numbers stayed behind grows again when a visitor comes near', () => {
  const fine = nursery.filter(({ level }) => level.fine)
  const at = fine.findIndex(({ kind }) => kind === 'cypress')
  const { kind, form } = fine[at]
  const [plain] = raisePlants(at, fine.length, true)
  const asked = []
  let made
  globalThis.Worker = class {
    constructor() {
      made = this
    }
    postMessage(order) {
      asked.push(order)
    }
  }
  let pictures = 0
  globalThis.dispatchEvent = () => pictures++
  const drawn = emptied(plain)
  assert.equal(leavesOf(drawn, true).first.length, 0, 'without numbers it has no leaf to show')
  assert.equal(nearShape(kind, form, drawn), undefined)
  assert.equal(nearShape(kind, form, drawn), undefined)
  assert.equal(asked.length, 1, 'it is asked for once')

  const g = raiseNear(kind, form)
  made.onmessage({
    data: {
      kind,
      form,
      lists: Object.entries(g.attributes).map(([name, a]) => [name, a.array, a.itemSize, a.normalized]),
      index: g.index.array,
    },
  })
  assert.equal(pictures, 1)
  const near = nearShape(kind, form, drawn)
  // A sprig is two triangles in the plain shape, one of which gives way to its needles.
  const sprigs = leavesOf(near, true).first.length
  assert.ok(sprigs > 5000, `${sprigs} sprigs`)
  assert.ok(near.index.count > 5 * plain.index.count, 'with needles')
  // One that has its numbers is taken as it is.
  assert.equal(nearShape(kind, form, plain), plain)
})

// A worker can't tell how the page draws, so it says what it was asked for. Else the grass gets a flower's shape.
test('Each plant gets its own shape, however the page draws that keeps them', () => {
  const own = (whole) => [0, 1, 2].flatMap((share) => raisePlants(share, 3, false, whole))
  for (const whole of [true, false]) {
    const grown = own(whole)
    for (let share = 0; share < 3; share++)
      keepPlants(raisePlants(share, 3, false, whole), share, 3, false, whole)
    assert.deepEqual(
      own(whole).map((g) => grown.indexOf(g)),
      grown.map((_, i) => i),
    )
  }
  assert.ok(own(true).length < own(false).length)
})
