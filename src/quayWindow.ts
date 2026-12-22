import * as T from 'three'
import { Mold } from './geometry/mold.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// Maciet 309-20-39. Trace the six cut letters and the nested arcs in a
// 1000 × 302 rectification. The P counter, open Y and both bars of the
// second L have their own outlines. The west elevation in A73764X has
// dark letters against the pale field even though the print shows light.
function pleyel() {
  const contour = (pairs: number[]) =>
    new T.Shape(pairs.flatMap((x, i) => (i % 2 ? [] : [new T.Vector2(x, -pairs[i + 1])])))
  const p = contour([120, 266, 65, 144, 126, 112])
  p.bezierCurveTo(186, -81, 216, -155, 165, -183)
  p.lineTo(121, -205)
  p.lineTo(145, -256)
  p.closePath()
  const hole = contour([97, 151, 137, 130])
  hole.bezierCurveTo(167, -114, 177, -157, 152, -170)
  hole.lineTo(114, -188)
  hole.closePath()
  p.holes.push(hole)
  const letters = new T.ExtrudeGeometry(
    [
      p,
      contour([210, 81, 237, 73, 266, 191, 337, 177, 341, 195, 245, 217]),
      contour([
        364, 45, 481, 36, 481, 54, 394, 60, 396, 103, 447, 100, 447, 119, 398, 123, 402, 167, 481, 163,
        482, 182, 378, 188,
      ]),
      contour([514, 37, 540, 37, 577, 95, 628, 48, 651, 51, 590, 111, 581, 186, 556, 184, 562, 106]),
      contour([
        679, 58, 793, 91, 788, 110, 704, 84, 693, 124, 738, 137, 733, 155, 688, 143, 679, 185, 756, 207,
        751, 226, 652, 200,
      ]),
      contour([828, 106, 853, 117, 811, 226, 878, 260, 871, 276, 781, 238]),
    ],
    { depth: 10, bevelEnabled: false, curveSegments: 9 },
  )
  const relief = new Mold()
  // Coordinates increase down the plate. Hide the feet and the ends of
  // the fine curved strips in the panel. Join the two levels of relief.
  const pos = letters.attributes.position
  for (let i = 0; i < pos.count; i++) {
    relief.p.push(pos.getX(i), pos.getY(i), pos.getZ(i) - 1)
    relief.indices.push(i)
  }
  function arc(x: number, y: number, r: number, a: number, b: number) {
    const n = Math.max(8, Math.ceil((b - a) * Math.sqrt(r) * 0.66))
    const ring = Array.from({ length: n + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / n
      return new T.Vector3(x + r * Math.cos(t), -y - r * Math.sin(t), i === 0 || i === n ? -1.62 : 0.16)
    })
    relief.cord(ring, 1.58, 4)
  }
  for (const r of [33, 67, 109, 159, 217, 280]) {
    const a = Math.asin(8 / r)
    arc(495, -6, r, a, Math.PI - a)
  }
  for (const [x, y, arcs] of [
    [
      216,
      -7,
      [
        [16, 1.55, 2.54],
        [52, 1.48, 2.97],
        [99, 1.4, 3.05],
        [155, 1.29, 3.08],
        [220, 1.17, 2.91],
      ],
    ],
    [
      777,
      -2,
      [
        [19, 0.21, 1.78],
        [55, 0.07, 1.74],
        [102, 0.04, 1.8],
        [160, 0.03, 1.89],
        [224, 0.16, 2.01],
      ],
    ],
    [
      298,
      171,
      [
        [36, 1.18, 2.08],
        [64, 0.95, 2.49],
        [101, 0.79, 2.73],
      ],
    ],
    [
      684,
      172,
      [
        [37, 1.19, 1.83],
        [68, 0.72, 2.16],
        [106, 0.48, 2.34],
      ],
    ],
  ] as const)
    for (const [r, a, b] of arcs) arc(x, y, r, a, b)
  const casting = relief.geometry().translate(-500, 0, 0)
  casting.name = 'PLEYEL'
  return casting
}

const lettering = pleyel()

// A73764X x1013–1092, 1156–1234 and 1251–1329. The last pair
// shares a narrow divider, also seen between the boarded opening
// and the surviving transom in Rol 751. Move the room with the glass.
export function quayShift(index: number) {
  return index === 3 ? -0.74 : index === 4 ? 0.34 : index === 5 ? -0.62 : 0
}

