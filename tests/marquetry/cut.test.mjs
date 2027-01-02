import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clusters,
  cut,
  fewest,
  keeps,
  leastCovered,
  mostBeyond,
  ready,
} from '../../src/marquetry/cut.ts'
import * as T from 'three'
import { chosen, measured } from '../../src/marquetry/measure.ts'
import { readPieces } from '../../src/marquetry/file.ts'
import { cutShape, jobOf } from '../../src/marquetry/shape.ts'
import { sheetOf } from '../../src/marquetry/sheet.ts'

await ready
// A bumpy closed ring, so that every edge must have a triangle on both sides.
function ring(n, m) {
  const position = [],
    normal = [],
    index = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = (2 * Math.PI * i) / n,
        b = (2 * Math.PI * j) / m
      const r = 1 + 0.05 * Math.sin(13 * a) * Math.sin(5 * b)
      position.push(
        (4 + r * Math.cos(b)) * Math.cos(a),
        r * Math.sin(b),
        (4 + r * Math.cos(b)) * Math.sin(a),
      )
      normal.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a))
      const at = (x, y) => (x % n) * m + (y % m)
      index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1))
    }
  return [new Float32Array(position), new Uint32Array(index), new Float32Array(normal)]
}
const [position, index, normal] = ring(400, 100)
const shape = clusters(position, index, normal, [0.02, 0.02, 0.02])
const drawn = (eye, slope) => {
  const corners = []
  cut(shape, ...eye, slope, (i) =>
    corners.push(...shape.index.subarray(shape.first[i], shape.first[i] + shape.count[i])),
  )
  return corners
}

test('Close up, a shape cut in pieces is the whole shape', () => {
  assert.equal(drawn([4, 0, 0], 1e-12).length, index.length)
})

test('Any mix of steps closes without a gap', () => {
  for (const [eye, slope] of [
    [[5.2, 0, 0], 0.0005],
    [[5.2, 0, 0], 0.003],
    [[9, 3, 2], 0.002],
    [[30, 5, 0], 0.001],
  ]) {
    const edges = new Map()
    const corners = drawn(eye, slope)
    for (let t = 0; t < corners.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const a = corners[t + k],
          b = corners[t + ((k + 1) % 3)]
        const e = `${Math.min(a, b)},${Math.max(a, b)}`
        edges.set(e, (edges.get(e) ?? 0) + (a < b ? 1 : -1))
      }
    assert.equal([...edges.values()].filter((n) => n).length, 0)
  }
})

test('Triangles follow the distance', () => {
  const near = drawn([5.2, 0, 0], 0.0004).length,
    far = drawn([60, 0, 0], 0.0004).length
  assert.ok(far < near / 4, `${near / 3} near, ${far / 3} far`)
  assert.ok(far > 0)
})

test('A flat sheet with a front and a back keeps its outline', () => {
  const position = [],
    index = []
  const n = 60
  for (let back = 0; back < 2; back++)
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) position.push(i / n, 0, j / n)
  const at = (back, i, j) => back * (n + 1) ** 2 + i * (n + 1) + j
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [a, b, c, d] = [
        [i, j],
        [i, j + 1],
        [i + 1, j],
        [i + 1, j + 1],
      ]
      index.push(at(0, ...a), at(0, ...b), at(0, ...c), at(0, ...c), at(0, ...b), at(0, ...d))
      index.push(at(1, ...a), at(1, ...c), at(1, ...b), at(1, ...c), at(1, ...d), at(1, ...b))
    }
  const sheet = clusters(new Float32Array(position), new Uint32Array(index), new Float32Array(0), [])
  let area = 0,
    corners = 0
  cut(sheet, 0.5, 1, 0.5, 0.01, (i) => {
    for (let t = sheet.first[i]; t < sheet.first[i] + sheet.count[i]; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => 3 * sheet.index[t + k])
      const u = [position[b] - position[a], position[b + 2] - position[a + 2]]
      const v = [position[c] - position[a], position[c + 2] - position[a + 2]]
      area += Math.abs(u[0] * v[1] - u[1] * v[0]) / 2
      corners += 3
    }
  })
  assert.ok(Math.abs(area - 2) < 1e-4, `area ${area}`)
  assert.ok(corners < index.length / 4, `corners ${corners} of ${index.length}`)
})

