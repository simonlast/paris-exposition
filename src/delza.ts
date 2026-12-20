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
  [-0.92, -0.096],
  [-0.708, 0.034],
  [-0.532, 0.124],
  [-0.324, 0.195],
  [-0.112, 0.242],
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

function entrance(put: Put, m: Finishes) {
  const centre = -1.216
  put(new T.PlaneGeometry(), m.glass.delza.material, 0xffffff, centre, 1.32, -0.131, 0.684, 1.93, 1)
  put(box, m.bronze, 0xd0bc9d, centre, 0.27, -0.106, 0.68, 0.184, 0.056)
  for (const x of [-1.565, -0.883]) {
    put(box, m.bronze, dark, x, 1.225, -0.117, 0.047, 2.1, 0.077)
    put(rod, m.gold, brass, x, 1.225, -0.073, 0.008, 2.1, 0.008)
  }
  for (const y of [0.362, 2.24]) put(box, m.bronze, 0xb09070, centre, y, -0.098, 0.68, 0.018, 0.046)
  for (const y of [0.46, 2.13])
    put(rod, m.gold, brass, centre, y, -0.078, 0.005, 0.63, 0.005, 0, Math.PI / 2)

  // The scrolls turn inwards from opposite stiles. Bend the wire into
  // the outer rail, leaving an open eye at the centre.
  for (const side of [-1, 1]) {
    const x = centre + side * 0.264
    const path = Array.from({ length: 49 }, (_, i) => {
      const t = i / 48,
        a = t * 3 * Math.PI,
        r = 0.047 - 0.041 * t
      return v(side * r * Math.cos(a), r * Math.sin(a), 0)
    })
    const scroll = tube(path, 0.0047, 48)
    scroll.name = 'door scroll'
    for (const dx of [-0.051, 0.051]) put(rod, m.gold, brass, x + dx, 1.3, -0.075, 0.005, 1.884, 0.005)
    for (const y of [0.411, 0.985, 1.58, 2.183]) {
      for (const dy of [-0.053, 0.053])
        put(rod, m.gold, brass, x, y + dy, -0.075, 0.005, 0.102, 0.005, 0, Math.PI / 2)
      put(scroll, m.gold, brass, x, y, -0.075, 1, 1, 1)
    }
  }
  put(box, m.bronze, 0xba9d73, -0.912, 1.32, -0.056, 0.05, 0.137, 0.034)
  const pull = tube(
    [
      v(-1.43, 0.934, -0.078),
      v(-1.418, 0.947, -0.022),
      v(-1.387, 1, -0.011),
      v(-1.05, 1.574, -0.011),
      v(-1.016, 1.622, -0.022),
      v(-1.003, 1.631, -0.078),
    ],
    0.008,
    36,
  )
  pull.name = 'door pull'
  put(pull, m.gold, 0xfff7e9, 0, 0, 0, 1, 1, 1)
  for (const [x, y] of [
    [-1.43, 0.934],
    [-1.003, 1.631],
  ])
    put(bead, m.gold, brass, x, y, -0.075, 0.019, 0.019, 0.012)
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
        0.965 - t * (0.275 + 0.136 * drop),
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
  const base = strip(160, 30, (u, t) => face(u * spans, 0.965 - 0.8 * t, -0.006))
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
  put(box, m.marble, 0xffffff, -0.92, 0.56, -0.84, 0.018, 0.784, 1.5)
  put(box, m.marble, 0xffffff, 1.546, 0.56, 0.155, 0.105, 0.784, 0.129)
  put(box, m.bronze, 0x221f24, 0.328, 0.921, -0.85, 2.5, 0.064, 1.42)
  const shelf = strip(80, 12, (u, t) => {
    const p = face(u * spans, 0.953, -0.008)
    p.z = T.MathUtils.lerp(-0.14, p.z, t)
    return p
  })
  put(shelf, m.bronze, 0x221f24, 0, 0, 0, 1, 1, 1)
  // The pale card is visible, its text is unresolved.
  put(box, m.stone, 0xfff5ef, 0.333, 0.999, 0.189, 0.125, 0.096, 0.004, -0.31)
  put(box, m.bronze, dark, 0, 2.334, -0.119, 3.18, 0.138, 0.496)
  put(box, m.bronze, 0x726563, 0, 2.264, 0.194, 3.18, 0.026, 0.22)
  put(box, m.bronze, 0x9e8d74, 0, 2.274, 0.302, 3.18, 0.009, 0.012)
  put(box, m.bronze, dark, 1.543, 1.613, 0.191, 0.088, 1.318, 0.046)
  put(box, m.bronze, dark, -1.566, 1.233, -0.054, 0.045, 2.1, 0.278)
  for (const s of [0, 0.66, 2.24, 4.1, 6.12, 8.03, 10]) {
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
