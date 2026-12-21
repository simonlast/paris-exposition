import type * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { turned } from './turned.ts'

// A47195 supplies the vocabulary of stepped stands, hollow ceramics and
// suspended shelves. These are provisional arrangements in the unresolved
// lights. No tenant or product names are inferred from merchandise.
const jar = turned('West · shoulder', [
  [0, 0],
  [0.39, 0],
  [0.39, 0.05],
  [0.31, 0.07],
  [0.46, 0.48],
  [0.5, 0.69],
  [0.48, 0.77],
  [0.39, 0.86],
  [0.21, 0.93],
  [0.21, 0.97],
  [0.24, 0.98],
  [0.24, 1],
  [0.18, 1],
  [0.18, 0.91],
  [0.28, 0.81],
  [0, 0.74],
])
const dish = turned('West · coupe', [
  [0, 0],
  [0.21, 0],
  [0.21, 0.12],
  [0.125, 0.22],
  [0.125, 0.39],
  [0.31, 0.48],
  [0.44, 0.69],
  [0.5, 0.95],
  [0.5, 1],
  [0.46, 1],
  [0.41, 0.73],
  [0.29, 0.54],
  [0.12, 0.48],
  [0, 0.48],
])
const shade = turned(
  'West · parchment',
  [
    [0, 0],
    [0.5, 0],
    [0.5, 0.055],
    [0.34, 0.965],
    [0.34, 1],
    [0.318, 1],
    [0.32, 0.958],
    [0, 0.958],
  ],
  16,
)
const brass = 0xb99763,
  iron = 0x362d29,
  vellum = 0xf5e6c8
const wine = 0x793f3a,
  jade = 0x53726e,
  blue = 0x3b5064,
  tobacco = 0xa86d40
const both = [-1, 1]