test('A lawn of loose blades does not go bald far off', () => {
  const position = [],
    index = []
  let seed = 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Eight blades to a square decimetre, each of two triangles.
  for (let i = 0; i < 12800; i++) {
    const [x, z, turn, wide, tall] = [
      4 * random(),
      4 * random(),
      6.3 * random(),
      0.002,
      0.03 + 0.02 * random(),
    ]
    const [dx, dz] = [wide * Math.cos(turn), wide * Math.sin(turn)]
    const at = position.length / 3
    position.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dx, tall, z - dz, x + dx, tall, z + dz)
    index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3)
  }
  const corners = new Uint32Array(index)
  const lawn = clusters(
    new Float32Array(position),
    corners,
    new Float32Array(position.length),
    [0, 0, 0],
    [0, 0, 0],
    true,
    true,
  )
  const p = [...position]
  // Vertices added for blades that grew.
  for (const n of lawn.stand) p.push(n)
  const area = (list) => {
    let sum = 0
    for (let t = 0; t < list.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => new Array(3).fill(0).map((_, j) => p[3 * list[t + k] + j]))
      const [u, v] = [b.map((n, k) => n - a[k]), c.map((n, k) => n - a[k])]
      sum +=
        Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
    }
    return sum
  }
  const all = area(index)
  let last = Infinity
  for (const away of [5, 10, 20, 40, 80]) {
    const list = []
    cut(lawn, 2, 0, 2 + away, 0.5 / 1250, (i) =>
      list.push(...lawn.index.subarray(lawn.first[i], lawn.first[i] + lawn.count[i])),
    )
    const share = area(list) / all
    assert.ok(share > 0.85 && share < 1.15, `${share} of the blades at ${away} m`)
    assert.ok(list.length <= last)
    last = list.length
  }
  assert.ok(last < index.length / 4, `${last / 3} of ${index.length / 3} at 80 m`)
})

test('Loose bars grow no further out than their error tells', () => {
  // Three hundred thin boxes of four triangles each side, as the glazing of a shop.
  const position = [],
    index = []
  for (let n = 0; n < 300; n++) {
    const [x, z] = [(n % 20) * 0.3, Math.floor(n / 20) * 0.3]
    const from = position.length / 3
    for (let y = 0; y <= 4; y++)
      for (const [u, v] of [
        [0, 0],
        [0.02, 0],
        [0.02, 0.02],
        [0, 0.02],
      ])
        position.push(x + u, y, z + v)
    for (let y = 0; y < 4; y++)
      for (let k = 0; k < 4; k++) {
        const [a, b] = [from + 4 * y + k, from + 4 * y + ((k + 1) % 4)]
        index.push(a, a + 4, b, b, a + 4, b + 4)
      }
  }
  const p = new Float32Array(position)
  const bars = clusters(p, new Uint32Array(index), new Float32Array(p.length), [0, 0, 0])
  const given = p.length / 3
  bars.step.forEach((s, i) => {
    const error = s < 0 ? 0 : bars.steps[5 * s + 4]
    for (let k = bars.first[i]; k < bars.first[i] + bars.count[i]; k++) {
      const v = bars.index[k]
      const y = v < given ? p[3 * v + 1] : bars.stand[3 * (v - given) + 1]
      assert.ok(Math.max(-y, y - 4) <= 4 * error + 1e-4, `${y} with an error of ${error}`)
    }
  })
})

