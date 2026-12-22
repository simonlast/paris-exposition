import type { BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { jourdain } from './eastJourdain.ts'
import { turned } from './turned.ts'
import { glove } from './eastGoods.ts'

// The two eastern shops whose goods a photograph shows without a bake of their
// own: Gants Alexandre on the avenue and Francis Jourdain on the river.
const vase = turned(
  'East · bottle',
  [
    [0, 0],
    [0.53, 0],
    [0.94, 0.43],
    [1, 0.63],
    [0.92, 0.77],
    [0.37, 0.92],
    [0.4, 1],
    [0.27, 1],
    [0.24, 0.91],
    [0, 0.87],
  ],
  8,
)
const dish = turned(
  'East · tazza',
  [
    [0, 0],
    [0.41, 0],
    [0.25, 0.16],
    [0.27, 0.42],
    [0.82, 0.63],
    [1, 1],
    [0.93, 1],
    [0.76, 0.76],
    [0, 0.57],
  ],
  8,
)
const pair = [-1, 1]
const ivory = 0xead7af,
  brass = 0xe3b76b,
  wood = 0x644133
export const jourdainShop = (put: Put, m: Finishes, cube: BufferGeometry) =>
  jourdain(put, m, cube, vase, dish)

// EALP 0 222. The lining stands 1.56 m back and the floor at 230 mm.
export function gloveShop(put: Put, m: Finishes, cube: BufferGeometry) {
  const wall = 0x362b2c,
    red = 0x80342f,
    blue = 0x56767a
  const sole = 0.23,
    low = 0.522,
    lintel = 2.993,
    floor = low + 0.043
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    metal = false,
  ) {
    put(cube, metal ? m.bronze : m.stone, c, -x, y + h / 2, z, w, h, d)
  }
  for (const a of pair) {
    block(a * 1.16, sole, -0.825, 1.212, low - sole, 1.422, wall)
    block(a * 1.16, low, -0.819, 1.211, 0.043, 1.441, ivory)
  }
  block(0, sole, -1.545, 3.568, 3.694 - sole, 0.032, wall)
  // The divider carries the latch and a pull stands clear of the glass.
  block(0, lintel, -0.049, 3.592, 0.105, 0.094, wood)
  block(0, lintel + 0.063, -0.005, 3.56, 0.014, 0.014, brass, true)
  for (const a of pair) {
    block(a * 0.554, 0.414, -0.048, 0.058, lintel - 0.414, 0.089, wood)
    // EALP 0 222 shows a V crossing an inverted V, with their
    // points touching the head and foot in the middle of the door.
    const L = Math.hypot(0.537, lintel - 0.414)
    for (const s of pair)
      put(
        cube,
        m.bronze,
        0xbba888,
        s * 0.269,
        (lintel + 0.414) / 2,
        a > 0 ? -0.06 : -0.033,
        0.026,
        L,
        0.027,
        0,
        a * s * Math.atan2(0.537, lintel - 0.414),
      )
  }
  block(0.542, 1.008, -0.004, 0.067, 0.391, 0.017, brass, true)
  for (const y of [1.046, 1.328]) block(0.542, y, 0.038, 0.034, 0.036, 0.086, wood)
  block(0.542, 1.022, 0.087, 0.026, 0.365, 0.031, brass, true)
  // The short central panel over the double crossing has splayed cheeks.
  block(0, lintel + 0.106, -0.071, 3.54, 0.508, 0.082, 0x211a1b)
  for (const a of pair) {
    block(0.571 * a, lintel + 0.102, -0.028, 0.039, 0.509, 0.035, brass, true)
    for (let j = 0; j < 2; j++)
      put(
        cube,
        m.stone,
        ivory,
        a * 0.442,
        lintel + 0.245 + j * 0.219,
        -0.022,
        0.303,
        0.029,
        0.023,
        0,
        a * (j ? 1 : -1) * 0.717,
      )
  }
  block(0, lintel + 0.244, -0.022, 0.694, 0.212, 0.026, brass, true)
  block(0, lintel + 0.275, -0.012, 0.632, 0.152, 0.017, 0x32262b)
  // EALP 0 222. Two decks of stands, light overhanging shades.
  for (const a of pair) {
    const x = a * 1.16
    block(x, floor, -1.089, 1.141, 1.722, 0.061, blue)
    for (const level of [floor, floor + 0.862]) {
      block(x, level, -0.769, 1.177, 0.041, 0.735, wood)
      block(x, level + 0.021, -0.4, 1.181, 0.016, 0.013, brass, true)
      for (const i of [-1, 0, 1]) {
        const b = x + i * 0.353
        const h = i === 0 ? 0.642 : 0.377 + 0.061 * ((a + i + 2) % 3)
        block(b, level + 0.041, -0.712, 0.221, 0.03, 0.142, wood)
        block(b, level + 0.071, -0.712, 0.022, h, 0.025, brass, true)
        for (const s of pair) {
          const c = i === 0 ? red : a + i === 0 && level > floor ? 0x403631 : ivory
          put(glove, m.stone, c, -(b + s * 0.065), level + 0.071 + h - 0.218, -0.692, 1.04, 1, 1)
        }
        block(b, level + 0.052 + h, -0.697, 0.226, 0.049, 0.066, i === 0 ? ivory : red)
      }
    }
    for (const side of pair) block(x + side * 0.554, floor, -0.412, 0.038, 1.681, 0.042, wood)
    for (const level of [floor + 0.041, floor + 0.903])
      block(x - 0.16, level, -0.446, 0.264, 0.091, 0.021, ivory)
    block(x, lintel - 0.031, -0.377, 0.025, 0.032, 0.686, brass, true)
    block(x, floor + 1.668, -0.717, 1.166, 0.045, 0.68, wood)
  }
}
