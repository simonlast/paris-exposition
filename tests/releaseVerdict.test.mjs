import assert from 'node:assert/strict'
import test from 'node:test'
import { film, memory, pace, setting, visits } from '../tools/proof/verdict.js'

const visit = (more) => ({
  kind: 'first',
  door: 6.6,
  shown: 7,
  walked: 4,
  dark: false,
  faults: [],
  ...more,
})
const reload = (more) => visit({ kind: 'reload', door: 4, shown: 4.4, ...more })

test('a page on slow cores spoils the numbers, whatever the version', () => {
  const right = { page: 100, here: 95, pictures: 60, hidden: false }
  assert.deepEqual(setting(right), [])
  // A locked screen on 29 December made the door open 1.6 to 3 times too late.
  assert.equal(setting({ ...right, page: 220 }).length, 1)
  assert.equal(setting({ ...right, pictures: 1 }).length, 1)
  assert.equal(setting({ ...right, hidden: true }).length, 1)
})
test('one faulty visit of many is a no', () => {
  const live = [visit(), reload()]
  assert.deepEqual(visits([visit(), reload(), reload()], live), [])
  const text = 'Destroyed texture used in a submit'
  assert.match(
    visits([visit(), reload(), reload({ faults: [text] })], live).join(),
    /visit 3.*Destroyed/,
  )
  assert.match(visits([visit({ dark: true })], live).join(), /black/)
  assert.match(visits([visit({ walked: 0 })], live).join(), /walk/)
  assert.match(visits([visit({ walked: NaN })], live).join(), /walk/)
})
test('a later door is a no, and one slow visit is not', () => {
  const live = [visit(), visit(), visit()]
  assert.deepEqual(visits([visit(), visit({ door: 9 }), visit()], live), [])
  assert.match(visits([visit({ door: 9 }), visit({ door: 9 }), visit()], live).join(), /door.*9\.0 s/)
})
test('what changes shape or light more than live is a no', () => {
  const live = { walk: { flash: 20, rows: [{ off: 5 }, { off: 2 }] } }
  assert.deepEqual(film(live, live), [])
  assert.match(film({ walk: { flash: 40, rows: [{ off: 5 }] } }, live).join(), /more on the way/)
  // A short flash adds little to the sum.
  assert.match(film({ walk: { flash: 21, rows: [{ off: 30 }] } }, live).join(), /at once/)
  assert.match(film({}, live).join(), /nothing was filmed/)
})
test('slower counts when every visit says so', () => {
  const live = {
    flight: [
      { ms: 20, late: 0 },
      { ms: 21, late: 1 },
    ],
  }
  const two = (a, b, late = 0) => ({
    flight: [
      { ms: a, late },
      { ms: b, late },
    ],
  })
  assert.deepEqual(pace(two(20.5, 21), live), [])
  assert.deepEqual(pace(two(20, 24), live), [])
  assert.match(pace(two(23, 24), live).join(), /flight: 43 .*live 49/)
  assert.match(pace(two(20, 21, 9), live).join(), /over 50 ms/)
})
test('the highest peak counts', () => {
  assert.deepEqual(memory([13, 13.4], [13.2, 13.1]), [])
  assert.match(memory([13, 15], [13.2, 13.1]).join(), /15\.0 GB/)
  assert.equal(memory([], [13]).length, 1)
})
