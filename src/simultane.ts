import {
  type BufferGeometry,
  type Material,
  Color,
  Vector3,
  Uint8BufferAttribute,
  Float32BufferAttribute,
} from 'three'
import { Mold } from './geometry/mold.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { signs } from './simultaneName.ts'

const ivory = 0xffefce,
  ink = 0x241e28,
  blue = 0x1c3a54,
  red = 0xb64533,
  ochre = 0xdd9b52
// Each piece has one continuous surface. The colour boundaries are
// triangle edges, so there is no dot-screen texture or layered ink.
function design(name: string) {
  const f = new Mold(),
    colors: number[] = [],
    uv: number[] = []
  const color = new Color()
  const vertices = new Map<string, number>()
  function face(c: number, ...points: number[][]) {
    color.setHex(c)
    const ids = points.map(([x, y, z = 0]) => {
      const key = [x, y, z, c].join(',')
      const prior = vertices.get(key)
      if (prior !== undefined) return prior
      const id = f.vertex(new Vector3(x, y, z))
      colors.push(Math.round(255 * color.r), Math.round(255 * color.g), Math.round(255 * color.b))
      uv.push(x, y)
      vertices.set(key, id)
      return id
    })
    for (let i = 1; i < ids.length - 1; i++) f.indices.push(ids[0], ids[i], ids[i + 1])
  }
  function finish() {
    const g = f.geometry()
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new Uint8BufferAttribute(colors, 3, true))
    g.name = 'Simultané · ' + name
    return g
  }
  return { face, finish }
}
// Six peaked strokes per row. The screen on the return has alternating
// tall and short bars folding into descending steps.
function print(kind: 'step' | 'triangle' | 'diagonal') {
  const { face, finish } = design(kind)
  if (kind === 'triangle') {
    for (let i = 0; i < 6; i++) {
      const a = i / 6,
        b = (i + 0.5) / 6,
        c = (i + 1) / 6
      face(ivory, [a, 0], [c, 0], [b, 1])
      face(i % 2 ? blue : red, [a, 0], [b, 1], [a, 1])
      face(i % 2 ? red : blue, [c, 0], [c, 1], [b, 1])
    }
  }
  if (kind === 'step') {
    const x = [
      0, 0.061, 0.093, 0.158, 0.19, 0.24, 0.29, 0.372, 0.49, 0.57, 0.63, 0.684, 0.737, 0.81, 0.939, 1,
    ]
    for (let i = 0; i < x.length - 1; i++) {
      const a = x[i],
        b = x[i + 1],
        t = i % 5
      if (t === 4) face(ivory, [a, 0], [b, 0], [b, 1], [a, 1])
      else if (t === 0 || t === 3) {
        const height = t === 0 ? 0.53 : 0.38
        face(t === 0 ? ink : ivory, [a, 0], [b, 0], [b, height], [a, height])
        face(t === 0 ? ivory : ink, [a, height], [b, height], [b, 1], [a, 1])
      } else {
        face(ivory, [a, 0], [b, 0], [b, 0.38], [a, 0.38])
        face(ink, [a, 0.38], [b, 0.38], [b, 0.53], [a, 0.53])
        face(ivory, [a, 0.53], [b, 0.53], [b, 1], [a, 1])
      }
    }
  }
  if (kind === 'diagonal') {
    // Interlocking oblique bands with short bright returns.
    face(red, [0.66, 0.278], [0.26, 0], [1, 0], [1, 0.524])
    face(blue, [0, 0], [0.26, 0], [0.66, 0.278], [0.48, 0.454], [0, 0.181])
    face(ivory, [0, 0.181], [0.48, 0.454], [0.409, 0.606], [0, 0.381])
    face(ochre, [0, 0.381], [0.409, 0.606], [0.274, 0.832], [0, 0.654])
    face(red, [0, 0.654], [0.274, 0.832], [0.14, 1], [0, 1])
    face(ink, [0.717, 1], [0.14, 1], [0.274, 0.832], [0.409, 0.606], [0.56, 0.707], [0.8, 0.867])
    face(ivory, [0.717, 1], [0.8, 0.867], [1, 0.989], [1, 1])
    face(ivory, [0.409, 0.606], [0.48, 0.454], [0.64, 0.5615], [0.56, 0.707])
    face(blue, [0.56, 0.707], [0.64, 0.5615], [1, 0.801], [1, 0.989], [0.8, 0.867])
    face(ink, [0.48, 0.454], [0.66, 0.278], [1, 0.524], [1, 0.801], [0.64, 0.5615])
  }
  return finish()
}
const triangles = print('triangle'),
  stairs = print('step'),
  checks = print('diagonal')