// S3, S5 and S6 use the same bay width and reveal as the neighbouring
// western shops. The left subdivision is visible from the Seine.
export function quayWindow(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  index: 2 | 4 | 5,
  glazing: T.Material,
  facing: 'avenue' | 'river',
) {
  const dark = 0x443b30,
    pale = 0xd9cfbb
  const sign = index === 2
  const bottom = sign ? 2.44 : index === 4 ? 2.43 : 2.694
  const top = sign ? 3.41 : index === 4 ? 3.05 : 3.47
  const glass = (a: number, b: number) =>
    put(plane, glazing, 0xffffff, 0, (a + b) / 2, 0.01, 3.61, b - a, 1)
  glass(0.241, bottom)
  put(cube, m.bronze, dark, 0, bottom, -0.017, 3.614, 0.041, 0.102)
  if (index === 4) {
    // The light band above the board in 751 ends around 3.35 m.
    // A73764X locates the dark head at y882–891, about 3.42–3.05 m.
    // Carry the pale lintel across the shared head. Finishes estimated.
    const lintel = 3.42
    put(cube, m.stone, 0x998f80, 0, (3.756 + lintel) / 2, 0.019, 3.692, 3.756 - lintel, 0.062)
    put(cube, m.stone, 0x443932, 0, (lintel + top) / 2, -0.036, 3.604, lintel - top, 0.122)
    // The A.P. view shows paired rows divided at eighths and wider
    // uprights at the quarters. Léon's September view confirms the
    // lower uprights. Keep the opening above the rail clear of stock.
    glass(bottom, top)
    put(cube, m.stone, 0x776d61, 0, (bottom + top) / 2, -0.097, 3.604, top - bottom, 0.046)
    put(cube, m.bronze, dark, 0, 2.77, -0.012, 3.612, 0.026, 0.081)
    for (const i of [-3, -1, 0, 1, 3])
      put(cube, m.bronze, dark, 0.45 * i, (bottom + top) / 2, -0.006, 0.027, top - bottom, 0.061)
    for (const x of [-0.9, 0.9])
      put(cube, m.bronze, dark, x, (top + 0.393) / 2, -0.017, 0.081, top - 0.393, 0.114)
    return
  }
  put(cube, m.bronze, dark, 0, (3.58 + top) / 2, -0.036, 3.604, 3.58 - top, 0.122)
  // The two river photographs locate the subdivision to the viewer's
  // left. EALP 1-67 confirms the Maciet door on the right inside the avenue.
  const post = facing === 'avenue' ? 0.915 : sign ? -1.005 : -0.252
  put(cube, m.stone, pale, post, (bottom + 0.393) / 2, -0.004, 0.066, bottom - 0.393, 0.064)
  if (sign) {
    put(
      cube,
      m.stone,
      facing === 'avenue' ? 0xa69982 : pale,
      0,
      (bottom + top) / 2,
      -0.024,
      3.604,
      top - bottom,
      0.094,
    )
    put(
      lettering,
      m.stone,
      facing === 'avenue' ? 0xfffaec : 0x66584a,
      0,
      top,
      0.023,
      3.604 / 1000,
      (top - bottom) / 302,
      0.0032,
    )
    if (facing === 'avenue') pleyelDoor(put, m, cube)
  } else {
    // Rol x5705–6000, three thin verticals across four lights. The May
    // exposure has a pale strip at the same level. No name is resolved.
    glass(bottom, top)
    put(cube, m.stone, pale, 0, (bottom + top) / 2, -0.1, 3.604, top - bottom, 0.048)
    put(cube, m.bronze, dark, 0, 3.144, -0.018, 3.612, 0.025, 0.094)
    for (const x of [-0.906, 0, 0.906])
      put(cube, m.bronze, dark, x, (bottom + top) / 2, -0.008, 0.033, top - bottom, 0.092)
  }
}

// Maciet 309-20-39. Seven spaces in the grille. Each opposed pair
// turns back at a different level. The lower loop projects off the glass.
const pull = new T.TorusGeometry(0.286, 0.0055, 6, 56)
pull.name = 'Pleyel circle'
function pleyelDoor(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const middle = 1.358,
    pitch = 0.116
  const iron = (x: number, y: number, w: number, h: number, z = 0.025, d = 0.02) =>
    put(cube, m.bronze, 0x32291f, x, y, z, w, h, d)
  const top = 2.349,
    foot = 0.397
  iron(middle, top, 0.825, 0.016, 0.021, 0.037)
  for (let j = 0; j < 4; j++) {
    const hi = 2.002 - 0.165 * j,
      lo = 1.202 - 0.165 * j
    if (j < 3)
      for (const sign of [-1, 1]) {
        const x = middle + (j + 0.5) * pitch * sign
        iron(x, (top + hi) / 2, 0.014, top - hi)
        iron(x, (hi - 0.165 + lo) / 2, 0.014, hi - 0.165 - lo)
        if (j < 2) iron(x, (foot + lo - 0.165) / 2, 0.014, lo - 0.165 - foot, 0.022, 0.026)
      }
    for (const y of j < 3 ? [hi, lo] : [hi]) {
      if (!j) iron(middle, y, pitch, 0.013, 0.028, 0.02)
      else for (const sign of [-1, 1]) iron(middle + j * pitch * sign, y, pitch, 0.013, 0.028, 0.02)
    }
  }
  // Stiles and narrow webs seat the free ends of the central meander.
  for (const sign of [-1, 1]) {
    iron(middle + sign * 0.406, 1.405, 0.019, 2.036, 0.014, 0.046)
    for (const y of [0.988, 1.238]) iron(middle + sign * 2.5 * pitch, y, 0.016, 0.02, 0.049, 0.058)
  }
  put(pull, m.bronze, 0xd8cca9, middle, 1.113, 0.076, 5.75 / 5.1, 1, 1)
}

