// A full turn at 4 m/s travels 36 metres. Hold Shift + W for eight turns.
// Inspect actual movement from the optional probe. No camera teleports.
import assert from 'node:assert/strict'
import { walkStep } from '../src/world/model.ts'
import { createStride } from '../src/app/stride.ts'
import { summary } from './budgets.mjs'

const laps = 8
export const period = 9000
export const duration = laps * period
const radius = (4 * period) / 1000 / (2 * Math.PI)
export const orbitPose = '0,' + (-radius).toFixed(4) + ',0,1.72,0,6,0'

export function preflight() {
  for (const hz of [30, 60, 120]) {
    const pose = { x: -radius, z: 0 }
    const stride = createStride()
    const steps = (hz * period) / 1000
    for (let i = 0; i < steps; i++) {
      const yaw = (2 * Math.PI * i) / steps
      const { x, z } = pose
      const distance = stride.step(1 / hz, 1, 0, true)
      walkStep(pose, distance * Math.sin(yaw), -distance * Math.cos(yaw))
      assert.ok(Math.abs(Math.hypot(pose.x - x, pose.z - z) - 4 / hz) < 1e-6, 'Obstructed orbit')
    }
    assert.ok(Math.hypot(pose.x + radius, pose.z) < 1e-6, 'Open orbit')
  }
}

export function measureLaps({ frames, walkStart, walkEnd, samples, locationChanges }) {
  const path = frames.filter((f) => f.time >= walkStart && f.time < walkEnd)
  assert.ok(walkEnd - walkStart >= duration && walkEnd - walkStart < duration + 200)
  // Assign each interval to its ending frame, including any crossing a lap
  // boundary. Keep actual timestamps and poses for locating each long gap.
  const measured = path.map(({ time, pose, gpu, submit, calls }, i) => {
    const { time: t, pose: p } = path[i - 1] ?? { time: walkStart, pose: [-radius, 0, 0] }
    const [x, z, yaw] = pose
    const step = Math.hypot(x - p[0], z - p[1])
    // update() clamps the timestep to 70 ms, so the longest legal step is .28 m.
    assert.ok(step > 0 && step <= 0.28001 && yaw >= p[2], 'Paused, reversed or jumped at frame ' + i)
    assert.ok(gpu.frame > 0 && Object.keys(gpu).length === 1, 'Invalid frame query at ' + i)
    const ms = time - walkStart
    const a = (2 * Math.PI * ms) / period
    const miss = Math.hypot(x + radius * Math.cos(a), z + radius * Math.sin(a))
    const caption = locationChanges.some((v) => v >= t && v < time)
    return { ms, x, z, yaw, step, miss, gap: time - t, gpu: gpu.frame, submit, calls, caption }
  })
  return Array.from({ length: laps }, (_, i) => {
    const end = i === laps - 1 ? walkEnd - walkStart : (i + 1) * period
    const inside = (ms) => ms >= i * period && ms < end
    const group = measured.filter((v) => inside(v.ms))
    const worst = group.reduce((a, b) => (a.gap >= b.gap ? a : b))
    const gaps = summary(group.map((v) => v.gap))
    const gpu = summary(group.map((v) => v.gpu))
    const { x, z, yaw } = group.at(-1)
    return {
      lap: i + 1,
      startedFps: (1000 * group.length) / (end - i * period),
      metres: group.reduce((s, f) => s + f.step, 0),
      closure: Math.hypot(x + radius, z),
      maxError: Math.max(...group.map((f) => f.miss)),
      turnError: Math.abs(yaw - (i + 1) * 360),
      p95: gaps.p95,
      p99: gaps.p99,
      worst: worst.gap,
      afterMs: worst.ms - worst.gap,
      x: worst.x,
      z: worst.z,
      yaw: worst.yaw % 360,
      caption: worst.caption,
      gpu: gpu.p50,
      gpu95: gpu.p95,
      submit95: summary(group.map((v) => v.submit)).p95,
      rafLate: samples.filter((v, k) => k && inside(v - walkStart) && v - samples[k - 1] > 25).length,
    }
  })
}

export function checkLap(lap) {
  const tag = 'Orbit lap ' + lap.lap
  assert.ok(
    Math.abs(lap.metres - 36) < 0.45 && lap.closure < 0.4 && lap.maxError < 0.5 && lap.turnError < 5,
    tag + ' left the planned path',
  )
  assert.ok(
    lap.startedFps >= 57 &&
      lap.p95 <= 21 &&
      lap.p99 <= 34 &&
      lap.worst <= 50 &&
      lap.gpu95 <= 16.67 &&
      lap.rafLate <= 4,
    tag + ' missed pacing or GPU budget',
  )
}