// A folded fall with a narrow patterned waistband, dark paired marks
// and rising hem corners. Its last strip turns back onto the support.
function cover(woven: boolean) {
  const { face, finish } = design(woven ? 'woven drape' : 'drape')
  const rows = woven
    ? [0.07, 0.19, 0.315, 0.44, 0.565, 0.69, 0.815, 1, 1]
    : [0.058, 0.235, 0.33, 0.477, 0.862, 1, 1]
  const last = rows.length - 1,
    cuts = woven ? 10 : 14
  function point(i: number, j: number) {
    const y = rows[j],
      x = (2 * i) / cuts - 1
    const billow = Math.cos(x * 16 + y + 0.35 * Math.sin(x * 11))
    const curl = Math.abs(x) ** 4 * 0.109 + Math.cos(x * 9) * 0.018
    return [
      x * (0.515 - 0.165 * y),
      y +
        (1 - y) * curl -
        (j === last - 2 ? 0.036 * Math.cos(x * 3.3) : 0) +
        (j === last - 1 ? 0.008 : 0),
      j === last ? 0.1 : 0.226 + 0.058 * (1 - y) + (0.033 - y * 0.027) * billow,
    ]
  }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < cuts; i++) {
      const a = point(i, j),
        b = point(i + 1, j),
        c = point(i + 1, j + 1),
        d = point(i, j + 1)
      const k = Math.min(i, cuts - 1 - i)
      let first = ivory,
        second = ivory
      if (woven) {
        const cell = (i + 2 * (j >> 1)) % 5
        const ground = cell < 3 ? blue : ink
        first = second = j % 2 ? (cell === 2 ? ochre : ground) : cell === 3 ? red : ground
        if (!(j % 2) && cell === 2) first = ivory
        if (j % 2 && cell === 1) second = red
        if (j === last - 1) first = second = ink
      } else if (j === 0 && k < 4) {
        first = ink
        second = k < 2 ? ink : ivory
      } else if (j === 2 && (k === 3 || k === 4)) {
        first = ink
      } else if (j === 1 && (k === 3 || k === 4)) {
        second = ink
      } else if (j === 4) {
        first = ink
        second = i % 2 ? ink : ivory
      } else if (j === 5) first = second = ink
      face(first, a, b, c)
      face(second, a, c, d)
    }
  return finish()
}
const drape = cover(false),
  weave = cover(true)
