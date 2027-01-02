import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clearance,
  climb,
  entrance,
  flight,
  foresee,
  landing,
  look,
  move,
  nearer,
  pace,
  rise,
  seekFlight,
  seekLanding,
  sink,
  summit,
  tilt,
} from '../src/app/flight.ts'
import { eyeLevel, groundHeight, places, walkable, walkingEye } from '../src/world/model.ts'
import { parseBookmark, bookmark } from '../src/app/bookmark.ts'
import { comparisonViews, departure } from '../src/archive/matches.ts'

const turn = (a, b) => ((((b - a) % 360) + 540) % 360) - 180
function check(from, to, name) {
  const path = flight(from, to)
  assert.ok(path.duration <= 4 && path.duration > 1, name)
  assert.ok(Math.abs(path.at(0).y - from.y) < 1e-6 && Math.abs(path.at(0).x - from.x) < 1e-6, name)
  assert.deepEqual(path.at(path.duration), to, name)
  // The end of the path meets the destination without a jump.
  const late = path.at(path.duration - 1e-4)
  assert.ok(Math.hypot(late.x - to.x, late.y - to.y, late.z - to.z) < 0.05, name)
  assert.ok(Math.abs(turn(late.yaw, to.yaw)) < 0.05 && Math.abs(late.pitch - to.pitch) < 0.05, name)
  for (let i = 1; i < 300; i++) {
    const v = path.at((path.duration * i) / 300)
    assert.ok(Object.values(v).every(Number.isFinite), name)
    const aside = Math.min(Math.hypot(v.x - to.x, v.z - to.z), Math.hypot(v.x - from.x, v.z - from.z))
    // Only a straight rise or descent happens below the roofs.
    if (aside > 0.4)
      assert.ok(v.y >= clearance(v.x, v.z, 0) - 0.5, name + ' roof at ' + JSON.stringify(v))
  }
}
const spot = (p, from) => landing(from, { x: p.x, z: p.z, away: Math.hypot(p.x - from.x, p.z - from.z) })
test('Every place can be reached from the top and from the ground without crossing a building', () => {
  for (const p of places) {
    const to = spot(p, summit)
    assert.ok(to && walkable(to.x, to.z) && to.y === walkingEye, p.name)
    check(summit, to, p.name)
    check(to, summit, p.name + ' up')
    check({ x: 0, z: 200, y: 40, yaw: 20, pitch: -30 }, to, p.name + ' low')
  }
})
test('On foot the way goes around buildings, at eye level and without turning', () => {
  const from = { x: 0, z: 150, y: walkingEye, yaw: 180, pitch: 3 }
  let walked = 0
  const near = places.filter((p) => Math.abs(p.x) < 130 && p.z > 80 && p.z < 420)
  for (const p of near) {
    const to = { ...spot(p, from), yaw: 180 }
    const path = flight(from, to)
    assert.deepEqual(path.at(path.duration), to)
    assert.ok(path.duration <= 7)
    if (path.at(path.duration / 2).y > walkingEye + 0.01) continue
    walked++
    for (let i = 0; i <= 200; i++) {
      const v = path.at((path.duration * i) / 200)
      // Cutting a corner may graze its clearance by a few centimetres.
      const open = [0, -0.15, 0.15].some((a) => [0, -0.15, 0.15].some((b) => walkable(v.x + a, v.z + b)))
      assert.ok(open, p.name + ' at ' + v.x + ',' + v.z)
      assert.equal(v.yaw, 180)
    }
  }
  assert.ok(walked > near.length * 0.8, walked + ' of ' + near.length + ' reached on foot')
})
test('A click anywhere in the view from the top lands on open ground', () => {
  for (const [fov, aspect] of [
    [55, 1.6],
    [70, 0.46],
  ])
    for (let sx = -0.95; sx < 1; sx += 0.19)
      for (let sy = -0.95; sy < 1; sy += 0.19) {
        const hit = look(summit, sx, sy, fov, aspect)
        assert.ok(hit, 'the horizon stays out of the view')
        const to = landing(summit, hit)
        assert.ok(to && walkable(to.x, to.z))
      }
})
test('A click finds the building or the ground it shows, and the sky leads nowhere', () => {
  const pomone = places.find((p) => p.kind === 'pomone')
  const v = { x: pomone.x, z: pomone.z + 60, y: 60 + pomone.h / 2, yaw: 0, pitch: -45 }
  assert.equal(look(v, 0, 0, 55, 1.6).place, pomone)
  assert.equal(look(entrance, 0, 0.5, 55, 1.6), undefined)
  // Through the gate to the road behind it.
  const ahead = look(entrance, 0, -0.32, 55, 1.6)
  assert.equal(ahead.place, undefined)
  const to = landing(entrance, ahead)
  assert.ok(to.z > entrance.z + 5 && to.yaw === entrance.yaw)
  // A wall is met a few steps off, face on.
  const wall = landing(
    { ...v, y: walkingEye, pitch: 0 },
    look({ ...v, y: walkingEye, pitch: 5 }, 0, 0, 55, 1.6),
  )
  assert.ok(Math.abs(turn(wall.yaw, 0)) < 30)
})
test('Speed grows smoothly with height, and only what is taller than the eye stops it', () => {
  for (const held of [0, 0.5, 1, 2, 9])
    for (let y = 0; y < 620; y += 0.1) {
      const more = pace(y + 0.1, held) - pace(y, held)
      assert.ok(more >= 0 && more < 0.4, `${more} at ${y}`)
    }
  // The walk keeps its speed however long the key is held.
  assert.equal(pace(walkingEye, 9), pace(walkingEye))
  assert.ok(pace(5, 2) > 1.3 * pace(5) && pace(600, 2) < 1.05 * pace(600))
  const p = places.find((p) => p.kind === 'pomone')
  const start = { x: p.x, z: p.z + p.d / 2 + 12, yaw: 0, pitch: 0 }
  for (const y of [walkingEye, 6, 12]) {
    const v = { ...start, y }
    for (let i = 0; i < 400; i++) move(v, 0, -0.2)
    assert.ok(v.z > p.z, 'stopped by the building at ' + y)
    assert.equal(v.y, y)
  }
  const v = { ...start, y: p.h + 30 }
  for (let i = 0; i < 400; i++) move(v, 0, -0.2)
  assert.ok(v.z < p.z, 'passes over')
  // Low over the river the quay stops the way.
  const low = { x: -103, z: 10, y: -6.1, yaw: 0, pitch: 0 }
  for (let i = 0; i < 600; i++) move(low, 0, 0.2)
  assert.equal(low.y, -6.1)
  assert.ok(low.z < 75 && low.z > 20)
})
test('Rising and sinking keep the spot and the heading, and only dip the gaze', () => {
  for (const start of [entrance, { x: -40, z: 300, y: walkingEye, yaw: 77, pitch: 25 }]) {
    const v = { ...start }
    let last = v.pitch
    while (v.y < summit.y) {
      climb(v, Math.min(summit.y, v.y * 1.02))
      assert.deepEqual([v.x, v.z, v.yaw], [start.x, start.z, start.yaw])
      assert.ok(v.pitch <= last && last - v.pitch < 1.5, 'even dip at ' + v.y)
      last = v.pitch
    }
    // The horizon and the end of the city stay out of the resting view.
    assert.ok(Math.abs(v.pitch - summit.pitch) < 1e-6)
    while (v.y > walkingEye) {
      sink(v, Math.max(walkingEye, v.y / 1.02))
      assert.ok(v.pitch >= last - 1e-9 && v.pitch - last < 1.5)
      last = v.pitch
    }
    assert.deepEqual([v.x, v.z, v.yaw], [start.x, start.z, start.yaw])
    assert.ok(Math.abs(v.pitch) < 1e-6, 'level on the ground')
  }
})
test('Sinking over a building slides evenly aside to open ground', () => {
  for (const p of places)
    for (const top of [summit.y, 60]) {
      const v = { x: p.x, z: p.z, y: Math.max(top, clearance(p.x, p.z) + 6), yaw: 40, pitch: -30 }
      let steps = 0
      while (v.y > walkingEye) {
        const was = { ...v }
        // The easing of one frame at 60 Hz, towards a target already on the ground.
        const asked = was.y + (walkingEye - was.y) * 0.14 - 1e-3
        sink(v, asked)
        if (v.y < walkingEye) v.y = walkingEye
        assert.equal(v.yaw, 40)
        const aside = Math.hypot(v.x - was.x, v.z - was.z)
        assert.ok(aside <= Math.max(1, (was.y - asked) * 8), p.name + ' slid ' + aside + ' at ' + v.y)
        if (aside > 0.4) assert.ok(v.y >= clearance(v.x, v.z, 0) - 0.5, p.name + ' roof')
        assert.ok(++steps < 600, p.name + ' never lands')
      }
      assert.ok(walkable(v.x, v.z), p.name)
    }
})
test('Addresses hold any height up to the map, and old links still parse', () => {
  for (const view of [summit, entrance]) {
    const hash = bookmark({ view, index: 0, screen: 'explore' }, new URLSearchParams())
    assert.deepEqual(parseBookmark(hash).view, view)
  }
  const old = parseBookmark(
    '#0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530%2C2.5%2C0.5%2C0.5&build=abc&vp=1x1',
  )
  assert.equal(old.options.get('detail'), 'A45530,2.5,0.5,0.5')
  assert.equal(parseBookmark('#0,0,0,1200,0,0,1,-1,explore'), undefined)
  // A link that stops after the camera opens the same view.
  assert.deepEqual(
    parseBookmark('#0,204,72,1.62,180,8,1&fov=60'),
    parseBookmark('#0,204,72,1.62,180,8,1,-1,explore&fov=60'),
  )
  assert.equal(parseBookmark('#0,204,72,1.62,180,8,1').screen, 'explore')
  assert.equal(parseBookmark('#0,204,72,1.62,180,8'), undefined)
})
test('Nobody is pulled back from the camera of a photograph', () => {
  for (const m of comparisonViews) {
    const { view, fov } = departure(m, 1.6)
    assert.deepEqual([view.x, view.z], [m.x, m.z], m.id)
    const lens = m.eye + groundHeight(m.x, m.z)
    assert.ok(Math.abs(eyeLevel(view) - lens) < 0.02, `${m.id}: ${eyeLevel(view)}, not ${lens}`)
    assert.ok(fov >= m.fov - 1e-9 && fov < 90, m.id)
    const hash = bookmark({ view, index: 0, screen: 'explore' }, new URLSearchParams({ fov }))
    const kept = parseBookmark(hash)
    assert.ok(kept && Math.abs(kept.view.y - view.y) < 1e-3, m.id + ' link')
    for (const [dx, dz] of [
      [0.1, 0],
      [-0.1, 0],
      [0, 0.1],
      [0, -0.1],
    ]) {
      const v = { ...view }
      move(v, dx, dz)
      assert.ok(Math.hypot(v.x - m.x, v.z - m.z) < 0.15, m.id + ' jumps')
    }
  }
})

