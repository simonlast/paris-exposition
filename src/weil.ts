import * as T from 'three'
import { Mold } from './geometry/mold.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// ENEnd2, plot 5. Rapport XI pl. X shows a varnished wood shopfront.
// The two lights bow from jamb to door. Preserve the joints at the outer
// curb, floor and cornice rather than covering a rectangular counter.
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
function cases(solid: boolean) {
  const f = new Mold()
  for (const s of [-1, 1]) {
    function arc(i: number, y: number) {
      const a = ((s < 0 ? i : 24 - i) * Math.PI) / 48
      return V(s * (1.32 - 0.879 * Math.sin(a)), y, -0.796 + 0.757 * Math.cos(a))
    }
    f.span(24, (i) => [arc(i, 0), arc(i, 1)])
    if (solid) {
      // Capped quadrant from the toe back to the square rear linings.
      for (const y of [0, 1]) {
        const centre = f.vertex(V(s * 1.32, y, -0.796))
        for (let i = 0; i <= 24; i++) {
          const j = f.vertex(arc(i, y))
          if (i) f.indices.push(centre, y ? j - 1 : j, y ? j : j - 1)
        }
      }
      f.span(1, (i) => [V(s * 1.32, 0, -0.796 + i * 0.757), V(s * 1.32, 1, -0.796 + i * 0.757)], s > 0)
      f.span(
        1,
        (i) => [V(s * (0.441 + i * 0.879), 0, -0.796), V(s * (0.441 + i * 0.879), 1, -0.796)],
        s > 0,
      )
    }
  }
  const g = f.geometry()
  g.name = solid ? 'Weil · bowed pedestal' : 'Weil · curved glass'
  return g
}
const glazing = cases(false),
  ledge = cases(true)

// Outline stepped lettering with narrow raised mouldings set inside each
// letter. Light and shadow distinguish the steps on all four sides.
function inscription() {
  const f = new Mold()
  function face(x: number, coords: number[]) {
    const p: T.Vector2[] = []
    for (let i = 0; i < coords.length; i += 2)
      p.push(new T.Vector2(x + coords[i] / 1000, coords[i + 1] / 1000))
    if (T.ShapeUtils.isClockWise(p)) p.reverse()
    const n = p.length
    const ring = (d: number, z: number) =>
      p.map((q, i) => {
        const a = q
          .clone()
          .sub(p[(i + n - 1) % n])
          .normalize()
        const b = p[(i + 1) % n].clone().sub(q).normalize()
        return V(q.x - (d * (a.y + b.y)) / (1 + a.dot(b)), q.y + (d * (a.x + b.x)) / (1 + a.dot(b)), z)
      })
    const outlines = [
      ring(0, 0),
      ring(0, 0.023),
      ring(0.009, 0.031),
      ring(0.017, 0.031),
      ring(0.021, 0.037),
    ]
    for (const [j, points] of outlines.entries()) {
      if (j === 0 || j === outlines.length - 1) {
        const start = f.p.length / 3
        for (const q of points) f.vertex(q)
        for (const [a, b, c] of T.ShapeUtils.triangulateShape(
          points.map((q) => new T.Vector2(q.x, q.y)),
          [],
        ))
          f.indices.push(start + a, start + (j ? b : c), start + (j ? c : b))
      }
      if (j)
        for (let i = 0; i < n; i++) f.span(1, (k) => [outlines[j - 1][(i + k) % n], points[(i + k) % n]])
    }
  }
  face(
    -0.787,
    [
      0, 395, 84, 395, 162, 132, 219, 355, 268, 355, 330, 132, 406, 395, 483, 395, 362, 0, 299, 0, 241,
      207, 189, 0, 123, 0,
    ],
  )
  face(
    -0.23,
    [
      0, 0, 381, 0, 381, 76, 81, 76, 81, 169, 160, 169, 160, 236, 81, 236, 81, 320, 368, 320, 368, 395,
      0, 395,
    ],
  )
  face(0.242, [0, 0, 80, 0, 80, 395, 0, 395])
  face(0.414, [0, 0, 387, 0, 387, 76, 81, 76, 81, 395, 0, 395])
  const g = f.geometry()
  g.name = 'WEIL'
  return g
}
const name = inscription()

