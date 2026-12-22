import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finishes } from './streetMaterials'
import type { Put } from './street'

const brass = 0xae9f8a,
  dark = 0x514342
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

// Gilt cord. Three strands laid round each other, darker in the grooves between
// them. The autochrome resolves broken light along the cords, not the strands.
const lit = new T.Color(0xd2c4aa),
  groove = new T.Color(0x6a5a48)
function cord(points: T.Vector3[], radius: number, length = new T.CatmullRomCurve3(points).getLength()) {
  const path = new T.CatmullRomCurve3(points)
  const sides = 15,
    pitch = 6.4 * radius,
    steps = Math.max(6, Math.round((length / pitch) * 9))
  const { normals, binormals } = path.computeFrenetFrames(steps)
  const g = new T.CylinderGeometry(1, 1, 1, sides, steps, true)
  const colours: number[] = []
  const position = g.attributes.position
  const c = new T.Color()
  for (let j = 0, k = 0; j <= steps; j++) {
    const p = path.getPointAt(j / steps)
    for (let i = 0; i <= sides; i++, k++) {
      const a = (-2 * Math.PI * (i % sides)) / sides
      const round = Math.abs(Math.cos(1.5 * (a - (2 * Math.PI * j * length) / steps / pitch)))
      const q = p
        .clone()
        .addScaledVector(normals[j], radius * (0.7 + 0.3 * round) * Math.cos(a))
        .addScaledVector(binormals[j], radius * (0.7 + 0.3 * round) * Math.sin(a))
      position.setXYZ(k, q.x, q.y, q.z)
      g.attributes.uv.setXY(k, i / sides, (j * length) / steps / 0.1)
      c.copy(groove).lerp(lit, round ** 0.7)
      colours.push(c.r, c.g, c.b)
    }
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  g.computeVertexNormals()
  // One smooth surface across the seam.
  const n = g.attributes.normal
  for (let j = 0; j <= steps; j++) {
    const k = j * (sides + 1)
    const both = new T.Vector3(
      n.getX(k) + n.getX(k + sides),
      n.getY(k) + n.getY(k + sides),
      n.getZ(k) + n.getZ(k + sides),
    ).normalize()
    for (const i of [k, k + sides]) n.setXYZ(i, both.x, both.y, both.z)
  }
  return g
}

// The bunch in the middle of each scallop: cut cords, splayed a little, under a
// wound neck. Four or five stand side by side in A45530.
function bunch() {
  const strands: T.BufferGeometry[] = []
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = Math.sqrt((i + 0.4) / 13)
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const long = 0.112 + 0.005 * Math.sin(i * 7.3)
    strands.push(
      cord(
        [
          v(0.017 * x, 0.004, 0.009 * z),
          v(0.021 * x, -0.03, 0.012 * z),
          v(0.027 * x + 0.002 * Math.sin(i * 3.1), -0.075, 0.015 * z),
          v(0.031 * x, -long, 0.017 * z),
        ],
        0.0062,
      ),
    )
  }
  strands.push(...winding(0.0235, 0.0145, [0.002, -0.0065, -0.015]))
  return mergeGeometries(strands)
}
function winding(rx: number, rz: number, levels: number[]) {
  return levels.map((y) =>
    cord(
      Array.from({ length: 25 }, (_, i) => {
        const a = (i * Math.PI) / 12
        return v(rx * Math.cos(a), y, rz * Math.sin(a))
      }),
      0.0046,
    ),
  )
}
// A slim fluted tassel, bound at the top and hollow at its cut end.
function tassel(length: number, wide: number) {
  const sides = 50,
    rows = 16
  const g = strip(sides, rows, (u, t) => {
    const a = 2 * Math.PI * u
    // The last two rows turn into the dark hollow.
    const down = Math.min(1, t / 0.92)
    const inside = t > 0.96 ? 0.35 : 1
    const flute = 0.82 + 0.18 * Math.abs(Math.sin(5 * a + 2.2 * down))
    const r = wide * (0.36 + 0.64 * down ** 1.7) * flute * inside
    return v(r * Math.sin(a), -length * (down - (t > 0.96 ? 0.06 : 0)), r * Math.cos(a))
  })
  const colours: number[] = [],
    c = new T.Color()
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= sides; i++) {
      const t = j / rows,
        a = (2 * Math.PI * i) / sides
      const ridge = Math.abs(Math.sin(5 * a + 2.2 * Math.min(1, t / 0.92)))
      c.copy(groove).lerp(lit, t > 0.96 ? -0.4 : ridge ** 0.6)
      colours.push(Math.max(0, c.r), Math.max(0, c.g), Math.max(0, c.b))
      g.attributes.uv.setXY(j * (sides + 1) + i, i / sides, t)
    }
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  return mergeGeometries([g, ...winding(0.4 * wide, 0.4 * wide, [0, -0.007])])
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
  put(box, m.bronze, 0x998579, -0.304, 0.252, -0.029, 0.592, 0.216, 0.048)
  for (const x of [-0.608, 0]) {
    put(box, m.bronze, dark, x, 1.212, -0.026, 0.039, 2.136, 0.072)
    put(rod, m.gold, brass, x, 1.212, 0.011, 0.006, 2.136, 0.006)
  }
  put(box, m.bronze, 0xb09070, -0.304, 0.358, -0.025, 0.59, 0.018, 0.046)
  put(box, m.bronze, 0xb09070, -0.304, 2.255, -0.025, 0.59, 0.033, 0.046)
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
      v(-0.476, 0.944, 0.065),
      v(-0.458, 0.992, 0.073),
      v(-0.13, 1.56, 0.073),
      v(-0.113, 1.61, 0.065),
      v(-0.099, 1.624, 0),
    ],
    0.008,
    36,
  )
  pull.name = 'door pull'
  put(pull, m.gold, 0xfff7e9, 0, 0, 0, 1, 1, 1)
  for (const [x, y] of [
    [-0.489, 0.931],
    [-0.099, 1.624],
  ])
    put(bead, m.gold, brass, x, y, 0, 0.016, 0.016, 0.012)
}

