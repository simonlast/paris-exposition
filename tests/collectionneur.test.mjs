import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clearGround, foothold, groundHeight } from '../src/model.ts'
import { grand, moved, salon } from '../src/south/hotelSites.ts'
const grid = JSON.parse(readFileSync(new URL('../src/bounceGrid.json', import.meta.url), 'utf8'))

const middle = { x: salon.x + moved.x + grand.x, z: grand.z + moved.z }
// Everywhere a visitor can go from the avenue without leaving the plot.
const step = 0.12
const reached = new Map()
{
  const start = { x: middle.x + 12, z: middle.z + 3.8 }
  const queue = [[0, 0, start]]
  reached.set('0,0', start)
  while (queue.length) {
    const [i, j, from] = queue.pop()
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const key = `${i + di},${j + dj}`
      if (reached.has(key)) continue
      const [x, z] = [start.x + (i + di) * step, start.z + (j + dj) * step]
      if (x > start.x + 0.5 || Math.abs(z - start.z) > 9) continue
      if (!clearGround(x, z)) continue
      const spot = foothold(from, x, z)
      if (!spot) continue
      reached.set(key, spot)
      queue.push([i + di, j + dj, spot])
    }
  }
}
const near = (x, z) =>
  [...reached.values()].some((q) => Math.hypot(q.x - middle.x - x, q.z - middle.z - z) < 0.25)

test('A visitor walks from the avenue through the gallery into the round salon', () => {
  for (const [name, x, z] of [
    ['passage', 7.2, 3.7],
    ['gallery', 4.6, 4.8],
    ['behind the iron doors', 0, 5],
    ['west end of the gallery', -7.4, 5.6],
    ['dining room by the window', -8.1, 1],
    ['dining room before the hearth', -5.4, 2.6],
    ['between column and pier', 2.1, 3.3],
    ['middle of the carpet', 0, 0.3],
    ['before the hearth', 2.1, -0.3],
    ['before the lacquer cabinet', -2.4, 0.2],
  ])
    assert.ok(near(x, z), `${name} is out of reach`)
})

test('Walls, doors and furniture stand in the way, and the salon lies a step lower', () => {
  for (const [x, z] of [
    [0, grand.gallery.door.z],
    [-grand.opening.column.x, grand.opening.column.z],
    [3.9, 0],
    [0, -4],
    [0.05, 2.82],
    [7.4, 5.5],
    [-6.72, 1],
    [-6.72, -2.4],
  ])
    assert.ok(!near(x, z), `${x}, ${z} is solid`)
  assert.equal(groundHeight(middle.x, middle.z), grand.y)
  assert.equal(groundHeight(middle.x + 4.6, middle.z + 4.8), grand.y + grand.step)
  const room = grid.rooms.find((r) => r.name.startsWith('Grand salon'))
  assert.ok(Math.hypot(room.at[0] - middle.x, room.at[2] - middle.z) < 0.01)
})
