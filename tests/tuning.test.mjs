import assert from 'node:assert/strict'
import test from 'node:test'
import { costs } from '../src/app/tuning/costs.ts'
import {
  lookOf,
  parts,
  plain,
  read,
  ready,
  rows,
  shown,
  typed,
  written,
} from '../src/app/tuning/settings.ts'
import { dialled, plainDials } from '../src/light/dials.ts'
import { parisLight } from '../src/light/parisLight.ts'

const near = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} against ${b}`)

test('Every setting has one row, and the fair as it is made lies within its reach', () => {
  assert.deepEqual(rows.map((r) => r.key).sort(), Object.keys(plain).sort())
  for (const { key, runs } of rows)
    if (runs) assert.ok(plain[key] >= runs[0] && plain[key] <= runs[1], key)
    else assert.match(plain[key], /^#[0-9a-f]{6}$/)
})

test('Where nothing is turned the scene gets nothing, and its light is as it was made', () => {
  assert.equal(parts(plain), undefined)
  const { towards, sun, sky, shade, air } = dialled(plainDials)
  assert.deepEqual(towards.toArray(), parisLight().sun.toArray())
  for (const v of [...sun, sky, ...shade, ...air]) near(v, 1)
})

test('Only what is turned reaches the scene', () => {
  assert.equal(parts({ ...plain, haze: 2 }).finish, undefined)
  const { dials, finish } = parts({ ...plain, bloom: 0.5 })
  assert.equal(dials, plainDials)
  assert.equal(finish.bloom, 0.5)
  assert.ok(!('haze' in finish))
})

test('An evening is lower, dimmer and warmer, and its shade darker', () => {
  const { towards, sun, sky, shade } = dialled({ ...plainDials, hour: 19 })
  assert.ok(towards.y > 0.05 && towards.y < parisLight().sun.y && towards.x < 0)
  assert.ok(sun[1] < 1 && sun[0] / sun[2] > 1.1)
  assert.ok(sky < 1 && shade[1] < 1)
})

test('The sun stands above the ground at every hour of the panel', () => {
  const [from, to] = rows.find((r) => r.key === 'hour').runs
  for (let hour = from; hour <= to; hour += 0.25)
    assert.ok(dialled({ ...plainDials, hour }).towards.y > 0.05, String(hour))
})

test('A look goes through an address and comes back', () => {
  const look = { ...plain, hour: 18.25, bloom: 0.4, black: -0.02, hazeColour: '#ffd0a0' }
  assert.equal(written(look), 'hour:18.25,black:-0.02,hazeColour:ffd0a0,bloom:0.4')
  assert.deepEqual(read(written(look)), look)
  assert.equal(written(plain), '')
  assert.deepEqual(read('nothing,bloom,hour:x,haze:900,lightColour:zz,constructor:1'), {
    ...plain,
    haze: 12,
  })
  assert.deepEqual(lookOf(null), plain)
})

test('The time of day reads as on a clock', () => {
  const hour = rows.find((r) => r.key === 'hour')
  assert.equal(shown(hour, 18.25), '18:15')
  assert.equal(shown(hour, 9.9999), '10:00')
  assert.equal(typed(hour, '18:15'), 18.25)
  assert.equal(typed(hour, 'x'), undefined)
})

test('The looks to begin from hold settings within their reach', () => {
  for (const own of Object.values(ready)) assert.deepEqual(lookOf(own), { ...plain, ...own })
})

test('The cost of a part is the difference that leaving it out makes', () => {
  const out = new Set(),
    told = []
  globalThis.dispatchEvent ??= () => true
  const cost = costs(
    () => out,
    (pass, ms) => told.push([pass, ms]),
  )
  // The first pictures after a change still take as long as those before.
  let before = 9
  const draw = () => {
    cost.took(before)
    before = 5 + (out.has('bloom') ? 0 : 1) + (out.has('beams') ? 0 : 3)
  }
  cost.on(['bloom', 'beams'])
  for (let i = 0; i < 200; i++) draw()
  assert.deepEqual(told, [
    ['bloom', 1],
    ['beams', 3],
  ])
  assert.equal(out.size, 0)
  cost.on([])
  assert.deepEqual(told.slice(2), [
    ['bloom', undefined],
    ['beams', undefined],
  ])
})