function valance(put: Put, m: Finishes) {
  const fabric: T.BufferGeometry[] = [],
    edging: T.BufferGeometry[] = []
  const middle = bunch(),
    pendant = tassel(0.205, 0.017),
    knot = mergeGeometries(winding(0.0088, 0.0088, [0.0045, -0.0045]))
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
      cord(
        Array.from({ length: 25 }, (_, j) => panel(j / 24, 1)),
        0.0085,
      ),
    )
    const p = panel(0.5, 1)
    put(middle, m.pleats, plain, p.x, p.y, p.z + 0.004, 1, 1, 1, 0, 0, lean(i + 0.5))
  }
  for (let i = 0; i <= spans; i++) {
    const p = face(i, 0.68, 0.013)
    edging.push(cord([v(p.x, 0.962, p.z), v(p.x, 0.82, p.z), v(p.x, 0.676, p.z)], 0.0078))
    put(pendant, m.pleats, plain, p.x, 0.683, p.z, 1, 1, 1, 0, 0, lean(i))
    for (const y of [0.704, 0.929]) put(knot, m.pleats, plain, p.x, y, p.z, 1, 1, 1)
  }
  edging.push(
    cord(
      seams.map(([x, z]) => v(x, 0.964, z + 0.01)),
      0.0075,
    ),
  )
  const panels = mergeGeometries(fabric)
  panels.name = 'scallops'
  put(panels, m.valance, 0x9c968d, 0, 0, 0, 1, 1, 1)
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
    put(rail, m.bronze, y < 0.5 ? 0x4e4747 : 0xb09177, 0, 0, 0, 1, 1, 1)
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
  put(box, m.bronze, dark, -1.55, 1.212, -0.022, 0.085, 2.136, 0.2)
  for (const s of [0.66, 2.24, 4.1, 6.12, 8.03, 10]) {
    const p = face(s, 1.615)
    put(box, m.bronze, 0x867461, p.x, p.y, p.z - 0.013, 0.029, 1.31, 0.043)
    put(rod, m.gold, 0xb5a590, p.x, p.y, p.z + 0.007, 0.007, 1.315, 0.007)
  }
  const loops: T.BufferGeometry[] = []
  const tie = mergeGeometries(winding(0.0088, 0.0088, [-0.013, -0.0045, 0.0045, 0.013]))
  const hooks = [2.24, 3.18, 4.1, 5.06, 6.12, 7.06, 8.03, 9, 10]
  const drop = tassel(0.062, 0.0125)
  for (const [i, s] of hooks.entries()) {
    const p = face(s, 2.19, 0.011)
    loops.push(cord([v(p.x, 2.262, p.z), v(p.x, 2.21, p.z), v(p.x, 2.168, p.z)], 0.0055))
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
    loops.push(cord(loop, 0.0068))
    const mid = loop[8]
    // Gathered at the lowest point, as in the large festoons above.
    put(tie, m.pleats, plain, mid.x, mid.y, mid.z, 1, 1, 1, 0, Math.PI / 2)
  }
  put(mergeGeometries(loops), m.pleats, plain, 0, 0, 0, 1, 1, 1)
  valance(put, m)
}