function clasp() {
  const f = new Mold()
  const p: [number, number, number][] = []
  for (let i = 0; i <= 10; i++) {
    const t = (i * Math.PI) / 10
    p.push([0.324 * Math.cos(t), 0.42 * Math.sin(t), 0])
  }
  f.line(p, 0.029, 5)
  const g = f.geometry()
  g.name = 'Simultané · bag handle'
  return g
}
const loop = clasp()
export function simultane(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  plane: BufferGeometry,
  outer: boolean,
  glass: Material,
) {
  const side = outer ? -1 : 1,
    x = 0.504 * side
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    metal = false,
    ry = 0,
    rz = 0,
  ) {
    put(cube, metal ? m.bronze : m.stone, c, x, y, z, w, h, d, 0, rz, ry)
  }
  // Move the south entrance and its lettered strip together. The left
  // edge in the avenue print is the right edge seen from the river.
  box(0, 1.962, -1.537, 3.682, 3.476, 0.046, 0x4e3833)
  box(0, 3.642, -0.738, 3.689, 0.154, 1.548, ink)
  box(0, 0.337, -0.738, 3.656, 0.227, 1.563, ink)
  box(x, 3.473, -0.664, 2.626, 0.21, 1.418, 0x3b3029)
  for (const [u, d] of [
    [1.817, 0.081],
    [-0.801, 0.046],
  ])
    box(side * u, 1.982, -0.756, d, 3.24, 1.516, ink)
  box(x, 0.48, -0.751, 2.603, 0.076, 1.522, 0xcdac80)
  box(x, 0.457, -0.012, 2.607, 0.121, 0.063, ink)
  box(x, 3.433, -0.012, 2.601, 0.12, 0.063, ink)
  put(plane, outer ? m.sunlitGlass : glass, 0xffffff, x, 1.945, 0.01, 2.589, 2.876, 1)
  // White cut letters on an asymmetric field. The integrated rear
  // return has a significantly greater projection than the street face.
  const alpha = outer ? 0.05 : 0.014,
    depth = outer ? 12 : 7
  function word(s: string, u: number, y: number, w: number, h: number) {
    put(signs[s], m.stone, ivory, u, y, alpha - 0.001, w / (s.length * 0.111), h / 0.17, depth)
  }
  if (!outer) {
    box(-1.302, 1.947, -0.098, 0.964, 3.302, 0.164, ink)
    const X = (u: number) => ((u - 353) * 3.569) / 666,
      Y = (v: number) => 0.23 + ((871 - v) * 3.31) / 649
    function plate(u: number, v: number, r: number, b: number, c: number) {
      box((X(u) + X(r)) * 0.5, (Y(v) + Y(b)) * 0.5, -0.002, X(r) - X(u), Y(v) - Y(b), 0.032, c)
    }
    plate(24, 222, 184, 298, 0x606b77)
    plate(24, 298, 184, 366, ink)
    plate(24, 366, 184, 441, 0x943f30)
    plate(24, 441, 184, 496, ink)
    plate(24, 496, 131, 543, ink)
    plate(131, 496, 184, 543, 0xb69855)
    plate(24, 543, 184, 690, 0xbb8851)
    plate(24, 690, 184, 838, ink)
    // All letter bases meet the board. The colour breaks are separate
    // inlays and continue under the type where a row spans the seam.
    function row(text: string, u: number, r: number, v: number, b: number) {
      word(text, X(u), Y(b), X(r) - X(u), Y(v) - Y(b))
    }
    row('HEIM', 56, 147, 225, 257)
    row('FURS', 56, 146, 264, 295)
    row('SONIA', 53, 153, 365, 397)
    row('DELAU', 29, 119, 402, 436)
    row('NAY', 121.5, 178, 402, 436)
    row('SIMULTANE', 30, 177, 442, 473)
    row('GIRAU', 52, 160, 543, 574)
    put(signs.avenue, m.stone, ivory, 0, 0, alpha - 0.001, 1, 1, depth)
  } else {
    // The lamp and balustrade in Martínez Aguilar fig.22 set this
    // face. The shelf return is tucked behind the outer column of type.
    box(0.887, 1.968, -0.049, 0.146, 3.47, 0.198, ink)
    box(1.3725, 2.753, -0.029, 0.825, 1.678, 0.158, 0x32252e)
    box(1.364, 1.931, -0.473, 0.818, 0.04, 0.764, ink)
    box(1.381, 1.198, -0.868, 0.846, 1.608, 0.096, 0x674938)
    box(1.805, 1.204, -0.404, 0.068, 1.703, 0.83, ink)
    put(signs.column, m.stone, ivory, 0, 0, alpha - 0.001, 1, 1, depth)
    word('GIRAU', 0.829, 3.312, 0.747, 0.168)
    box(1.676, 3.322, 0.057, 0.171, 0.012, 0.021, ivory)
    word('SONIA', 1.055, 3.071, 0.635, 0.162)
    word('DELAU', 1.013, 2.867, 0.709, 0.164)
    word('NAY', 1.115, 2.666, 0.482, 0.163)
    word('SIMULTANE', 0.992, 2.466, 0.77, 0.159)
    word('HEIM', 1.086, 2.19, 0.548, 0.174)
    word('FURS', 1.086, 1.981, 0.561, 0.172)
  }
  function screen(
    g: BufferGeometry,
    a: number,
    z: number,
    b: number,
    d: number,
    low: number,
    top: number,
    n: number,
    back: number,
    colour: number,
  ) {
    const h = top - low,
      theta = Math.atan2(z - d, b - a),
      length = Math.hypot(b - a, d - z)
    box(
      (a + b) / 2 - 0.013 * Math.sin(theta),
      (top + low) / 2,
      (z + d) / 2 - 0.013 * Math.cos(theta),
      length,
      h,
      0.022,
      back,
      false,
      theta,
    )
    // The facing turns into a narrow selvedge over the support at each fold.
    for (const [u, v] of [
      [a, z],
      [b, d],
    ])
      box(u, (top + low) / 2, v, 0.011, h, 0.014, ink, false, theta)
    for (let i = 0; i < n; i++) {
      put(g, m.relief, colour, a, low + (i * h) / n, z, length, h / n, 1, 0, 0, theta)
    }
  }
  if (!outer) {
    screen(checks, -0.747, -0.91, -0.077, -1.31, 0.518, 2.771, 5, red, 0xffffff)
    screen(triangles, -0.077, -1.31, 0.594, -1.038, 0.518, 2.771, 16, ivory, 0xffffff)
    screen(stairs, 0.594, -1.038, 1.251, -1.205, 0.518, 2.771, 10, 0xf1d8b2, 0xffffff)
  } else {
    screen(checks, -1.74, -1.123, -0.902, -1.32, 0.518, 2.834, 5, blue, 0xdfdbea)
    screen(stairs, -0.902, -1.32, -0.461, -0.983, 0.518, 2.834, 10, ochre, 0xd9b292)
    box(0.15, 1.676, -1.008, 1.217, 2.316, 0.054, 0x5a4848)
  }
  function stand(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
    box(x, y + h * 0.5, z, w, h, d, c)
  }
  function textile(x: number, z: number, w: number, h: number, c: number, woven = false) {
    stand(x, 0.518, z, w * 0.653, h - 0.032, 0.35, 0xc4b296)
    box(x, 0.518 + h - 0.016, z + 0.054, w * 0.675, 0.032, 0.32, ink)
    const length = outer ? h * 0.692 : h
    put(woven ? weave : drape, m.relief, c, x, 0.518 + h - length, z, w, length, 1)
  }
  if (!outer) {
    textile(-0.447, -0.613, 0.567, 1.009, 0xeaceaf, true)
    textile(0.668, -0.697, 0.732, 0.765, ink)
    textile(1.349, -0.586, 0.712, 1.133, 0xffffff)
  } else textile(-0.203, -0.704, 1.018, 0.909, 0xa88076, true)
  // The patterned bag and arched handle are clearest on the river.
  function bag(x: number, y: number, z: number, w: number, h: number, tone: number) {
    stand(x, y, z, w, h, 0.108, tone)
    box(x, y + 0.65 * h, z + 0.057, 0.915 * w, h * 0.55, 0.018, tone)
    box(x, y + 0.397 * h, z + 0.068, 0.146 * w, 0.029, 0.012, ochre, true)
    put(loop, m.stone, ink, x, y + h - 0.006, z, w, h, 0.247)
  }
  if (outer) {
    for (let i = 0; i < 4; i++) {
      const y = 0.576 + i * 0.354
      box(1.365, y - 0.011, -0.617, 0.812, 0.022, 0.419, ink)
      bag(
        [1.422, 1.271, 1.379, 1.3][i],
        y,
        -0.694,
        [0.347, 0.285, 0.391, 0.315][i],
        [0.119, 0.19, 0.141, 0.164][i],
        [0x835346, ink, blue, 0x54312d][i],
      )
    }
    bag(-0.089, 0.518, -0.233, 0.423, 0.258, red)
    bag(-0.697, 0.518, -0.262, 0.309, 0.168, blue)
  } else {
    bag(-0.488, 0.518, -0.169, 0.232, 0.184, blue)
    bag(1.245, 0.518, -0.182, 0.322, 0.185, ink)
    bag(-0.014, 0.518, -0.219, 0.316, 0.176, red)
  }
  for (let i = 0; i < 6; i++) {
    const u = (outer ? -1.595 : 0.201) + i * (outer ? 0.113 : 0.131)
    const h = 0.043 + 0.032 * ((i * 11) % 4)
    stand(u, 0.518, -0.168, 0.101, h, 0.127, [ochre, ivory, blue, ink][i % 4])
  }
}
