import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matches, walkingAxis } from '../src/archive/matches.ts'
import { createStride } from '../src/app/stride.ts'
import {
  groundHeight,
  places,
  pomoneFront,
  pomoneSteps,
  walkable,
  walkStep,
} from '../src/world/model.ts'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} expected ${b}`)
const clocks = [15, 30, 60, 90, 120, 144, 240]
  .map((hz) => [1 / hz])
  .concat([[0.011, 0.034, 0.007, 0.017, 0.062, 0.008]])
function frames(clock, duration, advance) {
  for (let i = 0; duration > 1e-12; i++) {
    const dt = Math.min(clock[i % clock.length], duration)
    advance(dt)
    duration -= dt
  }
}

test('Walking speed and acceleration are independent of refresh rate and diagonal input', () => {
  for (const clock of clocks)
    for (const [f, r] of [
      [1, 0],
      [0, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const stride = createStride()
      let total = 0,
        speed = 0
      frames(clock, 1, (dt) => {
        const d = stride.step(dt, f, r, false) * Math.hypot(f, r)
        assert.ok(d / dt >= speed - 1e-10 && d / dt <= 1.45 + 1e-10)
        speed = d / dt
        total += d
      })
      close(total, 1.45 * (1 - 0.12))
      close(speed, 1.45)
    }
})

test('Release, reversal and pause do not carry velocity across a new start', () => {
  const stride = createStride()
  const first = stride.step(0.02, 1, 0, false)
  assert.ok(first > 0 && first < 0.001)
  frames([0.016], 0.5, (dt) => stride.step(dt, 1, 0, false))
  close(stride.step(0.02, -1, 0, false), first)
  for (let i = 0; i < 50; i++) close(stride.step(0.07, 0, 0, true), 0)
  close(stride.step(0.02, 1, 0, false), first)
  stride.step(0.04, 1, 0, true)
  stride.stop()
  close(stride.step(0.02, 1, 0, false), first)
})

test('Changing pace mid-ramp is continuous and time integrated even between refreshes', () => {
  const totals = clocks.map((clock) => {
    const stride = createStride()
    let total = 0,
      previous = false
    for (const [duration, fast] of [
      [0.137, false],
      [0.093, true],
      [0.357, false],
      [0.75, true],
      [0.412, false],
    ]) {
      const before = stride.step(1e-8, 1, 0, previous) / 1e-8
      const after = stride.step(1e-8, 1, 0, fast) / 1e-8
      assert.ok(Math.abs(after - before) < 0.00001)
      previous = fast
      frames(clock, duration, (dt) => {
        total += stride.step(dt, 1, 0, fast)
      })
    }
    return total
  })
  for (const total of totals) close(total, totals[0])
})

test('Shift retains the measured four metre per second departure, strafe and orbit distances', () => {
  for (const clock of clocks) {
    for (const [seconds, metres] of [
      [0.412, 1.648],
      [0.8, 3.2],
      [2.78, 11.12],
      [4.2, 16.8],
      [9, 36],
    ]) {
      const stride = createStride()
      let distance = 0
      frames(clock, seconds, (dt) => {
        distance += stride.step(dt, 1, 0, true)
      })
      close(distance, metres)
    }
    const stride = createStride(),
      v = { x: 11.25, z: -5.5 }
    frames(clock, 4.2, (dt) => {
      const d = stride.step(dt, -1, 0, true)
      walkStep(v, -d * Math.sin((24 * Math.PI) / 180), d * Math.cos((24 * Math.PI) / 180))
    })
    close(Math.hypot(v.x - 11.25, v.z + 5.5), 16.8)
  }
})

test('The eye follows all Pomone treads without a lateral offset, snap or drift', () => {
  const { foot, tread, count, center, terrace } = pomoneSteps
  for (const clock of clocks)
    for (const direction of [-1, 1]) {
      const stride = createStride()
      const v = { x: direction > 0 ? foot - 0.6 : foot + count * tread + 0.32, z: center }
      let y = groundHeight(v.x, v.z)
      close(y, direction > 0 ? 0 : terrace)
      frames(clock, 2, (dt) => {
        const distance = stride.step(dt, 0, direction, false)
        walkStep(v, direction * distance, 0)
        const next = groundHeight(v.x, v.z)
        assert.ok(walkable(v.x, v.z))
        assert.equal(v.z, center)
        assert.ok(
          direction * (next - y) >= -1e-9 &&
            Math.abs(next - y) <= (distance * terrace) / (count * tread) + 1e-9,
        )
        y = next
      })
      close(y, direction > 0 ? terrace : 0)
    }
})

test('Ordinary key or touch leaves all ten plates before the archive route check', () => {
  for (const m of matches)
    for (const clock of clocks.slice(0, 4)) {
      const stride = createStride(),
        v = { x: m.x, z: m.z }
      const yaw = (walkingAxis(m).yaw * Math.PI) / 180
      frames(clock, 0.4, (dt) => {
        const d = stride.step(dt, 1, 0, false)
        walkStep(v, d * Math.sin(yaw), -d * Math.cos(yaw))
      })
      assert.ok(Math.hypot(v.x - m.x, v.z - m.z) > 0.1, m.id)
    }
})

test('Pomone entrance climb and retreat follow the treads at every cadence, including the sides of the gate', () => {
  const p = places.find((p) => p.kind === 'pomone')
  const { landing, tread, widths, jamb } = pomoneFront
  for (const clock of clocks)
    for (const fast of [false, true])
      for (const direction of [-1, 1])
        for (const d of [-2.05, 0, 2.05]) {
          const r = direction === 1 ? 12.8 : 8.8
          const v = { x: p.x - (r + d) / Math.SQRT2, z: p.z - (r - d) / Math.SQRT2 }
          const stride = createStride()
          let y = groundHeight(v.x, v.z)
          close(y, direction === 1 ? 0 : landing)
          frames(clock, fast ? 1.05 : 4.2 / 1.45 + 0.12, (dt) => {
            const distance = stride.step(dt, direction, 0, fast)
            const ds = (direction * distance) / Math.SQRT2
            walkStep(v, ds, ds)
            assert.ok(walkable(v.x, v.z))
            const next = groundHeight(v.x, v.z)
            const change = (next - y) * direction
            assert.ok(change >= -1e-9 && change <= (distance * landing) / (widths.length * tread) + 1e-9)
            close((p.x - v.x - (p.z - v.z)) / Math.SQRT2, d)
            y = next
          })
          close(y, direction === 1 ? landing : 0)
          if (direction === 1) {
            frames(clock, 1, (dt) => {
              const ds = stride.step(dt, 1, 0, true) / Math.SQRT2
              walkStep(v, ds, ds)
              close(groundHeight(v.x, v.z), landing)
            })
            const stop = (p.x - v.x + p.z - v.z) / Math.SQRT2
            assert.ok(stop >= jamb + 0.51 - 1e-9 && stop < jamb + 0.71)
          }
        }
})
