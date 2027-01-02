// The finished shapes come before the scene is built, so whatever they say costs every visitor time.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { stretches, toNumbers } from '../src/renderer/keep.ts'
import { open } from '../src/loading/workshop/stored.ts'
import { pack } from '../tools/shapes.mjs'

const list = (array, size, normalized = false) => ({ array, size, normalized })
async function there(arrays) {
  const file = await pack({ kind: 'late', pack: { arrays, shapes: [] } })
  const [{ pack: found }] = await open(new Uint8Array(file))
  found.arrays.forEach(({ array }, i) => assert.deepEqual(array, arrays[i].array))
  return file.length
}

test('a list that says the same again and again is told once, bit for bit', async () => {
  const places = 900,
    corners = 6 * places
  const which = Uint32Array.from({ length: corners }, (_, i) =>
    i < places ? i : Math.floor(places * Math.abs(Math.sin(i))),
  )
  const some = Float32Array.from({ length: 3 * places }, (_, i) => Math.sin(i * i) * 40)
  some[4] = -0
  const faces = Float32Array.from(
    { length: 3 * corners },
    (_, i) => some[3 * which[(i / 3) | 0] + (i % 3)],
  )
  const alone = await there([list(some, 3)])
  assert.ok((await there([list(faces, 3)])) < alone + 5 * corners)
  // Entries of three bytes are stretched to four, and lists without repeats stay as they were.
  await there([
    list(
      Int8Array.from(faces, (v) => v),
      3,
      true,
    ),
    list(new Float32Array(0), 3),
    list(which, 1),
  ])
})

test('how pictures lie on a shape has few digits, and never asks for less', () => {
  const g = new T.TorusKnotGeometry(0.37, 0.013, 200, 12)
  g.translate(12.3456789, -0.0000012345, 3)
  const list = stretches(g, 'uv')
  const told = toNumbers(list)
  assert.equal(told.length, 9 * list.length)
  list.forEach(({ box, across, up, more }, i) => {
    const [a, b, c, d, e, f, ...fine] = told.slice(9 * i, 9 * i + 9)
    const long = Math.max(...box.getSize(new T.Vector3()))
    const larger = new T.Box3(new T.Vector3(a, b, c), new T.Vector3(d, e, f))
    assert.ok(larger.containsBox(box))
    assert.ok(
      box
        .clone()
        .expandByScalar(0.0101 * long)
        .containsBox(larger),
    )
    for (const [k, was] of [across, up, more].entries())
      assert.ok(fine[k] <= was && fine[k] >= 0.99 * was, `${fine[k]} for ${was}`)
  })
  assert.ok(JSON.stringify(told).length < 8 * told.length)
})
