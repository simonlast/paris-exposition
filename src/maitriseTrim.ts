import { bush, conifer, lawn as sward, mound, turfed } from './gardens.ts'
import { maitriseFigure } from './maitriseFigure.ts'
import { ExtrudeGeometry, Shape, Vector2, BufferGeometry, Float32BufferAttribute } from 'three'
import { box, beam, group, both, relief } from './kit.ts'
import { turned } from './turned.ts'
import { frontPlot, terrace, gardenEnds, terraceEdge } from './maitriseGarden.ts'
import { walk } from './galerie/layout.ts'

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
    [gardenEnds[0].right, terrace.aisleEnd],
    [gardenEnds[0].right, south],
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
  relief('flag-maitrise-terrace', landing, head, 0, north, 1, 1, 1, 0xf0e8d6)
  flight(head, axis, half * 2, 0)
  for (const e of gardenEnds) {
    flight((e.left + e.right) / 2, e.z, e.right - e.left, -e.sign * 90)
    const start = terraceEdge(e.z)
    rails((start + e.left) / 2, e.z - e.sign * 0.087, e.left - start, 0)
    const end = e.sign > 0 ? terrace.aisleEnd : e.z
    rails((rear + e.right) / 2, end - e.sign * 0.087, rear - e.right, 0)
  }
  // Rail from the garden's corner to the start of the walk.
  rails((head + walk.west) / 2, north + 0.087, walk.west - head, 0)
  for (const s of both) {
    const x = 45.03,
      z = axis + s * urn
    box(x, 0, z, 1.132, height + 0.183, 1.29, stone)
    box(x, height + 0.183, z, 1.164, 0.092, 1.314, coping)
    relief('maitrise-urn', vase, x, height + 0.275, z, 1, 1, 1, 0xdcd4c1)
    // Open leafy branches trail from each urn over a few flowers. A45532S.
    mound(x, z, 0.26, { y: height + 1.484, rim: height + 1.52, rise: 0.4, drop: 0.2, flowers: 'pale' })
    const end = axis + s * (urn + 0.657)
    const span = Math.abs(end - (s < 0 ? north + 0.155 : wall))
    rails(x, end + (s * span) / 2, span, 90)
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
  mound(x + 0.24 * dx, z + 0.24 * dz, 0.3, { y: 0.67, rim: 0.7, rise: 0.4, drop: 0.12, flowers: 'pale' })
}
function planting() {
  // Pair of upright trees, then lower dense forms around the centre
  // light. The names of the plants in this particular bed are uncertain.
  relief('maitrise-lawn', lawn, west, 0, turf, 1, 1, 1, grass)
  turfed(
    [
      [west, turf],
      [head, turf],
      [head, wall],
      [west, wall],
    ],
    (x, z) => {
      const roll = Math.max(0, 1 + (x - head) / run),
        even = (x - west) / (head - west),
        k = Math.min(1, (z - turf) / (215 - turf))
      return 0.785 * (0.09 + 0.91 * (roll + (even - roll) * k))
    },
  )
  box(west - 0.037, 0, (wall + turf) / 2, 0.074, 0.1, wall - turf, stone)
  box(41.4, 0, 240.3, 6.4, 0.114, 2.82, grass)
  sward(41.4, 240.3, 6.4, 2.82, 0.12)
  box((head - run + west) / 2, 0, turf - 0.048, head - run - west, 0.117, 0.096, stone)
  for (const [z, span] of [
    [north, axis - half - 0.234 - north],
    [axis + half + 0.234, turf - axis - half - 0.234],
  ]) {
    relief('maitrise-turf', bank, head - run, 0, z, run, 0.785, span, grass)
    turfed(
      [
        [head - run, z],
        [head, z],
        [head, z + span],
        [head - run, z + span],
      ],
      (x) => 0.785 * (0.09 + (0.91 * (x - head + run)) / run),
    )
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
    if (i === 2) bush(x, z, 0.8, h, y)
    else conifer(x, z, 0.26 + 0.11 * h, h, y)
  }
  // Loose shrubs of every height fill in beneath,
  // shoulder to shoulder along the wall. A47095.
  for (let i = 0; i < 13; i++)
    bush(38.4 + 0.5 * i, 239.8 + 0.25 * Math.cos(i * 1.71), 0.62, 1.15 + 0.3 * Math.sin(i * 1.85), 0.1, true)
  for (let i = 0; i < 13; i++) {
    const x = 38.3 + i * 0.5
    bush(x, 217.7 + 0.35 * Math.cos(i * 9.1), 0.62, 1.2 + 0.3 * Math.sin(i * 3.73), level(x) - 0.02, true)
  }
  // The rounded plot in front, with a row of chairs before it in A47095.
  const { x, z, w, d } = frontPlot
  sward(x, z, w, d, 0.07)
  box(x, -0.03, z, w, 0.095, d, grass)
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996,
      t = Math.sqrt((i + 0.5) / 24)
    bush(
      x + Math.cos(a) * t * (w / 2 - 0.8),
      z - 0.45 + Math.sin(a) * t * (d / 2 - 0.95),
      0.85,
      1.36 + 0.24 * Math.sin(i * 2.7),
      0.06,
      true,
    )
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