// On each side of the name and at three heights in the door a pale
// silhouette crosses the panel. Preserve the running profile without
// assigning a species or inventing engraved details.
function panel() {
  const f = new Mold()
  const p = [
    [-0.45, 0.18],
    [-0.35, 0.15],
    [-0.22, 0.03],
    [-0.09, 0.095],
    [-0.22, 0.27],
    [-0.19, 0.39],
    [-0.11, 0.31],
    [0.08, 0.33],
    [0.17, 0.27],
    [0.02, 0.23],
    [0.09, 0.11],
    [0.31, 0.045],
    [0.454, 0.095],
    [0.404, -0.04],
    [0.25, -0.11],
    [0.415, -0.32],
    [0.355, -0.35],
    [0.121, -0.153],
    [-0.02, -0.133],
    [-0.21, -0.309],
    [-0.382, -0.287],
    [-0.412, -0.237],
    [-0.261, -0.235],
    [-0.134, -0.133],
    [-0.29, -0.135],
  ]
  const contour = p.map(([x, y]) => new T.Vector2(x, y)).reverse()
  for (const z of [1, 0]) for (const q of contour) f.vertex(V(q.x, q.y, z))
  const n = p.length
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, []))
    f.indices.push(a, b, c, n + a, n + c, n + b)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    f.indices.push(i, n + i, n + j, i, n + j, j)
  }
  const g = f.geometry()
  g.name = 'Weil · relief'
  return g
}
const relief = panel()
// The small mannequins differ in both posture and scale. Work up from
// their stands, preserving the taper, hem, bonnet and visible leg gaps.
function model(right: boolean, cloth: boolean) {
  const f = new Mold()
  // height, centre, depth, half width, half depth. Keep the seams
  // closed even where the cuff passes under a neighbouring component.
  function loft(rows: number[][], fold = 0, n = 12) {
    const start = f.p.length / 3
    for (const [y, x, z, w, d] of rows) {
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n
        const r = 1 + fold * (Math.cos(7 * a + y) + 0.71 * Math.sin(5 * a - y))
        const j = f.vertex(V(x + w * r * Math.sin(a), y, z + d * r * Math.cos(a)))
        if (j >= start + n) {
          const k = i + 1 === n ? j - n + 1 : j + 1
          f.indices.push(j - n, k - n, j, k - n, k, j)
        }
      }
    }
    for (const t of [0, 1]) {
      const j = start + t * n * (rows.length - 1)
      const [y, x, z] = rows[t * (rows.length - 1)],
        c = f.vertex(V(x, y, z))
      for (let i = 0; i < n; i++) {
        const a = j + i,
          b = j + ((i + 1) % n)
        f.indices.push(c, t ? a : b, t ? b : a)
      }
    }
  }
  if (!cloth) {
    for (const s of [-1, 1]) {
      const x = right ? 0.056 * s : 0.022 * s,
        z = 0.044 * s,
        h = right ? 0.331 : 0.222
      loft(
        [
          [0, x, z, 0.028, 0.033],
          [0.014, x + 0.01, z + 0.019, 0.03, 0.064],
          [0.04, x, z, 0.021, 0.027],
          [0.116, 0.7 * x, z, 0.026, 0.032],
          [h, x * (right ? -0.3 : 1), 0, 0.037, 0.042],
        ],
        0,
        8,
      )
    }
    const y = right ? 0.82 : 0.535,
      x = right ? 0.038 : -0.048
    loft([
      [y - 0.046, x, 0, 0.028, 0.031],
      [y + 0.014, x, 0, 0.028, 0.03],
      [y + 0.031, x, 0.023, 0.047, 0.049],
      [y + 0.082, x, 0.015, 0.06, 0.062],
      [y + 0.13, x, 0, 0.051, 0.055],
      [y + 0.145, x, 0, 0.018, 0.024],
    ])
    if (right) {
      loft(
        [
          [0.407, -0.201, 0.067, 0.019, 0.028],
          [0.439, -0.198, 0.064, 0.024, 0.031],
          [0.465, -0.186, 0.064, 0.019, 0.023],
        ],
        0,
        8,
      )
    }
    if (!right) {
      loft(
        [
          [0.178, 0, 0, 0.19, 0.136],
          [0.195, 0, 0, 0.19, 0.144],
          [0.31, 0, 0, 0.175, 0.112],
          [0.338, 0, 0, 0.131, 0.099],
        ],
        0.083,
        32,
      )
      loft([
        [0.631, -0.057, 0.01, 0.106, 0.085],
        [0.647, -0.057, 0.01, 0.111, 0.089],
        [0.68, -0.064, 0, 0.079, 0.071],
        [0.699, -0.067, 0, 0.039, 0.033],
      ])
    }
  } else if (right) {
    loft(
      [
        [0.238, -0.021, 0, 0.197, 0.132],
        [0.266, -0.022, 0, 0.206, 0.137],
        [0.448, 0.002, 0, 0.169, 0.116],
        [0.58, 0.029, 0, 0.127, 0.107],
        [0.746, 0.035, 0, 0.144, 0.104],
        [0.802, 0.041, 0, 0.139, 0.096],
        [0.838, 0.042, 0, 0.061, 0.071],
      ],
      0.043,
      28,
    )
    loft([
      [0.435, -0.192, 0.06, 0.047, 0.061],
      [0.485, -0.177, 0.055, 0.063, 0.062],
      [0.698, -0.081, 0.026, 0.051, 0.051],
      [0.789, -0.056, 0.013, 0.054, 0.071],
    ])
    loft([
      [0.527, 0.128, 0.112, 0.051, 0.061],
      [0.598, 0.157, 0.104, 0.055, 0.072],
      [0.704, 0.151, 0.053, 0.047, 0.051],
      [0.79, 0.114, 0.012, 0.06, 0.067],
    ])
  } else {
    loft(
      [
        [0.297, 0, 0, 0.187, 0.122],
        [0.324, -0.012, 0, 0.201, 0.132],
        [0.424, -0.031, 0, 0.133, 0.103],
        [0.517, -0.047, 0, 0.124, 0.087],
        [0.546, -0.048, 0, 0.058, 0.068],
      ],
      0.036,
      24,
    )
    loft([
      [0.326, 0.065, 0.094, 0.133, 0.068],
      [0.356, 0.074, 0.099, 0.139, 0.066],
      [0.383, 0.011, 0.098, 0.087, 0.06],
      [0.511, -0.027, 0.061, 0.06, 0.054],
    ])
  }
  const g = f.geometry()
  g.name = 'Weil · ' + (right ? 'right' : 'left') + (cloth ? ' cape' : ' figure')
  return g
}
const figures = [model(false, false), model(true, false)],
  clothes = [model(false, true), model(true, true)]
