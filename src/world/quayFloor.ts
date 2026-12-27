import baked from '../baked/quayWalk.json' with { type: 'json' }

// The river stairs, both low quays and the gangways, six metres below the
// street. tools/quayWalk.py reads them off the finished scene, so whatever
// stands on the quays is in the way without being listed.
const { cell, west, near, across, deep, base, rise } = baked
const south = unpack(baked.south),
  north = unpack(baked.north)
// Beside the bridge the lower floor is kept a second time, on its own. There the
// street and the bridge pass over it.
const southUnder = unpack(baked.southUnder),
  northUnder = unpack(baked.northUnder)

// Runs of equal cells: twice the level, plus one where a visitor has room.
function unpack(runs: number[]) {
  const cells = new Uint16Array(across * deep)
  let at = 0
  for (let i = 0; i < runs.length; i += 2) cells.fill(runs[i], at, (at += runs[i + 1]))
  return cells
}
function code(x: number, z: number, below = false) {
  const inland = z + 0.1 * x
  const i = Math.floor((x - west) / cell),
    j = Math.floor((Math.abs(inland) - near) / cell)
  if (i < 0 || j < 0 || i >= across || j >= deep) return 0
  const cells = below ? (inland > 0 ? southUnder : northUnder) : inland > 0 ? south : north
  return cells[i * deep + j]
}
// Height of the paving, a little way past its edges too. Undefined elsewhere.
export function quayHeight(x: number, z: number) {
  return levelOf(code(x, z))
}
export const quayRoom = (x: number, z: number) => (code(x, z) & 1) === 1
const levelOf = (c: number) => (c > 1 ? base + ((c >> 1) - 1) * rise : undefined)
// The same for the passages under the bridge, whatever lies above.
export const underHeight = (x: number, z: number) => levelOf(code(x, z, true))
export const underRoom = (x: number, z: number) => (code(x, z, true) & 1) === 1

// How deep the quays lie, softened over several metres, for an eye that crosses
// their edge in low flight.
const grid = 2,
  margin = 6
const wide = Math.ceil((across * cell) / grid) + 2 * margin,
  tall = Math.ceil((deep * cell) / grid) + 2 * margin
const soft = [1, -1].map((side) => {
  let map = new Float32Array(wide * tall)
  for (let i = 0; i < wide; i++)
    for (let j = 0; j < tall; j++) {
      const x = west + (i - margin) * grid
      map[i * tall + j] = quayHeight(x, side * (near + (j - margin) * grid) - 0.1 * x) ?? 0
    }
  for (const step of [1, 1, 1, tall, tall, tall])
    map = map.map((v, i) => 0.5 * v + 0.25 * ((map[i - step] ?? 0) + (map[i + step] ?? 0)))
  return map
})
const bend = (t: number) => [0.5 * (0.5 - t) ** 2, 0.75 - t * t, 0.5 * (0.5 + t) ** 2]
export function quayDepth(x: number, z: number) {
  const inland = z + 0.1 * x
  const u = (x - west) / grid + margin,
    v = (Math.abs(inland) - near) / grid + margin
  // Curves through the grid, not straight pieces: at a corner of the slope the
  // eye would tip in one frame.
  const i = Math.round(u),
    j = Math.round(v)
  if (i < 1 || j < 1 || i >= wide - 1 || j >= tall - 1) return 0
  const map = soft[inland > 0 ? 0 : 1],
    [a, b] = [bend(u - i), bend(v - j)]
  let sum = 0
  for (let k = 0; k < 3; k++)
    for (let l = 0; l < 3; l++) sum += a[k] * b[l] * map[(i + k - 1) * tall + j + l - 1]
  return sum
}
