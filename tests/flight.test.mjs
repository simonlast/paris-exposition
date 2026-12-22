import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clearance,
  climb,
  entrance,
  flight,
  landing,
  look,
  openGround,
  summit,
  tilt,
} from '../src/flight.ts'
import { places, walkable, walkingEye } from '../src/model.ts'
import { parseBookmark, bookmark } from '../src/bookmark.ts'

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
test('Every place can be reached from the map and left again without crossing a building', () => {
  for (const p of places) {
    const to = landing({ x: p.x, z: p.z, place: p })
    assert.ok(to && walkable(to.x, to.z) && to.y === walkingEye, p.name)
    check(summit, to, p.name)
    check(to, summit, p.name + ' up')
    check(to, entrance, p.name + ' across')
    check({ x: 0, z: 200, y: 40, yaw: 20, pitch: -30 }, to, p.name + ' low')
  }
})
test('A click anywhere in the resting view lands on open ground', () => {
  for (const [fov, aspect] of [
    [55, 1.6],
    [70, 0.46],
  ])
    for (let sx = -0.95; sx < 1; sx += 0.19)
      for (let sy = -0.95; sy < 1; sy += 0.19) {
        const hit = look(summit, sx, sy, fov, aspect)
        assert.ok(hit, 'the horizon stays out of the resting view')
        const to = landing(hit)
        assert.ok(to && walkable(to.x, to.z))
      }
})
test('Clicking a building finds that building', () => {
  const pomone = places.find((p) => p.kind === 'pomone')
  const v = { x: pomone.x, z: pomone.z + 60, y: 60 + pomone.h / 2, yaw: 0, pitch: -45 }
  assert.equal(look(v, 0, 0, 55, 1.6).place, pomone)
})
test('Climbing from anywhere on foot arrives at the resting view, and keeps the way looked', () => {
  for (const start of [entrance, { x: -40, z: 300, y: walkingEye, yaw: 77, pitch: 12 }]) {
    const v = { ...start }
    while (v.y < 27) climb(v, v.y * 1.08)
    assert.equal(v.yaw, start.yaw)
    while (v.y < 150) climb(v, v.y * 1.08)
    assert.equal(v.x, start.x)
    assert.ok(Math.abs(v.pitch - start.pitch - tilt(v.y)) < 1e-6)
    for (let i = 0; i < 40; i++) climb(v, Math.min(summit.y, v.y * 1.05))
    for (const k of ['x', 'z', 'y', 'pitch']) assert.ok(Math.abs(v[k] - summit[k]) < 1e-6, k)
    assert.ok(Math.abs(turn(v.yaw, 0)) < 1e-6)
  }
})
test('Descending closes on the ground under the pointer', () => {
  const v = { ...summit }
  const aim = look(v, 0.2, 0.3, 55, 1.6)
  for (let i = 0; i < 60; i++) climb(v, Math.max(20, v.y * 0.94), aim)
  assert.ok(Math.hypot(v.x - aim.x, v.z - aim.z) < 45)
  assert.ok(openGround(v.x, v.z))
})
test('Addresses hold any height up to the map, and old links still parse', () => {
  for (const view of [summit, entrance]) {
    const hash = bookmark({ view, index: 0, air: view.y > 2, screen: 'explore' }, new URLSearchParams())
    assert.deepEqual(parseBookmark(hash).view, view)
  }
  const old = parseBookmark(
    '#0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530%2C2.5%2C0.5%2C0.5&build=abc&vp=1x1',
  )
  assert.equal(old.options.get('detail'), 'A45530,2.5,0.5,0.5')
  assert.equal(parseBookmark('#0,0,0,1200,0,0,1,-1,explore'), undefined)
})
