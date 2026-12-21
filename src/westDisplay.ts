import type * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { stripes, wrap, gown, mannequin, hanging } from './westStock.ts'
import { pangon, pendant, scrolls } from './westPangon.ts'
import { maxDisplay } from './westMax.ts'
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
  function model(g: T.BufferGeometry, x: number, y: number, z: number, tone: number, h = 1) {
    put(g, m.relief, tone, x, y, z, h, h, h)
  }
  function bolt(x: number, y: number, z: number, w: number, h: number, c: number) {
    const t = board(x, y, z, w, h, 0.112, c)
    for (const a of [-1, 1]) {
      board(x + a * (w * 0.5 - 0.023), y + 0.006, z + 0.058, 0.022, h - 0.013, 0.008, vellum)
      board(x, y + h * 0.696 + a * 0.036, z + 0.063, w - 0.028, 0.03, 0.009, iron)
    }
    return t
  }
  function stack(x: number, y: number, z: number, w: number, c: number) {
    for (const [i, tone] of [c, 0xe7ceac, iron, c, 0xf6e7ca].entries()) {
      board(x + (i % 2) * 0.023, y, z, w - i * 0.011, 0.067, 0.337, tone)
      board(x - w * 0.244, y, z + 0.17, 0.042, 0.065, 0.006, brass)
      y += 0.067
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
  return {
    board,
    front,
    stage,
    stand,
    salon,
    triplet,
    form,
    lamp,
    frame,
    books,
    table,
    model,
    bolt,
    stack,
  }
}

// Signed bay number, counting outwards from the central passage.
// Paired fronts with specialised linings return earlier in street.ts.
export function westBay(put: Put, m: Finishes, cube: T.BufferGeometry, bay: number, river: boolean) {
  const {
    board,
    front,
    stage,
    stand,
    salon,
    triplet,
    form,
    lamp,
    frame,
    books,
    table,
    model,
    stack,
    bolt,
  } = furniture(put, m, cube)
  if (bay === -6) return maxDisplay(put, m, cube, river)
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
        // Plan V, 16. The card shows striped clothes. Design and colours estimated.
        model(stripes, -0.83, 0.465, -0.727, 0xffffff, 1.18)
        model(wrap, 0.008, 0.465, -0.843, 0xffe9da, 0.99)
        stack(-0.131, 0.465, -0.37, 0.711, blue)
        for (const [i, c] of [wine, iron, tobacco, blue].entries()) {
          board(-1.517 + 0.104 * i, 0.465, -1.544, 0.103, 2.289, 0.034, c)
        }
        break
      case -5:
        // A45530 under the shade. Narrow pale divider, a low dark
        // display, two inclined pale marks and a light adjoining door.
        front(-1, 0.835, 2.776, 0xcbb9a1)
        stage(0.464, 2.443, 0.733, 0x8e8272)
        board(-0.794, 0.414, 0.025, 0.058, 2.316, 0.047, vellum)
        for (const x of [-0.293, 0.202, 0.697]) {
          const y = stand(x, 0.733, -0.652, 0.371, 0.37 + 0.42 * (x + 0.293), 0x715b4e)
          form(dish, x, y, -0.652, 0.347 - 0.079 * (x + 0.293), 0.154 + 0.062 * (x + 0.293), vellum)
        }
        frame(1.231, 0.733, -1.01, 0.525, 0.698, blue)
        break
      case 4:
        // S4 divided opening at left, door at right. The shelf sits
        // behind the existing 1.223 m apron. Retain its empty plaque.
        board(-0.115, 0.23, -0.697, 1.756, 1.002, 0.759, 0x947959)
        // Plan V, 30. Keep the divided aperture and raised apron.
        for (const [i, c] of [wine, blue, 0xab9672, jade].entries())
          bolt(-0.763 + 0.295 * i, 1.232, -0.893, 0.276, 0.822 - 0.057 * i, c)
        stack(0.393, 1.232, -0.578, 0.549, blue)
        break
      case 5:
        // A47154. A dark square in a light head and a tall dark light
        // below. The two-line reflection in Dumas cannot locate a name.
        front(-1, 0.814, 2.344, 0xd7c8af)
        board(0.248, 2.586, 0.024, 0.817, 0.756, 0.052, 0x534437)
        stage(0.476, 2.46, 0.534, 0x85634d)
        // Manuel. Flat mounts at different depths above a studio camera.
        frame(1.188, 1.071, -1.534, 0.673, 0.996, 0x947159)
        frame(-0.136, 1.395, -1.534, 0.649, 0.81, tobacco)
        const mount = stand(0.475, 0.534, -0.774, 0.517, 0.696, 0x73482f)
        board(0.475, mount, -0.774, 0.61, 0.433, 0.451, iron)
        for (const x of [0.209, 0.74]) board(x, mount, -0.538, 0.041, 0.433, 0.025, brass, true)
        board(0.475, mount + 0.033, -0.514, 0.404, 0.362, 0.07, 0x936341)
        board(0.475, mount + 0.068, -0.466, 0.31, 0.29, 0.061, iron)
        board(0.475, mount + 0.105, -0.397, 0.21, 0.212, 0.079, brass, true)
        board(0.475, mount + 0.128, -0.348, 0.158, 0.164, 0.019, 0x181720)
        break
      case 6:
        front(1, 0.642, 2.912, 0xd3be9e)
        stage(-0.592, 2.282, 0.607, 0x671f23)
        // Imans. Free-standing heads and shoulders on graduated supports.
        for (const [i, x] of [-1.247, -0.577, 0.094].entries()) {
          const base = stand(
            x,
            0.607,
            -0.655,
            0.585,
            i === 1 ? 0.731 : i ? 0.302 : 0.437,
            i === 1 ? 0x382d2d : 0xe8d9bb,
          )
          model(mannequin, x, base, -0.655, [0xeaccb7, 0xffffff, 0x9ab3c5][i], 1.14)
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
      for (const [i, c] of [jade, wine, 0xb99365, blue].entries())
        bolt(-1.077 + i * 0.679, 0.695, -0.938, 0.498, [1.04, 1.358, 1.11, 0.898][i], c)
      stack(-0.42, 0.695, -0.525, 0.717, wine)
      stack(0.429, 0.695, -0.525, 0.719, jade)
      break
    case 5:
      stage(0, 1.628, 0.698, 0x846446)
      for (const x of [-0.425, 0.425]) frame(x, 0.698, -0.838, 0.668, 1.076, x < 0 ? blue : jade)
      break
    case 6:
      stage(0.735, 1.692, 0.56, 0x8d765e)
      model(gown, 0.366, 0.56, -0.791, 0xe1cbb9, 0.952)
      model(mannequin, 1.136, stand(1.136, 0.56, -0.585, 0.453, 0.329, iron), -0.585, 0xffffff, 1.098)
      break
    default: {
      const side = bay % 2 ? -1 : 1
      const tone = bay <= -5 ? blue : bay <= -3 ? 0xc3a17e : bay < 0 ? 0x725747 : 0xbba580
      front(side, 0.695, bay <= -5 ? 3.011 : bay <= -3 ? 2.502 : 2.805, tone)
      const height = bay <= -5 ? 0.764 : bay <= -3 ? 0.596 : 0.561
      stage(-side * 0.516, 2.296, height, 0x9e8369)
      switch (bay) {
        case -2:
          for (const [i, c] of [wine, blue, tobacco].entries())
            bolt(-1.244 + 0.411 * i, height, -1.063, 0.384, 1.672 - 0.187 * i, c)
          model(stripes, 0.116, height, -0.653, 0x94b5d5, 0.98)
          stack(-0.942, height, -0.542, 0.851, 0xaf6541)
          break
        case 1:
          triplet(0.54, height, side, blue)
          break
        case -5:
          frame(0.053, height, -1.01, 0.848, 1.403, blue)
          frame(1.051, height, -1.01, 0.747, 1.007, tobacco)
          for (const i of both) books(0.515 + i * 0.365, height, -0.414, i < 0 ? wine : jade)
          break
        case -1:
          salon(-side * 0.54, height, side, tobacco)
          break
        case 2: {
          const shelf = board(-0.543, height, -0.78, 1.711, 0.751, 0.552, iron)
          const cap = board(-0.543, shelf, -0.78, 1.774, 0.048, 0.604, 0x826347)
          for (const i of both) {
            board(-0.543 + i * 0.407, height + 0.04, -0.493, 0.786, 0.675, 0.035, 0x865238)
            board(-0.543 + i * 0.092, height + 0.493, -0.465, 0.039, 0.176, 0.026, brass, true)
          }
          lamp(-0.817, cap, -0.755, 1.177, jade)
          books(-0.024, cap, -0.741, blue)
          break
        }
        case -3:
          table(0.538, height, -0.732, 0x7d553a, 1.78, 0.701)
          for (const x of [-0.024, 0.516, 1.086]) books(x, height + 0.701, -0.732, x > 0.9 ? jade : wine)
          for (const x of [0.012, 1.018]) frame(x, 1.745, -1.534, 0.665, 0.649, blue)
          break
        case -4:
          lamp(-side * 1.114, height, -0.842, 1.402, jade)
          frame(-side * 0.191, height, -0.629, 0.758, 1.427, wine)
      }
    }
  }
}

// The short ends have a 2.94 m aperture. Lina has its own assembly.
export function westEnd(put: Put, m: Finishes, cube: T.BufferGeometry, z: number, dir: number) {
  const { board, stage, stand, form, lamp, table, model, stack, bolt } = furniture(put, m, cube)
  const north = z < 0,
    crossing = Math.abs(z) < 10,
    outer = Math.abs(z) > 48
  // Seven distinct cross-passage lights, counted from the central arch.
  const batik = !north && !outer
  const top = batik ? 3.228 : 2.991
  const trim = north
    ? crossing
      ? 0x6e4040
      : outer
        ? dir < 0
          ? 0x476260
          : 0x653e2a
        : 0x665749
    : batik
      ? 0x3f3935
      : dir > 0
        ? 0x463844
        : 0x51372f
  board(0, top + 0.049, batik ? -0.092 : -0.074, 2.9, 4.051 - top, 0.103, trim)
  board(0, top, -0.044, 2.9, 0.049, 0.089, brass, true)
  for (const side of both) {
    board(side * 1.421, 0.23, -0.043, 0.096, top - 0.23, 0.121, iron, true)
    board(side * 1.421, 0.237, 0.025, 0.027, top - 0.244, 0.019, brass, true)
  }
  const base = crossing ? 0.635 : batik ? 0.542 : outer ? 0.678 : 0.602
  stage(0, 2.71, base, north ? 0xc5ad90 : 0x765c4e)
  if (crossing) {
    // Vergne. Keep the dark wraps widely spaced opposite Lina.
    for (const sign of both) {
      const x = 0.617 * sign
      const floor = stand(x, base, -0.737, 0.772, sign > 0 ? 0.318 : 0.148, trim)
      model(wrap, x, floor, -0.737, sign > 0 ? 0xf0ce9c : 0xf6e7fa, sign > 0 ? 1.184 : 1.255)
    }
    stack(0.0, base, -0.402, 0.383, tobacco)
  } else if (batik) {
    // EALP 0 223. Outer diamond profiles on deep sills, a wider middle
    // light and two pale hanging forms. Approximate the visible ironwork.
    board(0, 0.23, -0.067, 2.759, 0.304, 0.074, trim)
    board(0, 0.507, -0.006, 2.758, 0.052, 0.06, brass, true)
    board(0, 2.771, -0.028, 0.174, 0.017, 0.03, brass, true)
    put(pendant, m.stone, 0xe2cc95, 0, 2.788, -0.029, 1, 1, 1)
    board(0, 3.326, -0.046, 2.736, 0.036, 0.044, brass, true)
    put(pangon, m.stone, vellum, 0, 3.362, -0.038, 1, 1.215, 1)
    board(0, 3.668, -0.046, 2.736, 0.034, 0.044, brass, true)
    for (const side of both) {
      board(0.534 * side, 0.23, -0.025, 0.068, 3.836, 0.086, trim, true)
      board(0.544 * side, 0.23, 0.021, 0.016, 3.837, 0.011, brass, true)
      for (const i of [-1, 1]) {
        const x = 0.951 * side
        const bar = (a: number, b: number, y: number, t: number) => {
          put(
            cube,
            m.bronze,
            0x96785a,
            (a + b) / 2,
            (y + t) / 2,
            0.001,
            0.026,
            Math.hypot(a - b, y - t),
            0.036,
            0,
            Math.atan2(a - b, t - y),
          )
        }
        bar(x, x + i * 0.304, 3.233, 1.424)
        bar(x + i * 0.304, x + i * 0.205, 1.115, 0.53)
        board(x + i * 0.304, 1.102, 0.001, 0.089, 0.335, 0.04, trim, true)
        const plaque = (u: number) => {
          put(scrolls, m.stone, 0xc4ab80, u, 1.11, 0.021, 1, 1, 1)
          for (const y of [1.159, 1.261, 1.363])
            put(cube, m.bronze, brass, u, y, 0.036, 0.029, 0.029, 0.011, 0, Math.PI * 0.25)
        }
        plaque(x + i * 0.304)
        if (i < 0) {
          bar(0.107 * side, 0.426 * side, 3.23, 1.413)
          plaque(0.426 * side)
          board(0.426 * side, 1.1, 0.001, 0.103, 0.327, 0.038, trim, true)
          bar(0.426 * side, 0.278 * side, 1.107, 0.526)
        }
      }
    }
    model(gown, 0.131, base, -0.588, 0xffffff, 0.842)
    model(wrap, -0.251, base, -0.97, 0xd0acaa, 0.905)
    model(gown, -1.007, base, -0.715, 0xd4b88f, 1.223)
    model(hanging, 0.933, base, -0.767, 0xffffff, 1.191)
  } else if (!north && dir > 0) {
    model(gown, -0.453, base, -0.712, 0xf7d4c6, 1.233)
    model(mannequin, 0.594, stand(0.594, base, -0.568, 0.592, 0.585, trim), -0.568, 0xc4adc4, 1.137)
    for (const i of [-1, 0, 1])
      bolt(0.715 + i * 0.277, base, -1.14, 0.262, 1.759 - i * 0.204, [jade, wine, blue][i + 1])
  } else if (!north) {
    board(0, 0.23, -1.537, 2.77, 2.699, 0.05, 0xdec8a8)
    for (const side of both) board(side * 1.222, 0.23, -1.503, 0.077, 2.699, 0.024, trim)
    model(wrap, -0.488, base, -0.745, 0xf6ddbc, 1.263)
    model(wrap, 0.624, base, -0.855, 0xa9addb, 1.075)
    stack(0.621, base, -0.376, 0.771, wine)
  } else if (outer && dir < 0) {
    // Lalique. Opalescent palette and separate pedestals are estimates.
    for (const i of [-1, 0, 1]) {
      const x = i * 0.808
      const h = stand(x, base, -0.749, 0.719, i === 0 ? 0.822 : 0.378, 0x315359)
      form(
        i === 0 ? jar : dish,
        x,
        h,
        -0.749,
        i === 0 ? 0.594 : 0.634,
        i === 0 ? 0.859 : 0.43,
        i === 0 ? 0xd2dfd8 : 0x8eb6b0,
      )
      for (const s of both) board(x + s * 0.334, base, -1.12, 0.016, 2.31, 0.023, brass, true)
    }
    for (const i of both) form(jar, 0.389 * i, base, -0.332, 0.234, 0.337, vellum)
  } else if (outer) {
    // Bernel. A writing table with three pulls and a backed seat.
    table(-0.308, base, -0.853, 0x74412a, 1.854, 0.801)
    for (const i of [-1, 0, 1]) {
      board(-0.308 + i * 0.539, base + 0.596, -0.69, 0.525, 0.135, 0.088, 0x966445)
      board(-0.308 + i * 0.539, base + 0.645, -0.632, 0.106, 0.028, 0.034, brass, true)
    }
    lamp(-0.862, base + 0.801, -0.857, 0.788, 0x955546)
    const h = stand(0.982, base, -0.611, 0.542, 0.485, 0x6f4227)
    board(0.982, h, -0.603, 0.54, 0.114, 0.509, 0x87533d)
    board(0.982, h, -0.866, 0.506, 0.683, 0.074, 0x74412a)
    board(0.982, h + 0.18, -0.82, 0.406, 0.425, 0.048, 0xa86845)
  } else {
    // Jungmann and Corby. Raised outer bay and a lighter counter.
    model(wrap, -0.671, base, -0.686, 0xf2deb1, 1.335)
    const h = stand(0.611, base, -0.807, 0.917, 0.518, 0x553d32)
    model(mannequin, 0.518, h, -0.921, 0xeccea6, 1.24)
    stack(0.593, h, -0.551, 0.704, 0x795b42)
  }
}

// Shallow windows by the NW terminal. The existing solid backing
// starts 323 mm behind the face and the glass sits at 24 mm.
export function westShallow(put: Put, m: Finishes, cube: T.BufferGeometry, dir: number) {
  const { board, frame, form, books } = furniture(put, m, cube)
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
    if (dir > 0) {
      frame(u, 1.513, -0.295, 0.69, 1.142, [wine, jade, blue, 0xbba585][(i + dir + 5) % 4])
      form(jar, u, 0.764, -0.176, 0.185, i % 2 ? 0.372 : 0.441, i % 2 ? vellum : jade)
    } else {
      const shelf = board(u, 1.386, -0.183, 1.229, 0.041, 0.251, iron)
      const upper = board(u, 2.071, -0.183, 1.229, 0.041, 0.251, iron)
      books(u + 0.226, 0.764, -0.174, i % 2 ? wine : jade)
      books(u - 0.177, shelf, -0.174, i % 2 ? blue : tobacco)
      form(jar, u + 0.231, shelf, -0.18, 0.187, 0.455, i % 2 ? vellum : jade)
      form(i % 2 ? dish : jar, u, upper, -0.18, 0.215, i % 2 ? 0.231 : 0.465, vellum)
    }
  }
}
