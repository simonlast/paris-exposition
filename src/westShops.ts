import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import type { workshop } from './boutiques'
import { beckerFils } from './beckerShop.ts'

// A45530 x194–223 and x223–399 give the narrow central jamb and
// GIMEL aperture. Move the relief together with its own opening.
export function pairOffset(side: number, index: number) {
  if (side > 0) return index === 1 ? 0.266 : -1.037
  return index === 1 ? -0.485 : 0.45
}
export function pairedShop(
  put: Put,
  m: Finishes,
  glass: T.Material,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  side: number,
  index: number,
  text: ReturnType<typeof workshop>['text'],
) {
  const { bronze, stone, stucco } = m
  const south = side > 0
  const inner = index === 0 ? -1 : 1
  const width = south ? (index === 1 ? 4.15 : 3.46) : index === 1 ? 4.3 : 3.91
  const offset = pairOffset(side, index)
  // Behind the white grid is an empty room, see emptyShop.ts.
  const bare = !south && index === 0
  const dark = 0x2a2422,
    trim = 0x817361,
    pale = 0xeae4d7
  function bar(
    mat: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(cube, mat, c, x + offset, y, z, w, h, d, 0, 0, angle)
  }
  const metal = (x: number, y: number, z: number, w: number, h: number, d: number, c = dark) =>
    bar(bronze, c, x, y, z, w, h, d)
  for (const sign of [-1, 1]) {
    const edge = (sign * width) / 2
    const span = 2.875 - Math.abs(edge + offset)
    const x = edge + (sign * span) / 2
    bar(stucco, 0xf1e7d3, x, 1.864, -0.38, span, 3.758, 0.762)
    bar(stucco, 0xd6ccb9, x, 0.237, -0.367, span, 0.222, 0.833)
    bar(stucco, 0xd5cab8, edge + sign * 0.066, 1.98, -0.117, 0.132, 3.5, 0.263)
    // The right jamb of Becker is as pale as its frame.
    metal(edge, 1.95, -0.01, 0.039, 3.448, 0.114, south && !index && sign > 0 ? pale : dark)
    metal(edge - sign * 0.026, 1.95, 0.022, 0.012, 3.445, 0.015, trim)
    if (!bare && !(south && !index))
      bar(stone, 0x52483f, edge + sign * 0.037, 1.928, -0.858, 0.064, 3.46, 1.647)
  }
  if (south) bar(stucco, 0xf1e7d3, inner * 2.4775 - offset, 3.763, -0.24, 0.795, 0.12, 0.462)
  bar(stone, 0xbdb2a1, 0, 0.186, -0.058, width + 0.195, 0.089, 0.595)
  if (south && index === 1) {
    // René Herbst, plate 32. The public edge is open to a short
    // recess. The display pane sits between the two splayed cheeks.
    bar(stone, 0xd8c7ae, 0, 0.255, -0.768, width, 0.056, 1.578)
    bar(stone, 0xb7a694, 0, 3.777, -1.197, width, 0.078, 2.29)
    bar(stone, 0x131018, 0, 1.97, -2.264, 2.18, 3.39, 0.051)
    bar(stone, 0xe9decd, 0, 0.391, -1.855, 2.135, 0.25, 0.86)
    put(plane, m.glass.siegel.material, 0xffffff, offset - 0.031, 2.08, -1.45, 2.089, 3.108, 1)
    metal(-0.031, 0.52, -1.451, 2.095, 0.019, 0.034)
    metal(0, 3.74, -0.205, 2.22, 0.052, 0.066)
    put(siegel, m.ceramic, 0xe9e3d5, offset - 0.054, 3.531, -0.178, 1.923, 0.421, 0.023)
    put(rearDisplay(), cloth, 0xffffff, offset, 0, -1.84, 1, 1, 1)
    put(chain, bronze, 0xe9debc, offset, 0, 0, 1, 1, 1)

    // Width and slope are controlled jointly by the frontal recess
    // and the sequence of light breaks along the left side in A47154.
    const folds = [
      [2.07, 0.025],
      [1.93, 0.113],
      [1.941, 0.26],
      [1.793, 0.306],
      [1.796, 0.47],
      [1.512, 0.752],
      [1.564, 0.888],
      [1.311, 0.982],
      [1.335, 1.097],
      [1.164, 1.189],
      [1.19, 1.39],
      [0.996, 1.46],
    ]
    for (const sign of [-1, 1]) {
      bar(stone, 0x443934, sign * 1.039 - 0.025, 1.97, -1.854, 0.063, 3.389, 0.85)
      for (let j = 1; j < folds.length; j++) {
        const [x0, d0] = folds[j - 1],
          [x1, d1] = folds[j]
        const dx = x0 - x1,
          dz = d1 - d0
        bar(
          j % 2 ? stone : stucco,
          j % 2 ? 0xe8e3d7 : 0xc8bba5,
          (sign * (x0 + x1)) / 2,
          2.007,
          -(d0 + d1) / 2,
          Math.hypot(dx, dz) + 0.012,
          3.477,
          0.027,
          -sign * Math.atan2(dz, dx),
        )
      }

      // Shallow glazed case with two shelves. The contents are unresolved.
      const angle = -sign * 0.978
      const { sin, cos } = Math
      function shelf(
        geo: T.BufferGeometry,
        mat: T.Material,
        c: number,
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
      ) {
        put(
          geo,
          mat,
          c,
          offset + 1.391 * sign + cos(angle) * u + sin(angle) * v,
          y,
          -0.629 - sin(angle) * u + cos(angle) * v,
          w,
          h,
          d,
          0,
          0,
          angle,
        )
      }
      for (const i of [-1, 1]) {
        shelf(cube, bronze, 0x413531, i * 0.223, 1.885, -0.081, 0.024, 0.925, 0.19)
        shelf(cube, bronze, dark, 0, 1.885 + i * 0.45, -0.081, 0.467, 0.025, 0.19)
        shelf(cube, bronze, trim, 0, 1.885 + i * 0.148, -0.037, 0.429, 0.011, 0.091)
      }
      shelf(cube, stone, 0x9b8d79, 0, 1.885, -0.091, 0.439, 0.902, 0.02)
      shelf(cube, m.ceramic, 0xd2c6ae, -sign * 0.11, 1.483, -0.032, 0.119, 0.072, 0.009)
      shelf(cube, stone, 0x4c3f31, sign * 0.125, 1.809, -0.046, 0.115, 0.135, 0.054)
      shelf(plane, m.secondaryGlass, 0xffffff, 0, 1.885, 0.008, 0.43, 0.892, 1)
    }
    return
  }
  if (!bare && !south) {
    bar(stone, 0x403a36, 0, 1.86, -1.58, width + 0.097, 3.72, 0.04)
    bar(stone, 0x635949, 0, 3.665, -0.754, width, 0.065, 1.628)
    bar(stone, 0x514840, 0, 0.255, -0.768, width, 0.056, 1.578)
  }
  if (south) return beckerFils(put, m, plane)
  put(plane, glass, 0xffffff, offset, 1.939, 0.01, width, 3.322, 1)
  metal(0, 0.272, -0.005, width, 0.085, 0.11)
  metal(0, 3.625, -0.009, width, 0.07, 0.12)
  metal(0, 0.312, 0.051, width, 0.012, 0.017, trim)
  if (index === 1) {
    // A45530 x222–397. Right-hand panel, inset sill, narrow trim
    // and upper recess in the dark storefront across the street.
    metal(0, 3.257, -0.04, width, 0.69, 0.12, 0x503f30)
    put(gimel, m.opal, 0xf3e9cc, offset, 3.287, 0.04, 3.03, 0.523, 0.04)
    for (const i of [-1, 1]) {
      metal(i * 1.84, 3.279, 0.036, 0.074, 0.145, 0.053, 0xe6d5a7)
      metal(i * 1.84, 3.279, 0.041, 0.122, 0.068, 0.057, 0xe6d5a7)
    }
    const x = 0.919
    for (const u of [x - 0.585, x + 0.585]) metal(u, 1.603, 0.005, 0.087, 2.616, 0.093)
    for (const y of [0.958, 2.422]) metal(x, y, 0.012, 1.186, 0.09, 0.098)
    metal(x, 0.623, -0.006, 1.147, 0.642, 0.063, 0x423328)
    for (const i of [-1, 1]) metal(x + i * 0.511, 1.694, 0.047, 0.019, 1.396, 0.018, trim)
    metal(x, 0.752, 0.049, 0.19, 0.105, 0.038, trim)
    metal(-0.944, 0.413, -0.161, 2.512, 0.204, 0.32, 0x5a4939)
    bar(stone, 0x887659, -0.944, 0.533, -0.52, 2.512, 0.04, 1.017)
    bar(stone, 0x887659, x, 2.532, -0.202, 1.081, 0.043, 0.416)
    // Paired hanging folds behind the door. Preserve the opening.
    const drape = new T.PlaneGeometry(0.96, 1.394, 32, 2)
    const points = drape.attributes.position
    for (let j = 0; j < points.count; j++) {
      const u = points.getX(j) / 0.96 + 0.5,
        v = 0.5 - points.getY(j) / 1.394
      points.setY(j, -v * (0.014 + 1.362 * u))
      points.setZ(j, 0.031 * Math.cos(38 * u + v * 0.75) - 0.07 * v)
    }
    drape.computeVertexNormals()
    put(drape, m.valance, 0xad9a83, x + offset, 2.431, -0.168, 1, 1, 1)
  } else {
    // Pale glazed return at x90–195. Match only the visible grid.
    // The two stiles that close it, at the middle and at the frame, are inferred.
    for (const x of [-0.002, 1.761]) bar(stone, pale, x, 1.947, -0.034, 0.062, 3.354, 0.092)
    for (let i = 0; i < 6; i++) bar(stone, pale, 0.06 + i * 0.303, 1.947, -0.041, 0.048, 3.354, 0.069)
    for (let i = 0; i < 5; i++) bar(stone, pale, 0.868, 3.453 - i * 0.353, -0.032, 1.736, 0.043, 0.07)
    for (const y of [0.597, 1.026, 2.043]) bar(stone, pale, 0.868, y, -0.022, 1.736, 0.071, 0.078)
  }
}

