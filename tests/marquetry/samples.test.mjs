import { test } from 'node:test'
import assert from 'node:assert/strict'
import { finder, mixer } from '../../src/marquetry/samples.ts'

// A ball of samples, and corners on it.
const random = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0), seed / 2 ** 32)
const next = random(7)
const onBall = (many) =>
  Array.from({ length: many }, () => {
    const z = 2 * next() - 1,
      a = 6.2832 * next(),
      r = Math.sqrt(1 - z * z)
    return [r * Math.cos(a), z, r * Math.sin(a)]
  })
const size = [0.5, 0.8, 0.5]
const dots = onBall(4000)
const samples = {
  places: Float32Array.from(dots.flat()),
  ways: Float32Array.from(dots.flat()),
  space: 0.03,
}
const mix = (many) => ({
  samples: new Uint32Array(3 * many),
  second: new Uint8Array(many),
  third: new Uint8Array(many),
})
const far = (i, [x, y, z]) => {
  const [a, b, c] = dots[i]
  const bent = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2
  return (
    ((a - x) * size[0]) ** 2 +
    ((b - y) * size[1]) ** 2 +
    ((c - z) * size[2]) ** 2 +
    (1.5 * samples.space) ** 2 * bent
  )
}

test('A corner finds the three samples nearest to it', () => {
  const find = finder(samples, size)
  const corners = onBall(300)
  const out = mix(300)
  corners.forEach((corner, i) => find(corner, corner, out, i))
  corners.forEach((corner, i) => {
    const best = dots.map((_, k) => k).sort((a, b) => far(a, corner) - far(b, corner))
    assert.deepEqual([...out.samples.subarray(3 * i, 3 * i + 3)], best.slice(0, 3))
    assert.ok(out.second[i] >= out.third[i] && out.second[i] + out.third[i] <= 42)
  })
})

test('What changes slowly over a shape is mixed closely and without steps', () => {
  const find = finder(samples, size)
  const light = dots.map(([x, y]) => 1 + 0.5 * x + 0.3 * y)
  const out = mix(1)
  const read = (corner) => {
    find(corner, corner, out, 0)
    const [a, b, c] = out.samples
    const [v, w] = [out.second[0] / 63, out.third[0] / 63]
    return (1 - v - w) * light[a] + v * light[b] + w * light[c]
  }
  let last
  for (let a = 0; a < 1; a += 0.0005) {
    const corner = [Math.cos(a), 0, Math.sin(a)]
    const now = read(corner)
    assert.ok(Math.abs(now - (1 + 0.5 * corner[0])) < 0.04)
    if (last !== undefined) assert.ok(Math.abs(now - last) < 0.02)
    last = now
  }
})

test('A thin sheet has two sides, and a corner far from all samples still gets some', () => {
  const places = [],
    ways = []
  for (const way of [1, -1])
    for (let i = 0; i < 100; i++) {
      places.push(i % 10, 0, Math.floor(i / 10))
      ways.push(0, way, 0)
    }
  const find = finder(
    { places: Float32Array.from(places), ways: Float32Array.from(ways), space: 1 },
    [1, 1, 1],
  )
  const out = mix(3)
  find([4.2, 0, 4.3], [0, 1, 0], out, 0)
  find([4.2, 0, 4.3], [0, -1, 0], out, 1)
  find([500, 0, 500], [0, 1, 0], out, 2)
  assert.ok(out.samples.subarray(0, 3).every((i) => i < 100))
  assert.ok(out.samples.subarray(3, 6).every((i) => i >= 100))
  assert.equal(out.samples[6], 99)
})

