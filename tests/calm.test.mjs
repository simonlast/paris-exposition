import assert from 'node:assert/strict'
import test from 'node:test'
import { calmPace } from '../src/app/calm.ts'

/** Stands for so many turns of the screen. Gives the turns between the pictures, with an uneven clock. */
function stand(pace, cost, turns = 600) {
  const gaps = []
  let last = 0
  for (let k = 1; k <= turns; k++) {
    const time = (k * 1000) / 60 + (k % 3) - 1
    if (!pace.due(time - last)) continue
    pace.drew(true)
    // In parts, as the card gets it.
    for (let i = 0; i < 3; i++) pace.took(cost(k) / 3)
    gaps.push(Math.round(((time - last) * 60) / 1000))
    last = time
  }
  return gaps
}

test('whoever stands sees 20 even steps a second where the card has time', () => {
  assert.deepEqual([...new Set(stand(calmPace(), () => 29))], [3])
})
test('a slower card keeps a fifth of its time, and the steps stay even', () => {
  const pace = calmPace()
  for (const [ms, turns] of [
    [48, 4],
    [70, 6],
    // No slower than ever before, whatever it takes.
    [200, 6],
    [20, 3],
  ]) {
    stand(pace, () => ms)
    assert.deepEqual([...new Set(stand(pace, () => ms).slice(1))], [turns], `${ms} ms`)
  }
})
test('what lies close to a limit does not change the pace again and again', () => {
  const pace = calmPace()
  const gaps = stand(pace, (k) => 40 + 3 * Math.sin(k), 3000).slice(20)
  assert.equal(new Set(gaps).size, 1)
})
test('pictures in motion tell nothing about those at rest', () => {
  const pace = calmPace()
  for (let k = 0; k < 100; k++) (pace.took(100), pace.drew(false))
  assert.ok(pace.due(50))
})
