import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clearGround, foothold, groundHeight } from '../src/world/model.ts'
import { lalique, laliqueInside } from '../src/places/south/gardenPavilionSites.ts'
import { roll } from '../src/places/south/laliqueCeiling.ts'
const grid = JSON.parse(readFileSync(new URL('../src/baked/bounceGrid.json', import.meta.url), 'utf8'))

const turn = (lalique.bearing * Math.PI) / 180
// The pavilion's own axes: u to the right of its front, v out of the front.
const at = (u, v) => ({
  x: lalique.x + u * Math.cos(turn) - v * Math.sin(turn),
  z: lalique.z + u * Math.sin(turn) + v * Math.cos(turn),
})
const wing = -lalique.wing.back - lalique.wing.depth / 2
// Everywhere a visitor can go from the avenue without leaving the plot.
const step = 0.15
const reached = new Map()
{
  const start = [-lalique.half - lalique.wing.out - 2.6, wing]
  const queue = [[0, 0, at(...start)]]
  reached.set('0,0', queue[0][2])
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
      const [u, v] = [start[0] + (i + di) * step, start[1] + (j + dj) * step]
      if (Math.abs(u) > 12 || v > 0 || v < -16) continue
      const { x, z } = at(u, v)
      if (!clearGround(x, z)) continue
      const spot = foothold(from, x, z)
      if (!spot) continue
      reached.set(key, spot)
      queue.push([i + di, j + dj, spot])
    }
  }
}
const near = (u, v) => {
  const p = at(u, v)
  return [...reached.values()].some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.25)
}

test('A visitor walks from the avenue through the hall and round the dining table', () => {
  const back = -lalique.depth
  const middle = back - laliqueInside.dining.depth / 2
  for (const [name, u, v] of [
    ['wing', -6, wing],
    ['left of the vase', -2, wing],
    ['right of the vase', 2, wing],
    ['far wing', 6, wing],
    ['dining room', 0, back - 0.6],
    ['left of the table', -2.4, middle],
    ['right of the table', 2.4, middle],
    ['behind the table', 0, back - laliqueInside.dining.depth + 0.8],
  ])
    assert.ok(near(u, v), `${name} is out of reach`)
})

test('Walls, vase and table stand in the way, and the floor is level', () => {
  for (const [u, v] of [
    [0, wing],
    [-lalique.half + 0.1, wing + 3],
    [0, -lalique.depth - laliqueInside.dining.depth / 2],
  ])
    assert.ok(!near(u, v), `${u}, ${v} is solid`)
  for (const [u, v] of [
    [-2, wing],
    [0, -lalique.depth - 0.6],
  ]) {
    const { x, z } = at(u, v)
    assert.equal(groundHeight(x, z), lalique.floor)
  }
})

test('The ceiling runs down to the walls in one curve and lies level in the corners', () => {
  let slope = 0
  for (let r = 0.6; r < 6.3; r += 0.02) {
    const fall = (roll(r) - roll(r + 0.02)) / 0.02
    assert.ok(fall >= 0 && Math.abs(fall - slope) < 0.18, `kink at ${r}`)
    slope = fall
  }
})

test('Collectionneur · the light of the boudoir moves with the house', async () => {
  const { salon, ground } = await import('../src/places/south/hotelSites.ts')
  const { nook } = await import('../src/places/south/collectionneur.ts')
  const room = grid.rooms.find((r) => r.name === 'Boudoir of the Collectionneur')
  // The middle of the room, 1.8 m in from its chimney wall.
  const at = ground(salon.half[3] - 0.16 - 1.37 * 0.9, nook.window)
  const miss = Math.hypot(room.at[0] - at.x, room.at[2] - at.z)
  assert.ok(
    miss < 0.02,
    `Set "at" of ${room.name} in src/baked/bounceGrid.json to x ${at.x.toFixed(3)}, z ${at.z.toFixed(3)}`,
  )
})