test('The words of a vertex say which samples it mixes, near and rough', () => {
  const rough = onBall(300)
  const roughly = {
    places: Float32Array.from(rough.flat()),
    ways: Float32Array.from(rough.flat()),
    space: 0.2,
  }
  const fields = [
    { name: 'position', word: 0, type: 'float', one: 1 },
    { name: 'normal', word: 3, type: 'short', one: 32767 },
  ]
  const mix = mixer({ near: samples, rough: roughly, size }, { fields })
  const corners = onBall(500)
  const rows = new Uint8Array(32 * 500),
    view = new DataView(rows.buffer)
  corners.forEach((corner, i) =>
    corner.forEach((v, k) => {
      view.setFloat32(32 * i + 4 * k, v, true)
      view.setInt16(32 * i + 12 + 2 * k, Math.round(32767 * v), true)
    }),
  )
  const words = mix(rows, 32)
  const [near, far] = [finder(samples, size), finder(roughly, size)]
  const out = { samples: new Uint32Array(3), second: new Uint8Array(1), third: new Uint8Array(1) }
  for (let i = 0; i < 500; i++) {
    const [a, b, c, d] = words.subarray(4 * i, 4 * i + 4)
    const [place, way] = [
      [0, 1, 2].map((k) => view.getFloat32(32 * i + 4 * k, true)),
      [0, 1, 2].map((k) => view.getInt16(32 * i + 12 + 2 * k, true)),
    ]
    const long = Math.hypot(...way)
    const plain = way.map((v) => v / long)
    near(place, plain, out, 0)
    const low = 2 ** 20 - 1
    assert.deepEqual([a & low, b & low, c & low], [...out.samples])
    assert.deepEqual([(a >>> 20) & 63, a >>> 26], [out.second[0], out.third[0]])
    // Rough ones are those of the nearest near sample.
    const beside = dots[a & low]
    assert.equal(d >>> 30, 1)
    far(Float32Array.from(beside), Float32Array.from(beside), out, 0)
    assert.deepEqual(
      [d & 16383, (d >>> 14) & 16383, (c >>> 20) | (((d >>> 28) & 3) << 12)],
      [...out.samples],
    )
    assert.deepEqual([(b >>> 20) & 63, b >>> 26], [out.second[0], out.third[0]])
  }
  // A step of a shape has some ten pieces of 100 corners, and a view asks for hundreds of steps.
  const begun = performance.now()
  for (let k = 0; k < 40; k++) mix(rows, 32)
  const each = (performance.now() - begun) / 20000
  console.log(`${(1000 * each).toFixed(2)} microseconds a corner`)
  assert.ok(each < 0.05)
})

test('A corner on a large flat face names it, whatever stands beside it', () => {
  // The top of a slab, 20 spots a metre, and a wall that stands on it.
  const flats = Float32Array.from(
    [
      [0, 1, 0, 0.2, 20, 0, 0, 160, 0, 0, 20, 70, 320, 140],
      [0, 0, 1, -3, 20, 0, 0, 160, 0, 20, 0, -4, 320, 60],
    ].flat(),
  )
  const some = {
    places: Float32Array.from([0, 0.2, 0, 1, 0.2, 1]),
    ways: Float32Array.from([0, 1, 0, 0, 1, 0]),
    space: 0.5,
  }
  const fields = [
    { name: 'position', word: 0, type: 'float', one: 1 },
    { name: 'normal', word: 3, type: 'float', one: 1 },
  ]
  const mix = mixer({ near: some, rough: some, flats, size: [1, 1, 1] }, { fields })
  const faceOf = (...numbers) => {
    const words = mix(new Uint8Array(Float32Array.from([...numbers, 0, 0]).buffer), 32)
    return words[3] >>> 30 === 2 ? words[2] & (2 ** 20 - 1) : -1
  }
  assert.equal(faceOf(1, 0.2, 1, 0, 1, 0), 0)
  // Paving lies a little higher here and there, and leans.
  assert.equal(faceOf(1, 0.215, 1, 0.02, 1, 0.01), 0)
  assert.equal(faceOf(1, 1, -3, 0, 0, 1), 1)
  // Beyond its end, above it, and looking down.
  assert.equal(faceOf(9, 0.2, 1, 0, 1, 0), -1)
  assert.equal(faceOf(1, 0.4, 1, 0, 1, 0), -1)
  assert.equal(faceOf(1, 0.2, 1, 0, -1, 0), -1)
})
