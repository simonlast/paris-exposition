import { test } from 'node:test'
import assert from 'node:assert/strict'
import { patchesOf, readBent, readCell, readNear, readShared } from '../src/light/cells.ts'

// Files as tools/light/surfaces/pack.py writes them.
const fileOf = (head, ...parts) => {
  const text = new TextEncoder().encode(JSON.stringify(head))
  const from = 8 * Math.ceil((4 + text.length) / 8)
  const bytes = parts.map(
    ({ buffer, byteOffset, byteLength }) => new Uint8Array(buffer, byteOffset, byteLength),
  )
  const file = new Uint8Array(from + bytes.reduce((sum, part) => sum + part.length, 0))
  new DataView(file.buffer).setUint32(0, text.length, true)
  file.set(text, 4)
  let to = from
  for (const part of bytes) {
    file.set(part, to)
    to += part.length
  }
  return file
}
const shape = { many: 300, low: [0, 0, -1], high: [1, 2, 1], kinds: [1, 0, 1, 2], faces: 2 }
const place = (x, y, z, u, v) => {
  const out = new Uint8Array(8)
  new Uint16Array(out.buffer).set([x, y, z])
  new Int8Array(out.buffer).set([u, v], 6)
  return out
}
// Each number as its difference to the one on the left, one channel after the other.
const packed = (picture, side, channels) => {
  const out = []
  for (let c = 0; c < channels; c++)
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const at = (y * side + x) * channels + c
        const left = x ? picture[at - channels] : y ? picture[at - side * channels] : 0
        out.push(picture[at] - left)
      }
  return Uint8Array.from(out)
}

test('A cell of light comes out as it was packed', () => {
  const page = (seed) => Uint8Array.from({ length: 64 * 64 * 4 }, (_, i) => (i * seed + (i >> 5)) % 251)
  const mask = Uint8Array.from({ length: 4 * 256 * 256 }, (_, i) => (i % 256 > 100 ? 255 : 0))
  const [one, two] = [page(7), page(13)]
  const head = {
    // The second patch of 300 samples has 44, so 3 at level 2.
    places: [[0, 2, [1, 1], 0.8]],
    words: [[4, 2, [1, 1]]],
    faces: [[4, [1]]],
    pages: 1,
    masks: 1,
    tiles: [
      [4, 1, 0, 2, 3, 0, 5, 6, 0, 8, 9],
      [4, 1, 1, 1, 1, 0, 0, 0, -1, 0, 0],
    ],
    shared: [[2, 3]],
  }
  const lies = [place(0, 65535, 32768, 127, 0), place(65535, 0, 0, 0, 0), place(0, 0, 65535, -127, -127)]
  const words = Uint32Array.from([1, 2, 3, 4, 5, 6])
  const numbers = Float32Array.from({ length: 14 }, (_, i) => i / 3)
  const pictures = [packed(one, 64, 4), packed(two, 64, 4), packed(mask, 256, 4)]
  const come = readCell(fileOf(head, ...lies, words, numbers, ...pictures), [shape], () => shape.many)
  const [{ places }] = come.places
  assert.deepEqual([...places.patches], [1])
  assert.deepEqual(
    [...places.places].map((v) => +v.toFixed(3)),
    [0, 2, 0, 1, 0, -1, 0, 0, 1],
  )
  assert.deepEqual(
    [...places.ways].map((v) => Math.round(v) + 0),
    [1, 0, 0, 0, 0, 1, 0, 0, -1],
  )
  assert.deepEqual([...come.worn[0].words], [...words])
  assert.deepEqual(come.faces[0].flats.numbers, numbers)
  assert.deepEqual(come.pages[0].one, one)
  assert.deepEqual(come.pages[0].two, two)
  assert.deepEqual(come.masks[0], mask)
  assert.deepEqual(come.tiles[0].maskAt, [8, 9])
  assert.equal(come.tiles[1].mask, undefined)
})

test('A cell told number by number comes out as near as its steps allow', () => {
  // Written by `tight` of tools/light/surfaces/join.py: three samples, and one page.
  const steps = (numbers) => numbers.map((v, i) => v - (numbers[i - 1] ?? 0))
  const row = (numbers) => Uint8Array.from(steps(numbers))
  const bright = steps([1023, 0, 300])
  const words = [
    Uint8Array.from(bright),
    Uint8Array.from(bright, (v) => v >> 8),
    ...[
      [127, 0, 64],
      [0, 1, 2],
      [63, 0, 1],
      [0, 0, 0],
      [1, 2, 3],
      [63, 63, 0],
    ].map(row),
  ]
  const most = [255, 127, 127, 63, 63, 63, 63]
  const channels = most.map((top, c) =>
    Uint8Array.from({ length: 64 * 64 }, (_, i) => (i * (c + 3) + (i >> 6)) % (top + 1)),
  )
  const head = {
    places: [],
    words: [[4, 2, [1, 1]]],
    faces: [],
    pages: 1,
    masks: 0,
    tiles: [],
    shared: [],
    tight: 1,
  }
  const file = fileOf(head, ...words, ...channels.map((c) => packed(c, 64, 1)))
  const { worn, pages } = readCell(file, [shape], () => shape.many)
  const read = (word, shift, mask) =>
    [0, 1, 2].map((i) => (worn[0].words[2 * i + word] >>> shift) & mask)
  assert.deepEqual(read(0, 0, 4095), [4095, 0, 1201])
  assert.deepEqual(read(0, 12, 1023), [1023, 0, 516])
  assert.deepEqual(read(0, 22, 1023), [0, 8, 16])
  assert.deepEqual(read(1, 24, 255), [255, 255, 0])
  most.forEach((top, c) => {
    const picture = c < 3 ? pages[0].one : pages[0].two
    const got = picture.filter((_, i) => i % 4 === (c < 3 ? c : c - 3))
    assert.deepEqual(
      got,
      channels[c].map((v) => Math.round((v * 255) / top)),
    )
  })
})

