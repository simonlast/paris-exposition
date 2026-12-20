import * as T from 'three'

// Carve a local field of heights using tapered ribs and planar cuts. Coordinates
// follow the half-panel traced on A47195, measured down from the cornice.
// Heights are lengths in millimetres, never the brightness of the photograph.
type Point = [number, number]
export function carving(kind: 'panel' | 'scroll' | 'coffer' = 'panel') {
  const floral = kind !== 'panel'
  const nx = floral ? 80 : 360,
    ny = floral ? 60 : 226
  const w = 570,
    h = 356,
    depth = new Float32Array((nx + 1) * (ny + 1))
  function stroke(points: Point[], width: number, rise: number, base = 0, taper = false) {
    const path = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
    const n = Math.max(6, Math.ceil(path.getLength() / 2))
    const at = path.getPoints(n)
    for (let j = 0; j < n; j++) {
      const a = at[j],
        b = at[j + 1],
        dx = b.x - a.x,
        dy = b.y - a.y
      const r = width * (taper ? 0.075 + 0.925 * Math.sin((Math.PI * (j + 0.5)) / n) ** 0.7 : 1)
      for (
        let y = Math.max(0, Math.floor(((a.y - r - 2) * ny) / h));
        y <= Math.min(ny, ((a.y + r + 2) * ny) / h);
        y++
      ) {
        for (
          let x = Math.max(0, Math.floor(((a.x - r - 2) * nx) / w));
          x <= Math.min(kind === 'coffer' ? nx : nx / 2 + 1, ((a.x + r + 2) * nx) / w);
          x++
        ) {
          const u = (x * w) / nx - a.x,
            v = (y * h) / ny - a.y,
            k = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)))
          const f = 1 - ((u - dx * k) ** 2 + (v - dy * k) ** 2) / (r * r)
          if (f > 0) {
            const i = y * (nx + 1) + x
            depth[i] = Math.max(depth[i], base + rise * (floral ? Math.sqrt(f) : f))
          }
        }
      }
    }
  }
  function plane(points: Point[], z: number, slope: number) {
    for (let y = 0; y <= ny; y++) {
      const v = (h * y) / ny,
        hits: number[] = []
      points.forEach(([a, b], i) => {
        const [c, d] = points[(i + 1) % points.length]
        if (b > v !== d > v) hits.push(a + ((v - b) * (c - a)) / (d - b))
      })
      hits.sort((a, b) => a - b)
      for (let j = 0; j < hits.length; j += 2) {
        for (
          let x = Math.ceil((hits[j] * nx) / w);
          x <= Math.min(kind === 'coffer' ? nx : nx / 2, (nx * hits[j + 1]) / w);
          x++
        ) {
          const i = y * (nx + 1) + x
          depth[i] = Math.max(depth[i], z + slope * (v - points[0][1]))
        }
      }
    }
  }
  function flower(x: number, y: number, r: number) {
    for (let j = 0; j < 8; j++) {
      const t = (j * Math.PI) / 4
      stroke(
        [
          [x, y],
          [x + 0.49 * r * Math.cos(t + 0.25), y + 0.49 * r * Math.sin(t + 0.25)],
          [x + r * Math.cos(t), y + r * Math.sin(t)],
        ],
        r * 0.24,
        59,
        12,
        true,
      )
    }
    stroke(
      [
        [x - 3, y],
        [x + 3, y],
      ],
      r * 0.24,
      55,
      40,
    )
  }
  if (kind === 'coffer') {
    // A45530. A single curling stem runs diagonally across the polychrome panel.
    stroke(
      [
        [68, 356],
        [82, 282],
        [151, 179],
        [322, 119],
        [446, 128],
        [546, 99],
      ],
      23,
      69,
      14,
    )
    stroke(
      [
        [52, 332],
        [136, 254],
        [272, 220],
        [374, 174],
      ],
      24,
      58,
      8,
      true,
    )
    stroke(
      [
        [369, 132],
        [459, 151],
        [485, 212],
        [435, 229],
        [391, 207],
        [419, 178],
        [440, 192],
      ],
      25,
      56,
      11,
    )
    for (const [x, y, r] of [
      [108, 72, 68],
      [311, 66, 64],
      [234, 289, 58],
      [491, 303, 83],
    ])
      flower(x, y, r)
    plane(
      [
        [198, 190],
        [218, 111],
        [303, 136],
      ],
      63,
      0.27,
    )
    plane(
      [
        [14, 241],
        [80, 171],
        [75, 244],
      ],
      65,
      0.42,
    )
  } else if (floral) {
    // Scrolls on the shoulders of the Lina Mouton portal, A47154.
    for (const [x, y] of [
      [67, 91],
      [176, 230],
      [238, 74],
      [44, 310],
    ]) {
      stroke(
        [
          [x - 45, y + 60],
          [x - 51, y - 14],
          [x - 18, y - 54],
          [x + 25, y - 47],
          [x + 43, y - 14],
          [x + 11, y + 18],
          [x - 18, y + 3],
          [x - 10, y - 17],
          [x + 4, y - 14],
        ],
        8,
        47,
        13,
      )
      stroke(
        [
          [x - 63, y + 37],
          [x - 19, y + 50],
          [x + 31, y + 17],
          [x + 62, y - 26],
        ],
        14,
        56,
        5,
        true,
      )
      stroke(
        [
          [x - 29, y + 96],
          [x - 9, y + 56],
          [x + 52, y + 28],
        ],
        10,
        57,
        6,
        true,
      )
    }
    stroke(
      [
        [284, 0],
        [275, 90],
        [286, 170],
        [246, 258],
        [282, 355],
      ],
      10,
      56,
    )
    stroke(
      [
        [218, 179],
        [251, 133],
        [278, 155],
        [256, 176],
        [244, 161],
      ],
      8,
      59,
    )
  } else {
    // Broad stepped fields behind the much narrower moulded edges. The
    // ground between their crests is raised, particularly in the curtains
    // on either side and in the paired lower scrolls of A47195.
    plane(
      [
        [1, 2],
        [98, 2],
        [144, 83],
        [114, 162],
        [14, 204],
      ],
      17,
      0.035,
    )
    plane(
      [
        [14, 92],
        [93, 34],
        [143, 105],
        [115, 183],
        [67, 167],
        [50, 193],
        [11, 202],
      ],
      31,
      0.044,
    )
    plane(
      [
        [171, 208],
        [194, 111],
        [266, 32],
        [284, 34],
        [285, 205],
      ],
      12,
      0.077,
    )
    plane(
      [
        [3, 252],
        [42, 219],
        [111, 214],
        [145, 276],
        [129, 343],
        [27, 347],
        [4, 314],
      ],
      30,
      0.04,
    )
    plane(
      [
        [182, 355],
        [196, 241],
        [247, 205],
        [285, 221],
        [285, 355],
      ],
      24,
      0.03,
    )
    plane(
      [
        [224, 350],
        [228, 258],
        [265, 263],
        [285, 326],
        [285, 350],
      ],
      35,
      0.056,
    )
    // Fanned, stepped surrounds of the upper masks.
    for (let i = 0; i < 6; i++) {
      stroke(
        [
          [9 + 10 * i, 217 - 6 * i],
          [14 + 10 * i, 104],
          [50 + 6 * i, 60 + 2 * i],
          [107, 57 + 2 * i],
          [142, 91],
          [135, 159],
          [111, 207],
        ],
        5,
        37 + i * 6,
        15,
      )
      stroke(
        [
          [14 + i * 18, 17],
          [29 + i * 18, 40],
          [33 + i * 17, 61],
        ],
        6,
        43,
      )
    }
    for (let i = 0; i < 4; i++) {
      stroke(
        [
          [128 - i * 5, 241],
          [150 - i * 5, 148],
          [202 - i * 6, 72],
          [263, 22 - i * 9],
        ],
        5,
        34,
        11,
      )
      stroke(
        [
          [147 - i * 6, 302],
          [158 - i * 6, 179],
          [128 - i * 9, 80],
          [106 - i * 8, 0],
        ],
        7,
        49,
        4,
        true,
      )
    }
    for (const [x, y, s] of [
      [94, 110, 0.88],
      [69, 278, 1],
      [213, 139, 0.91],
    ]) {
      const q = (u: number, v: number): Point => [x + u * s, y + v * s]
      plane([q(-39, 0), q(39, 0), q(14, -42), q(-14, -42)], 95, 1.2)
      for (let j = 0; j < 3; j++)
        stroke([q(-36, 4 + j * 10), q(0, 19 + j * 9), q(31, 5 + j * 10)], 4, 22, 44)
      plane([q(-29, 32), q(29, 32), q(18, 61), q(-5, 74), q(-27, 60)], 33, 0.56)
      stroke([q(-21, 44), q(-1, 40), q(20, 47)], 5, 24, 43, true)
      stroke([q(-33, 15), q(-40, 47), q(-16, 65), q(9, 72)], 6, 39, 29)
      stroke([q(25, 5), q(40, 25), q(31, 71)], 11, 38, 14, true)
    }
    // Cascading willow, scrolls and the two central shell forms.
    for (let j = 0; j < 3; j++)
      stroke(
        [
          [165, 113 + j * 9],
          [193, 106 + j * 9],
          [206, 97 + j * 9],
          [222, 103 + j * 9],
          [248, 103 + j * 9],
        ],
        5,
        43,
        33,
      )
    for (let j = 0; j < 4; j++) {
      stroke(
        [
          [196 + 9 * j, 352],
          [202 + 8 * j, 260],
          [220 + 6 * j, 223],
          [249, 212 + j * 6],
          [272, 226 + j * 6],
          [280, 282],
        ],
        5,
        43 + j * 6,
        14,
      )
      stroke(
        [
          [29, 242 + j * 8],
          [70, 216 + j * 6],
          [124, 226 + j * 6],
          [152, 269 + j * 10],
        ],
        5,
        45,
        16,
      )
    }
    stroke(
      [
        [245, 261],
        [265, 244],
        [250, 226],
        [231, 242],
        [238, 260],
      ],
      9,
      53,
      22,
    )
    stroke(
      [
        [228, 273],
        [254, 267],
        [280, 271],
      ],
      6,
      45,
      34,
    )
    stroke(
      [
        [285, 350],
        [255, 321],
        [232, 310],
        [241, 292],
        [258, 301],
        [248, 304],
      ],
      7,
      48,
      26,
    )
    stroke(
      [
        [276, 342],
        [274, 311],
        [258, 294],
        [247, 293],
      ],
      5,
      57,
      16,
    )
    stroke(
      [
        [148, 355],
        [153, 285],
        [172, 211],
        [157, 138],
        [180, 52],
      ],
      11,
      63,
    )
    stroke(
      [
        [177, 353],
        [163, 316],
        [167, 275],
        [182, 250],
      ],
      16,
      55,
      9,
      true,
    )
    stroke(
      [
        [201, 188],
        [240, 204],
        [285, 205],
      ],
      6,
      56,
      8,
    )
    stroke(
      [
        [230, 173],
        [265, 150],
        [284, 80],
      ],
      8,
      39,
      8,
      true,
    )
    for (let j = 0; j < 4; j++)
      stroke(
        [
          [286, 167],
          [252 - j * 8, 160 - j * 8],
          [235 - 8 * j, 140 - j * 8],
        ],
        4,
        49,
        13,
      )
    flower(113, 191, 25)
    flower(63, 316, 17)
    for (let i = 0; i < 9; i++)
      stroke(
        [
          [188, 255 + i * 11],
          [195, 255 + i * 11],
        ],
        3,
        34,
        22,
      )
  }
  const geo = new T.PlaneGeometry(1, 1, nx, ny)
  const pos = geo.attributes.position,
    colors = []
  if (kind !== 'coffer')
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i < nx / 2; i++) depth[j * (nx + 1) + nx - i] = depth[j * (nx + 1) + i]
  for (let i = 0; i < pos.count; i++) {
    const x = i % (nx + 1),
      y = Math.floor(i / (nx + 1))
    let shade = 0,
      z = depth[i] * 4
    for (const sign of [-1, 1])
      for (const step of [1, nx + 1]) {
        const d = step * sign
        z += depth[i + d] || 0
        let horizon = 0
        for (const k of [1, 3, 6, 12, 24])
          horizon = Math.max(horizon, ((depth[i + d * k] || 0) - depth[i]) / (18 + (k * 2600) / nx))
        shade += Math.min(1, horizon)
      }
    const edge = Math.min(x, y, nx - x, ny - y)
    pos.setZ(i, (z / 8 + 2) * (floral ? 0.001 : 0.00074) * Math.min(edge * 0.6, 1))
    const ao = (1 - (floral ? 0.145 : 0.096) * shade) * (0.76 + 0.24 * Math.min(1, edge * 0.33))
    if (kind === 'coffer') {
      const lift = Math.min(1, z / 580)
      colors.push(ao * (0.34 + 0.66 * lift), ao * (0.2 + 0.7 * lift), ao * (0.18 + 0.67 * lift))
    } else colors.push(ao, ao, ao)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}
