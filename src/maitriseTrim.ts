import { grow, thicket, type Seedling } from './bedding.ts'
import { maitriseBank } from './flowerBeds.ts'
import { bush, conifer, grassPlot, mound, turfed } from './gardens.ts'
import { ragged, type Corner } from './ground/bank.ts'
import {
  bowed,
  figureLawn,
  fountain,
  frontPlot,
  frontTurf,
  gardenEnds,
  inFrontShrubs,
  lawnEdge,
  lawnPlot,
  maitriseAt,
  pointLawn,
  pointTurf,
  mast,
  roseBeds,
  terrace,
  terraceEdge,
  thirdJar,
  turfFront,
} from './maitriseGarden.ts'
import { axis as shopAxis, terrace as shopBack, tub, wedges } from './outer/cresPlan.ts'
import { outer } from './outer/plan.ts'
import { maitriseFigure } from './maitriseFigure.ts'
import {
  ExtrudeGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  CatmullRomCurve3,
  BufferGeometry,
  Float32BufferAttribute,
} from 'three'
import { box, drum, group, both, relief } from './kit.ts'
import { turned } from './turned.ts'
import { dice, sheet } from './southKit.ts'
import { band, post } from './maitriseGoods.ts'

// Grey cast stone, a shade lighter where it is dressed. A45572S.
const stone = 0xbcb7ab,
  coping = 0xcbc6ba,
  rail = 0x8f766a,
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
    ...Array.from({ length: 17 }, (_, i): [number, number] => {
      const x = gardenEnds[0].right + ((gardenEnds[0].left - gardenEnds[0].right) * i) / 16
      return [x, south + bowed(x)]
    }),
    [45.05, south],
    [45.05, 235.71],
    [50.9, 230.15],
    [50.9, 228.15],
    [51.38, 228.15],
    [51.38, 223.85],
    [50.9, 223.85],
    [50.9, 221.85],
    [45.05, wall],
    [head, wall],
  ]
  const outline = new Shape(ends.map(([x, z]) => new Vector2(x - head, north - z)))
  return new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2)
}
// Terracotta paint over square timber, on a low kerb. The posts have two
// grooves under a flat head. A long run is divided by posts that stop at the
// rail and stand on the kerb themselves. A45532S.
function rails(x: number, z: number, span: number, bearing: number, bays = 1) {
  if (span < 0.3) return
  const kerb = 0.175
  group(x, height, z, bearing, () => {
    box(0, 0, 0, span, kerb, 0.24, stone)
    const width = span - 0.135,
      bay = width / bays,
      gaps = Math.round(bay / (bays > 1 ? 0.33 : 0.27))
    for (const side of both) {
      const at = (side * width) / 2
      box(at, kerb, 0, 0.145, 0.77, 0.145, rail)
      for (const y of [0.77, 0.815]) box(at, kerb + y, 0, 0.128, 0.013, 0.128, rail)
      box(at, kerb + 0.783, 0, 0.145, 0.032, 0.145, rail)
      box(at, kerb + 0.828, 0, 0.145, 0.102, 0.145, rail)
    }
    for (const y of [0.1, 0.715]) box(0, kerb + y, 0, width - 0.14, 0.095, 0.1, rail)
    for (let b = 0; b < bays; b++) {
      const from = -width / 2 + b * bay
      if (b) box(from, kerb, 0, 0.13, 0.812, 0.145, rail)
      for (let i = 1; i < gaps; i++) box(from + (bay * i) / gaps, kerb + 0.19, 0, 0.068, 0.53, 0.08, rail)
    }
  })
}
const thick = 0.34,
  toe = 0.58
function flight(x: number, z: number, across: number, bearing: number) {
  // Local +X uphill. The landing itself is the sixth edge.
  group(x, 0, z, bearing, () => {
    for (let i = 0; i < count - 1; i++)
      box(-run + (i + 0.5) * tread, 0, 0, tread, ((i + 1) * height) / count, across, stone)
    for (const s of both) {
      // The cheeks are thick, with a coping in two shallow steps. A45572S.
      const u = s * (across / 2 + thick / 2)
      box(-run - 0.14, 0, u, 0.28, toe, thick, stone)
      for (const [i, inset] of [0.015, 0.045].entries())
        relief(
          'maitrise-cheek-coping-' + i,
          () => {
            const rise = (height + 0.19 - toe) / run,
              low = 0.028 * i
            const line = [
              [0, height + 0.19],
              [-run, toe],
              [-run - 0.28 + inset, toe],
            ]
            const p = line.map(([x, y]) => new Vector2(x, y + low))
            const q = [...line].reverse().map(([x, y]) => new Vector2(x + (x ? 0.007 * rise : 0), y + low + 0.028))
            return new ExtrudeGeometry(new Shape([...p, ...q]), {
              depth: thick - 2 * inset,
              bevelEnabled: false,
            })
          },
          0,
          0,
          u - thick / 2 + inset,
          1,
          1,
          1,
          coping,
        )
      // The planar top of each sloping cheek meets the short flat on its toe.
      relief(
        'maitrise-cheek',
        () => {
          const profile = new Shape([
            new Vector2(0, 0),
            new Vector2(-run, 0),
            new Vector2(-run, toe),
            new Vector2(0, height + 0.19),
          ])
          return new ExtrudeGeometry(profile, { depth: thick, bevelEnabled: false })
        },
        0,
        0,
        u - thick / 2,
        1,
        1,
        1,
        stone,
      )
    }
  })
}

