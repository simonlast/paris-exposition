import assert from 'node:assert/strict'
import test from 'node:test'
import { plainOn } from '../../src/marquetry/plain.ts'

// Programs that share some names. `clock` means something of its own in the last one.
const names = [
  ['view', 'model', 'clock', 'tint'],
  ['view', 'model', 'light', 'tint'],
  ['view', 'model', 'light', 'clock'],
  ['model', 'clock', 'tint'],
]
function programs() {
  return names.map((all) => ({
    all,
    data: [{ i: new Int32Array(4 * all.length) }],
    locations: new Map(
      all.map((name, i) => [
        name,
        { places: [{ stage: 0, offset: 16 * i, stride: 16, count: 1, rows: 3, columns: 1 }] },
      ]),
    ),
  }))
}
const put = (to, at, n) => new Float32Array(to.buffer).set([n, n + 1, n + 2], at)

test('A draw that is made from what was kept has the numbers it would have anew', () => {
  const kinds = programs()
  const list = plainOn()(['view'], ['model'])
  const draws = Array.from({ length: 60 }, (_, n) => ({
    n,
    program: kinds[n % 11 === 10 ? 3 : n % 3],
    tint: n % 5,
    model: n,
  }))
  let view = 1,
    light = 7,
    kept = 0,
    all = 0
  for (let f = 0; f < 900; f++) {
    if (f % 200 < 90) view = f
    if (f === 300) light = 9
    // A jump, after which most draws have not been seen for a while.
    const seen = f % 100 < 20 ? draws.slice(0, 20) : f % 100 < 40 ? draws.slice(30) : draws
    for (const d of seen) {
      const own = { view, light, tint: d.tint, model: d.model + view, clock: d.n % 11 === 10 ? 3 : f }
      // One takes another colour. Whoever makes the draws sees that.
      const touched = f === 500 && d.n === 33
      if (f >= 500 && d.n === 33) own.tint = 40
      const { program } = d
      const right = new Int32Array(program.data[0].i.length)
      program.all.forEach((name, i) => put(right, 4 * i, own[name]))
      all++
      const k = touched ? undefined : list.known(d.n)
      if (k) {
        kept++
        const data = list.fill(k, [[own.model, own.model + 1, own.model + 2]])
        // Light changes once, by itself. Nobody sees it before one of them is drawn anew.
        if (f === 300) continue
        assert.deepEqual([...data[0]], [...right], `frame ${f}, draw ${d.n}`)
      } else {
        program.data[0].i.set(right)
        list.note(d.n, { program })
      }
    }
    list.next()
  }
  assert.ok(kept > 0.2 * all, `${kept} of ${all}`)
})
