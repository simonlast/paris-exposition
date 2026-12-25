import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finishes } from '../../../kit/streetMaterials'
import type { Put } from '../street'

const brass = 0xae9f8a,
  dark = 0x514342,
  // The frame of the door catches the light as pale gilding.
  pale = 0xc6b793
const box = new T.BoxGeometry()
const rod = new T.CylinderGeometry(1, 1, 1, 12)
const bead = new T.SphereGeometry(1, 12, 8)
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// A45530. Each knot coincides with a seam. Depth is inferred from the
// foreshortening toward the door, not a measured radius in plan.
const seams = [
  [-1.093, -0.45],
  [-0.836, -0.235],
  [-0.6, -0.025],
  [-0.352, 0.137],
  [-0.12, 0.226],
  [0.231, 0.255],
  [0.57, 0.252],
  [0.822, 0.247],
  [1.07, 0.238],
  [1.296, 0.228],
  [1.5, 0.219],
]
const spans = seams.length - 1
const bow = new T.CatmullRomCurve3(seams.map(([x, z]) => v(x, 0, z)))
function face(s: number, y: number, offset = 0) {
  const p = bow.getPoint(s / spans)
  return p.set(p.x, y, p.z + offset)
}

function tube(points: T.Vector3[], radius: number, steps: number) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, radius, 8)
}

// The gilt trimmings. Without its grain the autochrome shows smooth pressed folds,
// like the festoons above: fluted lengthwise, with round hollow ends.
const lit = new T.Color(0xd2c4aa),
  groove = new T.Color(0x5f5040),
  hollow = new T.Color(0x140f0b)
function fluted(
  sides: number,
  rows: number,
  ribs: number,
  at: (a: number, t: number, bulge: number) => T.Vector3,
  dark: (t: number) => boolean = () => false,
) {
  const rib = (a: number) => (ribs ? Math.abs(Math.cos((ribs * a) / 2)) : 1)
  const g = strip(sides, rows, (u, t) => {
    const a = 2 * Math.PI * (u % 1)
    return at(a, t, 0.8 + 0.2 * rib(a))
  })
  const colours: number[] = [],
    c = new T.Color(),
    n = g.attributes.normal
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= sides; i++) {
      c.copy(groove).lerp(lit, rib((2 * Math.PI * i) / sides) ** 0.7)
      if (dark(j / rows)) c.copy(hollow)
      colours.push(c.r, c.g, c.b)
      g.attributes.uv.setXY(j * (sides + 1) + i, i / sides, 4 * (j / rows))
    }
    // One smooth surface across the seam.
    const k = j * (sides + 1),
      both = new T.Vector3().fromBufferAttribute(n, k)
    both.add(new T.Vector3().fromBufferAttribute(n, k + sides)).normalize()
    for (const i of [k, k + sides]) n.setXYZ(i, both.x, both.y, both.z)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  return g
}
// Folds laid along a curve.
function swag(points: T.Vector3[], radius: (t: number) => number, ribs: number, steps: number) {
  const path = new T.CatmullRomCurve3(points)
  const { normals, binormals } = path.computeFrenetFrames(steps)
  return fluted(4 * ribs, steps, ribs, (a, t, bulge) => {
    const j = Math.round(t * steps),
      r = radius(t) * bulge
    return path
      .getPointAt(t)
      .addScaledVector(normals[j], r * Math.cos(a))
      .addScaledVector(binormals[j], -r * Math.sin(a))
  })
}
// An upright piece from its outline, given as height and half width. The last
// two points lie inside its open end.
function upright(outline: number[][], ribs: number, sides = 4 * ribs, depth = 1) {
  const rows = outline.length - 1
  return fluted(
    sides,
    rows,
    ribs,
    (a, t, bulge) => {
      const j = Math.round(t * rows),
        [y, r] = outline[j]
      const flute = j > rows - 2 ? 0.9 : bulge
      return v(r * flute * Math.sin(a), y, r * flute * Math.cos(a) * depth)
    },
    (t) => Math.round(t * rows) > rows - 2,
  )
}
// Between two scallops: a flat pleated band, a neck with two rings, and a long
// tube that widens to an open round end.
const pendant = () =>
  upright(
    [
      [0, 0.0105],
      [-0.06, 0.0112],
      [-0.12, 0.0122],
      [-0.17, 0.0132],
      [-0.176, 0.0118],
      [-0.179, 0.0075],
      [-0.19, 0.0072],
      [-0.194, 0.0104],
      [-0.2, 0.0108],
      [-0.206, 0.0102],
      [-0.21, 0.0072],
      [-0.223, 0.0072],
      [-0.227, 0.0102],
      [-0.233, 0.0106],
      [-0.239, 0.01],
      [-0.243, 0.0076],
      [-0.29, 0.0088],
      [-0.35, 0.0108],
      [-0.41, 0.0132],
      [-0.462, 0.0158],
      [-0.47, 0.0172],
      [-0.477, 0.0172],
      [-0.481, 0.0158],
      [-0.479, 0.0126],
      [-0.44, 0.0105],
    ],
    6,
    30,
    0.86,
  )
