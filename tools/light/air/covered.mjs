// Where the coarsest cells of the walk's light are far too bright, as they hold the day outside a room too, and by
// how much. Whoever lands there has only those until the finer ones have come (src/light/air.ts).
//   node tools/light/air/covered.mjs <folder with the two files of the light>
// Writes src/baked/covered.json. Needed after every new trace, once src/baked/softLight.json names it.
import { closeSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { readCells } from '../../../src/light/cells.ts'

const [folder] = process.argv.slice(2)
const { air } = JSON.parse(readFileSync('src/baked/softLight.json', 'utf8'))
const file = Uint8Array.from(gunzipSync(readFileSync(join(folder, air))))
const long = new DataView(file.buffer).getUint32(0, true)
const start = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + long)))
const { cells, low, blocks } = start
const block = 32,
  wide = 5 * block,
  last = cells.length - 1
const whole = readCells(file.slice(4 + long), [wide, block, wide]).light
const store = openSync(join(folder, start.file), 'r')
const listed = new Map(blocks.map((b) => [b.slice(0, 3).join(), b]))
const read = new Map()
function lightOf(level, x, z) {
  const name = [level, x, z].join()
  if (!read.has(name)) {
    const [, , , from, to] = listed.get(name) ?? []
    const packed = Buffer.alloc(to ? to - from : 0)
    if (to) readSync(store, packed, 0, packed.length, from)
    read.set(name, to && readCells(Uint8Array.from(gunzipSync(packed)), [block, block, block]).light)
  }
  return read.get(name)
}
const within = (v, n) => ((v % n) + n) % n
// How bright a cell is, in the steps of the file, and whether anything was traced there.
function cell(level, i, j, k) {
  j = Math.max(0, Math.min(block - 1, j))
  const side = level === last ? wide : block
  const light = level === last ? whole : lightOf(level, Math.floor(i / block), Math.floor(k / block))
  if (!light) return [0, 0]
  const at = 4 * (within(i, side) + side * (j + block * within(k, side)))
  return [light[at] / 255, light[at + 3] / 255]
}
function sample(level, p) {
  const q = p.map((v, i) => (v - (i === 1 ? low : 0)) / cells[level] - 0.5)
  const base = q.map(Math.floor)
  let bright = 0,
    known = 0
  for (let n = 0; n < 8; n++) {
    const e = [n & 1, (n >> 1) & 1, n >> 2]
    const share = e.reduce((s, one, i) => s * (one ? q[i] - base[i] : 1 - q[i] + base[i]), 1)
    const [b, a] = cell(level, ...base.map((v, i) => v + e[i]))
    bright += share * b
    known += share * a
  }
  return [bright, known]
}
// As `softLight` in src/light/air.ts mixes the levels, from this one on. In stops.
function bright(p, from) {
  let left = 1,
    sum = 0,
    all = 0
  for (let level = from; level <= last && left > 0.004; level++) {
    const [b, a] = sample(level, p)
    sum += left * b
    all += left * a
    left *= 1 - a
  }
  return all < 0.02 ? undefined : (12 * sum) / all
}

const step = 2
const fine = blocks.filter(([level]) => !level)
const side = block * cells[0]
const edge = (k, up) =>
  side * (up ? 1 + Math.max(...fine.map((b) => b[k])) : Math.min(...fine.map((b) => b[k])))
const [x0, x1, z0, z1] = [edge(1), edge(1, true), edge(2), edge(2, true)]
const rows = []
let many = 0
for (let z = z0 + step / 2; z < z1; z += step) {
  // How many places follow each other, and how many half stops too bright they are, a for none.
  let row = '',
    letter = 'a',
    run = 0
  for (let x = x0 + step / 2; x < x1; x += step) {
    const off = []
    if (listed.has([0, Math.floor(x / side), Math.floor(z / side)].join()))
      for (const [a, b] of [
        [-0.5, -0.5],
        [0.5, 0.5],
      ])
        for (const y of [1.2, 2.4]) {
          const p = [x + a, y, z + b]
          const [all, coarse] = [bright(p, 0), bright(p, last)]
          if (all !== undefined && coarse !== undefined) off.push(coarse - all)
        }
    const mean = off.reduce((s, v) => s + v, 0) / (off.length || 1)
    // What is hardly off nobody sees in a third of a second.
    const now = String.fromCharCode(97 + (mean > 0.4 ? Math.min(12, Math.round(2 * mean)) : 0))
    if (now !== 'a') many++
    if (now === letter) run++
    else {
      if (run) row += run + letter
      letter = now
      run = 1
    }
  }
  rows.push(letter === 'a' ? row : row + run + letter)
}
closeSync(store)
const out = JSON.stringify({ air, from: [x0, z0], step, rows })
writeFileSync('src/baked/covered.json', out + '\n')
console.log(`${many} places, ${out.length} letters`)