function furniture(put: Put, m: Finishes, box: T.BufferGeometry) {
  // Left/right and back/front in the local shop frame. Rest every object
  // on the physical top of a stand, even where a sill conceals the join.
  function board(
    x: number,
    floor: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    tone: number,
    metal = false,
  ) {
    put(box, metal ? m.bronze : m.stone, tone, x, floor + height / 2, z, width, height, depth)
    return floor + height
  }
  function form(g: T.BufferGeometry, x: number, y: number, z: number, w: number, h: number, c: number) {
    put(g, g === shade ? m.stone : m.ceramic, c, x, y, z, w, h, w)
  }
  function lamp(x: number, y: number, z: number, h: number, c: number) {
    const foot = board(x, y, z, 0.243 * h, 0.04 * h, 0.243 * h, iron, true)
    form(jar, x, foot, z, 0.31 * h, 0.5 * h, c)
    board(x, y + 0.4 * h, z, 0.048 * h, 0.28 * h, 0.048 * h, brass, true)
    board(x, y + 0.539 * h, z, 0.097 * h, 0.032 * h, 0.097 * h, brass, true)
    form(shade, x, y + 0.68 * h, z, 0.5 * h, 0.32 * h, vellum)
  }
  // Plain mounts with inset metal studies. Interpreted period geometry,
  // not a transcription of any shop's graphics. The offset bars sit on
  // two contiguous levels, so none of the overlapping faces coincide.
  function frame(x: number, y: number, z: number, w: number, h: number, c: number) {
    board(x, y, z, w, h, 0.056, iron, true)
    board(x, y + 0.034, z + 0.032, w - 0.068, h - 0.068, 0.009, vellum)
    const a = w - 0.16,
      b = h - 0.18
    board(x, y + 0.09, z + 0.04, a, b, 0.008, c)
    if (c === 0xccb592) {
      // A pair of open music leaves on the Pleyel stand. No legible text.
      for (const i of both)
        board(x + i * a * 0.225, y + 0.12, z + 0.047, a * 0.427, b - 0.06, 0.007, vellum)
      return
    }
    const side = c === jade || c === blue ? -1 : 1
    const mx = x + side * a * 0.041
    const my = y + h * 0.5
    if (c === jade || c === tobacco || c === 0xbba585) {
      // Layered rails and stepped inlays.
      for (const i of [-1, 0, 1]) {
        const t = b * (0.67 - 0.129 * i)
        board(x + i * a * 0.179, my - t / 2, z + 0.049, a * 0.112, t, 0.011, i === 0 ? vellum : iron)
      }
      for (const i of [-1, 1])
        put(
          box,
          m.bronze,
          brass,
          x,
          my + i * b * 0.069,
          z + 0.06,
          a * 0.781,
          b * 0.058,
          0.012,
          0,
          side * 0.48,
        )
    } else {
      board(mx, my - b * 0.422, z + 0.049, a * 0.144, b * 0.844, 0.011, brass, true)
      for (const i of [-1, 0, 1]) {
        const t = a * (0.614 + 0.091 * i)
        put(
          box,
          m.stone,
          i === 0 ? vellum : 0xcfa362,
          x - side * i * 0.047 * a,
          my + b * i * 0.223,
          z + 0.06,
          t,
          b * 0.084,
          0.012,
          0,
          -side * 0.54,
        )
      }
    }
  }
  function front(side: number, divider: number, top: number, tone: number) {
    // The full-width shop glass already exists. Trim around a clear door
    // at one end. No additional reflective geometry.
    const x = side * divider
    const w = 1.78 - divider
    board(0, top, -0.052, 3.58, 3.549 - top, 0.096, tone)
    if (top > 2.35) {
      const wide = 1.745 - divider
      for (const i of [-1, 1])
        board(x + i * side * wide * 0.135, top, 0.001, 0.037, 3.549 - top, 0.012, brass, true)
      board(x, top, 0.001, 0.099, 3.549 - top, 0.012, iron, true)
    }
    board(0, top - 0.045, 0.014, 3.57, 0.045, 0.061, brass, true)
    board(x, 0.415, -0.003, 0.064, top - 0.46, 0.087, iron, true)
    board(x + (side * w) / 2, 0.415, -0.01, w - 0.064, 0.358, 0.057, tone)
    board(x + side * 0.109, 1.037, 0.047, 0.021, 0.356, 0.024, brass, true)
    for (const y of [1.037, 1.368]) {
      board(x + side * 0.109, y, 0.013, 0.02, 0.02, 0.053, brass, true)
      board(x + side * 0.109, y - 0.013, 0, 0.061, 0.046, 0.019, iron, true)
    }
  }
  function stage(x: number, w: number, h: number, c: number) {
    board(x, 0.23, -0.711, w, h - 0.268, 1.094, c)
    board(x, h - 0.038, -0.711, w + 0.026, 0.038, 1.118, iron, true)
    board(x, h - 0.088, -0.159, w - 0.05, 0.012, 0.013, brass, true)
  }
  // Each stand has its own outline, edge band and separate foot.
  function stand(x: number, y: number, z: number, w: number, h: number, c: number) {
    const lower = board(x, y, z, w, 0.034, w, iron, true)
    board(x, lower, z, 0.86 * w, h - 0.062, 0.86 * w, c)
    return board(x, y + h - 0.028, z, w, 0.028, w, brass, true)
  }
  function table(x: number, y: number, z: number, c: number, w: number, h: number) {
    for (const side of both)
      for (const end of both)
        board(x + side * (w * 0.5 - 0.067), y, z + end * 0.176, 0.056, h - 0.071, 0.056, c)
    board(x, y + h - 0.071, z, w - 0.059, 0.04, 0.406, iron, true)
    board(x, y + h - 0.031, z, w, 0.031, 0.495, c)
  }
  function books(x: number, y: number, z: number, c: number) {
    for (const [i, tone] of [c, vellum, iron, c].entries()) {
      const t = x + (i - 1.5) * 0.083
      const h = [0.334, 0.289, 0.365, 0.338][i]
      board(t, y, z, 0.079, h, 0.181, tone)
      board(t, y + h - 0.064, z + 0.091, 0.067, 0.012, 0.004, brass, true)
    }
  }
  function salon(x: number, y: number, side: number, c: number) {
    table(x, y, -0.78, 0x8a6246, 1.56, 0.69)
    lamp(x + side * 0.45, y + 0.69, -0.81, 0.824, c)
    books(x - side * 0.397, y + 0.69, -0.73, c)
    frame(x - side * 0.32, 1.683, -1.534, 0.718, 0.897, c)
  }
  function triplet(x: number, y: number, side: number, c: number) {
    const center = stand(x, y, -0.881, 0.526, 0.462, 0xa69374)
    form(jar, x, center, -0.881, 0.457, 0.798, c)
    form(
      dish,
      x + side * 0.617,
      stand(x + side * 0.617, y, -0.548, 0.489, 0.221, vellum),
      -0.548,
      0.458,
      0.245,
      c,
    )
    form(jar, x - side * 0.576, y, -0.55, 0.294, 0.434, vellum)
  }
  return { board, front, stage, stand, salon, triplet, form, lamp, frame, books, table }
}