test('A sign keeps every letter that can be read', () => {
  // Forty boxes of 6 by 10 cm in rows, as raised letters, each a part of its own.
  const position = [],
    index = []
  for (let n = 0; n < 40; n++) {
    const [x, y] = [(n % 10) * 0.1, Math.floor(n / 10) * 0.2]
    const box = [
      [0, 0],
      [0.06, 0],
      [0.06, 0.1],
      [0, 0.1],
    ]
    const from = position.length / 3
    for (const z of [0, 0.015]) for (const [u, v] of box) position.push(x + u, y + v, z)
    index.push(4, 5, 6, 4, 6, 7)
    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4
      index.push(k, next, 4 + next, k, 4 + next, 4 + k)
    }
    for (let i = index.length - 30; i < index.length; i++) index[i] += from
  }
  const p = new Float32Array(position)
  const sign = clusters(p, new Uint32Array(index), new Float32Array(p.length), [0, 0, 0])
  const given = p.length / 3
  // At 100 m a letter is a dot and a half high. A missing one would still leave a gap.
  const letters = new Set()
  cut(sign, 0.5, 0.4, 100, 0.5 / 1400, (i) => {
    for (let k = sign.first[i]; k < sign.first[i] + sign.count[i]; k++) {
      const v = sign.index[k]
      const [x, y] = v < given ? p.subarray(3 * v) : sign.stand.slice(3 * (v - given))
      letters.add(10 * Math.floor((y + 0.05) / 0.2) + Math.floor((x + 0.02) / 0.1))
    }
  })
  assert.equal(letters.size, 40)
})

test('Petals only make room for petals, and steps are as far off as they look', () => {
  // A ball of leaves with one small petal to four of them.
  const position = [],
    index = [],
    colour = [],
    sorts = []
  let seed = 1
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let n = 0; n < 6000; n++) {
    const petal = n % 5 === 0,
      size = petal ? 0.006 : 0.015
    const middle = [0, 1, 2].map(() => chance() - 0.5)
    const [a, b] = [0, 1].map(() => [0, 1, 2].map(() => size * (chance() - 0.5)))
    const from = position.length / 3
    for (const [s, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      position.push(...middle.map((v, k) => v + s * a[k] + t * b[k]))
    index.push(from, from + 1, from + 2, from, from + 2, from + 3)
    for (let k = 0; k < 4; k++) {
      colour.push(petal ? 1 : 0)
      sorts.push(petal ? 3 : 0)
    }
  }
  const p = new Float32Array(position),
    c = new Float32Array(colour)
  const bed = clusters(p, new Uint32Array(index), c, [0], [8], true, true, sorts)
  const surface = (pieces) => {
    const sum = [0, 0]
    const at = (v) =>
      3 * v < p.length
        ? p.slice(3 * v, 3 * v + 3)
        : bed.stand.slice(3 * v - p.length, 3 * v - p.length + 3)
    for (const i of pieces)
      for (let k = bed.first[i]; k < bed.first[i] + bed.count[i]; k += 3) {
        const [a, b, d] = [0, 1, 2].map((j) => at(bed.index[k + j]))
        const [u, w] = [b.map((n, j) => n - a[j]), d.map((n, j) => n - a[j])]
        const v = bed.index[k]
        const petal = sorts[v < sorts.length ? v : bed.like[v - sorts.length]] ? 1 : 0
        sum[petal] +=
          Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2
      }
    return sum
  }
  const before = Float32Array.from(bed.steps)
  measured(bed, p, c, 1, [{ at: 0, weight: 1 }])
  // What was simpler before still is, so no part is drawn twice.
  const order = [...bed.steps.keys()].filter((i) => i % 5 === 4).sort((a, b) => before[a] - before[b])
  for (let i = 1; i < order.length; i++) assert.ok(bed.steps[order[i]] >= bed.steps[order[i - 1]])
  const [leaves, petals] = surface(chosen(bed, 0))
  const errors = order.map((i) => bed.steps[i])
  for (const share of [0.3, 0.6, 0.85]) {
    const pieces = chosen(bed, errors[Math.floor(share * errors.length)])
    const [l, q] = surface(pieces)
    assert.ok(Math.abs(l / leaves - 1) < 0.1, `${l / leaves} of the leaves`)
    assert.ok(Math.abs(q / petals - 1) < 0.1, `${q / petals} of the petals`)
  }
})

test('A town far off keeps its houses in place, and walls and roofs their own light', () => {
  const position = [],
    normal = [],
    index = []
  // Every side has corners of its own, as they face its way.
  const side = (...corners) => {
    const [a, b, c] = corners
    const [u, v] = [b, c].map((p) => p.map((n, k) => n - a[k]))
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const first = position.length / 3
    for (const p of corners) {
      position.push(...p)
      normal.push(...n.map((x) => x / Math.hypot(...n)))
    }
    for (let i = 2; i < corners.length; i++) index.push(first, first + i - 1, first + i)
  }
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 20; j++) {
      const high = 8 + ((7 * i + 11 * j) % 9)
      const at = (x, y, z) => [20 * i + 12 * x, y, 20 * j + 12 * z]
      const [top, ridge] = [high, high + 5]
      side(at(0, 0, 0), at(0, 0, 1), at(0, top, 1), at(0, top, 0))
      side(at(1, 0, 1), at(1, 0, 0), at(1, top, 0), at(1, top, 1))
      side(at(1, 0, 0), at(0, 0, 0), at(0, top, 0), at(0.5, ridge, 0), at(1, top, 0))
      side(at(0, 0, 1), at(1, 0, 1), at(1, top, 1), at(0.5, ridge, 1), at(0, top, 1))
      side(at(0, top, 0), at(0, top, 1), at(0.5, ridge, 1), at(0.5, ridge, 0))
      side(at(1, top, 1), at(1, top, 0), at(0.5, ridge, 0), at(0.5, ridge, 1))
    }
  const places = new Float32Array(position),
    light = new Float32Array(normal)
  const town = clusters(places, new Uint32Array(index), light, [0, 0, 0], [6, 6, 6])
  assert.ok(keeps(town, places).beyond <= mostBeyond)
  const given = places.length / 3
  const read = (v, own, added) =>
    [0, 1, 2].map((k) => (v < given ? own[3 * v + k] : added[3 * (v - given) + k]))
  const last = [...town.top].flatMap((i) => [
    ...town.index.subarray(town.first[i], town.first[i] + town.count[i]),
  ])
  // Half of what the whole covers takes this many.
  assert.ok(last.length <= index.length / 4, `${last.length} of ${index.length}`)
  // Seen from above, something stands in nearly every part of the town.
  const parts = new Set()
  let all = 0,
    wrong = 0
  for (let t = 0; t < last.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => read(last[t + k], places, town.stand))
    for (const p of [a, b, c]) parts.add(Math.floor(p[0] / 100) + ',' + Math.floor(p[2] / 100))
    const [u, v] = [b, c].map((p) => p.map((n, k) => n - a[k]))
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const area = Math.hypot(...n)
    all += 3 * area
    for (let k = 0; k < 3; k++) {
      const own = read(last[t + k], light, town.looks)
      if (own.reduce((sum, x, i) => sum + x * n[i], 0) < 0.5 * area) wrong += area
    }
  }
  assert.ok(parts.size >= 14, `${parts.size} of 16 parts`)
  assert.ok(wrong < 0.05 * all, `${((100 * wrong) / all).toFixed(1)} % is lit from elsewhere`)
})

