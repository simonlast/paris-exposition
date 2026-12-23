import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { gunzipSync } from 'node:zlib'
import { clothKind, keepCloth, unpackCloth } from '../src/flags/cloth.ts'
import { squeeze, unsqueeze } from '../src/flags/squeeze.ts'
import { fly, flown, hoistFlags, sheets } from '../src/flags/index.ts'
import { designs } from '../src/flags/bunting.ts'
import { kinds } from '../tools/flags/kinds.mjs'

const file = gunzipSync(readFileSync(new URL('../src/flags/cloth.bin', import.meta.url)))
keepCloth(unpackCloth(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)))
const eye = new T.Vector3(0, 1.6, 0)
const poses = (scene) => scene.children.flatMap((m) => [...m.geometry.attributes.beat.array])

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

test('Flags · a packed net comes back to within its step', () => {
  const sizes = [21, 13, 32]
  const data = Float32Array.from(
    { length: 21 * 13 * 32 },
    (_, i) => Math.sin(i % 21) + 0.3 * Math.cos((i / 273) | 0),
  )
  const back = unsqueeze(squeeze(data, sizes, 0.003), sizes, 0.003)
  assert.ok(back.every((v, i) => Math.abs(v - data[i]) < 0.02))
})

test('Flags · the movement closes, and is that of cloth on a still day', () => {
  for (const name of Object.keys(sheets)) {
    const { nx, ny, fps, count, places } = clothKind(name)
    const points = (nx + 1) * (ny + 1)
    const speeds = []
    for (let f = 0; f < count; f++) {
      const [a, b] = [f, (f + 1) % count].map((k) => 4 * (k * points + nx))
      const step = [0, 1, 2].map(
        (e) => T.DataUtils.fromHalfFloat(places[b + e]) - T.DataUtils.fromHalfFloat(places[a + e]),
      )
      speeds.push(fps * Math.hypot(...step))
    }
    // The end runs on into the beginning like any other moment.
    assert.ok(speeds.at(-1) <= 1.5 * Math.max(...speeds.slice(0, -1)), name + ' jumps at its join')
    speeds.sort((a, b) => a - b)
    const usual = speeds[count >> 1]
    assert.ok(usual > 0.005 && usual < 1.2, `${name} moves at ${usual} m/s`)
    assert.ok(speeds.at(-1) < 7, `${name} flicks at ${speeds.at(-1)} m/s`)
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
  assert.notEqual(still[0], still[2])
  wave(12.3, eye)
  assert.notDeepEqual(poses(scene), still)
  wave(0, eye)
  assert.deepEqual(poses(scene), still)
  // One program for all of them.
  assert.equal(new Set(scene.children.map((m) => m.material.customProgramCacheKey())).size, 1)
})

test('Flags · dyes are cloth in daylight, neither black nor pure', () => {
  for (const [name, { dyes, cuts, badge }] of Object.entries(designs))
    for (const dye of dyes.slice(0, cuts ? 3 : badge ? 2 : 1)) {
      const rgb = [dye >> 16, (dye >> 8) & 255, dye & 255]
      assert.ok(Math.min(...rgb) >= 24 && Math.max(...rgb) < 240, name)
    }
})