// Street S4. Léon A47154 x695–742 y1288–1387. EALP 1-67 from
// the opposite direction resolves a divided light and a narrow door.

// One cut sheet with a high divided light and rounded door head.
// EALP 1-67 shows a few bands of differing value. Use broad traced
// strokes at three levels. The plaque cannot be read as type.
function insetFront() {
  const sheet = new T.Shape()
  sheet.moveTo(-1.801, 0.401)
  sheet.lineTo(0.925, 0.401)
  sheet.lineTo(0.925, 2.013)
  sheet.quadraticCurveTo(0.925, 2.148, 1.04, 2.148)
  sheet.lineTo(1.598, 2.148)
  sheet.quadraticCurveTo(1.713, 2.148, 1.713, 2.013)
  sheet.lineTo(1.713, 0.401)
  sheet.lineTo(1.801, 0.401)
  sheet.lineTo(1.801, 3.58)
  sheet.lineTo(-1.801, 3.58)
  sheet.closePath()
  const light = new T.Path()
  light.moveTo(-1.015, 0.951)
  light.lineTo(-1.015, 2.148)
  light.lineTo(0.789, 2.148)
  light.lineTo(0.789, 0.951)
  light.closePath()
  sheet.holes.push(light)
  const front = new Mold(),
    uv: number[] = [],
    colour: number[] = []
  function add(shape: T.Shape, back: number, depth: number, tint: number) {
    const block = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 })
    const a = block.attributes,
      c = new T.Color(tint)
    for (let i = 0; i < a.position.count; i++) {
      front.indices.push(front.p.length / 3)
      front.p.push(a.position.getX(i), a.position.getY(i), back + a.position.getZ(i))
      uv.push(a.uv.getX(i), a.uv.getY(i))
      colour.push(c.r, c.g, c.b)
    }
  }
  add(sheet, -0.064, 0.089, 0xfffaee)
  // Coordinates on EALP 1-67, relative to (925,894). Broad, darker
  // returns support the two hook tips and separated lower strokes.
  function stroke(layer: number, points: number[]) {
    const outline = new T.Shape()
    for (let i = 0; i < points.length; i += 2) {
      const x = -0.108 + 0.086 * points[i],
        y = 3.213 - 0.028 * points[i + 1]
      if (!i) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
    outline.closePath()
    add(outline, 0.049, 0.009 + 0.003 * layer, [0x938270, 0xb7a791, 0xd3c0a4][layer])
  }
  stroke(
    0,
    [
      -2, 0, -0.4, 0.2, -0.65, 6.1, 0.45, 5.7, 1.1, 4.8, 1, 0, 2.1, 1, 2.5, 5.4, 1.1, 9.2, -1.3, 10.3,
      -3, 9, -2.9, 5, -1.8, 3.6,
    ],
  )
  stroke(
    0,
    [
      -1.9, 11.2, 1.1, 11, 3.1, 12.1, 2.3, 14, 2.9, 18, 3.8, 20.8, 0.9, 20, -1, 21.2, -1.9, 19, -3.4,
      19.8, -2.2, 16, -2.3, 13,
    ],
  )
  stroke(
    1,
    [
      -2.4, 5.2, -1.5, 2.3, -1.3, 7.5, 0.9, 6.9, 1.7, 4.3, 1.4, 1, 1.9, 1.6, 2.1, 5.8, 0.7, 8.1, -1.4,
      9.4, -2.6, 8.8,
    ],
  )
  stroke(1, [-1.7, 12.2, -0.1, 13.2, 1.6, 11.6, 2.3, 12.3, 0.2, 15.3, -0.2, 19.7, -1.05, 19, -1.2, 15.1])
  stroke(1, [0.25, 15.5, 2.4, 14.6, 1.9, 16, 0.6, 16.7, 2.4, 17.5, 2.8, 19.8, 0.6, 18.3])
  stroke(2, [-2.3, 6.4, -1.95, 4.2, -1.65, 7.7, 0.1, 7.4, -1.5, 8.7, -2.25, 8.4])
  stroke(2, [-0.9, 9.9, 0.4, 9, 1, 10.1, 0.05, 11.6, -0.8, 11.4])
  stroke(2, [-1.5, 12.8, -0.2, 13.6, 0.83, 12.9, -0.3, 14.4, -0.65, 17.7, -1, 14.3])
  const geometry = front.geometry()
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  return geometry
}
const cut = insetFront()