// The two projecting signs are seen almost edge-on. Preserve their
// angular lower supports and pale field but omit uncertain fine print.
function blade() {
  const f = new Mold(),
    p = [
      [0, 0.267],
      [0.181, 0.178],
      [0.182, 0.073],
      [0.11, -0.096],
      [0, -0.225],
      [-0.11, -0.096],
      [-0.182, 0.073],
      [-0.181, 0.178],
    ]
  const n = p.length
  for (const x of [-0.5, 0.5]) for (const [z, y] of p) f.vertex(V(x, y, z))
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    f.indices.push(i, n + j, n + i, i, j, n + j)
    if (i && j) f.indices.push(0, j, i, n, n + i, n + j)
  }
  const g = f.geometry()
  g.name = 'Weil · bracket sign'
  return g
}
// Plate X x908–1032, y166–273. Only the top of the miniature inscription
// is sufficiently legible. Fit the thin capital strokes to the ridge.
function crest() {
  const f = new Mold()
  const glyphs: Record<string, string[]> = {
    F: ['000444', '0222'],
    O: ['103041433414030110'],
    U: ['040110304144'],
    R: ['00043443423202', '2240'],
    E: ['44040040', '0232'],
    S: ['4414031232413000'],
    W: ['0410233044'],
    I: ['2024'],
    L: ['040040'],
  }
  for (const [index, c] of [...'FOURRURES WEIL'].entries()) {
    if (c === ' ') continue
    const x = (index - 6.5) * 0.0195
    for (const row of glyphs[c]) {
      const q: T.Vector2[] = []
      for (let j = 0; j < row.length; j += 2) {
        const u = x + (Number(row[j]) - 2) * 0.00363
        q.push(new T.Vector2(u, 0.15 - 0.44 * Math.abs(u) + Number(row[j + 1]) * 0.0074))
      }
      const loop = q[0].equals(q[q.length - 1])
      if (loop) q.pop()
      const start = f.p.length / 3
      for (let i = 0; i < q.length; i++) {
        const a = q[i]
          .clone()
          .sub(q[i - 1] ?? (loop ? q.at(-1)! : q[i]))
          .normalize()
        const b = (q[i + 1] ?? (loop ? q[0] : q[i])).clone().sub(q[i]).normalize()
        const d = a.add(b).normalize().multiplyScalar(0.00148)
        for (const z of [0, 0.0029])
          for (const s of [-1, 1]) f.vertex(V(q[i].x + s * d.y, q[i].y - s * d.x, z))
        const j = start + 4 * i,
          k = i === 0 ? start + 4 * (q.length - 1) : j - 4
        if (i || loop)
          f.indices.push(
            k + 2,
            k + 3,
            j + 2,
            j + 2,
            k + 3,
            j + 3,
            k,
            j,
            k + 1,
            k + 1,
            j,
            j + 1,
            k,
            k + 2,
            j,
            k + 2,
            j + 2,
            j,
            k + 1,
            j + 1,
            k + 3,
            k + 3,
            j + 1,
            j + 3,
          )
        if (!loop && !i) f.indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
        if (!loop && i === q.length - 1) f.indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
      }
    }
  }
  const g = f.geometry()
  g.name = 'FOURRURES WEIL'
  return g
}
const miniature = crest()