// The end of the folds in the middle of a scallop: four or five tubes side by
// side, cut at slightly different heights.
function bunch() {
  const tubes: T.BufferGeometry[] = []
  for (const [x, z, long, r] of [
    [-0.0325, 0, 0.142, 0.0088],
    [-0.0165, 0.005, 0.152, 0.0096],
    [0.001, 0.007, 0.147, 0.0092],
    [0.0175, 0.004, 0.155, 0.0098],
    [0.0335, 0, 0.145, 0.0086],
    [-0.024, -0.009, 0.137, 0.009],
    [-0.007, -0.009, 0.143, 0.009],
    [0.01, -0.009, 0.139, 0.009],
    [0.026, -0.009, 0.146, 0.009],
  ]) {
    const g = upright(
      [
        [0.013, 0.003],
        [0.011, 0.0065],
        [0.004, 0.0085],
        [-0.02, 0.0082],
        [-0.07, 0.0086],
        [-0.11, 0.009],
        [-long + 0.004, r],
        [-long, r],
        [-long - 0.003, 0.9 * r],
        [-long - 0.001, 0.74 * r],
        [-long + 0.03, 0.66 * r],
      ],
      0,
      14,
    )
    // They leave the swag close together and spread a little.
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const open = 0.86 + 0.14 * T.MathUtils.smoothstep(-p.getY(i), 0, 0.1)
      p.setX(i, 0.82 * (p.getX(i) + x * open))
      p.setZ(i, p.getZ(i) + z)
    }
    tubes.push(g)
  }
  return mergeGeometries(tubes)
}
const plain = 0xffffff

// Parameterise horizontal sections in seam intervals. Use local metres
// as texture coordinates to carry the veins across all the spans.
function strip(cols: number, rows: number, point: (u: number, t: number) => T.Vector3) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i,
        p = point(i / cols, j / rows)
      g.attributes.position.setXYZ(k, p.x, p.y, p.z)
      g.attributes.uv.setXY(k, p.x, p.y)
    }
  g.computeVertexNormals()
  return g
}

// A45530, y1349–1368. A shallow roll fixed to the lintel leaves the
// back of the disc clear at z=.132. The elevation is much better
// constrained than this section. The broad pale fields alternate with
// narrow warm bands, 19 px apart at the left and 21 px at the right.
export function delzaRail(put: Put, m: Finishes, width: number) {
  const section = (x: number, t: number, relief: number) => {
    const a = Math.PI * t
    return v(x, (0.06 + relief) * Math.cos(a), (0.036 + relief) * Math.sin(a))
  }
  const body = strip(80, 12, (u, t) => section(width * (u - 0.5), t, 0))
  body.name = 'DELZA roll'
  put(body, m.enamel, 0xcdc2b4, 0, 2.344, 0.09, 1, 1, 1)
  // Turn the two lips of each band into the roll. Reuse one profile.
  const band = strip(4, 12, (u, t) => {
    const x = [-0.017, -0.014, 0, 0.014, 0.017][u * 4]
    return section(x, t, Math.abs(x) > 0.014 ? -0.001 : 0.003)
  })
  band.name = 'DELZA band'
  for (let i = -11; i <= 11; i++) put(band, m.bronze, 0x938473, i * 0.137 - 0.048, 2.344, 0.09, 1, 1, 1)
}

