import test from 'node:test'
import assert from 'node:assert/strict'
import { bookmark, parseBookmark } from '../src/app/bookmark.ts'
import {
  ascend,
  entrance,
  flight,
  landing,
  leads,
  look,
  move,
  overWater,
  standing,
} from '../src/app/flight.ts'
import { eyeLevel, slide, standHeight, walkable, walkingEye } from '../src/world/model.ts'
import { lowerWay, onQuay } from '../src/world/passage.ts'

const stand = (x, z, more) => ({ x, z, y: walkingEye, yaw: 0, pitch: 0, ...more })
// West and east of the bridge, on the low quay of each bank.
const ends = {
  south: [stand(-32, 65.2), stand(32, 58.8)],
  north: [stand(-32, -58.8), stand(32, -65.2)],
}
// The longest change of the eye between two frames.
const jolt = (trip) => {
  let worst = 0,
    last
  for (let s = 0; s <= trip.duration; s += 1 / 120) {
    const eye = eyeLevel(trip.at(s))
    if (last !== undefined) worst = Math.max(worst, Math.abs(eye - last))
    last = eye
  }
  return worst
}

for (const [bank, pair] of Object.entries(ends))
  for (const [from, to] of [pair, pair.toReversed()]) {
    const name = `the ${bank} passage from ${from.x < 0 ? 'west' : 'east'}`
    test(`A visitor walks through ${name} on the lower floor`, () => {
      const v = { ...from }
      let eye = eyeLevel(v),
        under = 0
      for (const p of lowerWay(from, to).slice(1))
        for (let i = 0; i < 4000 && Math.hypot(p.x - v.x, p.z - v.z) > 0.1; i++) {
          const d = Math.hypot(p.x - v.x, p.z - v.z)
          move(v, ((p.x - v.x) / d) * 0.08, ((p.z - v.z) / d) * 0.08)
          assert.ok(Math.abs(eyeLevel(v) - eye) < 0.05, `jolt at ${v.x}, ${v.z}`)
          assert.ok(standing(v))
          eye = eyeLevel(v)
          if (v.low) under++
        }
      assert.ok(Math.hypot(v.x - to.x, v.z - to.z) < 0.2 && !v.low, `stopped at ${v.x}, ${v.z}`)
      assert.ok(under > 400)
    })
    test(`A click leads through ${name}, and out of its middle to the street`, () => {
      const trip = flight(from, to)
      assert.ok(trip.duration < 4 && jolt(trip) < 0.1)
      const inside = trip.at(trip.duration / 2)
      assert.ok(inside.low && eyeLevel(inside) < -4)
      const up = flight(inside, { ...entrance })
      assert.deepEqual(up.at(up.duration), { ...entrance })
      for (let s = 0; s < up.duration; s += 0.02) {
        const v = up.at(s)
        // Never through the vault: whoever is above the quay is out from under it.
        if (Math.abs(v.x) < 18 && v.z > 0 === from.z > 0 && Math.abs(v.z) < 68 && !v.low)
          assert.ok(eyeLevel(v) > 0, JSON.stringify(v))
      }
    })
  }
test('Scrolling up under the bridge leads out first', () => {
  for (const [from, to] of Object.values(ends)) {
    const trip = flight(from, to)
    const v = trip.at(trip.duration / 2)
    let frames = 0
    while (v.low) {
      const was = { ...v }
      ascend(v, v.y + 0.2)
      assert.ok(Math.hypot(v.x - was.x, v.z - was.z) < 0.4 && ++frames < 200)
    }
    assert.ok(onQuay(v.x, v.z))
    ascend(v, v.y + 0.2)
    assert.ok(v.y > walkingEye)
  }
})
test('The address keeps the lower floor', () => {
  const view = stand(0, -61.6, { low: true })
  const hash = bookmark({ view, index: 0, screen: 'explore' }, new URLSearchParams())
  assert.deepEqual(parseBookmark(hash).view, view)
  // The same spot on the bridge is another place.
  assert.equal(parseBookmark(hash.replace(',2,', ',0,')).view.low, undefined)
})
test('From the quay one can point into the passage', () => {
  const hit = look(stand(-24, 63, { yaw: 95 }), 0, -0.35, 55, 1.6)
  assert.ok(hit.low && Math.abs(hit.x) < 20, JSON.stringify(hit))
  assert.ok(landing(ends.south[0], hit).low)
  // From the bridge above, the same place is the bridge.
  assert.ok(!look(stand(0, 45, { yaw: 180 }), 0, -0.2, 55, 1.6).low)
})

// The eye drifts down as it leaves the deck, but the edge itself adds nothing.
test('Low flight does not feel the edge of a barge', () => {
  for (const y of [1.9, 2.6, 3.6]) {
    const v = { ...stand(-116, 65.6), y }
    let eye = eyeLevel(v),
      drift
    for (let i = 0; i < 40; i++) {
      move(v, 0, 0.03)
      const now = eyeLevel(v) - eye
      eye += now
      if (drift !== undefined) assert.ok(Math.abs(now - drift) < 0.025, `${y} ${v.z}: ${now}`)
      drift = now
    }
    assert.ok(v.z > 66.7 && v.y > y + 1, JSON.stringify(v))
  }
})
test('The way down over open water leads to the water, on both sides of the bridge', () => {
  for (const x of [-400, -100, 60, 200]) assert.ok(overWater(x, -0.1 * x), `${x}`)
})

test('A walk slides along a wall at any angle, and stops only square against it', () => {
  for (let wall = 0; wall < 180; wall += 7)
    for (let lean = 25; lean <= 85; lean += 10) {
      const n = [Math.cos((wall * Math.PI) / 180), Math.sin((wall * Math.PI) / 180)]
      const a = ((wall + lean) * Math.PI) / 180
      const v = { x: 0, z: 0 }
      for (let i = 0; i < 100; i++)
        slide(v, Math.cos(a) * 0.05, Math.sin(a) * 0.05, (x, z) => x * n[0] + z * n[1] < 0.02)
      const gone = Math.hypot(v.x, v.z),
        along = 5 * Math.sin((lean * Math.PI) / 180)
      assert.ok(gone > along * 0.75 && gone < 5.01, `${wall} ${lean}: ${gone} of ${along}`)
    }
})
test('Nobody lands where there is no way on', () => {
  // Behind the boards beside the Grand Palais, in its closed court, and among
  // the tables of the western barge.
  for (const [x, z] of [
    [-212, -192],
    [-150, -350],
    [-98, 59],
  ]) {
    const to = landing({ x, z: z + 40, y: 60, yaw: 0, pitch: -50 }, { x, z, away: 70 })
    assert.ok(to && walkable(to.x, to.z) && leads(to.x, to.z), `${x}, ${z}`)
  }
  assert.ok(leads(-34, -180), 'the booking hall has a way out')
  assert.ok(standHeight(-34, -180) > 0.1)
})
