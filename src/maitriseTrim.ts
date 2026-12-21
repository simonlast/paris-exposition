import { maitriseFigure } from './maitriseFigure.ts'
import { ExtrudeGeometry, Shape, Vector2, BufferGeometry, Float32BufferAttribute } from 'three'
import { box, beam, group, both, relief } from './kit.ts'
import { turned } from './turned.ts'
import { terrace, gardenEnds, terraceEdge } from './maitriseGarden.ts'

const stone = 0xcdc3af,
  coping = 0xe3dbc8,
  rail = 0x77472f,
  grass = 0x61633a
const { north, south, head, axis, half, urn, height, rear, tread, count, wall, turf, west } = terrace
const run = tread * (count - 1)

function landing() {
  // The upper platform is cut against the two 45 degree returns of the building.
  const ends = [
    [head, north],
    [rear, north],
    [rear, terrace.aisleEnd],
    [gardenEnds[1].right, terrace.aisleEnd],
    [gardenEnds[1].right, south],
    [terraceEdge(south), south],
    [50.9, 233.04],
    [50.9, 231.04],
    [51.38, 231.04],
    [51.38, 226.74],
    [50.9, 226.74],
    [50.9, 224.74],
    [45.05, wall],
    [head, wall],
  ]
  const outline = new Shape(ends.map(([x, z]) => new Vector2(x - head, north - z)))
  return new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2)
}
function rails(x: number, z: number, span: number, bearing: number) {
  if (span < 0.3) return
  group(x, height, z, bearing, () => {
    const width = span - 0.135,
      gaps = Math.round(width / 0.258)
    for (const side of both) {
      box((side * width) / 2, 0, 0, 0.135, 0.99, 0.135, 0x583726)
      box((side * width) / 2, 0.99, 0, 0.144, 0.031, 0.144, rail)
    }
    for (const y of [0.069, 0.777]) box(0, y, 0, width - 0.13, 0.101, 0.089, rail)
    for (let i = 1; i < gaps; i++) box(width * (i / gaps - 0.5), 0.169, 0, 0.053, 0.612, 0.053, rail)
  })
}
function flight(x: number, z: number, across: number, bearing: number) {
  // Local +X uphill. The landing itself is the sixth edge.
  group(x, 0, z, bearing, () => {
    for (let i = 0; i < count - 1; i++)
      box(-run + (i + 0.5) * tread, 0, 0, tread, ((i + 1) * height) / count, across, stone)
    for (const s of both) {
      const u = s * (across / 2 + 0.117)
      box(-run - 0.095, 0, u, 0.19, 0.49, 0.234, stone)
      box(-run - 0.095, 0.49, u, 0.21, 0.042, 0.26, coping)
      // The planar top of each sloping cheek meets the short flat on its toe.
      relief(
        'maitrise-cheek',
        () => {
          const profile = new Shape([
            new Vector2(0, 0),
            new Vector2(-run, 0),
            new Vector2(-run, 0.49),
            new Vector2(0, height + 0.19),
          ])
          return new ExtrudeGeometry(profile, { depth: 0.234, bevelEnabled: false })
        },
        0,
        0,
        u - 0.117,
        1,
        1,
        1,
        stone,
      )
      beam(-run, 0.51, u, 0, height + 0.21, u, 0.044, 0.26, coping)
    }
  })
}