// Plate 32. Follow the squat S and G and the short central arm on both Es.
// No backing board is visible through the spaces between the six capitals.
function siegelLetters() {
  const s = new T.Shape()
  s.moveTo(46, 46)
  s.bezierCurveTo(46, 68, 7, 68, 7, 48)
  s.bezierCurveTo(7, 31, 37, 30, 37, 18)
  s.bezierCurveTo(37, 6, 10, 4, 10, 22)
  s.lineTo(0, 22)
  s.bezierCurveTo(0, -8, 47, -6, 47, 19)
  s.bezierCurveTo(47, 39, 17, 38, 17, 49)
  s.bezierCurveTo(17, 57, 36, 58, 36, 46)
  s.closePath()
  const g = new T.Shape()
  g.moveTo(174, 42)
  g.bezierCurveTo(170, 73, 125, 71, 125, 31)
  g.bezierCurveTo(125, -9, 175, -12, 175, 28)
  g.lineTo(175, 35)
  g.lineTo(147, 35)
  g.lineTo(147, 26)
  g.lineTo(165, 26)
  g.bezierCurveTo(165, 3, 135, 1, 135, 31)
  g.bezierCurveTo(135, 59, 163, 59, 164, 42)
  g.closePath()
  function block(x: number, right: number[]) {
    const t = new T.Shape()
    t.moveTo(x, 0)
    t.lineTo(x, 62)
    for (let i = 0; i < right.length; i += 2) t.lineTo(x + right[i], right[i + 1])
    t.closePath()
    return t
  }
  const e = [44, 62, 44, 53, 10, 53, 10, 37, 26, 37, 26, 28, 10, 28, 10, 9, 44, 9, 44, 0]
  const geometry = new T.ExtrudeGeometry(
    [
      s,
      block(58, [10, 62, 10, 0]),
      block(79, e),
      g,
      block(180, e),
      block(229, [10, 62, 10, 9, 45, 9, 45, 0]),
    ],
    { depth: 4, bevelEnabled: false, curveSegments: 10 },
  )
  geometry.center()
  geometry.computeBoundingBox()
  const d = geometry.boundingBox!.getSize(new T.Vector3())
  geometry.name = 'SIEGEL'
  return geometry.scale(1 / d.x, 1 / d.y, 1 / d.z)
}
const siegel = siegelLetters()
// Only a pale sagging line survives in A47154. Link type is unknown.
const chain = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    Array.from({ length: 9 }, (_, j) => {
      const t = j / 4 - 1
      return new T.Vector3(2.068 * t, 0.924 + 0.231 * t * t, 0.024)
    }),
  ),
  22,
  0.006,
  5,
  false,
)
chain.name = 'SIEGEL rail'

