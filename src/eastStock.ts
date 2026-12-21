import type { BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { jourdain } from './eastJourdain.ts'
import { turned } from './turned.ts'
import { collar, nib, glove, wrap } from './eastGoods.ts'

// Plan V concessions with stock inferred from related period work.
// Keep the documented shop fittings, glazing and signs in their own files.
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
const shade = turned(
  'East · silk shade',
  [
    [0, 0],
    [1, 0],
    [1, 0.08],
    [0.59, 0.96],
    [0.59, 1],
    [0, 1],
  ],
  10,
)
const pair = [-1, 1]
const ivory = 0xead7af,
  brass = 0xe3b76b,
  wood = 0x644133
type Show =
  | 'urns'
  | 'lighting'
  | 'albums'
  | 'velvet'
  | 'cloth'
  | 'prints'
  | 'pens'
  | 'enamel'
  | 'mantles'
  | 'gloves'
  | 'tubes'
  | 'writing'
  | 'seating'
type Suite = [Show, number, number, number]
// Street and quay are independent concessions in several numbered plots.
// Null entries have a complete fitted installation in the street assembly.
const north: (Suite | null)[] = [
  ['albums', 0x395045, 0x994a37, 0xc59151],
  ['pens', 0x473739, 0x2f5260, 0x977036],
  null,
  ['mantles', 0x384653, 0xb99572, 0x511f29],
  null,
  null,
]
const northQuay: (Suite | null)[] = [
  null,
  null,
  ['enamel', 0xc3ad8d, 0x174a4b, 0x6a2930],
  ['mantles', 0xbb936d, 0x4a3027, 0x978164],
  ['velvet', 0x724234, 0x759aa3, 0xeacb99],
  null,
]
const south: (Suite | null)[] = [
  ['urns', 0x4e3941, 0x79b2af, 0xd09a55],
  ['gloves', 0x362b2c, 0x80342f, 0x56767a],
  null,
  null,
  null,
  ['lighting', 0x26393b, 0xa1937d, 0xc6b291],
  ['seating', 0xc0945a, 0x753b33, 0xcd8551],
]
const southQuay: (Suite | null)[] = [
  ['tubes', 0x234149, 0x9a3735, 0xcbb684],
  ['cloth', 0x563243, 0xab6155, 0xa4c1bc],
  null,
  null,
  ['prints', 0x4a3a41, 0x5e908e, 0xa86048],
  null,
  ['writing', 0x724932, 0x8ea69e, 0xd09c67],
]
function showcase(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  suite: Suite,
  version: number,
  high: boolean,
  door = 0,
) {
  const [show, wall, hue, silk] = suite
  // The north cloth display uses a walnut case, bronzed pull, and
  // deep coloured velvets. Its quay face carries flat bolt ends.
  const velvet = show === 'velvet'
  const accent = velvet ? 0x27404f : hue
  const second = velvet ? 0x763332 : silk
  const mount = velvet ? 0x5e412e : ivory
  const pull = velvet ? 0x836442 : brass
  // The floor stops exactly at 230 mm and the lining at 1.56 m back.
  // Keep everything behind the existing glass. Mirror the asymmetry
  // between faces, without mirroring the winding of turned solids.
  const hand = version % 2 ? -1 : 1
  const width = high ? 2.746 : 3.56
  const k = (width - door) / 3.56
  const u = (x: number) => hand * (x * k - door / 2)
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
    put(cube, metal ? m.bronze : m.stone, c, u(x), y + h / 2, z, w * k, h, d)
  }
  function pot(g: BufferGeometry, x: number, y: number, z: number, r: number, h: number, c: number) {
    // A bank of smaller ware fits the narrow south bay. Its parent
    // frame already compresses the width by a further 4.125 / 5.75.
    const compact = door > 1 && show === 'urns'
    const radius = k * r * (compact ? 1.15 : 1)
    put(
      g,
      m.stone,
      c,
      u(x),
      y,
      z,
      radius,
      compact ? h * 0.74 : h,
      compact ? (radius * 4.125) / 5.75 : radius,
    )
  }
  const sole = 0.23,
    low = 0.46 + (version % 3) * 0.062,
    lintel = high ? 3.17 : 2.66 + (version % 4) * 0.111
  const gloves = show === 'gloves'
  if (gloves) {
    for (const a of pair) {
      block(a * 1.16, sole, -0.825, 1.212, low - sole, 1.422, wall)
      block(a * 1.16, low, -0.819, 1.211, 0.043, 1.441, mount)
    }
  } else {
    block(0, sole, -0.825, 3.56, low - sole, 1.422, wall)
    block(0, low, -0.819, 3.56, 0.043, 1.441, mount)
  }
  const floor = low + 0.043
  const rearTop = high ? 4.155 : 3.694
  put(cube, m.stone, wall, 0, (rearTop + sole) / 2, -1.545, width + 0.008, rearTop - sole, 0.032)
  function trim(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    metal = false,
  ) {
    put(cube, metal ? m.bronze : m.stone, c, x * hand, y + h / 2, z - (high ? 0.035 : 0), w, h, d)
  }
  // Return windows have a recessed pane. On the regular fronts the
  // divider carries the latch and a pull stands clear of the glass.
  trim(0, lintel, -0.049, high ? 2.908 : 3.592, 0.105, 0.094, wood)
  trim(0, lintel + 0.063, -0.005, width, 0.014, 0.014, brass, true)
  if (gloves) {
    for (const a of pair) {
      trim(a * 0.554, 0.414, -0.048, 0.058, lintel - 0.414, 0.089, wood)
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
    trim(0.542, 1.008, -0.004, 0.067, 0.391, 0.017, pull, true)
    for (const y of [1.046, 1.328]) trim(0.542, y, 0.038, 0.034, 0.036, 0.086, wood)
    trim(0.542, 1.022, 0.087, 0.026, 0.365, 0.031, pull, true)
  } else if (door) {
    const edge = 1.78 - door
    const stile = edge + 0.051
    trim(stile, 0.414, -0.052, 0.102, lintel - 0.414, 0.102, wood)
    trim(stile - 0.041, 0.421, -0.005, 0.011, lintel - 0.425, 0.017, velvet ? 0x32221b : brass, !velvet)
    trim(1.752, 0.414, -0.049, 0.065, lintel - 0.414, 0.104, wood)
    trim(edge + door / 2 + 0.02, 0.414, -0.046, door - 0.15, 0.298, 0.072, wall)
    trim(edge + door / 2 + 0.02, 0.699, -0.013, door - 0.175, 0.024, 0.031, brass, true)
    trim(stile, 1.008, -0.004, 0.067, 0.391, 0.017, pull, true)
    for (const y of [1.046, 1.328]) trim(stile, y, 0.038, 0.034, 0.036, 0.086, wood)
    trim(stile, 1.022, 0.087, 0.026, 0.365, 0.031, pull, true)
  } else if (!high && version % 3 !== 1) {
    const pos = (version % 3 === 0 ? 1.07 : -0.89) * k
    trim(pos, 0.414, -0.038, 0.046, lintel - 0.414, 0.079, wood)
    trim(pos, 0.44, -0.003, 0.018, lintel - 0.48, 0.011, brass, true)
  }
  if (gloves) {
    // The short central panel over the double crossing has splayed cheeks.
    trim(0, lintel + 0.106, -0.071, 3.54, 0.508, 0.082, 0x211a1b)
    for (const a of pair) {
      trim(0.571 * a, lintel + 0.102, -0.028, 0.039, 0.509, 0.035, brass, true)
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
    trim(0, lintel + 0.244, -0.022, 0.694, 0.212, 0.026, brass, true)
    trim(0, lintel + 0.275, -0.012, 0.632, 0.152, 0.017, 0x32262b)
  } else if (version % 2 === 0) {
    for (const a of pair)
      trim(
        a * width * 0.32,
        lintel + 0.105,
        -0.036,
        0.032,
        (high ? 4.096 : 3.549) - lintel - 0.105,
        0.054,
        brass,
        true,
      )
  } else {
    trim(0, lintel + 0.105, -0.103, width, 0.228, 0.043, accent)
    for (const a of pair)
      trim(a * width * 0.386, lintel + 0.112, -0.103, 0.034, 0.214, 0.051, brass, true)
  }
  function dais(x: number, z: number, w: number, d: number, h: number, base = wall) {
    block(x, floor, z, w, h - 0.033, d, base)
    block(x, floor + h - 0.033, z, w + 0.046, 0.033, d + 0.032, mount)
    return floor + h
  }
  // Shallow geometric insets, held off the coloured ground by millimetres.
  // Ornament is inferred. Nothing here supplies legible names or text.
  function panel(x: number, y: number, w: number, h: number, c: number) {
    block(x, y, -1.503, w, h, 0.062, wood)
    block(x, y + 0.046, -1.47, w - 0.09, h - 0.092, 0.015, ivory)
    block(x, y + 0.084, -1.457, w - 0.166, h - 0.168, 0.015, c)
    const a = w - 0.204,
      b = h - 0.206
    const style = (version + (x > 0 ? 1 : 0)) % 3
    function inlay(dx: number, dy: number, sw: number, sh: number, tone: number, angle = 0, layer = 0) {
      put(
        cube,
        m.stone,
        tone,
        u(x + dx * a),
        y + h / 2 + dy * b,
        -1.448 + layer * 0.004,
        sw * a * k,
        sh * b,
        0.006,
        0,
        hand * angle,
      )
    }
    if (style === 0) {
      // Stepped fountain with a pair of ascending shoulders.
      for (let i = -2; i <= 2; i++) {
        const rise = 0.82 - 0.18 * Math.abs(i)
        inlay(i * 0.157, rise / 2 - 0.414, 0.122, rise, i % 2 ? wall : ivory)
      }
      inlay(0, -0.289, 0.87, 0.053, wood, 0, 1)
    } else if (style === 1) {
      // Faceted lozenges and a vertical rule.
      inlay(0, 0, 0.043, 0.927, ivory)
      for (const i of [-1, 0, 1]) {
        const side = i ? 0.194 : 0.376
        const d = side * a * k
        inlay(0, i * 0.325, side, d / b, i ? ivory : wall, Math.PI / 4, 1)
      }
      inlay(0, 0, 0.163, (0.163 * a * k) / b, ivory, Math.PI / 4, 2)
    } else {
      // Split palm with spines laid onto the same backing.
      inlay(0, -0.11, 0.054, 0.665, wall, 0, 0.25)
      for (const i of pair)
        for (let j = 0; j < 3; j++) {
          const angle = Math.atan2(0.323 * a * k, 0.246 * b)
          inlay(
            i * 0.194,
            -0.195 + 0.222 * j,
            0.082,
            Math.hypot(0.323 * a * k, 0.246 * b) / b,
            j === 1 ? wall : ivory,
            -i * angle,
          )
        }
    }
  }
  function lamp(x: number, y: number, z: number, s: number, c: number) {
    pot(vase, x, y, z, 0.176 * s, 0.44 * s, c)
    block(x, y + 0.365 * s, z, 0.033 * s, 0.275 * s, 0.033 * s, brass, true)
    pot(shade, x, y + 0.64 * s, z, 0.307 * s, 0.313 * s, ivory)
  }
  if (show === 'urns') {
    panel(-0.27, floor + 0.18, 1.18, 1.956, second)
    const a = dais(-0.26, -1, 0.73, 0.68, 0.81, wood)
    pot(vase, -0.26, a, -1, 0.273, version % 2 ? 0.93 : 0.73, ivory)
    const b = dais(0.88, -0.77, 0.82, 0.7, 0.49, second)
    pot(dish, 0.88, b, -0.77, 0.36, 0.35, accent)
    pot(vase, -1.125, floor, -0.54, 0.241, 0.575, accent)
    pot(dish, 0.02, floor, -0.352, 0.215, 0.169, ivory)
  } else if (show === 'lighting') {
    // Two return panels behind the tabletop. The dark foot and apron
    // are two different heights, leaving the space under the table open.
    for (const a of pair) {
      const h = (a < 0 ? 1.64 : 1.97) + 0.12
      panel(a * 0.61, floor, 1.16, h, a < 0 ? accent : second)
      for (const z of [-1.04, -0.51]) block(a * 0.7, floor, z, 0.077, 0.652, 0.077, wood)
    }
    block(0, floor + 0.624, -0.775, 1.55, 0.09, 0.643, wood)
    block(0, floor + 0.714, -0.775, 1.74, 0.051, 0.79, ivory)
    const table = floor + 0.765
    lamp(0.404, table, -0.774, 1.15, accent)
    lamp(-1.276, dais(-1.276, -0.738, 0.65, 0.734, 0.482, wood), -0.738, 0.89, second)
    pot(dish, -0.414, table, -0.765, 0.26, 0.195, ivory)
  } else if (gloves) {
    // EALP 0 222. Two decks of stands, light overhanging shades.
    for (const a of pair) {
      const x = a * 1.16
      block(x, floor, -1.089, 1.141, 1.722, 0.061, second)
      for (const level of [floor, floor + 0.862]) {
        block(x, level, -0.769, 1.177, 0.041, 0.735, wood)
        block(x, level + 0.021, -0.4, 1.181, 0.016, 0.013, brass, true)
        for (const i of [-1, 0, 1]) {
          const b = x + i * 0.353
          const h = i === 0 ? 0.642 : 0.377 + 0.061 * ((a + i + 2) % 3)
          block(b, level + 0.041, -0.712, 0.221, 0.03, 0.142, wood)
          block(b, level + 0.071, -0.712, 0.022, h, 0.025, brass, true)
          for (const s of pair) {
            const c = i === 0 ? accent : (a+i===0 && level>floor ? 0x403631 : ivory)
            put(glove, m.stone, c, u(b + s * 0.065), level + 0.071 + h - 0.218, -0.692, 1.04, 1, 1)
          }
          block(b, level + 0.052 + h, -0.697, 0.226, 0.049, 0.066, i === 0 ? ivory : accent)
        }
      }
      for (const side of pair) block(x + side * 0.554, floor, -0.412, 0.038, 1.681, 0.042, wood)
      for (const level of [floor + 0.041, floor + 0.903])
        block(x - 0.16, level, -0.446, 0.264, 0.091, 0.021, ivory)
      block(x, lintel - 0.031, -0.377, 0.025, 0.032, 0.686, brass, true)
      block(x, floor + 1.668, -0.717, 1.166, 0.045, 0.68, wood)

    }
  } else if (show === 'mantles') {
    const count = high ? 1 : door ? 2 : 3
    const rail = 1.936
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1) / 2) * (door ? 1.263 : 1.104)
      const z = j % 2 ? -0.608 : -0.871
      const base = dais(x, z, 1.007, 0.816, 0.121 + 0.104 * (j % 2), wood)
      const len = j % 2 ? 1.081 : j === 2 ? 1.23 : 1.347,
        top = floor + rail - 0.076 * (j % 2)
      block(x, base, z, 0.05, top - base, 0.052, brass, true)
      block(x, base, z, 0.496, 0.042, 0.372, brass, true)
      const tone = j === 1 ? second : accent
      put(wrap, m.stone, tone, u(x), top - len, z, 1, len, 1, 0, 0, 0.14 * (j - 1))
      put(collar, m.stone, j % 2 ? wood : second, u(x), top - len, z, 1, len, 1, 0, 0, 0.14 * (j - 1))
      block(x, top - 0.095, z, 0.087, 0.109, 0.089, wood)
    }
    if (high) {
      for (const side of pair) {
        const y = dais(side * 1.251, -0.754, 0.672, 0.649, 0.237, accent)
        pot(shade, side * 1.251, y, -0.754, 0.307, 0.249, second)
      }
    }
  } else if (show === 'pens') {
    // Pen cases and boards of metal nib samples.
    for (const a of pair) {
      const x = a * 0.793
      block(x, floor, -1.311, 1.406, 1.76, 0.224, wood)
      block(x, floor + 0.138, -1.192, 1.196, 1.456, 0.023, accent)
      for (let j = 0; j < 4; j++)
        for (let i = -2; i <= 2; i++) {
          const b = x + i * 0.212
          const h = 0.836 + 0.11 * ((i + j + 5) % 5)
          put(nib, m.bronze, j % 2 ? brass : ivory, u(b), floor + 0.302 + j * 0.321, -1.177, 0.996, h, 1)
          block(b, floor + 0.302 + j * 0.321 + 0.071 * h, -1.168, 0.011, 0.074 * h, 0.006, accent)
        }
      const y = dais(x, -0.746, 1.365, 0.568, 0.356, wood)
      block(x, y, -0.743, 1.221, 0.061, 0.476, accent)
      for (let j = 0; j < 8; j++)
        block(x + (j - 3.5) * 0.136, y + 0.061, -0.743, 0.045, 0.038, 0.386, j % 2 ? second : ivory)
    }
  } else if (show === 'enamel') {
    // Magne's tiered enamel display with a dark lozenge in the side leaf.
    block(-1.266, floor, -0.276, 0.844, 1.99, 0.074, ivory)
    put(cube, m.stone, accent, u(-1.266), floor + 0.957, -0.223, 0.482, 0.482, 0.044, 0, Math.PI / 4)
    for (const x of [-0.406, 1.212]) {
      for (const side of pair) block(x + side * 0.357, floor, -0.971, 0.031, 1.417, 0.048, wood)
      for (const [i, y] of [floor, floor + 0.459, floor + 0.931].entries()) {
        block(x, y, -0.838, 0.788, 0.038, 0.472, wood)
        pot(
          i === 0 ? dish : vase,
          x,
          y + 0.038,
          -0.837,
          0.156,
          i === 1 ? 0.283 : 0.181,
          i === 1 ? silk : accent,
        )
      }
    }
    const y = dais(0.4, -0.437, 0.744, 0.466, 0.442)
    pot(dish, 0.4, y, -0.437, 0.21, 0.176, ivory)
  } else if (show === 'tubes') {
    // Tooth powder and dentifrice cartons. No package inscription is resolved.
    for (let j = 0; j < 3; j++) {
      const z = -0.373 - j * 0.433,
        h = floor + 0.152 + 0.343 * j,
        w = 3.25 - j * 0.552
      block(0, floor, z, w, h - floor, 0.388, accent)
      block(0, h, z, w + 0.045, 0.037, 0.418, mount)
      for (let i = j - 4; i <= 4 - j; i++) {
        const x = i * 0.346
        block(x, h + 0.037, z, 0.156, 0.237, 0.094, (i + j) % 2 ? ivory : second)
        block(x, h + 0.124, z + 0.047, 0.157, 0.046, 0.008, accent)
      }
    }
  } else if (show === 'seating' || show === 'writing') {
    const desk = show === 'writing'
    const x = desk ? -0.383 : 0.428
    panel(x, floor + 0.458, 1.234, 1.505, accent)
    const chair = (x: number, z: number, c: number) => {
      for (const a of pair)
        for (const b of pair)
          block(x + 0.338 * a, floor, z + 0.273 * b, 0.078, b === 1 ? 0.417 : 0.898, 0.077, wood)
      block(x, floor + 0.394, z, 0.762, 0.125, 0.631, c)
      block(x, floor + 0.529, z - 0.27, 0.711, 0.393, 0.113, c)
      for (const a of pair) {
        block(x + 0.353 * a, floor + 0.518, z + 0.172, 0.042, 0.166, 0.044, brass, true)
        block(x + 0.347 * a, floor + 0.681, z, 0.086, 0.05, 0.559, wood)
      }
    }
    if (desk) {
      for (const a of pair) {
        const t = x + a * 0.69
        block(t, floor, -0.953, 0.468, 0.774, 0.626, wood)
        for (let j = 0; j < 3; j++) {
          block(t, floor + 0.113 + j * 0.204, -0.633, 0.42, 0.195, 0.023, accent)
          block(t, floor + 0.215 + j * 0.204, -0.615, 0.107, 0.036, 0.028, brass, true)
        }
      }
      block(x, floor + 0.768, -0.953, 2.022, 0.055, 0.737, wood)
      lamp(x - 0.524, floor + 0.823, -0.987, 0.754, ivory)
      chair(1.163, -0.697, silk)
    } else {
      chair(-0.835, -0.858, accent)
      chair(0.611, -0.754, silk)
      lamp(0.089, dais(0.089, -1.191, 0.414, 0.424, 0.568), -1.191, 0.686, second)
    }
  } else if (show === 'cloth' || velvet) {
    // Drape samples turn over a continuous horizontal head rail.
    const rail = lintel - 0.198
    block(0, rail, -1.215, 3.034, 0.057, 0.099, wood)
    for (const a of pair) block(1.485 * a, rail + 0.006, -1.364, 0.054, 0.045, 0.354, brass, true)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.548,
        h = 1.29 + 0.144 * ((i + version + 3) % 4),
        c = [mount, accent, second, mount, accent][i + 2]
      if (velvet) {
        // Draped over a rail with turned selvages and a folded hem.
        const field = [0x904726, accent, second, 0x83442f, accent][i + 2]
        const edge = [0x643f27, 0x233943, 0x572534, 0x593825, 0x223b42][i + 2]
        block(x, rail - h, -1.148, 0.364, h + 0.066, 0.026, field)
        for (const a of pair) {
          const inset = hand * a
          put(
            cube,
            m.stone,
            edge,
            u(x + a * 0.21),
            rail + 0.033 - h / 2,
            -1.157,
            0.067 * k,
            h + 0.066,
            0.018,
            0,
            0,
            inset * 0.44,
          )
        }
        block(x, rail - h, -1.132, 0.368, 0.071, 0.012, edge)
      } else block(x, rail - h, -1.148, 0.486, h + 0.066, 0.057, c)
      block(x, rail + 0.057, -1.215, 0.481, 0.019, 0.155, c)
      block(
        x,
        rail - h + 0.078,
        velvet ? -1.133 : -1.117,
        velvet ? 0.357 : 0.491,
        0.031,
        0.011,
        pull,
        true,
      )
    }
    const table = dais(0.086, -0.537, 1.94, 0.578, 0.314, wood)
    for (let j = 0; j < 5; j++)
      block(
        -0.27 + 0.066 * (j % 2),
        table + j * 0.085,
        -0.541,
        0.899 - 0.068 * j,
        0.085,
        0.48,
        j % 2 ? second : mount,
      )
    block(0.679, table, -0.544, 0.49, 0.105, 0.423, accent)
  } else if (show === 'prints') {
    panel(-0.702, floor + 0.52, 1.23, 1.633, accent)
    panel(0.717, floor + 0.697, 1.013, 1.226, second)
    for (const a of pair) {
      const x = 0.659 * a
      const y = dais(x, -0.732, 1.066, 0.731, a < 0 ? 0.344 : 0.546, wood)
      pot(
        a < 0 ? dish : vase,
        x,
        y,
        -0.761,
        a < 0 ? 0.37 : 0.204,
        a < 0 ? 0.307 : 0.712,
        a < 0 ? second : ivory,
      )
    }
  } else {
    // Bound volumes set at the back of a stepped counter.
    const y = dais(-0.12, -0.964, 2.694, 0.678, 0.548, wood)
    for (let i = -5; i <= 5; i++) {
      const h = 0.371 + 0.037 * ((i + version + 6) % 5),
        x = i * 0.113 - 0.43
      block(x, y, -1.02, 0.103, h, 0.312, [second, accent, ivory][(i + 6) % 3])
      block(x, y + h - 0.079, -0.86, 0.106, 0.019, 0.013, brass, true)
    }
    panel(0.412, y + 0.084, 0.864, 1.23, accent)
    for (let j = 0; j < 3; j++)
      block(0.701, y + j * 0.071, -0.959, 0.573, 0.071, 0.446, j === 1 ? ivory : second)
  }
}