test('One long scroll rises and sinks as far as many short ones', () => {
  for (const from of [-6.1, walkingEye, 40, 620])
    for (const pixels of [2800, 200, -200, -2800]) {
      let y = from
      for (let i = 0; i < 14; i++) y = rise(y, pixels / 14)
      const once = rise(from, pixels)
      assert.ok(Math.abs(y - once) < 1e-6 * Math.max(1, Math.abs(once)), `${from} by ${pixels}`)
      assert.ok(pixels > 0 ? once > from : once < from)
    }
  // The scrolls of the interface test lead from the pavement past the top.
  assert.ok(rise(walkingEye, 14 * 200) > summit.y)
})

test('However hard and unevenly somebody scrolls, no picture leaps', () => {
  // Pictures come late now and then, and one brings all that was scrolled meanwhile.
  const late = [16, 17, 16, 50, 16, 70, 33, 16, 17, 70].map((ms) => ms / 1000)
  for (const way of [1, -1]) {
    let y = way > 0 ? walkingEye : summit.y,
      goal = y,
      time = 0
    const end = way > 0 ? summit.y : walkingEye
    for (let i = 0; y !== end; i++) {
      const dt = late[i % late.length]
      if (i < 12) goal = Math.min(summit.y, Math.max(walkingEye, rise(goal, way * (i % 3 ? 900 : 90))))
      const was = y
      y = nearer(y, goal, dt)
      if (Math.abs(goal - y) < 0.004 * Math.max(2, goal)) y = goal
      assert.ok((y - was) * way >= 0, 'never back')
      // Nobody's picture grows or shrinks by more than a tenth for each turn of the screen that has passed.
      const grows = Math.abs(Math.log((y + 20 / 3) / (was + 20 / 3)))
      assert.ok(grows <= 6 * dt + 0.01, `from ${was} to ${y} in ${dt} s`)
      time += dt
      assert.ok(time < 2, 'and it arrives')
    }
  }
})
test('The way down is found a little with each picture, and is the same', () => {
  // Courts with no way out, where the search takes longest.
  for (const [x, z] of [
    [91, -80],
    [26, -216],
    [-78, -114],
  ]) {
    const down = (enough) => {
      const v = { x, z, y: 80, yaw: 0, pitch: -30 }
      for (let n = 0; v.y > walkingEye && n < 9999; n++) {
        const was = { ...v }
        sink(v, v.y + (walkingEye - v.y) * 0.14 - 1e-3, enough)
        if (v.y < walkingEye) v.y = walkingEye
        if (Math.hypot(v.x - was.x, v.z - was.z) > 0.4)
          assert.ok(v.y >= clearance(v.x, v.z, 0) - 0.5, 'never into a roof')
      }
      assert.ok(walkable(v.x, v.z))
      return [v.x, v.z]
    }
    // The first searches on for ten steps with each picture.
    let steps = 0
    const parts = down(() => ++steps % 10 === 0)
    assert.ok(steps > 100, `it did take several pictures: ${steps} steps`)
    const once = down()
    assert.ok(Math.hypot(parts[0] - once[0], parts[1] - once[1]) < 0.01)
    // Whoever rose from there before knows the way already.
    const v = { x, z, y: 80, yaw: 0, pitch: -30 }
    for (let n = 0; n < 1e5; n++) foresee(v, () => true)
    sink(v, 60, () => true)
    assert.ok(v.y < 80)
  }
})

