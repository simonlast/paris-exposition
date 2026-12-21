import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import type { workshop } from './boutiques'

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
    metal(edge, 1.95, -0.01, 0.039, 3.448, 0.114)
    metal(edge - sign * 0.026, 1.95, 0.022, 0.012, 3.445, 0.015, trim)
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
  bar(stone, south && !index ? 0x1a1416 : 0x403a36, 0, 1.86, -1.58, width + 0.097, 3.72, 0.04)
  bar(stone, 0x635949, 0, 3.665, -0.754, width, 0.065, 1.628)
  bar(stone, 0x514840, 0, 0.255, -0.768, width, 0.056, 1.578)
  if (south) {
    // A47154. The outer head follows the street. The recessed glazing
    // falls away at the lettered end. Keep the case inside the opening.
    const turn = Math.atan2(0.36, 2.38)
    const c = Math.cos(turn),
      s = Math.sin(turn)
    const span = Math.hypot(2.38, 0.36)
    function face(
      geo: T.BufferGeometry,
      mat: T.Material,
      tint: number,
      along: number,
      y: number,
      d: number,
      w: number,
      h: number,
      depth: number,
    ) {
      put(
        geo,
        mat,
        tint,
        offset - 1.68 + c * along + s * d,
        y,
        -0.17 - s * along + c * d,
        w,
        h,
        depth,
        0,
        0,
        turn,
      )
    }
    const top = 3.46,
      bottom = 0.273
    face(
      plane,
      m.glass.becker.material,
      0xffffff,
      span / 2,
      (top + bottom) / 2,
      0,
      span,
      top - bottom,
      1,
    )
    for (const t of [0, span]) face(cube, stone, pale, t, 1.93, -0.013, 0.058, 3.412, 0.066)
    face(cube, stone, 0xe6dfd0, span / 2, 3.548, 0, span, 0.18, 0.07)

    face(cube, bronze, trim, span / 2, 3.541, 0.037, span, 0.012, 0.009)
    face(cube, bronze, dark, span / 2, 0.261, 0, span, 0.046, 0.061)
    // Collas separates the bright R FILS from the reflected roof. The
    // letter backs meet the actual pane with no opaque panel in between.
    face(ecker, m.opal, 0xdbd4c7, span - 0.212, 2.578, 0.012, 0.307, 1.644, 0.024)
    // Pale left reveal and the return to the right jamb.
    bar(stone, pale, -1.699, 1.93, -0.792, 0.077, 3.41, 1.565)
    // Collas shows the dark neighbouring display raised above the main
    // floor. No second inscription or unlocated figure is added here.
    const ret = -Math.atan2(0.52, 1.02)
    put(
      plane,
      m.glass.becker.material,
      0xffffff,
      offset + 1.21,
      2.005,
      -0.27,
      Math.hypot(0.52, 1.02),
      2.91,
      1,
      0,
      0,
      ret,
    )
    bar(stone, pale, 1.21, 3.547, -0.27, 1.14, 0.175, 0.045, ret)
    const corner = new T.Shape([
      new T.Vector2(0.715, 0.54),
      new T.Vector2(1.73, 0.016),
      new T.Vector2(1.73, 1.56),
      new T.Vector2(0.715, 1.56),
    ])
    const riser = new T.ExtrudeGeometry(corner, { depth: 0.271, bevelEnabled: false }).rotateX(
      -Math.PI / 2,
    )
    put(riser, stone, 0x493833, offset, 0.28, 0, 1, 1, 1)
    bar(stone, 0x30292a, 0.72, 1.933, -1.053, 0.064, 3.4, 1.055)
    face(cube, stone, 0xb8af9a, span / 2 + 0.07, 0.301, -0.54, span - 0.19, 0.085, 1.045)
    const cx = -0.767
    put(mantle(), cloth, 0xffffff, offset + cx, 0, -0.682, 1, 1, 1, 0, 0, 0.817)
    metal(cx + 0.064, 0.351, -0.59, 0.295, 0.016, 0.296, trim)
    return
  }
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
    // A45530. Low tiers and a few glints in the dark display.
    // Keep the passage behind the right-hand curtain unobstructed.
    for (const [i, u] of [-1.781, -1.144, -0.507].entries()) {
      const h = [0.414, 0.753, 0.546][i]
      bar(stone, 0x73594a, u, 0.553 + h / 2, -0.645, 0.496, h, 0.523)
      bar(stone, 0xb99a70, u, 0.574 + h, -0.645, 0.512, 0.042, 0.536)
      // Jeweller's mounts. A pendant and two short lengths of chain
      // indicate scale. The plate does not resolve individual designs.
      bar(stone, i === 1 ? 0x724e42 : 0x373c40, u, 0.777 + h, -0.645, 0.362, 0.364, 0.206)
      for (const s of [-1, 1])
        put(
          cube,
          bronze,
          0xf5d390,
          offset + u + 0.068 * s,
          0.835 + h,
          -0.536,
          0.019,
          0.241,
          0.015,
          0,
          -s * 0.501,
        )
      put(
        cube,
        m.ceramic,
        i === 1 ? 0xd8d9c9 : 0xe7b060,
        offset + u,
        0.708 + h,
        -0.531,
        0.063,
        0.063,
        0.024,
        0,
        Math.PI * 0.25,
      )
    }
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
    // N3. A pale rectangle and dark recess are discernible through
    // the grid beside GIMEL. Display height and finishes are estimates.
    bar(stone, 0xb89c7a, 0.864, 0.673, -0.568, 1.575, 0.78, 0.803)
    for (const x of [0.536, 1.205]) {
      const h = x < 1 ? 0.418 : 0.568
      metal(x, 1.083, -0.534, 0.392, 0.04, 0.374, 0xb2976a)
      metal(x, 1.103 + h / 2, -0.534, 0.138, h, 0.138, 0x71503c)
      bar(stone, 0xefe3d0, x, 1.103 + h + 0.169, -0.534, 0.472, 0.338, 0.362)
    }
    bar(stone, 0x80614c, -0.887, 0.462, -0.553, 1.294, 0.358, 0.79)
    for (const x of [-1.207, -0.561]) {
      const h = x < -1 ? 0.931 : 0.733
      bar(stone, 0xd7c6b3, x, 0.641 + h / 2, -0.562, 0.521, h, 0.283)
      bar(stone, x < -1 ? 0x6c3938 : 0x456063, x, 0.641 + h / 2, -0.404, 0.427, h - 0.109, 0.035)
      metal(x, 0.641 + h * 0.67, -0.381, 0.382, 0.042, 0.013, 0xe8c683)
    }
    // Pale glazed return at x90–195. Match only the visible grid.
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
// A47154, x1390–1419. The five tall capitals and the much smaller
// second line occupy one vertical strip. Keep the visible fragment.
function eckerLetters() {
  const pieces: T.Shape[] = []
  function part(y: number, points: number[]) {
    const p = new T.Shape()
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) p.moveTo(points[i], -y - points[i + 1])
      else p.lineTo(points[i], -y - points[i + 1])
    }
    p.closePath()
    pieces.push(p)
  }
  for (const y of [0, 98])
    part(
      y,
      [
        0, 0, 24, 0, 24, 8, 22, 8, 20, 2, 11, 2, 11, 12, 17, 12, 18, 9, 19, 9, 19, 17, 18, 17, 17, 14,
        11, 14, 11, 25, 20, 25, 23, 19, 25, 19, 25, 27, 0, 27, 0, 25, 2, 25, 2, 2, 0, 2,
      ],
    )
  const c = new T.Shape()
  c.moveTo(23, -54)
  c.bezierCurveTo(18, -65, 0, -62, 0, -46)
  c.bezierCurveTo(0, -30, 24, -28, 24, -40)
  c.bezierCurveTo(24, -47, 14, -45, 16, -39)
  c.bezierCurveTo(18, -32, 10, -32, 10, -42)
  c.lineTo(10, -50)
  c.bezierCurveTo(10, -58, 16, -61, 22, -52)
  c.closePath()
  pieces.push(c)
  part(
    65,
    [
      0, 0, 13, 0, 13, 2, 11, 2, 11, 13, 21, 2, 19, 2, 19, 0, 26, 0, 26, 2, 24, 2, 17, 10, 25, 25, 27,
      25, 27, 27, 13, 27, 13, 25, 15, 25, 11, 16, 11, 25, 12, 25, 12, 27, 0, 27, 0, 25, 2, 25, 2, 2, 0,
      2,
    ],
  )
  const r = new T.Shape()
  r.moveTo(0, -130)
  r.lineTo(16, -130)
  r.bezierCurveTo(29, -130, 28, -144, 19, -145)
  for (const [x, y] of [
    [26, 155],
    [27, 155],
    [27, 157],
    [18, 157],
    [12, 146],
    [10, 146],
    [10, 155],
    [12, 155],
    [12, 157],
    [0, 157],
    [0, 155],
    [2, 155],
    [2, 132],
    [0, 132],
  ])
    r.lineTo(x, -y)
  r.closePath()
  const hole = new T.Path()
  hole.moveTo(10, -132)
  hole.lineTo(10, -144)
  hole.bezierCurveTo(19, -144, 19, -132, 10, -132)
  r.holes.push(hole)
  pieces.push(r)
  part(
    163,
    [
      13, 0, 25, 0, 25, 4, 24, 4, 23, 1, 19, 1, 19, 5, 22, 5, 22, 6, 19, 6, 19, 10, 20, 10, 20, 11, 13,
      11, 13, 10, 14, 10, 14, 1, 13, 1,
    ],
  )
  part(176, [15, 0, 23, 0, 23, 1, 21, 1, 21, 10, 23, 10, 23, 11, 15, 11, 15, 10, 16, 10, 16, 1, 15, 1])
  part(
    189,
    [
      13, 0, 20, 0, 20, 1, 19, 1, 19, 10, 23, 10, 24, 7, 25, 7, 25, 11, 13, 11, 13, 10, 14, 10, 14, 1,
      13, 1,
    ],
  )
  part(
    202,
    [
      24, 1, 24, 4, 21, 2, 17, 2, 17, 3, 24, 6, 25, 8, 24, 10, 21, 11, 13, 11, 13, 8, 18, 10, 21, 9, 21,
      8, 14, 5, 13, 3, 14, 1, 17, 0, 21, 0,
    ],
  )
  const g = new T.ExtrudeGeometry(pieces, { depth: 1.1, bevelEnabled: false, curveSegments: 6 })
  g.center()
  g.computeBoundingBox()
  const v = g.boundingBox!.getSize(new T.Vector3())
  g.name = 'ECKER FILS'
  return g.scale(1 / v.x, 1 / v.y, 1 / v.z)
}
const ecker = eckerLetters()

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