test('Of a mass of leaves those go first that others hide, and a bunch holds whole leaves', () => {
  let seed = 1
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const position = [],
    index = []
  // Leaves all over a ball, laid like scales, and as many deep inside it.
  const leaves = 1200
  for (let i = 0; i < 2 * leaves; i++) {
    const y = 1 - (2 * ((i % leaves) + 0.5)) / leaves,
      turn = 2.39996 * (i % leaves),
      flat = Math.sqrt(1 - y * y)
    const out = [flat * Math.cos(turn), y, flat * Math.sin(turn)],
      far = i < leaves ? 1 - 0.03 * roll() : 0.5
    const long = Math.hypot(out[0], out[2]),
      right = [-out[2] / long, 0, out[0] / long]
    const up = [
      out[1] * right[2] - out[2] * right[1],
      out[2] * right[0] - out[0] * right[2],
      out[0] * right[1] - out[1] * right[0],
    ]
    const first = position.length / 3
    for (const [a, b] of [
      [-0.1, 0],
      [0, -0.1],
      [0.1, 0],
      [0, 0.1],
    ])
      position.push(...out.map((v, k) => far * v + a * right[k] + b * up[k]))
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const n = position.length / 3
  const shape = clusters(
    new Float32Array(position),
    new Uint32Array(index),
    new Float32Array(n),
    [0],
    [0],
    true,
    true,
    undefined,
    undefined,
    fewest,
  )
  const leafOf = (v) => Math.floor((v < n ? v : shape.like[v - n]) / 4)
  const errors = [...new Set(shape.steps.filter((_, i) => i % 5 === 4))].sort((a, b) => a - b)
  const left = (most) => {
    const found = new Set()
    for (const i of chosen(shape, most))
      for (let k = shape.first[i]; k < shape.first[i] + shape.count[i]; k++)
        found.add(leafOf(shape.index[k]))
    return [...found]
  }
  assert.equal(left(0).length, 2 * leaves)
  // Every second one would be as many from outside as from inside.
  const half = errors.map(left).find((some) => some.length <= 1.3 * leaves)
  const outer = half.filter((leaf) => leaf < leaves).length
  assert.ok(outer > 0.66 * half.length, `${outer} of ${half.length} leaves show`)
  for (const i of chosen(shape, 0)) {
    assert.ok(shape.count[i] <= 3 * 128)
    const own = new Map()
    for (let k = shape.first[i]; k < shape.first[i] + shape.count[i]; k++)
      own.set(leafOf(shape.index[k]), (own.get(leafOf(shape.index[k])) ?? 0) + 1)
    for (const corners of own.values()) assert.equal(corners, 6)
  }
})

// Wires of a sign: thin tubes that bend, half sunk into what they lie on, beside much that is large.
function tube(points, thick, around = 10) {
  const position = [],
    index = []
  points.forEach(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [u, v] = [(a[1] - b[1]) / long, (b[0] - a[0]) / long]
    for (let k = 0; k < around; k++) {
      const turn = (2 * Math.PI * k) / around
      const out = (thick / 2) * Math.cos(turn)
      position.push(x + u * out, y + v * out, (thick / 2) * Math.sin(turn))
      if (i + 1 === points.length) continue
      const [p, q] = [i * around + k, i * around + ((k + 1) % around)]
      index.push(p, p + around, q, q, p + around, q + around)
    }
  })
  return { position, index }
}
/** Which of the cells along a line are still covered, seen from the front. */
function covered(points, corners, at, wide, sunk) {
  const near = new Set()
  for (let t = 0; t < corners.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(corners[t + k]))
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if (!area) continue
    points.forEach(([x, y], i) => {
      // A dot of the picture is hit by whatever passes within half of it.
      for (const [dx, dy] of [
        [0, 0],
        [wide, 0],
        [-wide, 0],
        [0, wide],
        [0, -wide],
      ]) {
        const [u, v] = [x + dx, y + dy]
        const p = ((b[0] - u) * (c[1] - v) - (c[0] - u) * (b[1] - v)) / area,
          q = ((c[0] - u) * (a[1] - v) - (a[0] - u) * (c[1] - v)) / area
        if (p < 0 || q < 0 || p + q > 1) continue
        // What sank into the sign doesn't show.
        if (p * a[2] + q * b[2] + (1 - p - q) * c[2] > sunk) near.add(i)
      }
    })
  }
  return near.size / points.length
}
test('A wire keeps its line until it is thinner than a dot, alone and among large things', () => {
  // The round stroke of a letter D, a wire of a centimetre.
  const thick = 0.0104
  const points = Array.from({ length: 200 }, (_, i) => {
    const turn = Math.PI * (i / 199 - 0.5)
    return [0.3 * Math.cos(turn), 0.28 * Math.sin(turn)]
  })
  const alone = tube(points, thick)
  const among = { position: [...alone.position], index: [...alone.index] }
  for (let n = 0; n < 40; n++) {
    const from = among.position.length / 3
    const bar = tube(
      points.slice(0, 60).map(([x, y]) => [x + 2 + n, y]),
      0.1,
      24,
    )
    for (const v of bar.position) among.position.push(v)
    for (const v of bar.index) among.index.push(v + from)
  }
  for (const { position, index } of [alone, among]) {
    const p = new Float32Array(position)
    const all = clusters(p, new Uint32Array(index), new Float32Array(p.length), [0, 0, 0])
    const given = p.length / 3,
      own = alone.position.length / 3
    const at = (v) => (v < given ? p.subarray(3 * v, 3 * v + 3) : all.stand.subarray(3 * (v - given)))
    // So many dots wide is the wire, and a shape may be a dot and a half off.
    for (const [dots, least, off] of [
      [4, 0.98, 1.5],
      [2, 0.88, 1.5],
    ]) {
      const dot = thick / dots,
        corners = []
      cut(all, 0, 0, 1000, (off * dot) / 1000, (i) => {
        for (let k = all.first[i]; k < all.first[i] + all.count[i]; k += 3) {
          const some = all.index.subarray(k, k + 3)
          if ([...some].every((v) => (v < given ? v : all.like[v - given]) < own)) corners.push(...some)
        }
      })
      const left = covered(points, corners, at, dot / 4, thick / 4)
      assert.ok(left > least, `${dots} dots wide, ${Math.round(100 * left)} % of the line is left`)
    }
  }
})