// A45530. The low rail rises slightly towards the display and the upper
// one falls. Use a recessed leaf meeting the bow at a common corner post.
// The angle is estimated. All hardware lies in the leaf frame, +z out.
function entrance(place: Put, m: Finishes) {
  const [x0, z0] = seams[0]
  const angle = (46 * Math.PI) / 180
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const put: Put = (geo, mat, tint, x, y, z, w, h, d, rx = 0, rz = 0) =>
    place(geo, mat, tint, x0 + c * x + s * z, y, z0 - s * x + c * z, w, h, d, rx, rz, angle)
  const pane = new T.PlaneGeometry()
  pane.name = 'door glass'
  put(pane, m.glass.delza.material, 0xffffff, -0.303, 1.312, -0.031, 0.586, 1.918, 1)
  put(box, m.bronze, pale, -0.304, 0.252, -0.029, 0.592, 0.216, 0.048)
  for (const x of [-0.608, 0]) {
    put(box, m.bronze, pale, x, 1.212, -0.026, 0.039, 2.136, 0.072)
    put(rod, m.gold, brass, x, 1.212, 0.011, 0.006, 2.136, 0.006)
  }
  put(box, m.bronze, pale, -0.304, 0.358, -0.025, 0.59, 0.018, 0.046)
  put(box, m.bronze, pale, -0.304, 2.255, -0.025, 0.59, 0.033, 0.046)
  for (const y of [0.444, 2.134])
    put(rod, m.gold, brass, -0.303, y, 0, 0.005, 0.57, 0.005, 0, Math.PI / 2)

  // Keep four square scrolls per stile. A common outer tangency joins
  // each curl to its upright, leaving the opening at the centre.
  for (const side of [-1, 1]) {
    const x = side < 0 ? -0.532 : -0.056
    const path = Array.from({ length: 49 }, (_, i) => {
      const t = i / 48,
        a = t * 3 * Math.PI,
        r = 0.039 - 0.034 * t
      return v(side * r * Math.cos(a), r * Math.sin(a), 0)
    })
    const scroll = tube(path, 0.004, 48)
    scroll.name = 'door scroll'
    for (const dx of [-0.043, 0.043]) put(rod, m.gold, brass, x + dx, 1.3, 0, 0.005, 1.884, 0.005)
    for (const y of [0.4, 0.975, 1.58, 2.178]) {
      // At the first and last stations one full-width wire already spans the leaf.
      for (const dy of [-0.044, 0.044]) {
        if ((y === 0.4 && dy > 0) || (y === 2.178 && dy < 0)) continue
        put(rod, m.gold, brass, x, y + dy, 0, 0.005, 0.086, 0.005, 0, Math.PI / 2)
      }
      put(scroll, m.gold, brass, x, y, 0, 1, 1, 1)
    }
  }
  put(box, m.bronze, 0xa99074, -0.025, 1.32, 0.009, 0.043, 0.137, 0.025)
  const pull = tube(
    [
      v(-0.489, 0.931, 0),
      v(-0.488, 0.932, 0.045),
      v(-0.48, 0.938, 0.056),
      v(-0.462, 0.968, 0.058),
      v(-0.37, 1.129, 0.058),
      v(-0.225, 1.383, 0.058),
      v(-0.123, 1.562, 0.058),
      v(-0.105, 1.594, 0.056),
      v(-0.1, 1.606, 0.045),
      v(-0.099, 1.612, 0),
    ],
    0.0072,
    60,
  )
  pull.name = 'door pull'
  put(pull, m.gold, 0xfff7e9, 0, 0, 0, 1, 1, 1)
  for (const [x, y] of [
    [-0.489, 0.931],
    [-0.099, 1.612],
  ])
    put(bead, m.gold, brass, x, y, 0, 0.016, 0.016, 0.012)
  // A small bow below the lock.
  const bowPull = tube(
    [
      v(-0.036, 1.232, 0),
      v(-0.046, 1.22, 0.018),
      v(-0.052, 1.184, 0.026),
      v(-0.046, 1.148, 0.018),
      v(-0.036, 1.136, 0),
    ],
    0.0048,
    20,
  )
  put(bowPull, m.gold, 0xe6d9bf, 0, 0, 0, 1, 1, 1)
}

function valance(put: Put, m: Finishes) {
  const fabric: T.BufferGeometry[] = [],
    edging: T.BufferGeometry[] = []
  const middle = bunch(),
    between = pendant()
  const lean = (s: number) => {
    const t = bow.getTangent(s / spans)
    return Math.atan2(-t.z, t.x)
  }
  for (let i = 0; i < spans; i++) {
    // Sample an elliptical return densely at its two vertical tangents.
    function panel(u: number, t: number) {
      const a = Math.PI * u,
        drop = Math.sin(a)
      return face(
        i + 0.5 - 0.5 * Math.cos(a),
        0.958 - t * (0.283 + 0.136 * drop),
        0.012 + 0.013 * t * drop,
      )
    }
    fabric.push(strip(24, 6, panel))
    edging.push(
      swag(
        Array.from({ length: 25 }, (_, j) => panel(j / 24, 1)),
        // Full where it leaves the neck, drawn thin along the curve.
        (t) =>
          (0.0078 + 0.0032 * Math.abs(2 * t - 1) ** 3) *
          (0.35 + 0.65 * Math.min(1, 14 * Math.min(t, 1 - t))),
        5,
        40,
      ),
    )
    const p = panel(0.5, 1)
    put(middle, m.pleats, plain, p.x, p.y, p.z + 0.004, 1, 1, 1, 0, 0, lean(i + 0.5))
  }
  for (let i = 0; i <= spans; i++) {
    const p = face(i, 0.955, 0.013)
    put(between, m.pleats, plain, p.x, p.y, p.z, 1, 1, 1, 0, 0, lean(i))
  }
  const panels = mergeGeometries(fabric)
  panels.name = 'scallops'
  put(panels, m.valance, 0x8f8b86, 0, 0, 0, 1, 1, 1)
  put(mergeGeometries(edging), m.pleats, plain, 0, 0, 0, 1, 1, 1)
}

