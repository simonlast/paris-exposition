import type { BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { turned } from './turned.ts'

// Study of the unassigned fronts. The catalogue is evidence for the kinds
// of installation on this bridge, not for placing a named merchant here.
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
type Show = 'urns' | 'lighting' | 'trunks' | 'albums' | 'velvet' | 'cloth' | 'prints' | 'table'
type Suite = [Show, number, number, number]
// Same palette and merchandise across each pair of windows. Reading
// outwards from the main arch, N3 is the back of L'Acropole and S3 is
// the through room at Herbst. Only the river room of N3 is filled here.
const north: Suite[] = [
  ['lighting', 0x3e4b53, 0xd79867, 0x91b3ac],
  ['velvet', 0x754336, 0x759aa3, 0xeacb99],
  ['urns', 0x4e3941, 0x79b2af, 0xd09a55],
  ['trunks', 0x87725c, 0x993d2b, 0x49675b],
  ['prints', 0x394c54, 0xab6155, 0xa4c1bc],
  ['table', 0x664f39, 0xa6b58d, 0xc37152],
]
const south: (Suite | null)[] = [
  ['albums', 0x704831, 0xcf6c45, 0x66959a],
  ['urns', 0x465458, 0xb35939, 0x8ab8be],
  null,
  ['lighting', 0x494038, 0x9faa7c, 0xb58747],
  ['cloth', 0x384957, 0xb86549, 0xb4cece],
  ['trunks', 0x595740, 0x957056, 0x722e2e],
  ['prints', 0x6f4e42, 0x68908a, 0xb38356],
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
  block(0, sole, -0.825, 3.56, low - sole, 1.422, wall)
  block(0, low, -0.819, 3.56, 0.043, 1.441, mount)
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
  if (door) {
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
  } else if (version % 3 !== 1) {
    const pos = (version % 3 === 0 ? 1.07 : -0.89) * k
    trim(pos, high ? 0.23 : 0.414, -0.038, 0.046, lintel - (high ? 0.23 : 0.414), 0.079, wood)
    trim(pos, 0.44, -0.003, 0.018, lintel - 0.48, 0.011, brass, true)
  }
  if (version % 2 === 0) {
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
  } else if (show === 'lighting' || show === 'table') {
    // Two return panels behind the tabletop. The dark foot and apron
    // are two different heights, leaving the space under the table open.
    const tall = show === 'lighting'
    for (const a of pair) {
      const h = (a < 0 ? 1.64 : 1.97) + (tall ? 0.12 : 0)
      panel(a * 0.61, floor, 1.16, h, a < 0 ? accent : second)
      for (const z of [-1.04, -0.51]) block(a * 0.7, floor, z, 0.077, 0.652, 0.077, wood)
    }
    block(0, floor + 0.624, -0.775, 1.55, 0.09, 0.643, wood)
    block(0, floor + 0.714, -0.775, 1.74, 0.051, 0.79, ivory)
    const table = floor + 0.765
    if (tall) {
      lamp(0.404, table, -0.774, 1.15, accent)
      lamp(-1.276, dais(-1.276, -0.738, 0.65, 0.734, 0.482, wood), -0.738, 0.89, second)
      pot(dish, -0.414, table, -0.765, 0.26, 0.195, ivory)
    } else {
      pot(vase, -0.458, table, -0.822, 0.179, 0.637, accent)
      pot(dish, 0.307, table, -0.744, 0.287, 0.28, second)
      lamp(1.31, dais(1.31, -0.94, 0.573, 0.734, 0.342, wood), -0.94, 0.825, ivory)
    }
  } else if (show === 'trunks') {
    function trunk(x: number, z: number, y: number, w: number, h: number, c: number) {
      block(x, y, z, w, h, 0.64, c)
      block(x, y + h - 0.084, z, w + 0.009, 0.067, 0.676, wood)
      for (const side of pair) block(x + w * 0.341 * side, y + 0.0015, z, 0.058, h - 0.003, 0.69, ivory)
      block(x, y + h - 0.147, z + 0.348, 0.11, 0.107, 0.064, brass, true)
      return y + h
    }
    const a = trunk(-0.482, -0.973, floor, 1.54, 0.622, accent)
    const b = trunk(-0.402, -0.973, a, 1.21, 0.445, second)
    trunk(-0.49, -0.973, b, 0.973, 0.305, accent)
    trunk(0.889, -0.643, floor, 0.94, 0.461, second)
    panel(0.842, floor + 0.693, 0.868, 1.095, accent)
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
  if (sign < 0 && index === 2 && !outer) return
  const suite = (sign < 0 ? north : south)[index]
  if (!suite) return
  if (sign < 0 && outer && index < 2) {
    // N1/2 have their own glazed aperture, deep door and head rail in
    // eastShops.ts. Keep the N1 arch and its single central leaf free.
    const base = index === 0 ? 0.21 : 0.48
    const stand = (
      x: number,
      w: number,
      h: number,
      c: number,
      form: BufferGeometry,
      r: number,
      lift: number,
    ) => {
      put(cube, m.stone, wood, x, base + h / 2, -0.185, w, h, 0.803)
      put(cube, m.bronze, brass, x, base + h + 0.024, -0.185, w + 0.022, 0.048, 0.835)
      const top = base + h + 0.048
      put(form, m.stone, c, x, top, -0.185, r, lift, r)
      return top + lift
    }
    if (index === 0) {
      const left = stand(0.038, 0.592, 0.499, suite[2], vase, 0.2, 0.516)
      const right = stand(1.929, 0.664, 0.653, suite[3], vase, 0.218, 0.403)
      for (const [x, y] of [
        [0.038, left],
        [1.929, right],
      ]) {
        put(cube, m.bronze, brass, x, y + 0.075, -0.185, 0.039, 0.304, 0.039)
        put(shade, m.stone, ivory, x, y + 0.227, -0.185, 0.303, 0.336, 0.303)
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const x = -2.022 + i
        put(
          cube,
          m.stone,
          [0xbc986e, suite[2], suite[1], 0xd4be93][i],
          x,
          1.823,
          -1.492,
          0.898,
          1.513,
          0.042,
        )
        put(cube, m.bronze, brass, x, 1.17, -1.469, 0.899, 0.035, 0.012)
        const count = i % 2 ? 3 : 5
        for (let j = 0; j < count; j++) {
          put(
            cube,
            m.stone,
            [ivory, suite[2], suite[3]][(i + j) % 3],
            x,
            base + 0.047 + j * 0.094,
            -0.172,
            0.746 - 0.027 * j,
            0.094,
            0.62,
          )
        }
      }
    }
    return
  }
  // The two short southern bays use a wider leaf before the parent scale.
  const fitted = !outer && (index === 1 || index >= 3 || (sign > 0 && index === 0))
  const door = !fitted ? 0 : sign > 0 && index < 2 ? 1.184 : 0.985
  showcase(put, m, cube, suite, index * 3 + (outer ? 1 : 0) + (sign > 0 ? 4 : 0), false, door)
}

const ends: Suite[] = [
  ['trunks', 0x846453, 0x778c75, 0xa84938],
  ['prints', 0x395259, 0xc47969, 0x78978a],
  ['table', 0x6a4b42, 0xc78559, 0x5f8a93],
  ['cloth', 0x594444, 0xddaa72, 0x738f81],
  ['urns', 0x743b34, 0x596977, 0x89a495],
  ['albums', 0x655144, 0x477c80, 0xb96f58],
  ['lighting', 0x334b4f, 0xc77649, 0xcbab70],
]
export function eastEnd(put: Put, m: Finishes, cube: BufferGeometry, z: number) {
  const i = z < 0 ? (z < -60 ? 0 : z < -50 ? 1 : 2) : z < 10 ? 3 : z < 45 ? 4 : z < 55 ? 5 : 6
  showcase(put, m, cube, ends[i], i + 2, true)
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
      put(
        vase,
        m.stone,
        a > 0 !== (i === 1) ? ivory : 0x814c46,
        x,
        y + 0.0275,
        -0.191,
        0.168,
        0.511 + 0.078 * i,
        0.095,
      )
    }
  }
}