test('A round thing with a picture on it gets simpler by degrees, and its edge stays round', async () => {
  const ball = new T.SphereGeometry(1, 96, 72)
  const { head } = await cutShape(jobOf(ball, 0, ball.index.count, 1, sheetOf(ball).layout))
  const shape = readPieces(head)
  // With a dot that is so large.
  const list = [0.002, 0.004, 0.008, 0.016, 0.032, 0.064].map((dot) =>
    chosen(shape, dot).reduce((sum, i) => sum + shape.count[i] / 3, 0),
  )
  // Each step has half the triangles of the one before, so between some of these sizes there is none.
  for (let i = 1; i < list.length; i++) assert.ok(list[i] <= list[i - 1], list.join(' '))
  for (let i = 2; i < list.length; i++) assert.ok(list[i] < 0.5 * list[i - 2], list.join(' '))
  // A ball of 2,000 triangles is off by a hundredth of its width at most, and one of 200 by a tenth.
  assert.ok(list[3] > 400 && list[5] > 100, list.join(' '))
})

test('A grille that is all thin edges gets as simple from afar as any other shape', () => {
  // Bars as thin as paper, folded back at their edges, which go over and under each other all over.
  const many = 24
  const at = (x, y) => y * (4 * many + 1) + x
  const wide = 4 * many + 1
  const position = new Float32Array(3 * wide * wide * 2)
  for (let side = 0; side < 2; side++)
    for (let y = 0; y < wide; y++)
      for (let x = 0; x < wide; x++)
        position.set([x / 100, y / 100, side * 1e-4], 3 * (side * wide * wide + at(x, y)))
  const index = []
  const open = (x, y) => x % 4 > 1 && y % 4 > 1
  for (let y = 0; y < wide - 1; y++)
    for (let x = 0; x < wide - 1; x++) {
      if (open(x, y)) continue
      const [a, b, c, d] = [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)]
      index.push(a, b, d, a, d, c)
    }
  // Both sides share their corners, as a fold does.
  const both = index.concat(
    Array.from({ length: index.length / 3 }, (_, t) => [
      index[3 * t],
      index[3 * t + 2],
      index[3 * t + 1],
    ]).flat(),
  )
  const made = clusters(
    position.subarray(0, 3 * wide * wide),
    Uint32Array.from(both),
    new Float32Array(0),
    [],
  )
  const top = [...made.top].reduce((sum, i) => sum + made.count[i] / 3, 0)
  assert.ok(top <= 2 * 128, `${top} of ${both.length / 3} triangles are left`)
})

