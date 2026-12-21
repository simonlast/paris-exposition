// Replay a recorded orbit against the current deck test. This estimates
// work saved, not how quickly a new render would have completed.
import { riverBehindDeck } from '../src/renderer/riverCamera.ts'
import { groundHeight } from '../src/model.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
const d = JSON.parse(readFileSync(process.argv[2]))
const frames = d.frames.filter((r) => r.time >= d.walkStart && r.time < d.walkEnd)
const { width, height } = d.viewport
const v = new T.PerspectiveCamera(55, width / height, 0.12, 2500)
const [, , , y, , pitch] = d.url.split('#')[1].split(',').map(Number)
assert.equal(frames.length, d.samples.length)
let saved = 0,
  submitted = 0,
  cpu = 0,
  late = 0
for (const [i, r] of frames.entries()) {
  if (!r.riverSubmitted) continue
  submitted++
  const [x, z, yaw] = r.pose
  v.position.set(x, y + groundHeight(x, z), z)
  v.rotation.set((pitch * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ')
  v.updateMatrixWorld()
  if (riverBehindDeck(v, true)) {
    saved++
    cpu += r.cpu.river
    if (d.samples[i] - d.samples[i - 1] > 25) late++
  }
}
console.log({ frames: frames.length, submitted, saved, late, cpu })
