import { farBank } from './model.ts'
import { landEast, southTurn } from './bridgeSurvey.ts'
import * as T from 'three'
import { both, box, group, relief, stone, trim, drum } from './kit'

const limestone = 0xcbbba3
const grade = (b: number) => 1.94 - 0.00029 * b * b
const spans = [25, 28, 31, 28, 25]

// The small turned balusters repeat between the square uprights. At
// 90–450 metres a common four-ring profile carries the silhouette.
function balusters() {
  const p: number[] = [],
    idx: number[] = []
  for (let k = 0; k < 10; k++) {
    const start = p.length / 3
    for (const [y, r] of [
      [0.16, 0.104],
      [0.5, 0.143],
      [0.85, 0.069],
      [1.121, 0.124],
    ]) {
      const offset = p.length / 3
      for (let j = 0; j < 4; j++) {
        const angle = j * Math.PI * 0.5
        p.push((k - 4.5) * 0.5 + r * Math.cos(angle), y, r * Math.sin(angle))
        if (offset > start) {
          const a = offset + j,
            b = offset + ((j + 1) % 4)
          idx.push(a - 4, a, b, b, b - 4, a - 4)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function arcade() {
  const p = new T.Shape()
  p.moveTo(-77.5, -9)
  let a = -74.5
  for (const width of spans) {
    // Circular segment rise = span/8 gives radius = 17*span/16.
    const r = (17 * width) / 16,
      middle = a + width / 2
    p.lineTo(a, -9)
    for (let i = 0; i <= 10; i++) {
      const d = (i / 10 - 0.5) * width
      p.lineTo(middle + d, grade(middle) - 2.35 - r + Math.sqrt(r * r - d * d))
    }
    p.lineTo(a + width, -9)
    a += width + 3
  }
  p.lineTo(77.5, -9)
  for (let i = 5; i >= -5; i--) p.lineTo(i * 15.5, grade(i * 15.5))
  return new T.ExtrudeGeometry(p, { depth: 13.35, bevelEnabled: false })
}

// Approximate the pre-widening silhouette, including the projecting
// ledge and deep platforms over the paired engaged columns.
export function concorde() {
  group(444.8, 0, 0, -68.296, () => {
    relief('concorde', arcade, 0, 0, -6.675, 1, 1, 1, limestone)
    for (const hand of both) {
      for (let i = -5; i < 5; i++) {
        const a = i * 15.5,
          h = grade(a),
          next = grade(a + 15.5)
        const strip = (y: number, z: number, height: number, depth: number, c: number) =>
          box(
            a + 7.75,
            (h + next) / 2 + y,
            hand * z,
            15.54,
            height,
            depth,
            c,
            0,
            0,
            Math.atan2(next - h, 15.5),
          )
        strip(-0.95, 6.78, 0.24, 0.63, stone)
        strip(-0.73, 6.86, 0.45, 0.68, 0x8a7969)
        strip(-0.32, 7, 0.36, 1.4, stone)
        strip(0.025, 7.05, 0.29, 0.61, stone)
        strip(0.968, 7.05, 0.3, 0.66, trim)
      }
      for (const b of [-48, -17, 17, 48]) {
        const y = grade(b)
        drum(b, -9, hand * 6.77, 1.42, 7.45 + y, stone, 10)
        drum(b, y - 1.65, hand * 6.77, 1.41, 0.53, limestone, 10, 1.16)
        box(b, y - 1.23, hand * 7.45, 3.59, 0.41, 2.57, stone)
        box(b, y - 0.84, hand * 7.35, 3.36, 0.61, 2.26, 0x89735a)
        box(b, y - 0.31, hand * 7.45, 3.74, 0.36, 2.72, stone)
        box(b, y + 0.01, hand * 7.44, 3.29, 1.23, 2.27, trim)
      }
      let a = -74.5
      for (const width of spans) {
        const pitch = width / 5
        for (let j = 0; j < 5; j++) {
          const b = a + (j + 0.5) * pitch
          relief('concorde-rail', balusters, b, grade(b), hand * 7.05, (pitch - 0.72) / 5, 1, 1, trim)
          if (j) box(a + j * pitch, grade(a + j * pitch) + 0.2, hand * 7.05, 0.8, 0.93, 0.58, trim)
        }
        a += width + 3
      }
      for (const sign of both) box(sign * 75.88, grade(75.88) + 0.02, hand * 7.04, 3.3, 1.22, 1.01, trim)
    }
  })
}

// Corners of the street over the north bank here, in site metres. The surveyed
// city begins 72 m north of the river's axis.
export function northCorner(): [x: number, z: number][] {
  const [across, down] = [1 / Math.hypot(1, 0.1), 0.1 / Math.hypot(1, 0.1)]
  const line = [...northLine().map(([x, d]) => [x, d - 0.6]), [landEast, -15.7], [406, -15.7]]
  return line.map(([x, d]) => [x * across + d * down, d * across - x * down - 56])
}
const northLine = () => [
  [406, 0.33 - farBank.back],
  [464.8, 30.55],
  [477.84, 37.29],
  [landEast, 38.4],
]

// Beyond the east edge of the walk, taper the present banks into the
// bridge seat. Coordinates are along the wall and toward the south.
// Beyond the surveyed crossing only the channel envelope is implied.
export function bend(side: number, scene: T.Scene, bank: T.Material, tone: number) {
  const south = side > 0
  const line = south
    ? [
        [southTurn, -0.33],
        [389, 44],
        [405, 50],
        [407.36, 51.22],
        [420.38, 57.97],
        [landEast, 88.8],
      ]
    : northLine()
  const back = south ? 112 : -1.15 - farBank.back
  const q = line.map(([x, d]) => new T.Vector2(x, -d))
  q.push(new T.Vector2(landEast, -back), new T.Vector2(line[0][0], -back))
  const plan = new T.Shape(q)
  const opening = south ? 4 : 2
  // Keep the top material continuous with the rest of the upper walk.
  relief(
    'bend' + side,
    () => {
      const p: number[] = []
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [X, Z] = line[i]
        const a = [x, -10, z],
          b = [x, -0.012, z],
          c = [X, -0.012, Z],
          d = [X, -10, Z]
        if (south) p.push(...a, ...b, ...c, ...a, ...c, ...d)
        else p.push(...a, ...c, ...b, ...a, ...d, ...c)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      g.computeVertexNormals()
      return g
    },
    0,
    0,
    0,
    1,
    1,
    1,
    0xb9a482,
  )
  if (south)
    relief(
      'concorde-apron',
      () => {
        const apron = new T.Shape([
          new T.Vector2(southTurn, 0.33),
          new T.Vector2(389, -30.6),
          new T.Vector2(404, -38.1),
          new T.Vector2(404, -50),
          new T.Vector2(389, -45),
        ])
        return new T.ExtrudeGeometry(apron, { depth: 3.15, bevelEnabled: false }).rotateX(-Math.PI / 2)
      },
      0,
      -9,
      0,
      1,
      1,
      1,
      limestone,
    )
  const top = new T.ShapeGeometry(plan).rotateX(-Math.PI / 2)
  const surface = new T.InstancedMesh(top, bank, 1)
  surface.setMatrixAt(0, new T.Matrix4().makeRotationY(Math.atan(0.1)).setPosition(0, -0.012, side * 56))
  surface.setColorAt(0, new T.Color(tone))
  surface.receiveShadow = true
  scene.add(surface)
  for (let j = 1; j < line.length; j++) {
    if (j === opening) continue
    const [x, z] = line[j - 1],
      [end, d] = line[j],
      angle = Math.atan2(d - z, end - x)
    const n = Math.hypot(end - x, d - z)
    const edge = (offset: number, y: number, h: number, w: number, c: number) =>
      box(
        (x + end) / 2 - offset * side * Math.sin(angle),
        y,
        (z + d) / 2 + offset * side * Math.cos(angle),
        n + 0.15,
        h,
        w,
        c,
        (angle * 180) / Math.PI,
      )
    edge(0.33, -0.12, 1.1, 0.53, stone)
    edge(0.18, -0.42, 0.32, 0.75, limestone)
    edge(0.33, 0.92, 0.13, 0.64, trim)
    // Horizontal relief where the bank recedes to the low landing.
    if (south && j < opening) {
      edge(0.01, -0.78, 0.24, 0.34, stone)
      edge(0.02, -5.61, 0.28, 0.33, limestone)
    }
  }
}
