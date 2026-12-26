import { test } from 'node:test'
import assert from 'node:assert/strict'
import { finder, mixer, nameOf, roundest } from '../../src/marquetry/samples.ts'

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
const patches = [...Array(Math.ceil(dots.length / 256)).keys()]
const samples = {
  level: 0,
  patches,
  places: Float32Array.from(dots.flat()),
  ways: Float32Array.from(dots.flat()),
  space: 0.03,
}
const finderOf = (...some) => {
  const found = finder(dots.length, size)
  for (const one of some) found.learn(one)
  return found.find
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
  const find = finderOf(samples)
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
  const find = finderOf(samples)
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
  const { find, learn } = finder(200, [1, 1, 1])
  learn({
    level: 0,
    patches: [0],
    places: Float32Array.from(places),
    ways: Float32Array.from(ways),
    space: 1,
  })
  const out = mix(3)
  find([4.2, 0, 4.3], [0, 1, 0], out, 0)
  find([4.2, 0, 4.3], [0, -1, 0], out, 1)
  find([500, 0, 500], [0, 1, 0], out, 2)
  assert.ok(out.samples.subarray(0, 3).every((i) => i < 100))
  assert.ok(out.samples.subarray(3, 6).every((i) => i >= 100))
  assert.equal(out.samples[6], 99)
})

// Every level of the ball: what stands for four samples in a row lies between them.
const levels = [0, 1, 2, 3, 4].map((level) => {
  const each = 4 ** level
  const list = Array.from({ length: Math.ceil(dots.length / each) }, (_, i) => {
    const some = dots.slice(each * i, each * (i + 1))
    return [0, 1, 2].map((k) => some.reduce((sum, dot) => sum + dot[k], 0) / some.length)
  }).flat()
  return {
    level,
    patches,
    places: Float32Array.from(list),
    ways: Float32Array.from(list),
    space: 0.03 * 2 ** level,
  }
})
test('Each patch is read as finely as it is known, and forgotten again', () => {
  const { find, learn, forget } = finder(dots.length, size)
  const part = ({ patches, ...rest }, some) => {
    const each = 3 * 4 ** (4 - rest.level)
    const cut = (list) =>
      Float32Array.from(some.flatMap((p) => [...list.slice(each * p, each * (p + 1))]))
    return { ...rest, patches: some, places: cut(rest.places), ways: cut(rest.ways) }
  }
  learn(levels[4], 'all')
  learn(part(levels[0], [2, 5]), 'near')
  learn(part(levels[2], [5, 7]), 'beside')
  const check = (levelOf) => {
    const all = patches.flatMap((p) => {
      const level = levelOf(p)
      const { places, space } = levels[level]
      return Array.from(
        { length: Math.ceil(Math.min(256, dots.length - 256 * p) / 4 ** level) },
        (_, k) => {
          const at = 3 * (p * 4 ** (4 - level) + k)
          return { name: 256 * p + k * 4 ** level, dot: [...places.slice(at, at + 3)], space }
        },
      )
    })
    const out = mix(1)
    for (const corner of onBall(200)) {
      find(corner, corner, out, 0)
      const far = ({ dot, space }) =>
        dot.reduce((sum, v, k) => sum + (v - corner[k]) ** 2 * (size[k] ** 2 + (1.5 * space) ** 2), 0)
      const known = new Set(all.map(({ name }) => name))
      assert.ok(out.samples.every((name) => known.has(name)))
      // One is only looked for some of its own distances away.
      const [best] = all.toSorted((a, b) => far(a) - far(b))
      if (far(best) < (4 * best.space) ** 2) assert.equal(out.samples[0], best.name)
    }
  }
  check((p) => (p === 2 || p === 5 ? 0 : p === 7 ? 2 : 4))
  forget('near')
  check((p) => (p === 5 || p === 7 ? 2 : 4))
})