function vase() {
  // A45572S gives the neck and shoulder, A45532S also exposes the short foot.
  return turned(
    'Terrace urn',
    [
      [0, 0],
      [0.246, 0],
      [0.249, 0.032],
      [0.265, 0.056],
      [0.336, 0.097],
      [0.4, 0.162],
      [0.463, 0.278],
      [0.491, 0.393],
      [0.499, 0.54],
      [0.48, 0.667],
      [0.44, 0.789],
      [0.359, 0.975],
      [0.327, 1.07],
      [0.315, 1.148],
      [0.326, 1.219],
      [0.352, 1.23],
      [0.349, 1.265],
      [0.336, 1.276],
      [0.293, 1.276],
      [0.282, 1.209],
      [0, 1.209],
    ],
    20,
  )
}
function terraceWorks() {
  relief('maitrise-terrace', landing, head, 0, north, 1, 1, 1, stone)
  flight(head, axis, half * 2, 0)
  for (const e of gardenEnds) {
    flight((e.left + e.right) / 2, e.z, e.right - e.left, -e.sign * 90)
    const start = terraceEdge(e.z)
    rails((start + e.left) / 2, e.z - e.sign * 0.087, e.left - start, 0)
    const end = e.sign > 0 ? terrace.aisleEnd : e.z
    rails((rear + e.right) / 2, end - e.sign * 0.087, rear - e.right, 0)
  }
  for (const s of both) {
    const x = 45.03,
      z = axis + s * urn
    box(x, 0, z, 1.132, height + 0.183, 1.29, stone)
    box(x, height + 0.183, z, 1.164, 0.092, 1.314, coping)
    relief('maitrise-urn', vase, x, height + 0.275, z, 1, 1, 1, 0xdcd4c1)
    bouquet(x, height + 0.275 + 1.209, z, 1, s)
    const end = axis + s * (urn + 0.657)
    const span = Math.abs(end - (s < 0 ? north + 0.155 : wall))
    rails(x, end + (s * span) / 2, span, 90)
  }
}
// One solid rosette at several scales. Pair each upper fold with two
// reverse faces so the outer sprays remain intact below the rim.
function spray() {
  const p: number[] = [],
    idx: number[] = []
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996,
      u = Math.cos(a),
      v = Math.sin(a)
    const r = 0.65 - 0.36 * (i / 13),
      h = 0.29 + (0.66 * i) / 13 + 0.08 * Math.cos(i * 4.51)
    const first = p.length / 3
    for (const [x, y, z] of [
      [0, 0, 0],
      [r * 0.58, h * 0.75, 0.18],
      [r, h, 0],
      [r * 0.7, h * 0.72, -0.16],
      [r * 0.54, h * 0.88, 0],
    ])
      p.push(x * u - z * v, y, x * v + z * u)
    for (let j = 0; j < 4; j++) idx.push(first + j, first + ((j + 1) % 4), first + 4)
    idx.push(first, first + 3, first + 2, first, first + 2, first + 1)
  }
  const g = new BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}
const greens = [0x4b542d, 0x68713c, 0x384529, 0x596334, 0x485126]
function flush(x: number, y: number, z: number, w: number, h: number, i: number) {
  relief('maitrise-spray', spray, x, y, z, w, h, w, greens[Math.abs(i) % 5], i * 76.8)
}
function bud() {
  return turned(
    'Terrace flower',
    [
      [0, 0],
      [0.031, 0.016],
      [0.039, 0.038],
      [0.022, 0.032],
      [0, 0.026],
    ],
    7,
  )
}
function bouquet(x: number, y: number, z: number, scale: number, seed: number) {
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + seed,
      s = Math.sin(a),
      c = Math.cos(a),
      r = 0.078 * Math.sqrt(i) * scale
    const X = x + r * s,
      Z = z + r * c
    flush(X, y - 0.004, Z, 0.478 * scale, (0.43 - 0.018 * i + 0.062 * c) * scale, i + seed)
    if (i === 7 || i === 9) continue
    const H = y + (0.468 - 0.016 * i + 0.09 * Math.cos(i * 7.84)) * scale
    const dx = X + r * s * 0.79,
      dz = Z + r * c * 0.79
    beam(X, y - 0.003, Z, dx, H + 0.019, dz, 0.01, 0.01, 0x647042)
    flush(X + r * s * 0.395, (H + y) * 0.5 + 0.008, Z + r * c * 0.395, 0.111, 0.144, i)
    for (let j = 0; j < 3; j++) {
      const ax = a + j * 2.09
      relief(
        'maitrise-flower',
        bud,
        dx + 0.023 * Math.sin(ax),
        H + 0.014 * j,
        dz + 0.023 * Math.cos(ax),
        0.855,
        0.98,
        0.855,
        [0xbe877d, 0xefd1bf, 0xd9cbac][(i + j) % 3],
      )
    }
  }
}
// A sloping turf bed has three closed sides and joins the terrace on
// the fourth. Top normals are independent of the vertical retaining edge.
function bank() {
  const profile = new Shape([
    new Vector2(0, 0),
    new Vector2(1, 0),
    new Vector2(1, 1),
    new Vector2(0, 0.09),
  ])
  return new ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false })
}
// A45572S shows a low exposed curb. Roll the first 1.7 m of
// turf down to it while preserving the steeper return beside the stair.
function lawn() {
  const p: number[] = [],
    idx: number[] = []
  for (const z of [turf, 215, wall]) {
    for (const x of [west, head - run, head]) {
      const t = z === turf ? Math.max(0, 1 + (x - head) / run) : (x - west) / (head - west)
      p.push(x - west, 0.785 * (0.09 + 0.91 * t), z - turf)
    }
  }
  for (const i of [0, 1, 3, 4]) idx.push(i, i + 3, i + 1, i + 1, i + 3, i + 4)
  const g = new BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}