test('Where a click leads is worked out in short steps, so that pictures can come in between', () => {
  const stand = (x, z) => ({ x, z, y: walkingEye, yaw: 0, pitch: 0 })
  const all = (from, goal, to) => {
    const took = []
    const steps = (search) => {
      for (;;) {
        const begun = performance.now(),
          { done, value } = search.next()
        took.push(performance.now() - begun)
        if (done) return value
      }
    }
    if (goal) {
      to = steps(seekLanding(from, goal))
      assert.deepEqual(to, landing(from, goal))
    }
    const path = steps(seekFlight(from, to))
    assert.deepEqual(path.at(path.duration), to)
    return took
  }
  for (const [name, ...where] of [
    // Here lies a long way along the quay that leads nowhere, and then none through the streets.
    ['from the quay to the palace', stand(48.6, -61.3), { x: 79.9, z: -20.7, away: 51 }],
    ['from the gate to the avenue', stand(0.4, -220), undefined, stand(218, -116)],
    ['into the court', stand(0, 250), undefined, stand(12, 548)],
  ]) {
    // A busy machine holds up any step now and then, but not the same one each time. So each counts by its shortest.
    const runs = [1, 2, 3].map(() => all(...where))
    assert.ok(runs[0].length > 500, `${name}: ${runs[0].length} steps`)
    for (const run of runs) assert.equal(run.length, runs[0].length, name)
    const longest = Math.max(...runs[0].map((_, k) => Math.min(...runs.map((run) => run[k]))))
    assert.ok(longest < 30, `${name}: ${longest} ms in one step`)
  }
})