const pennant = blade()
export function weil(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const dark = 0x251d1b,
    ink = 0x171413,
    pale = 0xe6dabe,
    ivory = 0xffefd6,
    metal = 0xaf9571
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = dark,
    bronze = false,
    rz = 0,
    ry = 0,
  ) {
    put(cube, bronze ? m.bronze : m.stone, c, x, y, z, w, h, d, 0, rz, ry)
  }
  function frame(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    t: number,
    d: number,
    c: number,
  ) {
    for (const s of [-1, 1]) {
      box(x + (s * (w - t)) / 2, y, z, t, h, d, c, true)
      box(x, y + (s * (h - t)) / 2, z, w - 2 * t, t, d, c, true)
    }
  }
  box(0, 2.045, -1.58, 2.985, 4.128, 0.056, 0x44332b)
  box(0, 0.051, -0.773, 2.974, 0.142, 1.59, 0xa3917e)
  box(0, 3.589, -0.742, 2.964, 1.031, 1.579, 0xcbbfa8)
  box(0, 2.467, -0.823, 2.944, 0.092, 1.458, pale)
  for (const s of [-1, 1]) {
    box(s * 1.466, 1.262, -0.784, 0.068, 2.36, 1.56, 0x533b30)
    box(s * 1.399, 1.312, -0.081, 0.16, 2.418, 0.176, pale)
    box(s * 1.398, 0.213, -0.077, 0.171, 0.209, 0.205, ink)
    box(s * 1.398, 1.392, 0.006, 0.116, 2.126, 0.032, ivory)
    box(s * 0.401, 1.359, -0.873, 0.092, 2.078, 0.197, pale)
    box(s * 0.401, 0.222, -0.87, 0.093, 0.204, 0.198, ink)
    box(s * 0.467, 1.36, -1.171, 0.044, 2.266, 0.756, 0x544139)
    box(s * 1.374, 1.351, -0.808, 0.112, 2.17, 1.479, 0x544139)
  }
  // The dark inner leaf has three square plaques stacked behind a fine
  // rectilinear grille. A short bright lever lies left of the middle one.
  box(0, 2.396, -0.873, 0.881, 0.085, 0.197, pale)
  box(0, 1.246, -0.969, 0.754, 2.249, 0.102, 0x67564b)
  frame(0, 1.236, -0.906, 0.714, 2.208, 0.035, 0.034, ink)
  for (const i of [-1, 0, 1]) {
    const y = 1.25 + i * 0.591
    box(0, y, -0.9, 0.323, 0.405, 0.047, ivory)
    frame(0, y, -0.876, 0.355, 0.444, 0.019, 0.031, ink)
    put(relief, m.bronze, pale, 0, y, -0.881, 0.319, 0.382, 0.018)
    for (const s of [-1, 1]) box(s * 0.255, y, -0.891, 0.159, 0.011, 0.022, ink, true)
  }
  for (const s of [-1, 1]) {
    box(0.257 * s, 1.236, -0.908, 0.012, 2.15, 0.026, ink, true)
    for (const y of [0.591, 0.887]) box(0, 1.25 + s * y, -0.909, 0.68, 0.017, 0.03, ink, true)
  }
  box(-0.298, 1.233, -0.835, 0.029, 0.039, 0.122, metal, true)
  box(-0.259, 1.233, -0.778, 0.11, 0.019, 0.021, ivory, true)
  put(plane, m.secondaryGlass, 0xffffff, 0, 1.24, -0.849, 0.702, 2.18, 1)

  for (const [y, h, c] of [
    [0.122, 0.188, ink],
    [0.31, 0.117, pale],
    [0.427, 0.024, dark],
    [2.351, 0.038, metal],
    [2.389, 0.043, pale],
    [2.432, 0.073, pale],
  ]) {
    put(ledge, m.stone, c, 0, y, 0, 1, h, 1)
    for (const s of [-1, 1]) box(s * 0.8805, y + h / 2, -1.178, 0.879, h, 0.764, c)
  }
  put(glazing, m.glass.weil.material, 0xffffff, 0, 0.45, 0, 1, 1.905, 1)
  // Upper face sits between the flutes with successive pale, dark
  // and metallic returns, followed by the stepped letter sections.
  box(0, 2.794, -0.045, 2.978, 0.594, 0.247, pale)
  box(0, 2.795, 0.082, 1.884, 0.428, 0.024, ink)
  frame(0, 2.795, 0.097, 1.932, 0.472, 0.024, 0.041, metal)
  frame(0, 2.795, 0.112, 1.887, 0.431, 0.008, 0.025, ivory)
  frame(0, 2.795, 0.078, 3.004, 0.603, 0.04, 0.053, dark)
  frame(0, 2.795, 0.106, 2.952, 0.557, 0.018, 0.027, ivory)
  put(name, m.bronze, ivory, 0, 2.598, 0.093, 1, 1, 1)
  for (const s of [-1, 1]) {
    const x = s * 1.203
    frame(x, 2.795, 0.09, 0.431, 0.46, 0.019, 0.042, metal)
    frame(x, 2.795, 0.094, 0.386, 0.419, 0.011, 0.041, ivory)
    put(relief, m.bronze, ivory, x, 2.795, 0.077, 0.387, 0.421, 0.034)
  }

  // Siégel & Stockmann figures. The nearer pale hem is below the door
  // handle. The farther figure stands higher with a dark mantle.
  for (const s of [-1, 1]) {
    const x = s * 1.004,
      z = -0.763,
      i = s < 0 ? 0 : 1
    box(x, 0.673, z, 0.328, 0.456, 0.37, 0x98846e)
    box(x, 0.89, z, 0.334, 0.028, 0.379, pale)
    put(figures[i], m.stone, s < 0 ? ivory : pale, x, 0.904, z, 1, 1, 1, 0, 0, -s * 0.39)
    put(clothes[i], m.stone, s < 0 ? 0x866050 : 0x392a26, x, 0.904, z, 1, 1, 1, 0, 0, -s * 0.39)
    // A pleated lining beyond the silhouettes. Leave the centre clear.
    for (let k = 0; k < 12; k++) {
      box(
        s * (0.509 + 0.069 * k),
        1.401,
        -1.526,
        0.073,
        1.916,
        0.068,
        k % 2 ? 0x7d6150 : 0x957d67,
        false,
        0,
        k % 2 ? 0.418 : -0.418,
      )
    }
    // A small diagonally checked field behind the nearer figure. Its
    // support and colours are less certain than the pattern itself.
    if (s < 0) {
      box(-0.653, 0.733, -0.918, 0.237, 0.572, 0.032, 0x3a2820)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 7; j++) {
          box(
            -0.737 + i * 0.056,
            0.487 + j * 0.076 + (i % 2) * 0.037,
            -0.899,
            0.04,
            0.04,
            0.009,
            pale,
            false,
            Math.PI / 4,
          )
        }
    }
    const at = s * 1.453
    box(at, 2.804, 0.124, 0.025, 0.533, 0.039, ink, true)
    for (const y of [2.538, 3.057]) box(at, y, 0.121, 0.071, 0.071, 0.074, ink, true, Math.PI / 4)
    box(at, 3.057, 0.344, 0.024, 0.022, 0.482, ink, true)
    // Angled brace from the lower attachment to the inner edge.
    put(cube, m.bronze, ink, at, 2.682, 0.224, 0.019, 0.348, 0.019, 0.553)
    put(pennant, m.bronze, ink, at, 2.858, 0.421, 0.038, 1, 1)
    put(pennant, m.stone, pale, at, 2.893, 0.421, 0.041, 0.788, 0.879)
    for (const dir of [-1, 1])
      put(miniature, m.bronze, ink, at + dir * 0.02, 2.893, 0.421, 1, 1, 1, 0, 0, (dir * Math.PI) / 2)
  }
}
