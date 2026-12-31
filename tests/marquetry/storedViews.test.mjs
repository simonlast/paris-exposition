import test from 'node:test'
import assert from 'node:assert/strict'
import { directionOf, storedViews, wayOf } from '../../src/marquetry/storedViews.ts'

// A block 2 wide, 1 high and 0.5 deep, green, with its front face red.
function block() {
  const position = []
  const normal = []
  const colour = []
  const sky = []
  const index = []
  const half = [1, 0.5, 0.25]
  for (let k = 0; k < 3; k++)
    for (const s of [-1, 1]) {
      const [a, b] = [(k + 1) % 3, (k + 2) % 3]
      const first = position.length / 3
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = [0, 0, 0]
        const n = [0, 0, 0]
        p[k] = s * half[k]
        p[a] = x * half[a]
        p[b] = y * half[b]
        n[k] = s
        position.push(...p)
        normal.push(...n)
        colour.push(...(k === 2 && s === 1 ? [0.64, 0, 0] : [0, 0.36, 0]))
        sky.push(k === 1 ? 1 : 0.5)
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  return { position, normal, colour, sky, index }
}
const side = 5
const dots = 32
const views = storedViews(block(), side, dots)
const cell = (2 * views.radius) / dots

test('Every view covers what the shape covers from there', () => {
  for (let v = 0; v < side * side; v++) {
    const d = directionOf(v % side, Math.floor(v / side), side)
    // Faces of 1 by 0.5, 2 by 0.5 and 2 by 1.
    const real = Math.abs(d[0]) * 0.5 + Math.abs(d[1]) + Math.abs(d[2]) * 2
    let full = 0
    for (let j = 0; j < dots; j++)
      for (let i = 0; i < dots; i++) {
        const at = (Math.floor(v / side) * dots + j) * side * dots + (v % side) * dots + i
        full += views.colour[4 * at + 3] / 255
      }
    assert.ok(
      Math.abs((full * cell * cell) / real - 1) < 0.03,
      `view ${v}: ${full * cell * cell} for ${real}`,
    )
  }
})
test('A view holds the colour, the sky and the depth of what stands in front', () => {
  // The direction straight ahead lies in a corner of the square.
  const all = Array.from({ length: side * side }, (_, v) => v)
  const v = all.find((v) => directionOf(v % side, Math.floor(v / side), side)[2] > 0.999)
  assert.ok(v !== undefined)
  const at = 4 * ((Math.floor(v / side) * dots + dots / 2) * side * dots + (v % side) * dots + dots / 2)
  assert.ok(Math.abs((views.colour[at] / 255) ** 2 - 0.64) < 0.01 && views.colour[at + 1] === 0)
  assert.ok(Math.abs(views.rest[at + 1] / 255 - 0.5) < 0.01)
  const near = ((views.rest[at + 2] / 255) * 2 - 1) * views.radius
  assert.ok(Math.abs(near - 0.25) < 0.02, `depth ${near}`)
})
test('Right, up and forward stand square, straight from above too', () => {
  for (const d of [
    [0, 1, 0],
    [0.3, 0.8, -0.5],
    [1, 0, 0],
  ]) {
    const { r, u, d: f } = wayOf(d)
    const dot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0)
    for (const [a, b] of [
      [r, u],
      [r, f],
      [u, f],
    ])
      assert.ok(Math.abs(dot(a, b)) < 1e-9)
    assert.ok(Math.abs(Math.hypot(...u) - 1) < 1e-9)
  }
})