// Histories of the through room and the main Acropole frontage are
// independent. Their fitted installations must not receive stock here.
export function eastBay(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  sign: number,
  index: number,
  outer: boolean,
) {
  if (sign > 0 && outer && index === 5) return jourdain(put, m, cube, vase, dish)
  if (sign < 0 && outer && index < 2) {
    // N1/2 have their own glazed aperture, deep door and head rail in
    // eastShops.ts. Keep the N1 arch and its single central leaf free.
    const base = index === 0 ? 0.21 : 0.48
    const stand = (x: number, w: number, h: number, c: number) => {
      put(cube, m.stone, wood, x, base + h / 2, -0.185, w, h, 0.803)
      put(cube, m.bronze, brass, x, base + h + 0.024, -0.185, w + 0.022, 0.048, 0.835)
      const top = base + h + 0.048
      for (let i = 0; i < 5; i++) {
        const t = i % 2 ? ivory : c
        put(cube, m.stone, t, x, top + 0.035 + i * 0.07, -0.11, w * 0.76 - i * 0.022, 0.07, 0.43)
        put(cube, m.stone, wood, x, top + 0.035 + i * 0.07, 0.105, w * 0.57 - i * 0.022, 0.041, 0.012)
      }
      for (let i = -1; i <= 1; i++) {
        const u = x + i * w * 0.24
        put(cube, m.stone, i ? c : ivory, u, top + 0.54, -0.424, w * 0.22, 1.08, 0.086)
        put(cube, m.stone, i ? ivory : wood, u, top + 0.57, -0.379, w * 0.166, 0.54, 0.009)
      }
    }
    if (index === 0) {
      // Folios and broad display covers flank the fitted arched entrance.
      stand(0.038, 0.592, 0.499, 0x394d42)
      stand(1.929, 0.664, 0.653, 0x8f493b)
    } else {
      // P. Kiss, ironwork. Two larger central medallion fields and narrow
      // flanking lozenges are characteristic of Rapport III, plate LIII.
      for (let i = 0; i < 4; i++) {
        const x = -2.022 + i,
          tone = 0x42372f
        put(cube, m.stone, 0xcebb9e, x, 1.457, -0.26, 0.933, 1.954, 0.05)
        for (const a of pair) {
          put(cube, m.bronze, tone, x + a * 0.414, 1.408, 0.035, 0.043, 1.856, 0.056)
          put(cube, m.bronze, tone, x, 1.409 + a * 0.846, 0.038, 0.86, 0.043, 0.058)
        }
        for (const j of [-1, 0, 1]) {
          const y = 1.411 + j * 0.526
          for (const a of pair)
            for (const b of pair)
              put(
                cube,
                m.bronze,
                tone,
                x + a * 0.157,
                y + b * 0.13,
                0.039,
                0.432,
                0.033,
                0.041,
                0,
                -a * b * 0.691,
              )
          put(cube, m.bronze, tone, x, y, 0.033, 0.037, 0.516, 0.045)
          for (const a of pair) put(cube, m.bronze, brass, x + a * 0.365, y, 0.033, 0.142, 0.037, 0.038)
        }
      }
    }
    return
  }
  const suite = (sign < 0 ? (outer ? northQuay : north) : outer ? southQuay : south)[index]
  if (!suite) return
  // The two short southern bays use a wider leaf before the parent scale.
  const fitted = !outer && (index === 1 || index >= 3 || (sign > 0 && index === 0))
  const door = !fitted || suite[0] === 'gloves' ? 0 : sign > 0 && index < 2 ? 1.184 : 0.985
  showcase(put, m, cube, suite, index * 3 + (outer ? 1 : 0) + (sign > 0 ? 4 : 0), false, door)
}