// Treads that follow the bow of the terrace, between a sloping cheek on the
// pavilion's side and a low wall on the other.
function bowedFlight() {
  const { left, right } = gardenEnds[0]
  for (let i = 0; i < count - 1; i++) {
    const out = run - i * tread
    relief(
      'maitrise-tread-' + i,
      () => {
        const n = 20
        const edge = (d: number) =>
          Array.from({ length: n + 1 }, (_, k) => {
            const x = left + ((right - left) * k) / n
            return new Vector2(x - left, -(bowed(x) + d))
          })
        return new ExtrudeGeometry(new Shape([...edge(-0.4), ...edge(out).reverse()]), {
          depth: ((i + 1) * height) / count,
          bevelEnabled: false,
        }).rotateX(-Math.PI / 2)
      },
      left,
      0,
      south,
      1,
      1,
      1,
      0xe2dac9,
    )
    // A rounded nosing whose shadow draws each step. A47095.
    relief(
      'maitrise-nosing-' + i,
      () => {
        const n = 20
        const edge = (d: number) =>
          Array.from({ length: n + 1 }, (_, k) => {
            const x = left + ((right - left) * k) / n
            return new Vector2(x - left, -(bowed(x) + d))
          })
        return new ExtrudeGeometry(new Shape([...edge(out - 0.12), ...edge(out + 0.035).reverse()]), {
          depth: 0.032,
          bevelEnabled: true,
          bevelSize: 0.008,
          bevelThickness: 0.008,
          bevelSegments: 2,
        }).rotateX(-Math.PI / 2)
      },
      left,
      ((i + 1) * height) / count - 0.038,
      south,
      1,
      1,
      1,
      0xefe9dc,
    )
  }
  const cheek = () => {
    const s = new Shape([
      new Vector2(-0.6, 0),
      new Vector2(run + 0.5, 0),
      new Vector2(run + 0.5, 0.1),
      new Vector2(0.1, height + 0.1),
      new Vector2(-0.6, height + 0.1),
    ])
    return new ExtrudeGeometry(s, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 1,
    })
  }
  relief('maitrise-bowed-cheek', cheek, left, 0, south, 1, 1, 1, stone, 90)
  relief('maitrise-bowed-cheek', cheek, right + 0.36, 0, south + bowed(right), 1, 1, 1, stone, 90)
  const long = south + bowed(right) - terrace.aisleEnd
  box(right + 0.1, 0, terrace.aisleEnd + long / 2, 0.24, height + 0.42, long, stone)
  box(right + 0.1, height + 0.42, terrace.aisleEnd + long / 2, 0.32, 0.06, long, coping)
}
// A small drinking fountain: a stone block with an arched niche, a bronze
// spout and a round basin at its foot. A47095, 0.8 m high.
function drinkingFountain() {
  const w = 0.62,
    h = 0.82
  const arch = new Shape([
    new Vector2(-w / 2, 0),
    new Vector2(w / 2, 0),
    new Vector2(w / 2, h),
    new Vector2(-w / 2, h),
  ])
  const niche = new Path()
  niche.moveTo(-0.21, 0.13)
  niche.lineTo(-0.21, 0.56)
  niche.absarc(0, 0.56, 0.21, Math.PI, 0, true)
  niche.lineTo(0.21, 0.13)
  arch.holes.push(niche)
  return new ExtrudeGeometry(arch, {
    depth: 0.24,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  })
}
function fountainBlock() {
  group(fountain.x, 0, fountain.z, 28, () => {
    relief('maitrise-fountain', drinkingFountain, 0, 0, -0.1, 1, 1, 1, 0xc9c1ae)
    box(0, 0, -0.14, 0.6, 0.8, 0.1, 0x8f8878)
    // Something dark and rounded stands in the niche. It is about ten pixels
    // wide in A47095, so only its mass is drawn.
    drum(0.02, 0.13, 0.02, 0.085, 0.36, 0x35382f, 14, 0.8)
    relief('maitrise-spout', () => new SphereGeometry(1, 14, 10), 0.02, 0.49, 0.02, 0.07, 0.075, 0.06, 0x35382f)
    // Half-round trough at its foot.
    drum(0.05, 0, 0.27, 0.27, 0.15, 0xb5ad9a, 28)
    drum(0.05, 0.151, 0.27, 0.215, 0.004, 0x3f4744, 28)
  })
}