// A47154 x1318–1393 gives the installed silhouette. Collas's closer
// print separates the spotted outer edge, dark lining, tied waist,
// pointed sash and rigid supports. Keep the display form featureless.
function mantle() {
  const { loft, finish } = dressmaking('A47154 mantle')
  const cream = 0xeadcca,
    ivory = 0xe7d9c6,
    sand = 0xaf9981,
    trim = 0x826951,
    lining = 0x604733,
    ribbon = 0x382521

  // Turned oval with a seam at the nape. The angular ridge below is
  // the upturned collar, not a facial feature.
  loft(28, [
    [0.104, 2.064, -0.009, 0.009, 0.013, cream],
    [0.101, 2.058, -0.009, 0.038, 0.052, cream],
    [0.096, 2.033, -0.006, 0.067, 0.081, cream],
    [0.104, 1.991, 0.003, 0.084, 0.096, 0xc1ae9e],
    [0.115, 1.936, 0.011, 0.079, 0.09, 0xcabcad],
    [0.135, 1.896, 0.019, 0.054, 0.066, sand],
    [0.118, 1.862, 0.022, 0.045, 0.048, sand],
    [0.079, 1.839, -0.003, 0.042, 0.049, sand],
    [0.032, 1.748, -0.005, 0.051, 0.047, trim],
  ])
  loft(16, [
    [0.047, 1.98, -0.024, 0.011, 0.013, sand],
    [0.021, 1.96, -0.025, 0.038, 0.047, sand],
    [-0.001, 1.924, -0.026, 0.038, 0.044, sand],
    [0.032, 1.897, -0.025, 0.024, 0.032, trim],
  ])
  loft(
    36,
    [
      [0.064, 1.856, 0.003, 0.081, 0.084, trim],
      [0.07, 1.884, 0.0, 0.119, 0.123, sand],
      [0.068, 1.897, 0.0, 0.136, 0.134, ivory],
      [0.067, 1.87, 0.0, 0.146, 0.139, cream],
      [0.055, 1.811, 0.013, 0.149, 0.151, ivory],
      [0.039, 1.773, 0.02, 0.139, 0.145, sand],
      [0.034, 1.708, 0.014, 0.115, 0.095, lining],
    ],
    (a, p, t) => {
      p.y +=
        (0.029 * Math.sin(a) - 0.065 * Math.cos(a)) * (1 - 0.25 * t) +
        0.018 * Math.sin(5 * a + t) +
        0.006 * Math.sin(9 * a - t)
      p.z += 0.013 * Math.cos(7 * a + 0.4)
    },
  )

  // Pleated light dress and lower horizontal bands.
  loft(
    48,
    [
      [0.028, 1.813, 0, 0.097, 0.069, trim],
      [0.021, 1.769, 0, 0.159, 0.109, sand],
      [0.009, 1.713, 0.004, 0.192, 0.137, cream],
      [0, 1.649, 0.007, 0.175, 0.142, cream],
      [0, 1.58, 0.008, 0.164, 0.148, cream],
      [0, 1.468, 0, 0.146, 0.13, cream],
      [0, 1.29, 0.003, 0.152, 0.127, cream],
      [0, 1.147, 0.009, 0.152, 0.112, cream],
      [0, 1.097, 0.011, 0.144, 0.124, sand],
      [0, 1.023, 0.007, 0.172, 0.124, cream],
      [0, 0.946, 0.003, 0.169, 0.13, cream],
      [0, 0.921, 0.005, 0.177, 0.134, cream],
      [0, 0.911, 0.005, 0.171, 0.132, trim],
      [0, 0.896, 0.005, 0.169, 0.129, cream],
      [0, 0.835, 0.004, 0.177, 0.131, cream],
      [0, 0.827, 0.004, 0.174, 0.128, sand],
      [0, 0.771, 0.005, 0.169, 0.128, cream],
      [0, 0.76, 0.004, 0.165, 0.124, sand],
    ],
    (a, p, t) => {
      const r = (0.019 * Math.cos(9 * a + 1.4 * t) + 0.008 * Math.sin(16 * a + t)) * (1 - 0.4 * t)
      p.x += r * Math.sin(a)
      p.z += r * Math.cos(a)
      p.y += t * t * (0.014 * Math.cos(3 * a) - 0.025 * Math.cos(a) + 0.039 * Math.sin(a))
    },
  )

  // Mantle falling from the shoulders. The hanging returns spread
  // the rear surface out from the dress.
  loft(
    28,
    [
      [0.014, 1.792, -0.042, 0.154, 0.058, lining],
      [0.006, 1.716, -0.09, 0.236, 0.084, lining],
      [0.005, 1.612, -0.105, 0.273, 0.092, lining],
      [0, 1.427, -0.099, 0.258, 0.094, lining],
      [-0.01, 1.198, -0.097, 0.273, 0.101, lining],
      [0.004, 0.943, -0.105, 0.254, 0.091, lining],
      [0.01, 0.771, -0.095, 0.251, 0.089, lining],
    ],
    (a, p, t) => {
      p.y += t * t * 0.069 * Math.sin(a)
      p.z += 0.019 * Math.sin(8 * a + 2 * t)
    },
  )

  for (const s of [-1, 1]) {
    // Two pale supports and the splayed feet meet the base.
    const x = s * 0.032
    loft(
      14,
      [
        [x, 0.932, 0, 0.042, 0.041, trim],
        [x, 0.796, 0, 0.049, 0.056, sand],
        [x, 0.677, -0.016, 0.038, 0.045, sand],
        [x, 0.577, -0.017, 0.031, 0.034, cream],
        [x, 0.493, -0.014, 0.025, 0.029, sand],
        [x, 0.473, -0.012, 0.029, 0.032, cream],
        [x, 0.452, 0.011, 0.037, 0.051, cream],
        [x + 0.024 * s, 0.427, 0.032, 0.052, 0.073, cream],
        [x + 0.032 * s, 0.394, 0.057, 0.046, 0.099, cream],
        [x + 0.032 * s, 0.371, 0.068, 0.04, 0.099, sand],
        [x + 0.032 * s, 0.358, 0.086, 0.033, 0.084, trim],
      ],
      (a, p, t) => {
        p.x += s * (p.z * 0.31) * t * t - 0.023 * t
      },
    )

    // Two folded sides with a scalloped bright edge. Irregular dark
    // tapered markings follow the outer bands on the Collas print.
    loft(
      24,
      [
        [0.025 + 0.123 * s, 1.798, 0, 0.051, 0.054, trim],
        [0.018 + 0.17 * s, 1.719, 0, 0.078, 0.136, sand],
        [0.012 + 0.196 * s, 1.659, 0, 0.083, 0.174, lining],
        [0.017 + 0.212 * s, 1.589, 0.005, 0.096, 0.167, lining],
        [0.01 + 0.217 * s, 1.494, 0.013, 0.079, 0.168, lining],
        [0.005 + 0.218 * s, 1.325, 0.008, 0.062, 0.165, lining],
        [0.002 + 0.221 * s, 1.164, 0, 0.076, 0.157, lining],
        [0.003 + 0.207 * s, 0.948, -0.005, 0.079, 0.149, lining],
        [0.011 + 0.203 * s, 0.831, -0.008, 0.075, 0.139, lining],
        [0.014 + 0.211 * s, 0.774, -0.01, 0.07, 0.131, lining],
      ],
      (a, p, t) => {
        p.x += (s < 0 ? 0.047 : 0.014) * t
        p.y += 0.073 * s * t * t + 0.025 * Math.sin(3 * a)
        p.z += 0.016 * Math.sin(6 * a + 6 * t)
      },
    )
    const edge = (t: number) =>
      (s < 0 ? 0.027 * t : 0) +
      s * (0.248 + 0.012 * Math.sin(t * Math.PI) + 0.027 * t) +
      0.019 +
      (0.009 - 0.002 * s) * Math.sin(8 * t + 0.3 * s)
    loft(
      22,
      [
        [0.029 + 0.111 * s, 1.796, 0.038, 0.012, 0.039, sand],
        [0.023 + 0.155 * s, 1.741, 0.062, 0.051, 0.054, cream],
        [0.012 + 0.21 * s, 1.653, 0.076, 0.059, 0.071, ivory],
        ...Array.from({ length: 12 }, (_, i) => [
          edge(i / 11),
          1.58 - 0.732 * (i / 11),
          0.114 + 0.013 * Math.cos(i * 0.67),
          0.043,
          0.048,
          i % 3 ? ivory : cream,
        ]),
      ],
      (a, p, t) => {
        p.z += 0.007 * Math.sin(6 * a + t * 13)
        p.y += 0.024 * Math.sin(3 * a) * t + 0.025 * t * s
      },
    )
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.39 + 0.22 * Math.sin(5 * i + s)) / 14
      const y = 1.58 - 0.732 * t + 0.025 * s * (t * 0.78 + 0.22)
      const u = edge(t) + 0.015 * Math.sin(2.3 * i + s),
        v = 0.157 + 0.012 * Math.cos(t * 7.37)
      const k = 0.97 + 0.29 * Math.sin(i * 1.62 + s)
      const q = 0.022 * Math.cos(i * 1.9 + s)
      loft(6, [
        [u - q, y + 0.022 * k, v, 0.003, 0.007, lining],
        [u, y + 0.003, v - 0.007, 0.012 * k, 0.019, ribbon],
        [u + 0.008 * s, y - 0.009, v - 0.003, 0.015 * k, 0.017, ribbon],
        [u + q * 0.52, y - 0.022 * k, v, 0.002, 0.004, lining],
      ])
    }
    // Piped dark folds beneath the spotted band and the raised shoulder
    // flap. Collas fig. 5 shows a broad, brighter sloping lapel above it.
    for (let j = 0; j < 2; j++) {
      const h = 0.132 + 0.018 * j
      loft(
        8,
        [
          [0.192 * s, 1.68, 0.135, 0.011, 0.013, trim],
          [0.203 * s, 1.593, h, 0.024, 0.029, lining],
          [0.191 * s, 1.393, h + 0.002, 0.015, 0.028, trim],
          [0.186 * s, 1.121, h, 0.016, 0.023, lining],
          [0.193 * s, 0.958, h - 0.007, 0.014, 0.026, lining],
          [0.188 * s, 0.836 + 0.039 * s, 0.101, 0.01, 0.014, ribbon],
        ],
        (a, p, t) => {
          p.x += 0.024 * s * j + 0.015 * s * Math.sin(4 * t + j)
          p.z += 0.019 * Math.sin(5 * t)
        },
      )
    }
    loft(
      16,
      [
        [0.038 + 0.051 * s, 1.799, 0.039, 0.037, 0.049, trim],
        [0.055 + 0.072 * s, 1.738, 0.091, 0.053, 0.059, sand],
        [0.045 + 0.113 * s, 1.71, 0.101, 0.075, 0.062, ivory],
        [0.038 + 0.165 * s, 1.673, 0.103, 0.087, 0.069, sand],
        [0.032 + 0.195 * s, 1.628, 0.122, 0.082, 0.057, trim],
        [0.025 + 0.199 * s, 1.588, 0.132, 0.062, 0.042, lining],
        [0.024 + 0.21 * s, 1.57, 0.133, 0.034, 0.028, lining],
      ],
      (a, p, t) => {
        p.y += s * 0.036 * t - 0.045 * t * s * Math.sin(a)
        p.z += 0.014 * Math.sin(5 * a + 7 * t)
      },
    )
    for (let j = 0; j < 3; j++) {
      const u = 0.038 + s * (0.115 + 0.039 * j),
        y = 1.709 - 0.034 * j
      loft(7, [
        [u, y + 0.033, 0.133, 0.009, 0.014, lining],
        [u + 0.016 * s, y - 0.009, 0.164, 0.022, 0.024, cream],
        [u + 0.024 * s, y - 0.045, 0.178, 0.016, 0.017, sand],
        [u + 0.034 * s, y - 0.064, 0.171, 0.003, 0.009, ribbon],
      ])
    }
    // Two bands converge on a low knot.
    loft(
      10,
      [
        [0.149 * s, 1.274, 0.077, 0.016, 0.022, ribbon],
        [0.123 * s, 1.224, 0.119, 0.058, 0.035, trim],
        [0.076 * s, 1.168, 0.144, 0.052, 0.038, lining],
        [0.032 * s, 1.132, 0.159, 0.049, 0.029, ribbon],
        [0.018 * s, 1.115, 0.155, 0.019, 0.019, trim],
      ],
      (a, p, t) => {
        p.z += 0.01 * Math.sin(4 * a + 3 * t)
      },
    )
  }
  // The clasp and the raised fold crossing the pale top are read
  // only as the draped surface. The figure itself stays a blank form.
  loft(
    16,
    [
      [0.069, 1.818, 0.106, 0.015, 0.015, lining],
      [0.069, 1.791, 0.137, 0.028, 0.035, trim],
      [0.054, 1.777, 0.157, 0.037, 0.033, lining],
      [0.041, 1.757, 0.172, 0.042, 0.039, ribbon],
      [0.051, 1.739, 0.173, 0.036, 0.034, trim],
      [0.051, 1.71, 0.142, 0.021, 0.033, lining],
    ],
    (a, p) => {
      p.z += 0.006 * Math.cos(4 * a)
      p.y += 0.015 * Math.sin(a)
    },
  )
  loft(
    20,
    [
      [-0.072, 1.68, 0.117, 0.016, 0.022, trim],
      [-0.044, 1.656, 0.144, 0.032, 0.031, sand],
      [-0.012, 1.612, 0.16, 0.047, 0.03, trim],
      [0.021, 1.587, 0.171, 0.072, 0.031, sand],
      [0.079, 1.561, 0.166, 0.088, 0.038, trim],
      [0.111, 1.527, 0.154, 0.097, 0.039, lining],
      [0.177, 1.505, 0.115, 0.058, 0.034, ribbon],
    ],
    (a, p, t) => {
      p.y += 0.015 * Math.sin(a) + 0.006 * Math.cos(4 * a + t)
      p.z += 0.011 * Math.cos(3 * a - t)
    },
  )
  loft(12, [
    [0.148, 1.707, 0.128, 0.024, 0.021, trim],
    [0.167, 1.668, 0.141, 0.038, 0.034, sand],
    [0.176, 1.59, 0.15, 0.042, 0.029, trim],
    [0.171, 1.566, 0.158, 0.046, 0.026, lining],
    [0.16, 1.523, 0.157, 0.04, 0.018, lining],
  ])
  loft(
    12,
    [
      [0, 1.137, 0.16, 0.055, 0.031, trim],
      [0, 1.099, 0.175, 0.057, 0.043, ribbon],
      [0, 1.037, 0.17, 0.031, 0.022, ribbon],
      [0.008, 0.969, 0.161, 0.038, 0.021, lining],
      [0.004, 0.75, 0.147, 0.052, 0.03, 0x553327],
      [-0.013, 0.643, 0.117, 0.047, 0.032, 0x764333],
      [-0.016, 0.573, 0.107, 0.046, 0.027, ribbon],
      [-0.016, 0.544, 0.091, 0.041, 0.026, lining],
    ],
    (a, p, t) => {
      p.y += 0.021 * Math.sin(a) * t
      p.z += 0.015 * Math.cos(4 * a + t)
    },
  )
  return finish()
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