test('A shape that stands often tells its samples with the distance between them', () => {
  const many = [0, 1, 2, 3].flatMap((level) => [256, 44].map((n) => Math.ceil(n / 4 ** level)))
  const lies = many.flatMap((n) => Array.from({ length: n }, () => place(0, 0, 0, 0, 0)))
  const levels = readShared(fileOf({}, ...lies), shape)
  assert.deepEqual(
    levels.map((parts) => parts.map(({ patches, space }) => [...patches, +space.toFixed(3)])),
    [
      [
        [0, 0.05],
        [1, 0.2],
      ],
      [
        [0, 0.1],
        [1, 0.4],
      ],
      [
        [0, 0.2],
        [1, 0.8],
      ],
      [
        [0, 0.4],
        [1, 1.6],
      ],
    ],
  )
  assert.deepEqual([...patchesOf([3, 2, 9, 1])], [3, 4, 9])
})

test('The corners of bent faces come out with their names, ways and places round', () => {
  const corner = (name, u, v, round) => {
    const out = new Uint8Array(8)
    new Uint32Array(out.buffer)[0] = name
    new Int8Array(out.buffer).set([u, v], 4)
    new Uint16Array(out.buffer)[3] = round
    return out
  }
  const lists = [corner(4e9, 127, 0, 0), corner(7, 0, 0, 16383), corner(9, 0, 127, 5)]
  const { names, faces, ways, rounds } = readBent(fileOf([1, 2], ...lists), 7)
  assert.deepEqual([...names], [4e9, 7, 9])
  assert.deepEqual([...faces], [7, 8, 8])
  assert.deepEqual([...rounds], [0, 16383, 5])
  assert.deepEqual([...ways], [1, 0, 0, 0, 0, 1, 0, 1, 0])
})

test('A neighbourhood seen from afar comes out as it was packed', () => {
  // Written by `neighbourhood` of tools/light/surfaces/join.py: shape 1 stands twice, as its copies 2 and 300.
  const shapes = [shape, { ...shape, many: 300, kinds: [2, 0] }]
  const steps = (numbers) => Uint8Array.from(numbers, (v, i) => v - (numbers[i - 1] ?? 0))
  const known = [
    [1.5, 0.25, -300.002],
    [-20, 3, 12],
  ]
  const parts = [Uint8Array.from([2, 42]), Uint8Array.from([0, 1])]
  for (let k = 0; k < 3; k++) {
    const at = known.map((v) => Math.round((v[k] + 16384) * 500))
    for (const shift of [0, 8, 16]) parts.push(Uint8Array.from(at, (v) => v >> shift))
  }
  const [brights, reds, blues] = [
    [255, 0, 51, 200],
    [127, 0, 64, 1],
    [1, 2, 127, 0],
  ]
  const ways = [
    [32, 63, 0, 1],
    [1, 2, 3, 4],
    [63, 63, 63, 63],
    [0, 21, 42, 63],
  ]
  parts.push(...[brights, reds, blues, ...ways].map(steps))
  // 300 samples have one place for each 256, so two.
  parts.push(place(0, 65535, 32768, 127, 0), place(65535, 0, 0, 0, 0))
  const those = readNear(fileOf({ shapes: [[1, 2]], own: [1] }, ...parts), shapes)
  assert.deepEqual([...those.copies], [2, 300])
  assert.deepEqual(
    [...those.known].map((v) => +v.toFixed(3)),
    known.flat(),
  )
  assert.equal(those.words[0] & 4095, 4095)
  assert.equal((those.words[0] >> 12) & 1023, 1023)
  assert.equal(those.words[4] & 4095, Math.round((51 * 4095) / 255))
  assert.equal(those.words[4] >>> 22, 1023)
  assert.equal(those.words[7] >>> 24, 255)
  const [[own, [lies]]] = those.places
  assert.deepEqual([own, [...lies.patches], lies.places.length], [1, [0, 1], 6])
})