test('No step of a bush sticks out of it, and the roughest fills about as much', () => {
  // Leaves of a hand's breadth all about a dome, and a few twigs that stand out of it.
  let seed = 3
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const position = [],
    index = []
  for (let i = 0; i < 3000; i++) {
    const y = roll(),
      turn = 6.283 * roll(),
      flat = Math.sqrt(1 - y * y),
      far = i % 100 ? 0.6 + 0.4 * roll() : 1.3
    const at = [far * flat * Math.cos(turn), far * y, far * flat * Math.sin(turn)]
    const first = position.length / 3
    for (let k = 0; k < 4; k++) position.push(...at.map((v) => v + 0.12 * (roll() - 0.5)))
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const p = Float32Array.from(position)
  const made = clusters(p, Uint32Array.from(index), new Float32Array(0), [], [], true, true)
  const { beyond, covers } = keeps(made, p)
  assert.ok(made.top.length && made.steps.length, 'it gets simpler')
  assert.ok(beyond <= mostBeyond, `${beyond} beyond`)
  assert.ok(covers >= leastCovered && covers < 1.5, `covers ${covers}`)
  // Nor is a leaf more than six dots larger than one of its own, or eight where all of the bush fits into a picture.
  measured(made, p, new Float32Array(p.length), 1, [], true)
  const given = p.length / 3
  const at = (v) => (v < given ? p.subarray(3 * v) : made.stand.subarray(3 * (v - given)))
  const long = (a, b) => Math.hypot(...[0, 1, 2].map((c) => a[c] - b[c]))
  const own = (v) => p.subarray(3 * (v < given ? v : made.like[v - given]))
  const most = { 0.002: 6, 0.005: 6, 0.01: 6, 0.02: 6, 0.03: 8, 0.04: 8 }
  let largest = 0
  for (const [dot, allowed] of Object.entries(most))
    for (const i of chosen(made, +dot))
      for (let t = made.first[i]; t < made.first[i] + made.count[i]; t += 3)
        for (let k = 0; k < 3; k++) {
          const [a, b] = [made.index[t + k], made.index[t + ((k + 1) % 3)]]
          const more = (long(at(a), at(b)) - long(own(a), own(b))) / dot
          assert.ok(more < allowed + 0.01, `${more} dots larger at ${dot}`)
          largest = Math.max(largest, more)
        }
  assert.ok(largest > 6.01, `far off up to ${largest}`)
})

test('The small marks of a large thing stay for as long as they can be seen', () => {
  // A wall of 12 m with folds all over, and on it in two rows twelve dark marks, a hand wide.
  const position = [],
    index = [],
    colour = []
  const wide = 160
  for (let j = 0; j <= wide; j++)
    for (let i = 0; i <= wide; i++) {
      const [x, y] = [(12 * i) / wide, (12 * j) / wide]
      position.push(x, y, 0.1 * Math.sin(5 * x) * Math.sin(3 * y))
      colour.push(0.8)
      if (i === wide || j === wide) continue
      const a = j * (wide + 1) + i
      index.push(a, a + 1, a + wide + 2, a, a + wide + 2, a + wide + 1)
    }
  const marks = position.length / 3
  for (let n = 0; n < 12; n++) {
    const from = position.length / 3
    for (let k = 0; k <= 12; k++) {
      const r = k < 12 ? 0.06 : 0
      position.push(
        4 + 0.6 * (n % 6) + r * Math.cos((k * Math.PI) / 6),
        6 + Math.floor(n / 6) + r * Math.sin((k * Math.PI) / 6),
        0.15,
      )
      colour.push(0.1)
      if (k < 12) index.push(from + k, from + ((k + 1) % 12), from + 12)
    }
  }
  const p = Float32Array.from(position),
    c = Float32Array.from(colour)
  const wall = clusters(p, Uint32Array.from(index), c, [0.5])
  measured(wall, p, c, 1, [{ at: 0, weight: 1 }])
  const given = p.length / 3
  const own = (v) => (v < given ? v : wall.like[v - given])
  const left = (dot) =>
    new Set(
      chosen(wall, dot).flatMap((i) =>
        [...wall.index.subarray(wall.first[i], wall.first[i] + wall.count[i])]
          .map(own)
          .filter((v) => v >= marks)
          .map((v) => Math.floor((v - marks) / 13)),
      ),
    ).size
  for (const dots of [6, 4]) assert.equal(left(0.12 / dots), 12, `${dots} dots wide`)
  const count = (dot) => chosen(wall, dot).reduce((sum, i) => sum + wall.count[i] / 3, 0)
  assert.ok(count(0.04) < index.length / 3 / 8, `${count(0.04)} of ${index.length / 3} triangles`)
  assert.equal(left(0.3), 0)
})
