import * as T from 'three'

// Closed horizontal sections in millimetres. The interval between
// sections comes from readings at the narrow turns in the photograph.
type Section = [height: number, centre: number, radius: number, depth: number, forward?: number]
function loft(name: string, parts: Section[][], sides: number, folded = false) {
  const points: number[] = [],
    indices: number[] = []
  for (const sections of parts) {
    const start = points.length / 3
    for (const [j, [y, x, r, depth, z = 0]] of sections.entries()) {
      for (let i = 0; i < sides; i++) {
        const a = (2 * Math.PI * i) / sides,
          s = Math.sin(a),
          c = Math.cos(a)
        // The right outer piece shows a broad receding diagonal.
        // Depth is estimated. No linework is resolved within it.
        const u = (s + 0.61 - 0.0057 * y) / 0.24
        const turn = folded ? 0.27 * Math.exp(-u * u) * Math.max(c, 0) : 0
        points.push((x + r * s) / 1000, y / 1000, (z + depth * (c - turn)) / 1000)
        const p = start + j * sides + i,
          q = start + j * sides + ((i + 1) % sides)
        if (j) indices.push(p - sides, q - sides, p, q - sides, q, p)
      }
    }
    const top = points.length / 3 - sides
    for (let i = 1; i < sides - 1; i++)
      indices.push(start, start + i + 1, start + i, top, top + i, top + i + 1)
  }
  const g = new T.BufferGeometry()
  g.name = 'Acropole ' + name
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Height, left and right contours measured from the object's datum,
// estimated half-depth and forward offset. A47195, rows 1182–1249.
function silhouette(rows: number[][], folded: boolean) {
  const sections = rows.map(([y, l, r, d, z]): Section => [y, (l + r) / 2, (r - l) / 2, d, z])
  return loft('upper shelf', [sections], 32, folded)
}

// Local centres −1.627 and +1.684. Keep the right return ahead of the
// suspended shelf rod and narrow its bearing to fit the projecting lip.
export const leftEnvelope = silhouette(
  [
    [0, -56, 41, 39, 0],
    [4, -61, 45, 43, 0],
    [8, -62, 46, 43, 0],
    [11, -61, 46, 43, 0],
    [15, -69, 54, 50, 2],
    [29, -73, 59, 52, 3],
    [47, -72, 62, 53, 4],
    [61, -69, 57, 52, 5],
    [73, -68, 46, 48, 5],
    [92, -62, 37, 43, 6],
    [112, -55, 32, 39, 7],
    [129, -45, 31, 36, 7],
    [149, -34, 35, 34, 8],
    [165, -25, 36, 32, 10],
    [174, -18, 41, 30, 13],
    [181, -6, 54, 27, 15],
    [189, 1, 62, 26, 13],
    [197, 4, 66, 23, 9],
    [203, 6, 62, 22, 6],
    [208, 7, 46, 20, 4],
    [213, 3, 26, 15, 0],
    [222, 4, 25, 14, -3],
    [229, 7, 22, 10, -5],
    [232, 12, 18, 5, -5],
  ],
  false,
)
export const rightEnvelope = silhouette(
  [
    [0, -89, 81, 32, 0],
    [4, -95, 86, 37, 0],
    [7, -96, 86, 37, 0],
    [10, -96, 94, 39, 1],
    [13, -101, 105, 41, 2],
    [23, -103, 110, 43, 4],
    [40, -100, 112, 43, 6],
    [66, -95, 115, 44, 9],
    [88, -90, 116, 44, 9],
    [106, -85, 114, 45, 8],
    [125, -80, 107, 44, 6],
    [142, -73, 98, 42, 4],
    [155, -61, 90, 41, 2],
    [164, -47, 75, 39, 0],
    [173, -31, 54, 33, -3],
    [179, -20, 41, 30, -4],
    [188, -15, 38, 27, -5],
    [199, -13, 44, 27, -5],
    [209, -11, 46, 26, -6],
    [218, -9, 40, 24, -8],
    [228, -13, 26, 21, -11],
    [236, -18, 19, 18, -13],
    [243, -14, 12, 13, -14],
    [247, -9, 4, 7, -14],
  ],
  true,
)

// The tilted oval on the right has a light outer edge and a returning
// inner edge. The adjoining small pale rectangles are left blank.
export const oval = new T.LatheGeometry(
  [
    [0, -0.012],
    [0.03, -0.012],
    [0.046, -0.01],
    [0.056, -0.006],
    [0.061, -0.001],
    [0.062, 0.004],
    [0.061, 0.006],
    [0.058, 0.007],
    [0.056, 0.006],
    [0.055, 0.004],
    [0.047, 0.001],
    [0.04, -0.002],
    [0.035, -0.003],
    [0.033, -0.002],
    [0, -0.002],
  ].map(([r, h]) => new T.Vector2(r, h)),
  32,
)
oval.name = 'Acropole inclined oval'

// The inner edge turns up to the right in the photograph. A low dark
// support behind it is an estimate. Seat the bottom of the actual rim.
oval.scale(1.21, 1, 0.86)
oval.rotateX(1.04).rotateZ(0.62).rotateY(0.13)
oval.computeBoundingBox()
oval.translate(0, -oval.boundingBox!.min.y, 0)

// Lower right, x1220–1235. The little horizontal lip is wider than
// the neck. Surface, bore and the part below the glare are uncertain.
export const lowerLip = new T.LatheGeometry(
  [
    [0, 0],
    [0.039, 0],
    [0.04, 0.004],
    [0.04, 0.012],
    [0.036, 0.015],
    [0.037, 0.021],
    [0.047, 0.037],
    [0.054, 0.062],
    [0.057, 0.092],
    [0.056, 0.124],
    [0.05, 0.149],
    [0.035, 0.169],
    [0.019, 0.188],
    [0.016, 0.207],
    [0.017, 0.228],
    [0.026, 0.235],
    [0.03, 0.239],
    [0.03, 0.244],
    [0.028, 0.246],
    [0.024, 0.246],
    [0.022, 0.241],
    [0.012, 0.23],
    [0.011, 0.199],
    [0.015, 0.184],
    [0, 0.18],
  ].map(([r, h]) => new T.Vector2(r, h)),
  24,
)
lowerLip.name = 'Acropole lower lip'

// The two leaning rectangular marks sit on the left shelf in A47195.
// They taper to a horizontal foot behind the pale strip.
const side = new T.Shape()
side.moveTo(-0.024, 0.002)
side.lineTo(0.021, 0.002)
side.lineTo(-0.02, 0.104)
side.lineTo(-0.062, 0.094)
side.closePath()
export const slant = new T.ExtrudeGeometry(side, {
  depth: 0.024,
  bevelSegments: 2,
  bevelSize: 0.002,
  bevelThickness: 0.002,
})
// The bevel offsets its corners by different amounts at the two
// mitres. Plane off the lowest contact ring so the foot bears fully.
const foot = slant.attributes.position
for (let i = 0; i < foot.count; i++) {
  if (foot.getY(i) < 0.0005) foot.setY(i, 0)
}
slant.computeVertexNormals()
slant.name = 'Acropole slant'

// A47195, x771–809 y1332–1450. Only the exposed contour, the opening and
// the downward turn are resolved. Approximate the concealed side by
// rounded sections. Coordinates are millimetres in the central case.
export const paleOutline = loft(
  'pale turn',
  [
    [
      [873, 54, 30, 23],
      [880, 54, 30, 23],
      [888, 54, 22, 19],
      [908, 54, 18, 16],
      [926, 53, 30, 24],
      [948, 51, 46, 38],
      [967, 50, 55, 46],
      [983, 51, 57, 48],
      [1006, 52, 48, 45],
      [1040, 51, 41, 40],
      [1090, 53, 38, 37],
      [1138, 55, 35, 33],
      [1180, 56, 33, 32],
      [1210, 60, 38, 34],
      [1242, 56, 46, 35],
      [1262, 51, 48, 32],
      [1280, 46, 42, 29],
      [1294, 51, 30, 26],
      [1302, 53, 26, 22],
      [1316, 57, 31, 23],
      [1330, 60, 27, 20],
      [1341, 61, 18, 13],
      [1345, 62, 6, 5],
    ],
    [
      [1064, 141, 4, 5, 1],
      [1072, 155, 12, 10, 4],
      [1089, 165, 13, 11, 6],
      [1107, 167, 13, 14, 7],
      [1131, 162, 13, 13, 7],
      [1165, 148, 14, 14, 5],
      [1188, 133, 15, 16, 4],
      [1210, 120, 21, 21, 2],
      [1231, 104, 30, 25],
      [1254, 82, 36, 26],
      [1266, 68, 31, 20],
      [1274, 54, 18, 11],
    ],
    // Estimated counter-curve on the concealed side of the central stile.
    [
      [960, 56, 12, 12, 24],
      [981, 39, 22, 16, 34],
      [1004, 24, 22, 16, 36],
      [1032, 8, 18, 17, 36],
      [1064, -9, 18, 16, 29],
      [1095, -14, 22, 14, 27],
      [1129, -22, 17, 16, 17],
      [1167, -22, 13, 15, 6],
      [1200, -13, 16, 19, -4],
      [1229, 3, 22, 22, -10],
      [1252, 24, 25, 22, -12],
      [1274, 42, 26, 20, -8],
      [1295, 51, 15, 13],
    ],
    [
      [953, 78, 7, 4, -17],
      [968, 88, 14, 9, -13],
      [986, 90, 19, 16, 1],
      [1016, 82, 18, 17, 21],
      [1063, 71, 17, 15, 31],
      [1111, 56, 15, 14, 32],
      [1150, 39, 13, 14, 29],
      [1193, 32, 15, 16, 23],
      [1224, 27, 23, 16, 20],
      [1255, 29, 28, 16, 21],
      [1285, 38, 26, 17, 19],
      [1313, 56, 22, 13, 12],
      [1329, 61, 10, 7, 6],
    ],
  ],
  14,
)
