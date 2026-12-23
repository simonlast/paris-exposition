import assert from 'node:assert/strict'
import test from 'node:test'
import { faults, figures } from '../tools/statueCheck.mjs'

const now = () => 'now'
const yes = () => true
const parts = Object.fromEntries(
  ['face-neck', 'chest', 'waist-hips', 'knees', 'ankles-feet', 'hands', 'whole'].map((k) => [k, 'yes']),
)

test('a statue can only stand with a sheet of its present shape and a passed verdict', () => {
  const said = (row, sheet = yes) => faults(['a'], row ? { a: row } : {}, now, sheet).join()
  assert.match(said(null), /no all-round sheet/)
  assert.match(
    said({ shape: 'now', verdict: 'pass' }, () => false),
    /no all-round sheet/,
  )
  assert.match(said({ shape: 'old', verdict: 'pass' }), /older than the shape/)
  assert.match(said({ shape: 'now', verdict: 'waiting' }), /no verdict/)
  assert.match(said({ shape: 'now', verdict: 'fail', worst: 'neck' }), /fails from some side \(neck\)/)
  assert.equal(said({ shape: 'now', verdict: 'pass', animal: true }), '')
})

test('a human figure needs the proportions of its plate', () => {
  const said = (ratios) =>
    faults(['a'], { a: { shape: 'now', verdict: 'pass', ratios, parts } }, now, yes).join()
  const good = { plate: 'A1', head: [14, 13.8], headWidth: [11, 11.3] }
  assert.equal(said(good), '')
  assert.match(said(undefined), /no plate named/)
  assert.match(said({ plate: 'A1', head: [14, 14] }), /headWidth not measured/)
  assert.match(said({ ...good, head: [14, 12.5] }), /head 14 in the plate, 12.5 in ours/)
  assert.match(said({ ...good, hand: [8, 10] }), /hand 8 in the plate/)
  assert.match(said({ ...good, head: 14 }), /not a pair of numbers/)
})

test('a human figure needs a yes for every part beside the photograph', () => {
  const ratios = { plate: 'A1', head: [14, 14], headWidth: [11, 11] }
  const said = (parts) =>
    faults(['a'], { a: { shape: 'now', verdict: 'pass', ratios, parts } }, now, yes).join()
  assert.equal(said(parts), '')
  assert.equal(said({ ...parts, hands: 'hidden' }), '')
  assert.match(said(undefined), /no yes yet for face-neck, chest/)
  assert.match(said({ ...parts, knees: 'no' }), /no yes yet for knees,/)
  assert.match(said({ ...parts, whole: 'hidden' }), /no yes yet for whole/)
})

test('a statue that was live before may wait, until its shape changes', () => {
  assert.deepEqual(faults(['a'], { a: { shape: 'now', verdict: 'fail', before: 'now' } }, now, yes), [])
  assert.equal(
    faults(['a'], { a: { shape: 'now', verdict: 'fail', before: 'old' } }, now, yes).length,
    1,
  )
})

test('every figure is on the list, ornament is not', async () => {
  const all = await figures()
  assert.ok(all.includes('lambert-mother') && all.includes('nympheas-girl'))
  assert.ok(!all.includes('arcade-fruit') && !all.includes('asie-fret'))
})

test('a failing carving may give way to a less bad one, a free-standing human figure may not', () => {
  const said = (row) =>
    faults(['a'], { a: { shape: 'now', verdict: 'fail', bad: 3, ...row } }, now, yes).length
  assert.equal(said({ instead: { shape: 'old', bad: 4 } }), 0)
  assert.equal(said({ instead: { shape: 'old', bad: 3 } }), 1)
  const human = { human: true, instead: { shape: 'old', bad: 4 } }
  assert.equal(said(human), 1)
  assert.equal(said({ ...human, ratios: { plate: 'A1', head: [14, 14], headWidth: [11, 11] } }), 1)
  // A figure carved on a wall may, when its row says so. The name has to be a wall's.
  const carved = (cast, row) =>
    faults([cast], { [cast]: { shape: 'now', verdict: 'fail', bad: 3, ...human, ...row } }, now, yes)
      .length
  assert.equal(carved('club-x', { relief: true }), 0)
  assert.equal(carved('club-x', {}), 1)
  assert.equal(carved('club-x', { relief: true, instead: { shape: 'old', bad: 3 } }), 1)
  assert.equal(carved('lambert-x', { relief: true }), 1)
})