// Signed bay number, counting outwards from the central passage.
// Paired fronts with specialised linings return earlier in street.ts.
export function westBay(put: Put, m: Finishes, cube: T.BufferGeometry, bay: number, river: boolean) {
  const { board, front, stage, stand, salon, triplet, form, lamp, frame, books, table } = furniture(
    put,
    m,
    cube,
  )
  if (!river) {
    switch (bay) {
      case -1:
        front(-1, 0.714, 2.927, 0x705345)
        stage(0.533, 2.27, 0.606, 0xa18668)
        triplet(0.51, 0.606, 1, jade)
        for (const x of [-0.407, 1.441]) board(x, 0.606, -1.538, 0.037, 2.321, 0.05, brass, true)
        break
      case -2:
        front(1, 0.692, 2.771, blue)
        stage(-0.539, 2.29, 0.465, 0xb9a994)
        salon(-0.575, 0.465, -1, wine)
        break
      case -5:
        // A45530 under the shade. Narrow pale divider, a low dark
        // display, two inclined pale marks and a light adjoining door.
        front(-1, 0.835, 2.776, 0xcbb9a1)
        stage(0.464, 2.443, 0.733, 0x8e8272)
        board(-0.794, 0.414, 0.025, 0.058, 2.316, 0.047, vellum)
        for (const x of [-0.293, 0.202, 0.697]) {
          const y = stand(x, 0.733, -0.652, 0.371, 0.37 + 0.42 * (x + 0.293), 0x715b4e)
          form(dish, x, y, -0.652, 0.348, 0.162, vellum)
        }
        frame(1.231, 0.733, -1.01, 0.525, 0.698, blue)
        break
      case -6:
        front(1, 0.647, 2.562, 0x765340)
        stage(-0.56, 2.293, 0.509, 0xe8dccc)
        for (const x of [-1.23, -0.247]) {
          table(x, 0.509, -0.766, 0x745031, 0.652, 0.423)
          lamp(x, 0.932, -0.766, x < -1 ? 0.953 : 1.235, x < -1 ? blue : tobacco)
        }
        break
      case 4:
        // S4 divided opening at left, door at right. The shelf sits
        // behind the existing 1.223 m apron. Retain its empty plaque.
        board(-0.115, 0.23, -0.697, 1.756, 1.002, 0.759, 0x947959)
        form(jar, -0.536, 1.232, -0.668, 0.281, 0.452, vellum)
        form(dish, 0.227, 1.232, -0.623, 0.358, 0.198, 0xc6a781)
        break
      case 5:
        // A47154. A dark square in a light head and a tall dark light
        // below. The two-line reflection in Dumas cannot locate a name.
        front(-1, 0.814, 2.344, 0xd7c8af)
        board(0.248, 2.586, 0.024, 0.817, 0.756, 0.052, 0x534437)
        stage(0.476, 2.46, 0.534, 0x85634d)
        salon(0.389, 0.534, 1, jade)
        break
      case 6:
        front(1, 0.642, 2.912, 0xd3be9e)
        stage(-0.592, 2.282, 0.607, 0x671f23)
        for (const x of [-1.092, -0.155]) {
          frame(x, 0.607, -0.821, 0.774, 1.167, x < -1 ? jade : tobacco)
          form(jar, x, 0.607, -0.458, 0.207, 0.34, x < -1 ? vellum : blue)
        }
        break
    }
    return
  }
  // The parapet hides much of the stock in the measured western
  // elevation. Keep the four observed transoms and their divisions.
  switch (bay) {
    case 3:
      // Pleyel. A second instrument is uncertain. A mounted leaf and
      // bound music occupy one stand clear of the narrow west light.
      table(0.283, 0.23, -0.69, 0x694a39, 1.784, 0.953)
      books(-0.21, 1.183, -0.64, wine)
      frame(0.589, 1.183, -0.782, 0.593, 0.519, 0xccb592)
      break
    case 4:
      stage(0, 2.949, 0.695, 0xc8baa4)
      form(dish, -0.496, stand(-0.496, 0.695, -0.587, 0.549, 0.347, iron), -0.587, 0.478, 0.276, tobacco)
      form(jar, 0.482, 0.695, -0.686, 0.327, 0.625, jade)
      break
    case 5:
      stage(0, 1.628, 0.698, 0x846446)
      for (const x of [-0.425, 0.425]) frame(x, 0.698, -0.838, 0.668, 1.076, x < 0 ? blue : jade)
      break
    case 6:
      stage(0.735, 1.692, 0.56, 0x8d765e)
      lamp(0.416, 0.56, -0.651, 1.243, blue)
      form(dish, 1.168, 0.56, -0.647, 0.449, 0.249, vellum)
      break
    default: {
      const side = bay % 2 ? -1 : 1
      const tone = bay <= -5 ? blue : bay <= -3 ? 0xc3a17e : bay < 0 ? 0x725747 : 0xbba580
      front(side, 0.695, bay <= -5 ? 3.011 : bay <= -3 ? 2.502 : 2.805, tone)
      const height = bay <= -5 ? 0.764 : bay <= -3 ? 0.596 : 0.561
      stage(-side * 0.516, 2.296, height, 0x9e8369)
      switch (bay) {
        case -6:
          for (const i of both) {
            const x = -0.516 + 0.508 * i
            const y = stand(x, height, -0.721, 0.551, i < 0 ? 0.675 : 0.308, vellum)
            form(jar, x, y, -0.721, 0.433, i < 0 ? 0.633 : 0.801, i < 0 ? jade : blue)
          }
          break
        case -2:
        case 1:
          triplet(-side * 0.54, height, side, bay === 1 ? blue : wine)
          break
        case -5:
          frame(0.053, height, -1.01, 0.848, 1.403, blue)
          frame(1.051, height, -1.01, 0.747, 1.007, tobacco)
          for (const i of both) books(0.515 + i * 0.365, height, -0.414, i < 0 ? wine : jade)
          break
        case -1:
        case 2:
          salon(-side * 0.54, height, side, bay === 2 ? jade : tobacco)
          break
        case -3:
        case -4:
          lamp(-side * 1.114, height, -0.842, 1.402, bay === -3 ? wine : jade)
          frame(
            -side * 0.191,
            height,
            -0.629,
            0.758,
            bay === -3 ? 0.979 : 1.427,
            bay === -3 ? jade : wine,
          )
      }
    }
  }
}