const ends: Suite[] = [
  ['urns', 0x2c4346, 0xb17c4d, 0x759a9a],
  ['mantles', 0x7f3b32, 0x352827, 0xae8857],

  ['prints', 0x315662, 0xb98359, 0x567f96],
  ['writing', 0xbb9366, 0x512c20, 0x824534],
  ['seating', 0x513931, 0x4f7376, 0xe6c78a],
]
export function eastEnd(put: Put, m: Finishes, cube: BufferGeometry, z: number) {
  const i = z < 0 ? (z < -60 ? 0 : 1) : z < 45 ? 2 : z < 55 ? 3 : 4
  showcase(put, m, cube, ends[i], i + (z < 0 ? 2 : 4), true)
}

// The far north pier splits each shallow light. Attach the two small
// shelves to the backplate. Its front is 323 mm behind the wall face.
export function eastPair(put: Put, m: Finishes, cube: BufferGeometry, outer: boolean) {
  for (const a of pair) {
    const x = a * 1.19
    put(cube, m.stone, outer ? 0x849d9b : 0xc6a975, x, 1.877, -0.319, 0.74, 3.147, 0.029)
    for (let i = 0; i < 2; i++) {
      const y = 0.716 + i * 1.02
      put(cube, m.bronze, brass, x, y, -0.206, 0.77, 0.055, 0.24)
      const h = y + 0.0275
      if (outer) {
        put(cube, m.bronze, 0x684830, x, h + 0.113, -0.211, 0.032, 0.226, 0.031)
        put(dish, m.stone, i ? ivory : 0xa1734d, x, h + 0.226, -0.206, 0.265, 0.226, 0.094)
      } else {
        for (let j = 0; j < 3; j++)
          put(
            cube,
            m.stone,
            [0x724735, 0x382e32, 0xc09874][j],
            x,
            h + 0.065 + j * 0.13,
            -0.197,
            0.612 - j * 0.08,
            0.13,
            0.191,
          )
      }
    }
  }
}
