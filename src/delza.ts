import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finishes } from './streetMaterials'
import type { Put } from './street'

const brass = 0xbea58a,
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
  put(body, m.enamel, 0xfffffc, 0, 2.344, 0.09, 1, 1, 1)
  // Turn the two lips of each band into the roll. Reuse one profile.
  const band = strip(4, 12, (u, t) => {
    const x = [-0.017, -0.014, 0, 0.014, 0.017][u * 4]
    return section(x, t, Math.abs(x) > 0.014 ? -0.001 : 0.003)
  })
  band.name = 'DELZA band'
  for (let i = -11; i <= 11; i++) put(band, m.bronze, 0xa08774, i * 0.137 - 0.048, 2.344, 0.09, 1, 1, 1)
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
  const fringe = new T.CylinderGeometry(0.007, 0.0085, 1, 9)
  const tip = new T.CylinderGeometry(0.006, 0.015, 0.048, 12)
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
      tube(
        Array.from({ length: 25 }, (_, j) => panel(j / 24, 1)),
        0.008,
        24,
      ),
    )
    const p = panel(0.5, 1)
    for (let j = -2; j <= 2; j++) {
      const length = 0.111 - 0.005 * Math.abs(j)
      put(
        fringe,
        m.gold,
        brass,
        p.x + 0.014 * j,
        p.y - 0.5 * length,
        p.z + 0.014 * j * bow.getTangent((i + 0.5) / spans).z,
        1,
        length,
        1,
        0,
        0.023 * j,
      )
    }
    put(bead, m.gold, brass, p.x, p.y, p.z, 0.038, 0.017, 0.014)
  }
  for (let i = 0; i <= spans; i++) {
    const p = face(i, 0.68, 0.013)
    put(rod, m.gold, brass, p.x, 0.82, p.z, 0.008, 0.29, 0.008)
    put(rod, m.gold, brass, p.x, 0.585, p.z, 0.006, 0.21, 0.006)
    put(tip, m.gold, brass, p.x, 0.498, p.z, 1, 1, 1)
    put(bead, m.gold, brass, p.x, 0.474, p.z, 0.016, 0.01, 0.016)
    for (const y of [0.671, 0.701, 0.929]) put(bead, m.gold, brass, p.x, y, p.z, 0.011, 0.015, 0.011)
  }
  edging.push(
    tube(
      seams.map(([x, z]) => v(x, 0.964, z + 0.01)),
      0.007,
      64,
    ),
  )
  const panels = mergeGeometries(fabric)
  panels.name = 'scallops'
  put(panels, m.valance, 0xbcb6b5, 0, 0, 0, 1, 1, 1)
  put(mergeGeometries(edging), m.gold, brass, 0, 0, 0, 1, 1, 1)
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
    put(rod, m.gold, 0xc9ac86, p.x, p.y, p.z + 0.007, 0.007, 1.315, 0.007)
  }
  const loops: T.BufferGeometry[] = []
  const hooks = [2.24, 3.18, 4.1, 5.06, 6.12, 7.06, 8.03, 9, 10]
  for (const [i, s] of hooks.entries()) {
    const p = face(s, 2.19, 0.011)
    put(rod, m.gold, brass, p.x, p.y, p.z, 0.005, 0.145, 0.005)
    put(bead, m.gold, brass, p.x, 2.12, p.z, 0.011, 0.022, 0.01)
    if (i === hooks.length - 1) break
    const loop = Array.from({ length: 17 }, (_, j) => {
      const a = (Math.PI * j) / 16
      return face(
        T.MathUtils.lerp(s, hooks[i + 1], 0.5 - 0.5 * Math.cos(a)),
        2.232 - 0.114 * Math.sin(a),
        0.017 + 0.01 * Math.sin(a),
      )
    })
    loops.push(tube(loop, 0.007, 18))
    const mid = loop[8]
    put(bead, m.gold, brass, mid.x, mid.y, mid.z, 0.019, 0.014, 0.013)
  }
  put(mergeGeometries(loops), m.gold, brass, 0, 0, 0, 1, 1, 1)
  valance(put, m)
}