// Squared G, separate point above the short I and stepped middle of M.
function gimelLetters() {
  const outlines: T.Shape[] = []
  function cut(points: number[]) {
    const start = new T.Shape()
    for (let i = 0; i < points.length; i += 2) {
      if (i) start.lineTo(points[i], points[i + 1])
      else start.moveTo(points[i], points[i + 1])
    }
    start.closePath()
    outlines.push(start)
  }
  cut([
    0, 0, 0, 27, 22, 27, 22, 18, 15, 18, 15, 21, 7, 21, 7, 6, 15, 6, 15, 10, 11, 10, 11, 15, 22, 15, 22,
    0,
  ])
  cut([29, 0, 29, 26, 36, 26, 36, 0])
  const dot = new T.Shape()
  dot.absarc(32.5, 31, 3.4, 0, 2 * Math.PI, false)
  outlines.push(dot)
  cut([43, 0, 43, 27, 48, 27, 58, 18, 68, 27, 73, 27, 73, 0, 66, 0, 66, 17, 58, 10, 50, 17, 50, 0])
  cut([80, 0, 80, 27, 101, 27, 101, 21, 87, 21, 87, 17, 97, 17, 97, 11, 87, 11, 87, 6, 101, 6, 101, 0])
  cut([108, 0, 108, 27, 115, 27, 115, 6, 129, 6, 129, 0])
  const g = new T.ExtrudeGeometry(outlines, {
    depth: 2,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSegments: 1,
    bevelSize: 0.22,
    curveSegments: 6,
  })
  g.center()
  g.computeBoundingBox()
  const v = g.boundingBox!.getSize(new T.Vector3())
  g.name = 'GIMEL'
  return g.scale(1 / v.x, 1 / v.y, 1 / v.z)
}
const gimel = gimelLetters()
const cloth = new T.MeshStandardMaterial({ roughness: 0.76, vertexColors: true, side: T.DoubleSide })
function dressmaking(name: string) {
  const pos: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  // Each horizontal section gives the centre, two radii and diffuse colour.
  function loft(n: number, rows: number[][], tweak?: (a: number, p: T.Vector3, t: number) => void) {
    const first = pos.length / 3
    for (const [j, [x, y, z, rx, rz, col]] of rows.entries()) {
      const c = new T.Color(col)
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n,
          p = new T.Vector3(x + rx * Math.sin(a), y, z + rz * Math.cos(a))
        tweak?.(a, p, j / (rows.length - 1))
        pos.push(p.x, p.y, p.z)
        rgb.push(c.r, c.g, c.b)
        if (j) {
          const b = first + (j - 1) * n + i,
            d = first + (j - 1) * n + ((i + 1) % n)
          idx.push(b, b + n, d, b + n, d + n, d)
        }
      }
    }
    const end = first + n * (rows.length - 1)
    for (const ix of [first, end]) {
      const center = new T.Vector3(),
        v = pos.length / 3
      for (let k = 0; k < n; k++) center.add(new T.Vector3().fromArray(pos, (ix + k) * 3))
      center.divideScalar(n)
      // Keep the cap within the last turn even on the smallest fur marks.
      center.y +=
        ix === first ? -0.005 : Math.min(0.019, Math.abs(rows.at(-2)![1] - rows.at(-1)![1]) * 0.45)
      pos.push(center.x, center.y, center.z)
      rgb.push(...rgb.slice(ix * 3, ix * 3 + 3))
      for (let k = 0; k < n; k++)
        if (ix === first) idx.push(v, ix + k, ix + ((k + 1) % n))
        else idx.push(v, ix + ((k + 1) % n), ix + k)
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute(
      'color',
      new T.Uint8BufferAttribute(
        rgb.map((x) => Math.round(x * 255)),
        3,
        true,
      ),
    )
    g.setIndex(idx)
    g.computeVertexNormals()
    g.name = name
    return g
  }
  // A cut length of cloth. The seams between adjacent quarter cells
  // carry the sharp diagonals on the two fabrics without a texture.
  function fabric(
    cols: number,
    rows: number,
    at: (u: number, v: number) => T.Vector3,
    dye: (i: number, j: number, k: number) => number,
  ) {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const corners = [
          at(i / cols, j / rows),
          at(i / cols, (j + 1) / rows),
          at((i + 1) / cols, (j + 1) / rows),
          at((i + 1) / cols, j / rows),
        ]
        // The striped panels have one colour per cell. Share both
        // diagonal vertices and avoid undersampling the folds.
        if (dye(i, j, 0) === dye(i, j, 1)) {
          const tint = new T.Color(dye(i, j, 0)),
            start = pos.length / 3
          for (const p of corners) {
            pos.push(p.x, p.y, p.z)
            rgb.push(tint.r, tint.g, tint.b)
          }
          idx.push(start, start + 1, start + 2, start, start + 2, start + 3)
          continue
        }
        const mid = at((i + 0.5) / cols, (j + 0.5) / rows)
        for (let k = 0; k < 4; k++) {
          const tint = new T.Color(dye(i, j, k)),
            start = pos.length / 3
          for (const p of [corners[k], corners[(k + 1) % 4], mid]) {
            pos.push(p.x, p.y, p.z)
            rgb.push(tint.r, tint.g, tint.b)
          }
          idx.push(start, start + 1, start + 2)
        }
      }
  }
  return { loft, fabric, finish }
}

