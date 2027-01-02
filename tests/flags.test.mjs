import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { gunzipSync } from 'node:zlib'
import { clothKind, hands, keepCloth, unpackCloth } from '../src/kit/flags/cloth.ts'
import { net } from '../src/kit/flags/net.ts'
import { readyIn } from '../src/marquetry/ready.ts'
import { squeeze, unsqueeze } from '../src/kit/flags/squeeze.ts'
import { fly, flown, hoistFlags, sheets } from '../src/kit/flags/index.ts'
import { designs } from '../src/kit/flags/bunting.ts'
import { moment, stretch } from '../src/kit/flags/breeze.ts'
import { kinds, quiet } from '../tools/flags/kinds.mjs'

const file = gunzipSync(readFileSync(new URL('../src/kit/flags/cloth.bin', import.meta.url)))
const packed = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
keepCloth(unpackCloth(packed))
const poses = (scene) =>
  scene.children.flatMap(({ material }) => {
    const shader = { ...T.ShaderLib.standard, uniforms: {} }
    material.onBeforeCompile(shader)
    return [...shader.uniforms.beats.value]
  })

test('Flags · those who share the unpacking bring every kind once', () => {
  const parts = Array.from({ length: hands }, (_, hand) => unpackCloth(packed, hand))
  const names = parts.flatMap((part) => part.map(([name]) => name))
  assert.deepEqual(names.sort(), Object.keys(kinds).sort())
  const sizes = parts.map((part) => part.reduce((sum, [, { places }]) => sum + places.length, 0))
  assert.ok(Math.max(...sizes) < 1.2 * Math.min(...sizes), 'One has far more to do than another')
  for (const [name, kind] of parts.flat()) assert.deepEqual(kind.places, clothKind(name).places, name)
})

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

test('Flags · every recording closes, hangs still at its rests, and stirs a little between', () => {
  assert.deepEqual(quiet, [0, stretch])
  for (const name of Object.keys(sheets)) {
    const { nx, ny, fps, count, places } = clothKind(name)
    assert.equal(count, 2 * stretch * fps)
    const points = (nx + 1) * (ny + 1)
    const speeds = []
    for (let f = 0; f < count; f++) {
      let sum = 0
      for (let i = 0; i < points; i++) {
        const [a, b] = [f, (f + 1) % count].map((k) => 4 * (k * points + i))
        const step = [0, 1, 2].map(
          (e) => T.DataUtils.fromHalfFloat(places[b + e]) - T.DataUtils.fromHalfFloat(places[a + e]),
        )
        sum += (fps * Math.hypot(...step)) / points
      }
      speeds.push(sum)
    }
    // Mean speed of the cloth, in metres a second.
    for (const rest of quiet)
      assert.ok(speeds[rest * fps] < 0.08, `${name} rests at ${speeds[rest * fps]} m/s`)
    const most = Math.max(...speeds)
    assert.ok(most > 0.08 && most < 2, `${name} moves at ${most} m/s`)
  }
})

test('Flags · each hangs quite still, then a breeze stirs it, a moment after its neighbour', () => {
  const step = 0.05
  const starts = (begin, size, x, own) => {
    const list = []
    let still = 0,
      before = moment(0, begin, size, x, 0, own)
    assert.equal(before, begin)
    for (let k = 1; k < 600 / step; k++) {
      const now = moment(k * step, begin, size, x, 0, own)
      const rate = ((now - before) / step) * Math.sqrt(size)
      assert.ok(rate > -1e-6 && rate < 1.001, `begins at ${begin}, runs at ${rate}`)
      if (now === before) still++
      else if (still > 5 / step) list.push(k * step)
      if (now !== before) still = 0
      before = now
    }
    return list
  }
  for (const begin of [0, 3.8, 14.3, 14.4, 20.7, 28.7])
    for (const size of [0.5, 1, 1.8]) {
      const [here, next] = [starts(begin, size, 0, 1), starts(begin, size, 12, 2)]
      assert.ok(here.length >= 11, `${here.length} breezes in ten minutes`)
      const one = here[5]
      assert.ok(next.some((t) => Math.abs(t - one) > 0.2 && Math.abs(t - one) < 7))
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
  wave(0)
  const still = poses(scene)
  assert.notEqual(still[0], still[2])
  wave(12.3)
  assert.notDeepEqual(poses(scene), still)
  wave(0)
  assert.deepEqual(poses(scene), still)
  // One program and one list for all of them: only what is the same for all draws is repeated with them. Each flag
  // has a place of its own in it.
  const lists = scene.children.map((m) => m.userData.beats)
  assert.equal(new Set(lists).size, 1)
  assert.equal(lists[0].value.length, 2 * 3)
  const mine = scene.children.flatMap(({ geometry }) =>
    Array.from(
      { length: geometry.attributes.sewn.count },
      (_, i) => geometry.attributes.sewn.getW(i) >> 1,
    ),
  )
  assert.deepEqual(mine.sort(), [0, 1, 2])
  assert.equal(new Set(scene.children.map((m) => m.material.customProgramCacheKey())).size, 1)
})

test('Flags · dyes are cloth in daylight, neither black nor pure', () => {
  for (const [name, { dyes, cuts, badge }] of Object.entries(designs))
    for (const dye of dyes.slice(0, cuts ? 3 : badge ? 2 : 1)) {
      const rgb = [dye >> 16, (dye >> 8) & 255, dye & 255]
      assert.ok(Math.min(...rgb) >= 24 && Math.max(...rgb) < 240, name)
    }
})

test('Flags · each level has the whole cloth, in patches that reach as far as the wind takes them', () => {
  const kind = clothKind('swallow')
  const { shape, whole } = net(kind)
  const g = whole()
  // Every square of the recording is there once, also where the net ends within a patch.
  const { uv } = g.attributes,
    squares = new Map()
  for (let c = 0; c < g.index.count; c += 3) {
    const at = [0, 1, 2].map((k) => g.index.getX(c + k))
    const [x, y] = [
      at.map((v) => Math.round(uv.getX(v) * kind.nx)),
      at.map((v) => Math.round(uv.getY(v) * kind.ny)),
    ]
    if (!((x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]))) continue
    const key = [Math.min(...x), Math.min(...y)].join()
    squares.set(key, (squares.get(key) ?? 0) + 1)
  }
  assert.equal(squares.size, kind.nx * kind.ny)
  assert.ok([...squares.values()].every((n) => n === 2))
  assert.ok(readyIn(shape).head.length)
})
