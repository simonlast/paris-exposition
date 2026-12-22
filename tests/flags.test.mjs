import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { clothKind, decodeCloth, pose, shapes } from '../src/flags/cloth.ts'
import { fly, flown, hoistFlags, sheets } from '../src/flags/index.ts'
import { designs } from '../src/flags/bunting.ts'
import { kinds } from '../tools/flags/kinds.mjs'

const file = readFileSync(new URL('../src/flags/cloth.bin', import.meta.url))
decodeCloth(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
const seconds = (kind) => kind.count / kind.fps
const eye = new T.Vector3(0, 1.6, 0)
const poses = (scene) =>
  scene.children.flatMap((m) => ['poseA', 'poseB', 'poseC', 'poseD'].flatMap((k) => [...m.geometry.attributes[k].array]))

test('Flags · every kind is baked at the size its poles are made for', () => {
  for (const [name, [long, hoist, away]] of Object.entries(sheets)) {
    assert.ok(clothKind(name), name)
    const { nx, ny, rest, start, pole } = kinds[name]
    assert.ok(nx > 0 && ny > 0 && pole.r > 0)
    const [x0, y0] = rest(0, 0),
      [x1, y1] = rest(0, 1),
      [x2] = rest(1, 0)
    assert.ok(Math.abs(Math.hypot(x1 - x0, y1 - y0) - hoist) < 0.01, name + ' hoist')
    assert.ok(Math.abs(x2 - x0 - long) < 0.01, name + ' length')
    if (away) assert.ok(Math.abs(start(0, 1)[0] - away) < 0.03, name + ' stands off the pole')
  }
})

test('Flags · the movement closes, stays small from frame to frame and differs between neighbours', () => {
  for (const name of Object.keys(sheets)) {
    const kind = clothKind(name),
      a = new Float32Array(16),
      b = new Float32Array(16)
    const points = (kind.nx + 1) * (kind.ny + 1)
    let most = 0
    for (let t = 0; t < seconds(kind) + 1; t += 1 / 30) {
      pose(kind, t, a, 0)
      pose(kind, t + 1 / 30, b, 0)
      // The free corner moves most.
      for (const i of [kind.nx, points - 1]) {
        const step = [0, 0, 0]
        for (let k = 0; k < shapes; k++)
          for (let e = 0; e < 3; e++) step[e] += (b[k] - a[k]) * kind.moves[3 * (k * points + i) + e]
        most = Math.max(most, 30 * Math.hypot(...step))
      }
    }
    assert.ok(most > 0.02 && most < 5, `${name} moves at ${most} m/s`)
    pose(kind, 3, a, 0)
    pose(kind, 3 + seconds(kind), b, 0)
    for (let k = 0; k < shapes; k++) assert.ok(Math.abs(a[k] - b[k]) < 1e-3)
  }
})

test('Flags · a comparison always shows the same cloth, and the clock moves it', () => {
  const scene = new T.Scene()
  fly('square', 'spain', [0, 8, -10])
  fly('square', 'turkey', [4, 8, -10])
  fly('streamer', 'france', [9, 14, -20])
  const wave = hoistFlags(scene)
  assert.equal(flown().length, 0)
  assert.equal(scene.children.length, 2)
  wave(0, eye)
  const still = poses(scene)
  assert.notDeepEqual(still.slice(0, 4), still.slice(4, 8))
  wave(12.3, eye)
  assert.notDeepEqual(poses(scene), still)
  wave(0, eye)
  assert.deepEqual(poses(scene), still)
  // One program and one picture of the movement for all of them.
  assert.equal(new Set(scene.children.map((m) => m.material)).size, 1)
})

test('Flags · dyes are cloth in daylight, neither black nor pure', () => {
  for (const [name, { dyes, cuts, badge }] of Object.entries(designs))
    for (const dye of dyes.slice(0, cuts ? 3 : badge ? 2 : 1)) {
      const rgb = [dye >> 16, (dye >> 8) & 255, dye & 255]
      assert.ok(Math.min(...rgb) >= 24 && Math.max(...rgb) < 240, name)
    }
})