// The photograph places three garments behind the case. Keep the
// exposed supports plain, without faces, figures or lettering.
function rearDisplay() {
  const { loft, fabric, finish } = dressmaking('Herbst 32')
  const post = 0xeddcc1
  for (const [x, w, c, hem] of [
    [-0.588, 0.213, 0xfffbed, 0.77],
    [0.17, 0.247, 0x25252a, 0.66],
    [0.716, 0.188, 0x302e30, 1.298],
  ]) {
    loft(
      10,
      [
        [x, 2.138, 0, 0.04, 0.033, post],
        [x, 2.122, 0, 0.046, 0.039, post],
        [x, 2.042, 0, 0.047, 0.04, post],
        [x, 2.025, 0, 0.08, 0.069, c],
        [x, 1.988, 0, w * 0.85, 0.123, c],
        [x, 1.917, 0, w, 0.129, c],
        [x, 1.79, 0.015, w * 0.97, 0.148, c],
        [x, 1.605, 0.009, w * 0.83, 0.118, c],
        [x, 1.443, 0, w * 0.81, 0.118, c],
        [x, 1.352, 0, w, 0.142, c],
        [x, hem + 0.013, 0, w * 1.09, 0.159, c],
        [x, hem, 0, w * 1.07, 0.157, c],
        [x, hem - 0.003, 0, 0.023, 0.023, post],
        [x, 0.541, 0, 0.023, 0.023, post],
        [x, 0.528, 0, 0.139, 0.132, post],
        [x, 0.515, 0, 0.14, 0.136, post],
      ],
      (a, p, t) => {
        p.y += Math.max(0, (p.y - 0.77) / 1.368) * (x > 0.5 ? 0.11 : 0.2)
        if (t < 0.21 || t > 0.74) return
        const crease = Math.sin(5 * a + 2 * t) * 0.022
        p.z += crease * Math.cos(a)
        p.x += crease * Math.sin(a)
        if (t > 0.64 && x < 0) p.y += 0.047 * Math.sin(3 * a + 0.3)
      },
    )
  }
  // Light shirt against the dark middle garment. Layered, longer
  // wrap on the left stand. Value and cut under glass are estimates.
  loft(10, [
    [0.17, 2.218, 0.048, 0.053, 0.041, 0xe6e2d8],
    [0.17, 2.158, 0.103, 0.072, 0.039, 0xfff9ed],
    [0.17, 2.052, 0.129, 0.064, 0.042, 0xfff9ed],
    [0.17, 1.936, 0.151, 0.048, 0.043, 0xe9e4da],
    [0.17, 1.737, 0.125, 0.029, 0.024, 0xe9e4da],
    [0.17, 1.662, 0.131, 0.033, 0.023, 0xe8e0c4],
  ])
  // Plate 32. The left striped wrap sweeps over the shoulder, with
  // broad diagonal ends. Keep that rhythm distinct from the dark
  // checked skirt on the right. Their back surfaces are inferred.
  fabric(
    6,
    26,
    (u, v) => {
      const band = 13 * v
      const f = band % 1
      const t = (Math.floor(band) + (f < 0.5 ? 0.35 * f : 0.175 + 1.65 * (f - 0.5))) / 13
      const a = 2.07 * (u - 0.52)
      const r = 0.236 + 0.019 * Math.sin(11 * u + 4 * t)
      return new T.Vector3(
        -0.68 + r * Math.sin(a) + 0.083 * (1 - t) ** 4,
        2.189 - 1.438 * t + 0.195 * (u - 0.55) - 0.05 * Math.abs(Math.sin(a)),
        0.064 + r * Math.cos(a) - 0.28 * (1 - t) ** 12,
      )
    },
    (i, j) => (j % 2 || (j > 14 && i > 1) ? 0xeae0ce : 0x514b4a),
  )
  fabric(
    10,
    4,
    (u, v) => {
      const a = 2 * Math.PI * (u - 0.5)
      return new T.Vector3(
        0.716 + (0.108 + 0.091 * Math.min(1, 3.2 * v)) * Math.sin(a),
        1.412 - 0.449 * v + 0.017 * Math.sin(3 * a),
        (0.075 + 0.103 * Math.min(1, 3.4 * v)) * Math.cos(a),
      )
    },
    (i, j, k) => (k % 2 ? ((i + j + (k === 3 ? 1 : 0)) % 2 ? 0x746a5f : 0xd0bfa2) : 0x4c4845),
  )
  return finish()
}