test('The words of a vertex say which samples it mixes', () => {
  const fields = [
    { name: 'position', word: 0, type: 'float', one: 1 },
    { name: 'normal', word: 3, type: 'short', one: 32767 },
  ]
  const { learn, mix } = mixer({ many: dots.length, size }, { fields })
  const corners = onBall(500)
  const rows = new Uint8Array(32 * 500),
    view = new DataView(rows.buffer)
  corners.forEach((corner, i) =>
    corner.forEach((v, k) => {
      view.setFloat32(32 * i + 4 * k, v, true)
      view.setInt16(32 * i + 12 + 2 * k, Math.round(32767 * v), true)
    }),
  )
  assert.ok(mix(rows, 32).every((word) => !word))
  learn(samples)
  const words = mix(rows, 32)
  const find = finderOf(samples)
  const out = { samples: new Uint32Array(3), second: new Uint8Array(1), third: new Uint8Array(1) }
  for (let i = 0; i < 500; i++) {
    const [a, b, c, d] = words.subarray(4 * i, 4 * i + 4)
    const [place, way] = [
      [0, 1, 2].map((k) => view.getFloat32(32 * i + 4 * k, true)),
      [0, 1, 2].map((k) => view.getInt16(32 * i + 12 + 2 * k, true)),
    ]
    const long = Math.hypot(...way)
    const plain = way.map((v) => v / long)
    find(place, plain, out, 0)
    const low = 2 ** 24 - 1
    assert.deepEqual([a & low, b & low, c & low, d], [...out.samples, 0])
    assert.deepEqual([a >>> 30, (a >>> 24) & 63, b >>> 24], [1, out.second[0], out.third[0]])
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
    level: 0,
    patches: [0],
    places: Float32Array.from([0, 0.2, 0, 1, 0.2, 1]),
    ways: Float32Array.from([0, 1, 0, 0, 1, 0]),
    space: 0.5,
  }
  const fields = [
    { name: 'position', word: 0, type: 'float', one: 1 },
    { name: 'normal', word: 3, type: 'float', one: 1 },
  ]
  const { learn, face, mix } = mixer({ many: 2, faces: 2, size: [1, 1, 1] }, { fields })
  learn(some)
  face({ ids: [0, 1], numbers: flats })
  const faceOf = (...numbers) => {
    const words = mix(new Uint8Array(Float32Array.from([...numbers, 0, 0]).buffer), 32)
    return words[0] >>> 30 === 2 ? words[3] : -1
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

test('Boards that touch each keep their picture', () => {
  // Three boards side by side, a metre high and 0.2 wide, that look along z.
  const board = (x) => [0, 0, 1, 0, 20, 0, 0, -20 * x, 0, 20, 0, 0, 4, 20]
  const fields = [
    { name: 'position', word: 0, type: 'float', one: 1 },
    { name: 'normal', word: 3, type: 'float', one: 1 },
  ]
  const { learn, face, mix } = mixer({ many: 1, faces: 3, size: [1, 1, 1] }, { fields })
  learn({
    level: 0,
    patches: [0],
    places: Float32Array.from([0, 0, 0]),
    ways: Float32Array.from([0, 0, 1]),
    space: 0.5,
  })
  face({ ids: [0, 1, 2], numbers: Float32Array.from([0, 0.2, 0.4].flatMap(board)) })
  const rows = [],
    corners = []
  for (const x of [0, 0.2, 0.4]) {
    const v = rows.length
    for (const [i, y] of [
      [0, 0],
      [0.2, 0],
      [0.2, 1],
      [0, 1],
    ])
      rows.push([x + i, y, 0, 0, 0, 1, 0, 0])
    corners.push(v, v + 1, v + 2, v, v + 2, v + 3)
  }
  const words = mix(new Uint8Array(Float32Array.from(rows.flat()).buffer), 32, corners)
  const faces = rows.map((_, v) => (words[4 * v] >>> 30 === 2 ? words[4 * v + 3] : -1))
  assert.deepEqual(faces, [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2])
})

test('A face of many kilometres is found as quickly as a small one', () => {
  const many = 256
  const layout = {
    fields: [
      { name: 'position', word: 0, size: 3, type: 'float', one: 1 },
      { name: 'normal', word: 3, size: 3, type: 'float', one: 1 },
    ],
  }
  const { learn, face, mix } = mixer({ many, size: [1, 1, 1], faces: 2 }, layout)
  const places = new Float32Array(3 * many).map(() => 100 * next())
  const ways = Float32Array.from({ length: 3 * many }, (_, i) => +(i % 3 === 1))
  learn({ level: 0, patches: [0], places, ways, space: 1 })
  // Level ground 12 km wide with 80 cm spots, and a slab a metre above it.
  const ground = [0, 1, 0, 0, 1.25, 0, 0, 7500, 0, 0, 1.25, 7500, 15000, 15000]
  const slab = [0, 1, 0, 1, 1.25, 0, 0, 0, 0, 0, 1.25, 0, 5, 5]
  const start = performance.now()
  face({ ids: [0, 1], numbers: Float32Array.from([...ground, ...slab]) })
  assert.ok(performance.now() - start < 200)
  const corners = Float32Array.from([
    ...[-5999, 0, 5999, 0, 1, 0],
    ...[2, 1, 2, 0, 1, 0],
    ...[2, 0.5, 2, 0, 1, 0],
    ...[2, 0, 2, 1, 0, 0],
  ])
  const words = mix(new Uint8Array(corners.buffer), 24)
  const faces = [0, 1, 2, 3].map((i) => (words[4 * i] >>> 30 === 2 ? words[4 * i + 3] : -1))
  assert.deepEqual(faces, [0, 1, -1, -1])
})

test('A corner of a face that bends is known by its place and its way', () => {
  const { learn, face, mix } = mixer(
    { many: 1, size: [1, 1, 1] },
    {
      fields: [
        { name: 'position', word: 0, type: 'float', one: 1 },
        { name: 'normal', word: 3, type: 'byte', one: 127 },
      ],
    },
  )
  learn({
    level: 0,
    patches: [0],
    places: new Float32Array(3),
    ways: Float32Array.of(0, 1, 0),
    space: 1,
  })
  // A ring round z whose corners share their places with the edge of something else.
  const corners = [
    [[1, 0, 0], [1, 0, 0], 0],
    [[-0, 1, 0.3], [0, 1, 0], 0.25],
    [[-1, 0, 0.1], [-1, 0, 0], 0.5],
  ]
  const bent = {
    names: Uint32Array.from(corners, ([place]) => nameOf(place)),
    faces: Uint32Array.of(2, 2, 2),
    ways: Float32Array.from(corners.flatMap(([, way]) => way)),
    rounds: Uint16Array.from(corners, ([, , round]) => Math.round(round * roundest)),
  }
  // Its own numbers must not catch every corner.
  const numbers = Float32Array.of(0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 9, 9)
  face({ ids: [2], numbers, bent })
  const asked = [...corners, [[1, 0, 0], [0, 0, 1], -1], [[0, 0, 0], [1, 0, 0], -1]]
  const rows = new Uint8Array(16 * asked.length)
  asked.forEach(([place, way], i) => {
    const view = new DataView(rows.buffer, 16 * i)
    // Pieces round a little.
    place.forEach((v, k) => view.setFloat32(4 * k, v - 0.0001, true))
    way.forEach((v, k) => view.setInt8(12 + k, 127 * v))
  })
  const words = mix(rows, 16)
  asked.forEach(([, , round], i) => {
    assert.equal(words[4 * i] >>> 30, round < 0 ? 1 : 2)
    if (round < 0) return
    assert.equal(words[4 * i + 3] & (2 ** 18 - 1), 2)
    assert.ok(Math.abs((words[4 * i + 3] >>> 18) / roundest - round) < 1e-4)
  })
  // pack.py makes the same names.
  assert.deepEqual(
    [
      [0, -0, 1.5001],
      [-3.2505, 0.0011, 70.0013],
    ].map(nameOf),
    [3842355495, 4059453529],
  )
})

test('Bent faces are learnt in parts, and where two meet the first has the corner', () => {
  const layout = {
    fields: [
      { name: 'position', word: 0, type: 'float', one: 1 },
      { name: 'normal', word: 3, type: 'byte', one: 127 },
    ],
  }
  const samples = {
    ...{ level: 0, patches: [0], space: 1 },
    ...{ places: new Float32Array(3), ways: Float32Array.of(0, 1, 0) },
  }
  // Four strips of 1,500 corners each, which share those between them.
  const place = (i) => [i % 50, 0.01 * (i % 7), Math.floor(i / 50)]
  const parts = [0, 1, 2, 3].map((face) => {
    const some = Array.from({ length: 1500 }, (_, i) => place(1450 * face + i))
    return {
      names: Uint32Array.from(some, nameOf),
      faces: new Uint32Array(1500).fill(face),
      ways: Float32Array.from(some.flatMap(() => [0, 1, 0])),
      rounds: new Uint16Array(1500),
    }
  })
  const rows = new Uint8Array(16 * 5850)
  const view = new DataView(rows.buffer)
  for (let i = 0; i < 5850; i++) {
    place(i).forEach((v, k) => view.setFloat32(16 * i + 4 * k, v, true))
    view.setInt8(16 * i + 13, 127)
  }
  for (const order of [
    [0, 1, 2, 3],
    [3, 1, 0, 2],
  ]) {
    const { learn, face, mix } = mixer({ many: 1, size: [1, 1, 1] }, layout)
    learn(samples)
    for (const part of order) face({ ids: [], numbers: new Float32Array(), bent: parts[part] })
    const words = mix(rows, 16)
    for (let i = 0; i < 5850; i++) {
      assert.equal(words[4 * i] >>> 30, 2)
      assert.equal(words[4 * i + 3], Math.max(0, Math.ceil((i - 49) / 1450) - 1), 'corner ' + i)
    }
  }
})

test('What a corner finds hangs neither on the corner before it nor on what lies far away', () => {
  const coarse = { ...levels[2], patches }
  const some = { ...samples, patches: [0, 1, 2], places: samples.places.slice(0, 3 * 768) }
  some.ways = some.places
  const find = finderOf(coarse, some)
  const corners = [...onBall(400), ...onBall(20).map((p) => p.map((v) => 3 * v))]
  const [one, other] = [mix(corners.length), mix(corners.length)]
  corners.forEach((p, i) => find(p, p, one, i))
  for (let i = corners.length - 1; i >= 0; i--) find(corners[i], corners[i], other, i)
  assert.deepEqual(one, other)
  // Each by a finder that was never asked before.
  corners.forEach((p, i) => i % 40 || finderOf(coarse, some)(p, p, other, i))
  assert.deepEqual(one, other)
})

test('A piece is only mixed again if something changed near it', () => {
  // Ground of 16 by 16 patches with a step in it, and pieces of nine corners. Patches come and go at three levels.
  const across = 16,
    next = random(3)
  const heightOf = (x) => (x > 20 ? 0.4 : 0) + 0.1 * Math.sin(x)
  const level = (patches, level) => {
    const places = [],
      ways = []
    for (const patch of patches)
      for (let k = 0; k < 256; k += 4 ** level) {
        // Coarser ones lie elsewhere than the finer.
        const wide = 16 / 2 ** level,
          at = k / 4 ** level
        const x = ((patch % across) + ((at % wide) + 0.5) / wide) * 4
        places.push(
          x,
          heightOf(x),
          (Math.floor(patch / across) + (Math.floor(at / wide) + 0.5) / wide) * 4,
        )
        ways.push(0, 1, 0)
      }
    return { level, patches, places: Float32Array.from(places), ways, space: 0.25 * 2 ** level }
  }
  const layout = {
    fields: [
      { name: 'position', word: 0, type: 'float', one: 1 },
      { name: 'normal', word: 3, type: 'float', one: 1 },
    ],
  }
  const known = mixer({ many: 256 * across ** 2, size: [1, 1, 1] }, layout)
  // Some lie a little beyond the samples, and some far from all.
  const pieces = Array.from({ length: 300 }, () => {
    const [x, z] = [80 * next() - 4, 80 * next() - 4]
    const rows = Array.from({ length: 9 }, (_, i) => {
      const u = x + (i % 3) * 0.4
      return [u, heightOf(u), z + Math.floor(i / 3) * 0.4, 0, 1, 0]
    })
    return new Uint8Array(Float32Array.from(rows.flat()).buffer)
  })
  const mixAll = () =>
    pieces.map((rows) => {
      const words = known.mix(rows, 24)
      return { words, extents: [known.extent()], since: known.changed() }
    })
  let was = mixAll()
  const all = [...Array(across ** 2).keys()]
  let spared = 0
  const look = () => {
    const now = mixAll()
    now.forEach(({ words }, i) => {
      if (known.touched(was[i].extents, was[i].since)) return
      spared++
      assert.deepEqual(words, was[i].words)
    })
    was = now
  }
  known.learn(
    level(
      all.filter((patch) => patch % across > 1),
      4,
    ),
    'all',
  )
  look()
  assert.equal(spared, 0)
  for (let turn = 0; turn < 24; turn++) {
    if (turn > 5) known.forget('cell ' + (turn - 6))
    const from = [Math.floor(13 * next()), Math.floor(13 * next())]
    const some = all.filter((patch) =>
      [patch % across, Math.floor(patch / across)].every((v, k) => v >= from[k] && v < from[k] + 3),
    )
    known.learn(level(some, turn % 3), 'cell ' + turn)
    look()
  }
  assert.ok(spared > 24 * 300 * 0.6, `${spared} spared`)
})