// The short ends have a 2.94 m aperture. Lina has its own assembly.
export function westEnd(put: Put, m: Finishes, cube: T.BufferGeometry, z: number, dir: number) {
  const { board, stage, triplet, salon, form, lamp, frame, stand, books } = furniture(put, m, cube)
  const north = z < 0
  const atArch = Math.abs(z) < 10
  const outlying = Math.abs(z) > 48
  const trim = north ? 0x7a665a : 0xc9b99d
  board(0, 3.04, -0.069, 2.9, 1.06, 0.103, trim)
  board(0, 2.991, -0.044, 2.9, 0.049, 0.089, brass, true)
  for (const side of both) {
    board(side * 1.421, 0.23, -0.043, 0.096, 2.761, 0.121, iron, true)
    board(side * 1.421, 0.237, 0.025, 0.027, 2.751, 0.019, brass, true)
  }
  const base = atArch ? 0.635 : outlying ? 0.778 : 0.677
  stage(0, 2.71, base, north ? 0xc5ad90 : 0x765c4e)
  if (atArch) {
    // The central north face opposes Lina. The broad display remains
    // visible from both pavement corners of the passage.
    for (const x of [-0.834, 0.834]) {
      const top = stand(x, base, -0.821, 0.51, 0.406, 0x866347)
      lamp(x, top, -0.821, 0.961, jade)
    }
    frame(0, 1.178, -1.534, 1.001, 1.361, wine)
    form(dish, 0, base, -0.519, 0.54, 0.307, vellum)
  } else if (!north && !outlying) {
    // A fitted run of books, with two mounts on the lining above.
    for (const i of both) {
      frame(i * 0.522, 1.437, -1.534, 0.846, i < 0 ? 1.116 : 0.967, i < 0 ? wine : tobacco)
      books(i * 0.436, base, -0.548, i < 0 ? jade : wine)
    }
    form(dish, 0, base, -0.924, 0.357, 0.214, vellum)
  } else if (!north && dir > 0) {
    const y = stand(-0.519, base, -0.766, 0.647, 0.526, 0x8a6246)
    lamp(-0.519, y, -0.766, 1.196, blue)
    frame(0.477, base, -0.842, 1.082, 1.327, jade)
    form(jar, 0.641, base, -0.422, 0.275, 0.582, vellum)
  } else if (outlying && dir < 0) {
    frame(0, 1.468, -1.534, 0.794, 0.974, north ? blue : tobacco)
    for (const x of [-0.757, 0, 0.757]) {
      const y = stand(x, base, -0.731, 0.581, x === 0 ? 0.231 : 0.647, trim)
      form(x === 0 ? dish : jar, x, y, -0.731, 0.427, x === 0 ? 0.246 : 0.571, north ? jade : wine)
    }
  } else if (dir > 0) salon(0, base, dir, jade)
  else triplet(0, base, dir, tobacco)
}

// Shallow windows by the NW terminal. The existing solid backing
// starts 323 mm behind the face and the glass sits at 24 mm.
export function westShallow(put: Put, m: Finishes, cube: T.BufferGeometry, dir: number) {
  const { board, frame, form } = furniture(put, m, cube)
  // The 1.48 m northern pier consumes .74 m of the 6.38 m opening.
  // Centre the case on the clear portion, mirrored on the river side.
  const center = dir * 0.37
  board(center, 0.196, -0.179, 5.64, 0.568, 0.293, 0xaf987d)
  board(center, 2.976, -0.179, 5.64, 0.796, 0.293, 0x594039)
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = center + i * 1.272
    board(x, 0.764, -0.21, 0.048, 2.212, 0.238, brass, true)
    if (i === 2) continue
    const u = x + 0.636
    frame(u, 1.513, -0.295, 0.69, 1.142, [wine, jade, blue, 0xbba585][(i + dir + 5) % 4])
    form(jar, u, 0.764, -0.176, 0.185, i % 2 ? 0.372 : 0.441, i % 2 ? vellum : jade)
  }
}
