import assert from 'node:assert/strict'
import test from 'node:test'
import { layered } from '../src/marquetry/layered.ts'
import { farCrown } from '../src/places/city/crowns.ts'

const shape = farCrown()
const { layers } = shape.userData.massed
const dots = 200 // to a height of the tree
const wide = 1.4 * dots

/** What a level covers of a picture, seen level from one side. */
function cover([from, count], turn) {
  const { position } = shape.attributes,
    [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (i) => {
    const v = shape.index.getX(i)
    return [(position.getX(v) * c - position.getZ(v) * s + 0.7) * dots, (position.getY(v) + 0.1) * dots]
  }
  const out = new Uint8Array(wide * wide)
  for (let i = from; i < from + count; i += 3) {
    const [p, q, r] = [at(i), at(i + 1), at(i + 2)]
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])
    if (!area) continue
    const [xs, ys] = [0, 1].map((k) => [p[k], q[k], r[k]])
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(wide, Math.max(...ys)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(wide, Math.max(...xs)); x++) {
        const [u, v] = [x + 0.5, y + 0.5]
        const a = ((q[0] - u) * (r[1] - v) - (r[0] - u) * (q[1] - v)) / area,
          b = ((r[0] - u) * (p[1] - v) - (p[0] - u) * (r[1] - v)) / area
        if (a >= 0 && b >= 0 && a + b <= 1) out[y * wide + x] = 1
      }
  }
  return out
}
const turns = [0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6]

test('A tree far off covers as much with fewer faces, and its outline is no further off than it says', () => {
  const whole = turns.map((turn) => cover(layers[0], turn))
  const sum = (list) => list.reduce((n, a) => n + a.reduce((m, v) => m + v, 0), 0)
  for (const layer of layers.slice(1)) {
    const now = turns.map((turn) => cover(layer, turn))
    const share = sum(now) / sum(whole)
    // Row by row, how far its left and right ends are from those of the whole.
    const off = []
    whole.forEach((a, k) => {
      for (let y = 0; y < wide; y++) {
        const [was, is] = [a, now[k]].map((one) => one.subarray(y * wide, (y + 1) * wide))
        if (!was.includes(1) || !is.includes(1)) continue
        off.push(
          Math.abs(was.indexOf(1) - is.indexOf(1)),
          Math.abs(was.lastIndexOf(1) - is.lastIndexOf(1)),
        )
      }
    })
    off.sort((a, b) => a - b)
    const most = off[Math.floor(0.75 * off.length)] / dots
    assert.ok(Math.abs(share - 1) < 0.05, `${layer[1] / 3} faces cover ${share.toFixed(2)} of it`)
    assert.ok(
      most <= layer[2],
      `A quarter of its rows are more than ${most.toFixed(3)} of its height off`,
    )
  }
})

test('And it is divided so that the plainest is what is drawn from afar', () => {
  const { count, top } = layered(shape.attributes.position.array, shape.index.array, layers)
  assert.equal(
    top.reduce((n, i) => n + count[i] / 3, 0),
    layers.at(-1)[1] / 3,
  )
  assert.ok(layers.at(-1)[1] / 3 <= 26)
})