export function delzaWindow(put: Put, m: Finishes) {
  entrance(put, m)
  const glass = strip(80, 1, (u, t) => face(u * spans, 2.266 - 1.313 * t, -0.014))
  glass.name = 'bow window'
  put(glass, m.glass.delza.material, 0xffffff, 0, 0, 0, 1, 1, 1)
  const base = strip(160, 30, (u, t) => face(u * spans, 0.965 - 0.821 * t, -0.006))
  put(base, m.marble, 0xffffff, 0, 0, 0, 1, 1, 1)
  for (const y of [0.19, 0.346, 0.959, 2.267]) {
    const rail = tube(
      seams.map(([x, z]) => v(x, y, z)),
      0.01,
      64,
    )
    put(rail, m.bronze, y < 0.5 ? 0x4e4747 : y < 1 ? 0x77726c : 0xb09177, 0, 0, 0, 1, 1, 1)
  }
  // Close the returns and recess the shelf behind the glass.
  const [left, depth] = seams[0]
  put(box, m.marble, 0xffffff, left, 0.548, (depth - 1.58) / 2, 0.018, 0.808, depth + 1.58)
  put(box, m.marble, 0xffffff, 1.546, 0.56, 0.155, 0.105, 0.784, 0.129)
  put(box, m.bronze, 0x221f24, (1.58 + left) / 2, 0.921, -1.06, 1.58 - left, 0.064, 1)
  const shelf = strip(80, 12, (u, t) => {
    const p = face(u * spans, 0.953, -0.008)
    p.z = T.MathUtils.lerp(-0.56, p.z, t)
    return p
  })
  put(shelf, m.bronze, 0x221f24, 0, 0, 0, 1, 1, 1)
  // The pale card is visible, its text is unresolved.
  put(box, m.stone, 0xfff5ef, 0.333, 0.999, 0.189, 0.125, 0.096, 0.004, -0.31)
  put(box, m.bronze, dark, 0, 2.337, -0.213, 3.18, 0.144, 0.612)
  put(box, m.bronze, 0x726563, 0, 2.264, 0.194, 3.18, 0.026, 0.22)
  put(box, m.bronze, 0x9e8d74, 0, 2.274, 0.302, 3.18, 0.009, 0.012)
  put(box, m.bronze, dark, 1.543, 1.613, 0.191, 0.088, 1.318, 0.046)
  put(box, m.bronze, pale, -1.55, 1.212, -0.022, 0.085, 2.136, 0.2)
  for (const s of [0.66, 2.24, 4.1, 6.12, 8.03, 10]) {
    const p = face(s, 1.615)
    put(box, m.bronze, 0x867461, p.x, p.y, p.z - 0.013, 0.029, 1.31, 0.043)
    put(rod, m.gold, 0xb5a590, p.x, p.y, p.z + 0.007, 0.007, 1.315, 0.007)
  }
  const loops: T.BufferGeometry[] = []
  const hooks = [2.24, 3.18, 4.1, 5.06, 6.12, 7.06, 8.03, 9, 10]
  const drop = upright(
    [
      [0.094, 0.0052],
      [0.04, 0.0058],
      [0.008, 0.0064],
      [0.003, 0.0042],
      [-0.004, 0.0042],
      [-0.008, 0.0068],
      [-0.05, 0.0084],
      [-0.054, 0.0078],
      [-0.052, 0.0058],
      [-0.03, 0.005],
    ],
    5,
  )
  for (const [i, s] of hooks.entries()) {
    const p = face(s, 2.19, 0.011)
    put(drop, m.pleats, plain, p.x, 2.168, p.z, 1, 1, 1)
    if (i === hooks.length - 1) break
    const loop = Array.from({ length: 17 }, (_, j) => {
      const a = (Math.PI * j) / 16
      return face(
        T.MathUtils.lerp(s, hooks[i + 1], 0.5 - 0.5 * Math.cos(a)),
        2.232 - 0.114 * Math.sin(a),
        0.017 + 0.01 * Math.sin(a),
      )
    })
    loops.push(swag(loop, (t) => 0.0062 + 0.0016 * Math.sin(Math.PI * t) ** 6, 4, 24))
  }
  put(mergeGeometries(loops), m.pleats, plain, 0, 0, 0, 1, 1, 1)
  valance(put, m)
}
