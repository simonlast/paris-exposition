import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { roomEye, roomsAround } from '../src/light/roomEyes.ts'

const read = (name) => JSON.parse(readFileSync(new URL(`../src/baked/${name}.json`, import.meta.url)))

test('where Simon saw the walls flash, the stained glass hall sets the eye', () => {
  const { share, opened } = roomEye({ x: 96.7993, y: 1.62, z: 49.2586 })
  assert.equal(share, 1)
  assert.ok(opened > 15 && opened < 60, opened + '')
})

test('out of doors and over a roof the view sets the eye', () => {
  for (const at of [
    { x: 18.6, y: 1.45, z: 7.4 },
    { x: 218, y: 1.62, z: -116 },
    { x: 96.8, y: 12, z: 49.3 },
  ])
    assert.equal(roomEye(at).share, 0, JSON.stringify(at))
})

test('the walks round the Cour des Métiers have one eye, and the hall before them its own', () => {
  for (const at of [
    { x: 9.14, y: 2.35, z: 531.08 },
    { x: -11.05, y: 2.26, z: 530.6 },
    { x: 12.55, y: 2.26, z: 529.47 },
    { x: 12.4, y: 2.3, z: 540 },
  ]) {
    assert.equal(roomEye(at).share, 0, JSON.stringify(at))
    assert.deepEqual([...roomsAround(at)], [], 'nor its film: ' + JSON.stringify(at))
  }
  assert.equal(roomEye({ x: 0, y: 2, z: 524 }).share, 1)
})

test('on the way in or out a room comes little by little', () => {
  for (const { x, z, floor, rows } of read('roomEyes').halls) {
    const row = rows.length >> 1
    let before = 0
    for (let d = -1; d < rows[0].length + 1; d += 0.05) {
      const { share } = roomEye({ x: x + row, y: floor + 1.62, z: z + d })
      assert.ok(Math.abs(share - before) < 0.12, `${x + row} ${z + d}: ${before} to ${share}`)
      before = share
    }
  }
})

test('a room with an eye of its own is one of the traced rooms', () => {
  const names = read('bounceGrid').rooms.map((r) => r.name)
  for (const name of Object.keys(read('roomEyes').rooms)) assert.ok(names.includes(name), name)
})

test('every traced room that is no porch or covered walk has an eye of its own', () => {
  const own = read('roomEyes').rooms
  for (const { name } of read('bounceGrid').rooms)
    if (!/^(Porch|Passage|Eastern|Western shops)/.test(name)) assert.ok(own[name] >= 1, name)
})
