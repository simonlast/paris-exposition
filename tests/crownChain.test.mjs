import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { crownChain } from '../src/plants/crownChain.ts'
import { readTrees } from '../src/plants/treeMesh.ts'
import { readPieces } from '../src/marquetry/file.ts'

const file = readFileSync(new URL('../src/plants/trees.bin', import.meta.url))
const trees = readTrees(new Uint8Array(file[0] === 0x1f ? gunzipSync(file) : file).buffer)

// A chestnut, a locust with other leaves, and one whose leaves are open hands.
for (const form of [0, 4, 16])
  test(`Crown ${form} · every step is lighter than the one before and stays in its place`, () => {
    const { steps, head, step } = crownChain(trees[form], form)
    steps.forEach(({ count, error }, i) => {
      if (!i) return
      assert.ok(count <= steps[i - 1].count && error > steps[i - 1].error)
    })
    // Whoever stands far off has a few triangles left.
    assert.ok(steps.at(-1).count <= 4)
    const { begin, ball, stride, vertices } = readPieces(head)
    for (let s = -1; s < begin.length - 1; s += s > 64 ? s >> 5 : 1) {
      const from = s < 0 ? 0 : begin[s]
      step(s).forEach(({ rows }, k) => {
        const [x, y, z, reach] = ball.subarray(4 * (from + k))
        const place = new Float32Array(rows.slice().buffer)
        for (let v = 0; v < vertices[from + k]; v++) {
          const at = (v * stride) / 4
          assert.ok(Math.hypot(place[at] - x, place[at + 1] - y, place[at + 2] - z) <= reach + 1e-4)
        }
      })
    }
  })