// The shaft cuts the inside of each planter. Root in the exposed
// crescent beyond the fluting. Pl.194 shows a low clipped mass.
function boxwood(x: number, z: number, dx: number, dz: number) {
  const length = Math.hypot(dx, dz)
  dx /= length
  dz /= length
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.119,
      r = 0.344 - 0.019 * Math.cos(i * 2.5)
    const u = x + r * (dx * Math.cos(a) - dz * Math.sin(a)),
      v = z + r * (dz * Math.cos(a) + dx * Math.sin(a))
    const y = 0.674
    flush(u, y, v, 0.322, 0.49 + 0.048 * Math.sin(i * 1.63), i)
    flush(u, y, v, 0.405, 0.265 + 0.032 * Math.cos(i), i + 3)
  }
}
function planting() {
  // Pair of upright trees, then lower dense forms around the centre
  // light. The names of the plants in this particular bed are uncertain.
  relief('maitrise-lawn', lawn, west, 0, turf, 1, 1, 1, grass)
  box(west - 0.037, 0, (wall + turf) / 2, 0.074, 0.1, wall - turf, stone)
  box(41.4, 0, 240.3, 6.4, 0.114, 2.82, grass)
  box((head - run + west) / 2, 0, turf - 0.048, head - run - west, 0.117, 0.096, stone)
  for (const [z, span] of [
    [north, axis - half - 0.234 - north],
    [axis + half + 0.234, turf - axis - half - 0.234],
  ]) {
    relief('maitrise-turf', bank, head - run, 0, z, run, 0.785, span, grass)
    box(head - run - 0.051, 0, z + span * 0.5, 0.102, 0.13, span, stone)
  }
  function level(x: number) {
    return 0.785 * (0.09 + (0.91 * (x - west)) / (head - west))
  }
  for (const [i, [x, z, tip]] of [
    [43.49, 215.03, 4.07],
    [38.87, 218.17, 3.73],
    [41.38, 216.78, 2.28],
    [38.97, 239.84, 4.01],
    [42.99, 239.76, 5.36],
  ].entries()) {
    const y = (z > wall ? 0.114 : level(x)) - 0.01,
      h = tip - y
    beam(x, y, z, x, tip - 0.21, z, 0.044, 0.046, 0x5e4934)
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4 + i,
        t = j / 23,
        r = (0.51 - 0.39 * t) * (i === 2 ? 0.61 : 1) * (0.94 + 0.16 * Math.sin(j * 2.71))
      const dx = r * Math.sin(a),
        dz = r * Math.cos(a),
        Y = y + t * (h - 0.28)
      beam(x, Y, z, x + dx * 0.87, Y + 0.235, z + dz * 0.87, 0.014, 0.015, 0x484f31)
      for (let k = 1; k <= 2; k++) {
        const u = 0.37 * k
        flush(
          x + dx * u,
          Y + u * 0.27,
          z + dz * u,
          r * (1.13 + 0.22 * Math.sin(a)),
          0.29 + 0.61 * r,
          j + k,
        )
      }
    }
    flush(x, tip - 0.32, z, 0.215, 0.36, 4)
  }
  for (let i = 0; i < 31; i++) {
    const x = 38.57 + 0.184 * i,
      z = 239.65 + 0.327 * Math.cos(i * 1.71)
    flush(x, 0.104, z, 0.81 + 0.11 * Math.sin(i), 1.01 + 0.24 * Math.sin(i * 1.853), i)
    flush(x, 0.104, z + 0.33, 0.754, 0.71 + 0.15 * Math.cos(i * 4.711), i + 2)
  }
  for (let i = 0; i < 43; i++) {
    const x = 38.45 + i * 0.143,
      z = 217.75 + 0.59 * Math.cos(i * 9.1),
      y = level(x)
    const w = 0.68 + 0.22 * Math.cos(i * 2.93)
    flush(x, y - 0.022, z, w, 0.61 + 0.49 * w + 0.22 * Math.sin(i * 3.73), i)
    flush(x, y - 0.022, z, w, 0.59 + 0.28 * w, i + 3)
  }
}
// Called in the same frame as the pavilion. The terrace coordinates
// retain the measured separation from gallery 50 in the district grid.
export function maitriseTrim() {
  for (const s of both) {
    boxwood(-9.635, 3.685 * s, -0.335, 0.185 * s)
    boxwood(-3.565, 9.57 * s, -0.285, 0.27 * s)
  }
  group(-40.9, 0, -228.89, 0, () => {
    terraceWorks()
    maitriseFigure()
    planting()
  })
}