function vase() {
  // The outline is measured every few centimetres on the whole jar in A45572S: a
  // foot set back under the belly, the fullest girth a little below the middle,
  // a short neck and a blunt lip that hardly turns out.
  return turned(
    'Terrace urn',
    [
      [0, 0],
      [0.325, 0],
      [0.33, 0.012],
      [0.33, 0.062],
      [0.345, 0.078],
      [0.4, 0.112],
      [0.448, 0.158],
      [0.492, 0.216],
      [0.524, 0.284],
      [0.546, 0.36],
      [0.558, 0.44],
      [0.562, 0.525],
      [0.556, 0.63],
      [0.535, 0.735],
      [0.499, 0.845],
      [0.451, 0.95],
      [0.403, 1.055],
      [0.37, 1.145],
      [0.354, 1.215],
      [0.357, 1.258],
      [0.37, 1.283],
      [0.38, 1.305],
      [0.38, 1.33],
      [0.37, 1.345],
      [0.335, 1.343],
      [0.318, 1.315],
      [0.312, 1.25],
      [0, 1.25],
    ],
    48,
  )
}
// A few leggy plants stand in the middle of a jar with pink heads at the top, and
// two or three shoots trail over the lip. Most of the lip is bare. A45572S and
// A45532S. Their leaves look like roses, but the plates do not settle it.
function jarPlants(x: number, z: number, lip: number) {
  const r = dice(Math.round(97 * x + 31 * z))
  drum(x, lip - 0.12, z, 0.315, 0.02, 0x3a2f20, 20)
  const stand: Seedling[] = [],
    trail: Seedling[] = []
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + 0.6 * r(),
      q = 0.15 * Math.sqrt((i + 0.3) / 7)
    stand.push({
      x: x + q * Math.cos(a),
      y: lip - 0.11,
      z: z + q * Math.sin(a),
      size: 0.95 + 0.35 * r(),
      height: (i < 3 ? 0.62 : 0.38) + 0.14 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(1.3 * q * Math.cos(a), 1, 1.3 * q * Math.sin(a)).normalize(),
      colour: [0xe6bccb, 0xdcb2c8, 0xeccfd2][i % 3],
    })
  }
  for (let i = 0; i < 4; i++) {
    // They hang on two sides, not all round.
    const a = (i % 2 ? 0.4 : 3.3) + 1.5 * (r() - 0.5)
    trail.push({
      x: x + 0.31 * Math.cos(a),
      y: lip - 0.02,
      z: z + 0.31 * Math.sin(a),
      size: 0.5 + 0.25 * r(),
      height: 0.55 + 0.35 * r(),
      turn: 6.3 * r(),
      tilt: new Vector3(Math.cos(a), 0.5 - 0.6 * r(), Math.sin(a)).normalize(),
      colour: 0xe6bccb,
    })
  }
  grow('tiedRose', stand)
  grow('ivyGreen', trail)
}
function jarAt(x: number, z: number, low = false) {
  const foot = low ? 0.08 : 0.183
  box(x, height, z, 1.132, foot, low ? 1.0 : 1.29, stone)
  box(x, height + foot, z, 1.05, 0.092, low ? 0.94 : 1.2, coping)
  relief('maitrise-urn', vase, x, height + foot + 0.092, z, 1, 1, 1, 0xd3ccbd)
  jarPlants(x, z, height + foot + 0.092 + 1.34)
}
// The mast on the walk behind La Maîtrise. A45532S has the corner of its foot
// a few metres away: a square pyramid with cut corners over a round moulding,
// and an arm of stone running out from each corner to a block. Both air
// photographs of May 1925 show the four arms and the tall white shaft. Its
// height comes from its shadow, and its plain round head is inferred.
function mastWorks() {
  group(mast.x, height, mast.z, 0, () => {
    relief('maitrise-mast-foot', mastFoot, 0, 0, 0, 1, 1, 1, stone)
    relief('maitrise-mast', mastShaft, 0, 1.2, 0, 1, 1, 1, 0xe9e4d6)
  })
  for (const turn of [45, 135, 225, 315])
    group(mast.x, height, mast.z, turn, () => {
      relief('maitrise-mast-arm', mastArm, 0, 0, 0, 1, 1, 1, stone)
    })
}
function mastArm() {
  // One outline for arm and block, so the stone runs through.
  const side = new Shape(
    [
      [0.9, 0],
      [2.3, 0],
      [2.3, 0.36],
      [1.83, 0.36],
      [1.83, 0.24],
      [1.24, 0.345],
      [0.9, 0.345],
    ].map(([x, y]) => new Vector2(x, y)),
  )
  return new ExtrudeGeometry(side, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1)
}
function mastFoot() {
  // Rings of the foot from the ground up: half the square, half the cut
  // corner's width, height.
  const rings: [number, number][] = [
    [0.9, 0],
    [0.9, 0.35],
  ]
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 8
    rings.push([0.985 + 0.06 * Math.cos(a), 0.415 + 0.06 * Math.sin(a)])
  }
  rings.push([0.985, 0.475], [0.985, 0.58], [0.2, 1.255], [0, 1.255])
  const flat: number[] = []
  const ring = ([s, y]: [number, number]) => {
    const c = Math.max(0, s - 0.142 * Math.min(1, s / 0.6))
    return [
      [s, -c],
      [s, c],
      [c, s],
      [-c, s],
      [-s, c],
      [-s, -c],
      [-c, -s],
      [c, -s],
    ].map(([x, z]) => new Vector3(x, y, z))
  }
  for (let i = 1; i < rings.length; i++) {
    const a = ring(rings[i - 1]),
      b = ring(rings[i])
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8
      for (const v of [a[j], b[j], b[k], a[j], b[k], a[k]]) flat.push(v.x, v.y, v.z)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(flat, 3))
  g.computeVertexNormals()
  return g
}
function mastShaft() {
  return turned(
    'Terrace mast',
    [
      [0, 0],
      [0.15, 0],
      [0.15, 0.1],
      [0.115, 0.16],
      [0.105, 1.5],
      [0.075, 5.4],
      [0.06, 6.85],
      [0.085, 6.88],
      [0.085, 6.93],
      [0.05, 6.96],
      [0.075, 7.02],
      [0.085, 7.08],
      [0.07, 7.15],
      [0, 7.18],
    ],
    16,
  )
}
function terraceWorks() {
  relief('flag-maitrise-terrace', landing, head, 0, north, 1, 1, 1, 0xf0e8d6)
  flight(head, axis, half * 2, 0)
  for (const e of gardenEnds) {
    bowedFlight()
    const end = e.sign > 0 ? terrace.aisleEnd : e.z
    rails((rear + e.right) / 2, end - e.sign * 0.087, rear - e.right, 0)
  }
  for (const s of both) {
    const x = 45.03,
      z = axis + s * urn
    box(x, 0, z, 1.132, height, 1.29, stone)
    jarAt(x, z)
    if (s < 0) {
      // A great jar stands between this rail and the shop window. A45499S.
      const end = z - 0.657,
        span = end - north - 1.75
      rails(x, end - span / 2, span, 90)
    } else {
      // Three bays towards the pavilion, and a third jar at its corner. A45532S.
      const from = z + 1.2,
        to = 215.1
      rails(x, (from + to) / 2, to - from, 90, 3)
      jarAt(thirdJar.x, thirdJar.z, true)
    }
  }
  mastWorks()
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
const ledge = 0.6
function swell(rise: (x: number) => number, span: number) {
  const n = 14
  return sheet(
    n,
    2,
    (u, v) => {
      const x = (run - ledge) * u
      return [x, rise(head - run + x) - 0.025, span * (1 - v)]
    },
    0xffffff,
  )
}
// A45572S shows a low exposed curb. Roll the first 1.7 m of
// turf down to it while preserving the steeper return beside the stair.
const lawnRise = (x: number, z: number) => {
  const roll = Math.max(0, 1 + (x - head) / run),
    even = (x - west) / (head - west),
    k = Math.max(0, Math.min(1, (z - turfFront(x)) / 1.7))
  return 0.785 * (0.09 + 0.91 * (roll + (even - roll) * k))
}
// Finely cut, as the blades follow the same curve. On a sheet of four quads they
// stood below the surface over half the slope.
function lawn() {
  return sheet(
    26,
    18,
    (u, v) => {
      const x = (head - west) * u,
        from = turfFront(west + x),
        z = from + (wall - from) * (1 - v)
      return [x, lawnRise(west + x, z) - 0.012, z - turf]
    },
    0xffffff,
  )
}
// A square marble box at the foot of each column, with clipped box in it.
// A47206S and plate 194.
function planter(x: number, z: number, bearing: number, clipped = false) {
  group(x, 0, z, bearing, () => {
    const w = 1.12,
      h = 0.86
    for (const s of both) {
      box((s * (w - 0.1)) / 2, 0, 0, 0.1, h, w, white)
      box(0, 0, (s * (w - 0.1)) / 2, w - 0.2, h, 0.1, white)
    }
    box(0, 0, 0, w - 0.2, h - 0.08, w - 0.2, 0x3a2f20)
    // One square block of box in the north-western one. A45572S and A45532S.
    if (clipped) {
      band(0, h - 0.1, 0, w - 0.26, w - 0.26, 0.44)
      return
    }
    // Loose plants, not a clipped hedge. A47095 and A47206S.
    const tufts: Seedling[] = []
    for (let i = 0; i < 25; i++) {
      const u = ((i % 5) - 2) * 0.2 + 0.05 * Math.sin(i * 5.1),
        v = (Math.floor(i / 5) - 2) * 0.2 + 0.05 * Math.sin(i * 7.7)
      tufts.push({
        x: u,
        y: h - 0.1,
        z: v,
        size: 0.34,
        height: 0.28 + 0.08 * Math.sin(i * 3.3),
        turn: i * 2.4,
        colour: 0xd4e4c4,
      })
    }
    grow('thicket', tufts)
  })
}
const white = 0xf0ece2
// How far the turf before the south wall swells up behind its edge. In A47095
// the feet of the shrubs stand clear above the grass that runs down to the walk.
const southRise = (x: number, z: number) => {
  const t = Math.max(0, Math.min(1, (lawnEdge(x) - z) / 2.6))
  return 0.28 * (1 - (1 - t) ** 2)
}
function planting() {
  // Pair of upright trees, then lower dense forms around the centre
  // light. The names of the plants in this particular bed are uncertain.
  relief('maitrise-lawn', lawn, west, 0, turf, 1, 1, 1, grass)
  turfed(
    [
      [west, turfFront(west)],
      [head - run, turf],
      [head, turf],
      [head, wall],
      [west, wall],
    ],
    lawnRise,
  )
  const tip = turfFront(west)
  box(west - 0.037, 0, (wall + tip) / 2, 0.074, 0.1, wall - tip, stone)
  southLawn()
  const across = head - run - west,
    along = tip - turf
  group(west + across / 2, 0, turf + along / 2, (-Math.atan2(along, across) * 180) / Math.PI, () =>
    box(0, 0, -0.048, Math.hypot(across, along) + 0.06, 0.117, 0.096, stone),
  )
  for (const [z, span] of [
    [north, axis - half - 0.234 - north],
    [axis + half + 0.234, turf - axis - half - 0.234],
  ]) {
    const heavy = z === north
    // The northern bank swells up from its kerb to a pale ledge under the shop
    // window, with a row of dark red leaves along the top. A45499S.
    const rise = (x: number) =>
      heavy
        ? 0.25 + 0.4 * (1 - Math.max(0, 1 - (x - head + run) / (run - ledge)) ** 1.9)
        : 0.785 * (0.09 + (0.91 * (x - head + run)) / run)
    const back = heavy ? head - ledge : head
    if (heavy) {
      relief('maitrise-swell', () => swell(rise, span), head - run, 0, z, 1, 1, 1, grass)
      box(head - ledge / 2, 0, z + span / 2, ledge, height, span, 0xe6e1d6)
      thicket(
        'bloodleaf',
        [back - 0.2, z + 0.18],
        [back - 0.2, z + span - 0.2],
        Math.ceil(span / 0.09),
        {
          y: rise(back - 0.2) - 0.02,
          size: 0.62,
          depth: 0.34,
          uneven: 0.35,
        },
      )
    } else relief('maitrise-turf', bank, head - run, 0, z, run, 0.785, span, grass)
    turfed(
      [
        [head - run, z + (heavy ? 0.12 : 0)],
        [back - (heavy ? 0.3 : 0), z + (heavy ? 0.12 : 0)],
        [back - (heavy ? 0.3 : 0), z + span],
        [head - run, z + span],
      ],
      rise,
      { tile: heavy ? 0.24 : 0.52 },
    )
    // A heavy kerb of long blocks before the northern bank, of uneven length,
    // some of them newer. A45499S, A45572S.
    if (!heavy) {
      box(head - run - 0.051, 0, z + span / 2, 0.102, 0.13, span, stone)
      continue
    }
    const cuts = [0, 0.17, 0.31, 0.38, 0.58, 0.79, 1]
    for (let i = 0; i + 1 < cuts.length; i++) {
      const long = (cuts[i + 1] - cuts[i]) * span
      const nudge = 0.006 * Math.sin(i * 4.3)
      box(
        head - run - 0.15 + nudge,
        0,
        z + cuts[i] * span + long / 2,
        0.3,
        0.3 + nudge / 2,
        long - 0.014,
        [0xbdb8ac, 0xb2aea4, 0xd6d1c4, 0xb8b2a6, 0xada9a0, 0xc4bfb3][i],
      )
    }
  }
  function level(x: number) {
    return 0.785 * (0.09 + (0.91 * (x - west)) / (head - west))
  }
  for (const [i, [x, z, tip]] of [
    [43.49, 212.14, 4.07],
    [38.87, 215.28, 3.73],
    [41.38, 213.89, 2.28],
    [38.97, 236.95, 4.01],
    [42.99, 236.87, 5.36],
  ].entries()) {
    const y = (z > wall ? southRise(x, z) : level(x)) - 0.01,
      h = tip - y
    // Two slim dark ones with ragged tops and a small one between them, in
    // front of the shrubs. A45572S.
    if (z < wall)
      grow(
        'thuja',
        // Two stems from one root, as they are close and dark in the plate.
        [0, 1].map((k) => ({
          x: x + 0.05 * k,
          y,
          z: z - 0.04 * k,
          size: 0.26 + 0.115 * h,
          height: (h * (1 - 0.13 * k)) / 4,
          turn: 2.1 * i + 1.7 * k,
          shade: 0.45,
          colour: 0xc2ccb4,
          tilt: new Vector3(0.03, 1, 0.02 * (i - 1) + 0.02 * k),
        })),
      )
    // The two loose ones against the south wall, whose shoots hang. A47095.
    else
      grow('thuja', [
        { x, y, z, size: 0.62 + 0.1 * h, height: h / 4, turn: 2.6 * i, tilt: new Vector3(0.02, 1, 0) },
      ])
  }
  // One round evergreen stands on the bank between the stair and the first
  // thuja, higher than the rail. A45572S.
  grow(
    'thicket',
    Array.from({ length: 13 }, (_, i): Seedling => {
      const a = i * 2.4,
        q = 0.115 * Math.sqrt(i)
      return {
        x: 43.95 + q * Math.cos(a),
        y: level(43.95) - 0.02,
        z: 209.75 + q * Math.sin(a),
        size: 0.8,
        // Highest in the middle, so that the whole is round.
        height: (1.36 * Math.sqrt(1 - (q / 0.6) ** 2)) / 1.3,
        turn: a,
        colour: 0xa3b094,
      }
    }),
  )
  // Loose shrubs of every height fill in beneath.
  for (const [x, z, r, h] of [
    [38.75, 236.86, 0.5, 0.85],
    [39.7, 236.66, 0.55, 1.05],
    [40.5, 236.81, 0.6, 1.3],
    [41.25, 236.61, 0.55, 1.1],
    [42.0, 236.86, 0.6, 1.25],
    [43.75, 237.21, 0.75, 1.75],
    [44.4, 236.81, 0.55, 1.3],
    [43.35, 238.31, 0.4, 0.95],
    [44.35, 238.01, 0.45, 1.05],
  ]) {
    // Dark and close, touching their neighbours, in the plate.
    const clump: Seedling[] = []
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 5 * x,
        q = i ? 0.62 * r : 0,
        tall = h * (i ? 0.62 + 0.07 * i : 1.05)
      clump.push({
        x: x + q * Math.cos(a),
        y: southRise(x, z) - 0.03,
        z: z + q * Math.sin(a) * 0.7,
        size: r / 0.62,
        height: tall / 1.3,
        turn: a,
        colour: 0x9cae90,
      })
    }
    grow('thicket', clump)
  }
  // Before the north wall they close into one dark mass, chest high and higher
  // under the lozenge window. A45572S.
  const mass: Seedling[] = []
  for (let i = 0; i < 34; i++) {
    const x = 38.3 + 0.17 * i,
      tall = (1.12 + 0.36 * Math.sin(i * 0.93) + 0.1 * Math.sin(i * 5.1)) * (x > 42 ? 1.12 : 1)
    mass.push({
      x,
      y: lawnRise(x, wall - 0.7) - 0.03,
      z: wall - 0.72 + 0.26 * Math.sin(i * 2.4),
      size: 0.85 + 0.12 * Math.sin(i * 3.7),
      height: tall / 1.3,
      turn: i * 2.4,
      colour: [0x9cae90, 0xa9b596, 0x90a488][i % 3],
    })
  }
  grow('thicket', mass)
  shrubbery()
}
function apron(key: string, line: Corner[], y: number, bank?: (x: number, z: number) => number) {
  const [x0, z0] = line[0]
  // Earth shows only where the turf stands in a kerb. On the gravel it was a
  // brown rim that no plate has.
  if (y > 0.05) relief(
    key,
    () =>
      new ExtrudeGeometry(new Shape(line.map(([x, z]) => new Vector2(x - x0, z0 - z))), {
        depth: y - 0.02,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2),
    x0,
    0,
    z0,
    1,
    1,
    1,
    0x4f4a34,
  )
  // Turf in place of a painted sheet, or the blades stand on flat green.
  group(x0, 0, z0, 0, () =>
    grassPlot(
      key + '-turf',
      line.map(([x, z]): [number, number] => [x - x0, z - z0]),
      bank ? (x, z) => y + bank(x + x0, z + z0) : () => y,
      bank && { fine: 0.3 },
    ),
  )
}
function southLawn() {
  const n = 26,
    { west, east, back } = lawnPlot
  const line: [number, number][] = [[west, back]]
  for (let i = 0; i <= n; i++) {
    const x = west + (east - west) * (i / n) ** 1.6
    line.push([x, lawnEdge(x)])
  }
  line.push([east, back])
  apron('maitrise-south-lawn', ragged(line), 0.025, southRise)
}
// Smooth closed line through a few surveyed points.
function smooth(points: [number, number][], out = 0) {
  const curve = new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z)),
    true,
  )
  const line = curve.getPoints(72).slice(0, -1)
  return line.map((p, i): [number, number] => {
    const a = line[(i + line.length - 1) % line.length],
      b = line[(i + 1) % line.length]
    const l = Math.hypot(b.x - a.x, b.z - a.z)
    return [p.x + (out * (b.z - a.z)) / l, p.z - (out * (b.x - a.x)) / l]
  })
}
// The same outline moved outwards, with its corners a little rounded.
function trimmed(points: [number, number][], out: number) {
  const n = points.length,
    side = (i: number) => {
      const [a, b] = [points[(i + n) % n], points[(i + 1) % n]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return { a, u: (b[0] - a[0]) / l, v: (b[1] - a[1]) / l }
    }
  return points.flatMap((p, i): [number, number][] => {
    const s = side(i - 1),
      t = side(i),
      turn = s.u * t.v - s.v * t.u,
      m = Math.abs(turn) < 1e-3 ? 0 : (1 - (s.u * t.u + s.v * t.v)) / turn
    // Outward is to the left of the way round, seen from above.
    const x = p[0] + out * (s.v + m * s.u),
      z = p[1] + out * (-s.u + m * s.v)
    const r = turn > 0 ? 0.7 : 0.02
    return Array.from({ length: 5 }, (_, k): [number, number] => {
      const q = k / 4,
        a = r * (1 - q) ** 2,
        b = r * q * q
      return [x - a * s.u + b * t.u, z - a * s.v + b * t.v]
    })
  })
}
function figureGround() {
  const edge = trimmed(figureLawn, 0.5),
    [x0, z0] = edge[0]
  relief(
    'flag-maitrise-lawn-edge',
    () =>
      new ExtrudeGeometry(new Shape(edge.map(([x, z]) => new Vector2(x - x0, z0 - z))), {
        depth: 0.1,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2),
    x0,
    0,
    z0,
    1,
    1,
    1,
    0xe6ddca,
  )
  // The stone edge is 0.3 m wide (A45499S laid flat).
  apron('maitrise-figure-lawn', trimmed(figureLawn, 0.2), 0.13)
  // The tall privet at the right of A45572S.
  const stems: Seedling[] = []
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      q = 0.13 * Math.sqrt(i)
    const h = 1.75 - 0.09 * i
    stems.push({
      x: 34.9 + q * Math.cos(a),
      y: 0.1,
      z: 206.9 + q * Math.sin(a),
      size: 0.8 * h,
      height: h,
      turn: a,
    })
  }
  grow('privet', stems)
  // The dark mass behind the figure that closes the lawn towards the pavilion.
  // A45499S and A45532S. Its plants cannot be named.
  const mass: Seedling[] = []
  for (let i = 0; i < 64; i++) {
    const q = (i * 0.618) % 1,
      x = 31.1 + 3 * q,
      z = 198 + 17 * ((i * 0.7549) % 1)
    // The edge swings in towards both ends.
    if (x > 34.2 - 0.09 * (z - 206) ** 2) continue
    const h = 2.35 + 0.35 * (1 - q) + 0.45 * Math.sin(i * 3.7)
    mass.push({
      x,
      y: 0.1,
      z,
      size: 1.25 + 0.25 * Math.sin(i * 2.1),
      height: h / 1.05,
      turn: i * 2.4,
      colour: [0xc6d3b4, 0xb3c4a2, 0xd2d4b2][i % 3],
    })
  }
  grow('privet', mass)
  bookshopPlants()
}
// Round the pavilion of Crès. The south side is read through the camera of the ministry's
// photograph 00158918: five small firs before the wall, a low bush in flower at the kerb and
// dark shrubs that rise behind it. The shrubs of the north side stand where plan IV draws them.
function bookshopPlants() {
  for (const [x, z, h] of [
    [11.85, 211.95, 0.95],
    [12.25, 212.35, 1.05],
    [12.7, 212.85, 0.9],
    [13.1, 213.2, 1.1],
    [13.6, 213.6, 1],
  ])
    conifer(x, z, 0.36, h, 0.1)
  conifer(14.7, 213.9, 0.55, 2.05, 0.1)
  conifer(15.7, 213.7, 0.6, 2.4, 0.1)
  for (const [x, z, r, h] of [
    [15.3, 214.6, 0.7, 1.7],
    [16.7, 214.5, 1, 2.9],
    [18.2, 214.1, 1, 3.3],
    [19.9, 214.6, 1.2, 4.1],
    [21.6, 214, 1.1, 3.4],
    [23.3, 214.4, 1.1, 2.9],
    [17.6, 215.3, 0.7, 1.4],
    [15.8, 196.9, 0.55, 1.2],
    [17.5, 196.9, 0.6, 1.5],
    [18.2, 195.8, 0.6, 1.7],
    [18.7, 197, 0.65, 1.6],
    [20.5, 196.6, 0.7, 2],
    [22.4, 196.2, 0.9, 2.4],
    // Round the walled lawn at the back.
    [22.6, 198.1, 0.8, 1.9],
    [24.2, 195.6, 0.9, 2.3],
    [25, 197.6, 0.9, 2.1],
    [26.6, 195.6, 0.9, 2.5],
    [28, 197.6, 0.8, 2.1],
    [24.6, 199.6, 0.7, 1.5],
    [30.6, 199.8, 0.7, 1.9],
    [24.3, 211.3, 0.7, 1.7],
    [25.4, 213.4, 0.9, 2.3],
    [27.4, 213.3, 0.9, 2.5],
    [29.2, 212.6, 0.8, 2.2],
    [30.6, 211.2, 0.7, 2],
  ])
    bush(x, z, r, h, 0.1)
  // Flowers in the stepped wall behind the shop, A45532S.
  const { l, half, low, steps } = shopBack
  for (let z = -half + 0.5; z < half - 0.4; z += 0.42)
    mound(l + 0.52, shopAxis + outer.Crès.z + z, 0.22, { y: low - 0.1, rim: low, rise: 0.2, drop: 0.1, flowers: 'pale' })
  for (let z = 0.3 - steps[2][0]; z < steps[2][0] - 0.2; z += 0.42)
    mound(shopBack.in - 0.5, shopAxis + outer.Crès.z + z, 0.22, { y: 4.27, rim: 4.4, rise: 0.46, drop: 0.05, flowers: 'pale' })
  // And on the porches, before the steps.
  for (const s of [-1, 1])
    for (const [x, v] of [
      [22.3, 5.4],
      [21.85, 5.85],
    ])
      mound(x, shopAxis + outer.Crès.z + s * v, 0.2, { y: 3.8, rim: 3.86, rise: 0.22, drop: 0.05, flowers: 'pale' })
  mound(10.4, 215.3, 0.95, { y: 0.1, rise: 0.62, flowers: 'white' })
  mound(11.35, 215.75, 0.7, { y: 0.1, rise: 0.5, flowers: 'white' })
  // The round tubs under the three noses, loosely filled.
  for (const w of wedges) {
    const [x, z] = [w.nose + 0.3, w.at + outer.Crès.z]
    mound(x, z, tub - 0.14, { y: 0.14, rim: 0.215, rise: 0.4, drop: 0.12, flowers: 'white' })
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.5 + (i + 0.5) / 5)
      bush(x + 0.62 * Math.cos(a), z + 0.62 * Math.sin(a), 0.26, 0.62 + 0.13 * Math.sin(i * 2.7 + z), 0.13, true)
    }
  }
}
function roses() {
  for (const [k, { x, z, w, d }] of roseBeds.entries()) {
    const s = k ? -1 : 1
    const line = Array.from({ length: 48 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / 24,
        c = Math.cos(a),
        v = Math.sin(a)
      const q = (Math.abs(c) ** 7 + Math.abs(v) ** 7) ** (-1 / 7)
      return [x + (w / 2) * c * q, z + (d / 2) * v * q]
    })
    apron('maitrise-rose-lawn-' + k, line, 0.025)
    maitriseBank({ x, z, w, d }, s)
  }
}
// One deep mass of shrubs, chest high, with grass before it for the chairs.
// A47095 and plate 193.
function shrubbery() {
  roses()
  figureGround()

  apron('maitrise-front-plot', ragged(trimmed(frontPlot, 0)), 0.025, frontTurf)
  apron('maitrise-point-lawn', ragged(trimmed(pointLawn, 0)), 0.025, pointTurf)
  const plants: Seedling[] = []
  let k = 0
  for (let px = 26.8; px < 35.9; px += 0.46)
    for (let pz = 239.7; pz < 247.1; pz += 0.46) {
      k++
      const jx = px + 0.24 * Math.sin(k * 12.9),
        jz = pz + 0.24 * Math.sin(k * 7.7 + 2)
      if (!inFrontShrubs(jx, jz)) continue
      // East of the porch steps only a knee-high bush stands, so the steps show.
      const low = jx > 34.6 - 0.13 * (jz - 242.5)
      const near = inFrontShrubs(jx, jz, -0.55)
      const h = (low ? 0.5 : near ? 1.08 : 0.9) + 0.17 * Math.sin(k * 3.1) + 0.12 * Math.sin(jx * 1.9)
      plants.push({
        x: jx,
        y: 0.03,
        z: jz,
        size: 0.92 + 0.14 * Math.sin(k * 5.3),
        height: h / 1.3,
        turn: k * 2.4,
        colour: [0xe2ecd2, 0xe6e0c8, 0xcfdcc4][k % 3],
      })
    }
  grow('thicket', plants)
}
// Called in the same frame as the pavilion. The terrace coordinates
// retain the measured separation from gallery 50 in the district grid.
export function maitriseTrim() {
  for (const s of both) {
    planter(-9.72, 3.72 * s, 0)
    // Its west face stands 0.3 m from the corner of the porch in A47095.
    planter(-3.22, 9.72 * s, 0, s < 0)
  }
  group(-maitriseAt.x, 0, -maitriseAt.z, 0, () => {
    terraceWorks()
    fountainBlock()
    maitriseFigure()
    planting()
  })
}