export function insetShop(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  glass: T.Material,
) {
  const shell = 0xe9e1d2
  const board = (a: number, b: number, lo: number, hi: number, colour = shell, z = -0.023, d = 0.088) =>
    put(cube, m.stone, colour, (a + b) / 2, (lo + hi) / 2, z, b - a, hi - lo, d)
  const pane = (a: number, b: number, lo: number, hi: number) =>
    put(plane, glass, 0xffffff, (a + b) / 2, (lo + hi) / 2, 0.002, b - a, hi - lo, 1)
  put(cut, m.relief, 0xffffff, 0, 0, 0, 1, 1, 1)
  pane(-1.025, 0.8, 0.941, 2.157)
  pane(0.914, 1.724, 0.399, 2.157)
  // Shallow sill and returned lining. No stock inferred in the recess.
  board(-1.015, 0.789, 0.928, 0.961, 0xfcf5e8, -0.125, 0.335)
  board(-1.015, 0.789, 0.961, 1.223, 0xb2a291, -0.116, 0.068)
  board(-1.039, 0.813, 2.129, 2.163, 0xd2c6b0, 0.029, 0.048)
  for (const x of [-1.015, 0.789]) board(x - 0.018, x + 0.018, 0.951, 2.148, 0xd2c6b0, 0.028, 0.037)
  board(-0.1285, -0.0975, 0.956, 2.148, 0xbfb19e, 0.017, 0.033)
  board(-1.021, 0.796, 1.546, 1.572, 0xbfb19e, 0.019, 0.039)
  // The door rails sit within the opening. Keep the apron clear
  // of the adjoining outer jamb and the foot of the display.
  const frame = (x: number, y: number, w: number, h: number, z = 0.001) =>
    put(cube, m.bronze, 0x564b39, x, y, z, w, h, 0.038)
  frame(1.319, 0.66, 0.786, 0.523, -0.004)
  for (const x of [0.939, 1.699]) frame(x, 1.276, 0.038, 1.748, 0.001)
  frame(1.319, 2.119, 0.786, 0.064, -0.002)
  frame(1.319, 0.917, 0.784, 0.041, 0.004)
  board(-0.659, 0.444, 2.421, 3.391, 0xcbc1ae, 0.029, 0.032)
  board(-0.608, 0.393, 2.459, 3.353, 0x756458, 0.043, 0.018)
  board(-0.389, 0.201, 2.48, 2.51, 0x948372, 0.055, 0.012)
}

// S4 seen from the river. A73764X x1012–1093 places the axis at Z29.52 m.
// The A.P. postcard confirms a pale head and a dark square, no readable name.
// Keep the avenue door and the river lights independent.
export function quayInset(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  riverGlass: T.Material,
) {
  const pale = 0xd9cfbb
  put(cube, m.stone, pale, 0, 2.856, -0.03, 3.604, 1.416, 0.088)
  put(cube, m.stone, 0xbcae99, 0, 2.97, 0.017, 1.128, 1.04, 0.03)
  put(cube, m.stone, 0x685a4a, 0, 2.97, 0.037, 1.036, 0.964, 0.018)
  for (const side of [-1, 1]) put(cube, m.stone, pale, side * 1.691, 1.276, -0.03, 0.222, 1.744, 0.088)
  put(plane, riverGlass, 0xffffff, 0, 1.276, 0.01, 3.172, 1.752, 1)
  for (const x of [-0.94, 0, 0.94]) put(cube, m.stone, pale, x, 1.276, -0.004, 0.072, 1.752, 0.056)
  put(cube, m.stone, pale, 0, 1.54, 0.009, 3.18, 0.041, 0.05)
}

// S5 on the avenue, Studio Manuel. A47154 shows a light head with a dark square
// in it over a tall dark light, and MAD-Avenue the same head at an angle. Nothing
// behind the glass can be read, so the room stays empty.
export function manuelFront(put: Put, m: Finishes, cube: T.BufferGeometry) {
  put(cube, m.stone, 0xd7c8af, 0, 2.947, -0.052, 3.58, 1.205, 0.096)
  put(cube, m.stone, 0x534437, 0.248, 2.964, 0.012, 0.817, 0.756, 0.052)
  put(cube, m.bronze, 0x362d29, 0, 2.322, 0.004, 3.57, 0.045, 0.061)
  put(cube, m.bronze, 0x362d29, -0.814, 1.357, -0.02, 0.064, 1.885, 0.087)
}
