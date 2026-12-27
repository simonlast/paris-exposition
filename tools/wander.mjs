// Random visitors walk, rise, fly and come down, without drawing anything.
//   node tools/wander.mjs [seconds=60] [seed=3]
// Prints every spot where the eye jolts, the way slides, or a visitor ends up
// where no way leads on. Run it after changing how one moves, or moving a building.
import { eyeLevel, walkable, walkingEye } from '../src/world/model.ts'
import { ascend, leads, move, overWater, pace, sink, standing } from '../src/app/flight.ts'

const [seconds = 60, start = 3] = process.argv.slice(2).map(Number)
let seed = start
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const frame = 1 / 60,
  easing = 1 - Math.exp(-9 * frame)
function visitor() {
  for (;;) {
    const v = { x: -724 + 1126 * random(), z: -290 + 876 * random(), y: walkingEye, yaw: 0, pitch: 0 }
    if (walkable(v.x, v.z) && leads(v.x, v.z)) return v
  }
}
const found = {}
const note = (what, v, size) =>
  (found[what] ??= []).push([v.x, v.z, v.y, size ?? 0].map((n) => n.toFixed(2)).join(' '))

let visitors = 0
for (const end = Date.now() + seconds * 1000; Date.now() < end; visitors++) {
  const v = visitor()
  let eye = eyeLevel(v)
  const watch = (what, limit) => {
    const now = eyeLevel(v)
    if (Math.abs(now - eye) > limit) note(what, v, now - eye)
    eye = now
  }
  const go = (heading, step) => move(v, Math.sin(heading) * step, -Math.cos(heading) * step)
  const ahead = random() * 2 * Math.PI
  for (let i = 0; i < 900; i++) {
    go(ahead, 1.65 * frame)
    watch('step', 0.05)
  }
  if (!standing(v)) note('left the ground', v)
  const top = 2 + random() ** 2 * 40
  for (let i = 0; i < 150; i++) ascend(v, v.y + (top - v.y) * easing)
  eye = eyeLevel(v)
  const away = random() * 2 * Math.PI
  for (let i = 0; i < 240; i++) {
    const step = pace(v.y, i * frame) * frame
    go(away, step)
    watch('flight', Math.max(0.08, step))
  }
  for (let i = 0; i < 900 && v.y > walkingEye + 0.01; i++) {
    const was = { ...v },
      asked = v.y + (walkingEye - v.y) * easing - 1e-3
    sink(v, asked)
    v.y = Math.max(v.y, walkingEye)
    const aside = Math.hypot(v.x - was.x, v.z - was.z)
    if (aside > Math.max(1, (was.y - asked) * 1.5)) note('slide', v, aside)
  }
  if (overWater(v.x, v.z)) continue
  if (!standing(v)) note('never lands', v)
  else if (!leads(v.x, v.z)) note('no way on', v)
}
console.log(visitors + ' visitors')
for (const [what, spots] of Object.entries(found)) {
  console.log(`${what}: ${spots.length}, as x z height size`)
  for (const spot of spots.slice(0, 12)) console.log('  ' + spot)
}
