import { test } from 'node:test'
import assert from 'node:assert/strict'
import { patchesOf, readBent, readCell, readShared } from '../src/light/cells.ts'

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
