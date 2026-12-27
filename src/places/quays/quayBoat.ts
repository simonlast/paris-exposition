import { mast } from '../../kit/flags/mast.ts'
import { bowSeat } from './bowSeat.ts'
import { canopy, deckThickness, meshGuard, milk, panel } from './boatParts.ts'
import { caneChair, flowerBoat, redDeck } from './flowerBoat.ts'
import { quayGeraniums, quayIvy, sprayBoxes } from '../../plants/planter.ts'
import { launch } from '../river/launch.ts'
import { sternGallery } from './sternGallery.ts'
import { carnationDrop, carnationSides } from '../../plants/carnations.ts'
import { blueTerrace, risers, stage, thinSpray, tub } from './blueTerrace.ts'
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, box, beam, drum, oval, relief, finish, both } from '../../kit/kit.ts'
import { berth, type Place } from '../../world/model.ts'
import { waterLevel } from '../../renderer/riverCamera.ts'

// The three Poiret barges in A73764X. Work in metres above the water,
// +x toward the bridge, +z toward the left bank. Colours are estimates.
const iron = 0x536062,
  navy = 0x3f4960
const halfBeam = 2.5
// Metres from the abutment wall to the edge moulding, inferred from
// the registered waterlines and quay landings. The eastern strip differs.
// The blue boat retains the June crossing. Beyond the next break
// A47104S places the stone edge about half a metre off the origin.
export const blueCoping = 3.1
export const poiretCoping = 0.315

// One continuous taper between the blue landing and the fourth
// post past the white gangway. The June rail and September landing
// constrain the ends but the intermediate profile is inferred.
export const edgeKnots = [-156, -144, -83.02, -63.2] as const
export function westEdge(a: number) {
  const [west, red, white, blue] = edgeKnots
  const t = Math.min((a - west) / (red - west), (blue - a) / (blue - white))
  return -T.MathUtils.lerp(blueCoping, poiretCoping, T.MathUtils.clamp(t, 0, 1))
}

// The stern of the blue barge is a flat curve, about a metre and a half deep.
const blunt = 0.55

// Round the ends with a slight flare out of the water. The superstructure
// is independent, so the window reveals can recede behind its outer skin.
function hull(waist = halfBeam, long = 15) {
  const shape = new T.Shape()
  const r = halfBeam
  // Behind a painted wall the side draws in as far as the foot of the stairs.
  const steps = waist < r ? [2.55] : []
  shape.moveTo(-long, -waist)
  for (const x of steps) shape.lineTo(x, -waist).lineTo(x, -r)
  shape.lineTo(long, -r)
  shape.absarc(long, 0, r, -Math.PI / 2, Math.PI / 2, false)
  for (const x of steps) shape.lineTo(x, r).lineTo(x, waist)
  shape.lineTo(-long, waist)
  shape.absellipse(-long, 0, waist < r ? r * blunt : r, waist, Math.PI / 2, Math.PI * 1.5, false, 0)
  const g = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 5 })
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < 0.5) pos.setXYZ(i, pos.getX(i) * 0.965, 0, pos.getZ(i) * 0.88)
  }
  g.computeVertexNormals()
  return g
}

// A47155S. Under the painted wall the blue barge shows weathered planks and a
// projecting ledge, down to the water, on the lines of the hull.
function strake() {
  // The painted wall hangs in front of the hull, so only the rounded ends show.
  const cut = 2.55
  const swing = Math.acos(0.35 / halfBeam)
  const course = (low: number, high: number, out: number) => {
    const r = halfBeam + out
    const prow = new T.Shape()
    prow.moveTo(cut, -r)
    prow.lineTo(15, -r)
    prow.absarc(15, 0, r, -Math.PI / 2, Math.PI / 2, false)
    prow.lineTo(cut, r)
    const stern = new T.Shape()
    stern.absellipse(-15, 0, r * blunt, r, Math.PI - swing, Math.PI + swing, false, 0)
    const g = new T.ExtrudeGeometry([prow, stern], {
      depth: high - low,
      bevelEnabled: false,
      curveSegments: 8,
    })
    return g.rotateX(-Math.PI / 2).translate(0, low, 0)
  }
  const g = mergeGeometries([
    course(-0.12, 0.13, 0.012),
    course(0.14, 0.29, 0.024),
    course(0.3, 0.45, 0.018),
    course(0.46, 0.545, 0.07),
  ])!
  g.clearGroups()
  return g
}

function rails(left: number, right: number, z: number, y: number) {
  const n = Math.round((right - left) / 2.7),
    pitch = (right - left) / n
  for (let j = 0; j <= n; j++) {
    const x = left + j * pitch
    box(x, y, z, 0.053, 0.99, 0.053, milk)
    // Straight four-sided rails share the box batch. Turn the square
    // section a quarter of a right angle to preserve the 13 mm radius.
    const d = 0.013 * Math.SQRT2
    if (j < n)
      for (const h of [0.48, 0.91])
        box(x + pitch / 2, y + h - d / 2, z, pitch, d, d, milk, 0, Math.PI / 4)
  }
}

// A47104S. Six curved courses cross the radiating lattice and continue
// into the next bay. Keep both lower returns at the level of the sill.
const sill = 0.82
// A73764X, x1800–2020 y1190–1310. The river face resolves ten bays.
// Keep both ends fixed and use the same spacing on the quay face.
const bays = 10
const pitch = 2.26
const width = bays * pitch
const bayScale = pitch / 2.04
function arch() {
  const shape = new T.Shape()
  shape.moveTo(-1.02, 0)
  shape.lineTo(-0.77, 0)
  shape.absarc(0, 0, 0.77, Math.PI, 0, true)
  shape.lineTo(1.02, 0)
  shape.lineTo(1.02, (2.55 - sill) / bayScale)
  shape.lineTo(-1.02, (2.55 - sill) / bayScale)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false, curveSegments: 8 })
}

// Amours. A73764X puts the ends of its straight sides and their windows, and the
// photograph from the air its gangways, one just past each end of the arches.
const outer = 17.54
const porthole = 16.1
const landings = [-12.1, 12.25]
const halfGate = 0.75
const quayRuns = [
  [-outer + 0.09, landings[0] - halfGate],
  [landings[0] + halfGate, landings[1] - halfGate],
  [landings[1] + halfGate, outer - 0.09],
]
// The flower box is open at the gangways, so each side has a sky of its own: the
// river side below, the quay side 2.56 m above it, at 100 texels a metre.
export const amoursMap = { start: -17.6, width: 35.2, rise: 2.56, foot: 0.58, height: 4.58 }
function cabinWalls(deck: number) {
  const parts: T.BufferGeometry[] = []
  const unit = arch().scale(bayScale, bayScale, 1)
  // The arch closes against the dark cabin at z=2.24, slab at y=2.55,
  // continuous sill at .82 and its neighbours. Keep both outer ends.
  for (let j = 0; j < bays; j++) {
    const { normal } = unit.attributes
    const indices: number[] = []
    for (let i = 0; i < normal.count; i += 3) {
      if (normal.getZ(i) < -0.999) continue
      if (Math.abs(normal.getY(i)) > 0.999) continue
      if (j > 0 && normal.getX(i) < -0.999) continue
      if (j < bays - 1 && normal.getX(i) > 0.999) continue
      indices.push(i, i + 1, i + 2)
    }
    unit.setIndex(indices)
    parts.push(unit.toNonIndexed().translate((j - (bays - 1) / 2) * pitch, sill, 2.24))
  }

  // The flat panels flanking both end windows receive the same light
  // as the arch faces. All are flush at z = 2.48 m.
  for (const side of both) {
    function board(x: number, y: number, w: number, h: number) {
      parts.push(new T.BoxGeometry(w, h, 0.11).toNonIndexed().translate(side * x, y + h / 2, 2.425))
    }
    const [near, far] = [porthole - 0.44, porthole + 0.44]
    board((width / 2 + near) / 2, 0.58, near - width / 2, deck - 0.68)
    board((far + outer - 0.02) / 2, 0.58, outer - 0.02 - far, deck - 0.68)
    board(porthole, 1.76, 0.88, deck - 1.87)
    board(porthole, 0.58, 0.88, 0.14)
  }
  const front = mergeGeometries(parts)
  const back = front.clone().rotateY(Math.PI)
  for (const wall of [front, back]) {
    const { position, uv } = wall.attributes
    for (let i = 0; i < position.count; i++) {
      uv.setXY(
        i,
        (position.getX(i) - amoursMap.start) / amoursMap.width,
        (position.getY(i) - amoursMap.foot + (wall === front ? amoursMap.rise : 0)) / amoursMap.height,
      )
    }
  }
  const wall = mergeGeometries([front, back])
  wall.name = 'Amours arch'
  return wall
}

function trellis() {
  const v: number[] = []
  const n = 16
  function ribbon(a: number, b: number, r: number, R: number, radial: boolean) {
    // Cant each fillet into the painted surface along one edge.
    const z = radial ? 0.008 : 0.004
    const p = (t: number, d: number) => [
      // Keep the 1.30 m outer course clear of the adjacent opening.
      // Its limiting horizontal radius is 2.04 - 0.77 in this master bay.
      Math.cos(t) * (0.777 + (d - 0.777) * 0.93),
      Math.sin(t) * d,
      (radial ? t === a : d === r) ? -0.0003 : z,
    ]
    v.push(...p(a, r), ...p(a, R), ...p(b, R), ...p(a, r), ...p(b, R), ...p(b, r))
  }
  for (let i = 0; i <= n; i++) {
    const a = (i * Math.PI) / n
    ribbon(a - 0.009, a + 0.009, 0.777, 1.3, true)
    if (i === n) break
    for (let k = 0; k < 6; k++) {
      const r = 0.778 + k * 0.1
      ribbon(a, a + Math.PI / n, r, r + 0.017, false)
    }
  }
  // Narrow bevel just inside the opening, attaching the backing to the reveal.
  for (let j = 0; j < n; j++) {
    const point = (k: number, outer: boolean) => [
      Math.cos((k * Math.PI) / n) * (outer ? 0.771 : 0.732),
      Math.sin((k * Math.PI) / n) * (outer ? 0.771 : 0.732),
      outer ? -0.183 : -0.241,
    ]
    const a = point(j, false),
      b = point(j, true),
      c = point(j + 1, true),
      d = point(j + 1, false)
    v.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  return panel(v, 'amours-trellis')
}

function guard(left: number, right: number, z: number, deck: number) {
  const count = Math.round((right - left) / 2.7)
  const pitch = (right - left) / count
  for (let j = 0; j <= count; j++) {
    const x = left + j * pitch
    box(x, deck, z, 0.04, 0.99, 0.04, milk)
    if (j < count) relief('amours-net', meshGuard, x, deck + 0.173, z, pitch, 1, 1, 0xe4dcc8)
  }
  for (const h of [0.157, 0.779, 0.971])
    box((left + right) / 2, deck + h, z, right - left, 0.029, 0.04, milk)
}

// Lobed apron under the narrow end window in A47104S and A73764X.
function apron() {
  const v: number[] = []
  // Lean over the outer edge of the hull before starting the teeth.
  // Continuous seat at y=.58, then five points on each straight end.
  v.push(
    -1.4,
    0.097,
    -0.041,
    -1.4,
    0.009,
    0,
    1.4,
    0.009,
    0,
    -1.4,
    0.097,
    -0.041,
    1.4,
    0.009,
    0,
    1.4,
    0.097,
    -0.041,
  )
  for (let i = 0; i < 10; i++) {
    const x = (i - 5) * 0.28
    const y = i % 2 ? -0.24 : -0.055
    v.push(
      x,
      0.009,
      0,
      x,
      y,
      0,
      x + 0.28,
      -0.295 - y,
      0,
      x,
      0.009,
      0,
      x + 0.28,
      -0.295 - y,
      0,
      x + 0.28,
      0.009,
      0,
    )
  }
  return panel(v, 'amours-apron')
}

// A47104S. The lower edge of the box rises over each fan. Extrude
// through the cabin face by 57 mm to seat the full length, keeping
// the upper planting bed level and clear of the gangway.
function trough(runs: number[][], side: number) {
  const n = 16
  const lower = (x: number) =>
    Math.abs(x) < width / 2
      ? 2.11 + 0.093 * (1 - Math.cos((2 * Math.PI * (x + width / 2)) / pitch))
      : 2.11
  const shapes = runs.map(([start, end]) => {
    const shape = new T.Shape()
    shape.moveTo(start, 2.357)
    shape.lineTo(start, lower(start))
    for (let i = 0; i <= bays * n; i++) {
      const x = (i / n) * pitch - width / 2
      if (x > start && x < end) shape.lineTo(x, lower(x))
    }
    shape.lineTo(end, lower(end))
    shape.lineTo(end, 2.357)
    shape.closePath()
    return shape
  })
  const g = new T.ExtrudeGeometry(shapes, { depth: 0.32, bevelEnabled: false })
  // Only the back, inside the arch wall, is fully hidden.
  const indices: number[] = []
  for (let i = 0; i < g.attributes.normal.count; i += 3)
    if (side * g.attributes.normal.getZ(i) > -0.999) indices.push(i, i + 1, i + 2)
  g.setIndex(indices)
  const shell = g.toNonIndexed()
  shell.name = 'amours-trough'
  return shell.translate(0, 0, -0.16)
}

// A45420S x1735–1980 and A73764X x1740–1950. Ten shallow pale
// ovals above a pair of low returns. Exact depth and use are unresolved.
function dish() {
  const v: number[] = []
  const steps = 12
  function rim(i: number, y: number) {
    const a = (2 * Math.PI * i) / steps
    return [0.47 * Math.sin(a), y, 0.47 * Math.cos(a)]
  }
  for (let i = 0; i < steps; i++) {
    const a = rim(i, 0.078),
      b = rim(i + 1, 0.078),
      c = rim(i + 1, 0.112),
      d = rim(i, 0.112)
    v.push(0, 0, 0, ...b, ...a, ...a, ...b, ...c, ...a, ...c, ...d, 0, 0.046, 0, ...d, ...c)
  }
  return panel(v, 'Poiret basin')
}

// A73764X x2010–2135 and A45420S x1620–1740. Return the
// scalloped white face over the rounded ends of the darker hull.
function roundEnd() {
  const v: number[] = []
  function p(i: number, y: number) {
    const a = Math.PI * (i / 20 - 0.5)
    return [2.517 * Math.cos(a), y, 2.517 * Math.sin(a)]
  }
  for (let i = 0; i < 20; i++) {
    const a = p(i, 2.7),
      b = p(i + 1, 2.7),
      c = p(i + 1, i % 2 ? 0.525 : 0.34),
      d = p(i, i % 2 ? 0.34 : 0.525)
    v.push(...d, ...a, ...b, ...d, ...b, ...c, 0, 2.7, 0, ...b, ...a)
  }
  const g = panel(v, 'Poiret rounded end')
  const { position, normal } = g.attributes
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(normal.getY(i)) < 0.95)
      normal.setXYZ(i, position.getX(i) / 2.517, 0, position.getZ(i) / 2.517)
  }
  return g
}

// A45420S x1700–1800. Four pale curved arms have dark tips.
// Their use and the distance off the face cannot be established.
function curvedArm() {
  const p = new T.CubicBezierCurve3(
    new T.Vector3(0, 0, 0),
    new T.Vector3(0.07, 0.15, -0.115),
    new T.Vector3(-0.18, 0.24, -0.37),
    new T.Vector3(-0.18, -0.12, -0.36),
  )
  const g = new T.TubeGeometry(p, 7, 0.018, 3)
  g.name = 'Poiret arm'
  return g
}
function riverFrame() {
  for (const x of [13.03, 11.3, 9.04, 6.78]) {
    relief('poiret-arm', curvedArm, x, 1.91, -2.458, 1, 1, 1, 0xb3afa5)
    drum(x - 0.18, 1.686, -2.818, 0.044, 0.126, iron, 6)
  }
  const z = -4.42
  const pipe = 0x514b3f
  const span = 21.8
  for (const x of both) {
    box((x * span) / 2, 0.12, (z - 2.26) / 2, 0.042, 0.042, -2.26 - z, pipe)
    box(x * (span / 2 - 0.16), 0.12, (z + 0.57 - 2.26) / 2, 0.038, 0.036, -2.83 - z, pipe)
  }
  box(0, 0.115, z, span + 0.04, 0.062, 0.061, pipe)
  box(0, 0.115, z + 0.57, span - 0.29, 0.05, 0.047, pipe)
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * pitch
    box(x, 0.16, z, 0.056, 0.21, 0.056, pipe)
    box(x, 0.134, z + 0.285, 0.034, 0.032, 0.555, pipe)
    relief('poiret-basin', dish, x, 0.36, z, 1, 1, 1, 0xd3cdb4)
  }
}

function archedCabin(y: number) {
  relief('boat-arch', () => cabinWalls(y), 0, 0, 0, 1, 1, 1, milk)
  box(0, 0.58, 0, width, y - 0.62, 4.48, 0x554b40)
  for (const side of both) {
    group(0, 0, 0, side > 0 ? 0 : 180, () => {
      box(0, 0.58, 2.375, width, sill - 0.58, 0.284, milk)
      // All ten windows are open on the river side in the press photograph of
      // October 1925, and no flowers hang under them there or in A45420S.
      const quay = side > 0
      for (let j = 0; j < bays; j++) {
        const x = (j - (bays - 1) / 2) * pitch
        relief('boat-trellis', trellis, x, sill, 2.48, bayScale, bayScale, 1, 0x8f8776)
        if (quay && j % 2) box(x, sill, 2.23, 1.58 * bayScale, 0.8 * bayScale, 0.052, 0xf2ecde)
      }
      if (quay) quayIvy(-width / 2, width / 2, 0.366, 2.59)
    })
    // The plain end panels have one small recessed window apiece.
    const end = side * porthole
    const span = outer - width / 2
    const mid = side * (outer - span / 2)
    box(mid, 0.58, 0, span, y - 0.7, 4.77, 0x363735)
    box(side * (outer - 0.02), 0.58, 0, 0.04, y - 0.58, 5.034, milk)
    relief('poiret-round', roundEnd, side * outer, 0, 0, 1, 1, 1, milk, side > 0 ? 0 : 180)
    for (const face of both) {
      relief('amours-apron', apron, mid, 0.58, face * 2.517, span / 2.8, 1, 1, milk, face > 0 ? 0 : 180)
      for (const offset of both) {
        box(end + offset * 0.448, 0.699, face * 2.472, 0.038, 1.082, 0.033, iron)
        box(end, 1.22 + offset * 0.524, face * 2.472, 0.88, 0.038, 0.033, iron)
      }
    }
  }
}

// Fine grit on the deck and the treads of the blue boat, grey beside the white
// hull of its neighbour in A45420S.
const gravel = 0xb9b4aa
// The wall at the head of the stairs, x1078–1168 y1535–1790 of A45420S. A pale
// board with a door beside the steps, ruled with blue lines in crossing pairs.
// It narrows to a ledge that carries a lamp at the end of the flower boxes.
const doorHead = 2.21
const boards = [
  [1.35, 2.2, doorHead, 2.5],
  [2.05, 2.2, 0.07, doorHead],
  [2.2, 2.49, 0.07, 1.95],
]
function ruled() {
  const v: number[] = []
  const wide = 0.017
  for (const side of both)
    for (const [a, b, low, high] of boards)
      for (const slope of both)
        for (let j = -40; j < 40; j++)
          for (const twin of [0, 0.047]) {
            // The line z = c + slope * y, cut to the board.
            const c = j * 0.13 + twin
            const from = Math.max(low, slope > 0 ? a - c : c - b)
            const to = Math.min(high, slope > 0 ? b - c : c - a)
            if (to - from < 0.01) continue
            const lift = slope > 0 ? 0.002 : 0.003
            const corner = (y: number, w: number) => [
              lift,
              y,
              side * Math.min(b, Math.max(a, c + slope * y + w)),
            ]
            const quad = [
              corner(from, -wide / 2),
              corner(from, wide / 2),
              corner(to, wide / 2),
              corner(to, -wide / 2),
            ]
            if (side > 0) quad.reverse()
            for (const k of [0, 1, 2, 0, 2, 3]) v.push(...quad[k])
          }
  return panel(v, 'Poiret ruled boards')
}
// A round reflector with a deep bowl, open toward the visitor.
function reflector() {
  const g = new T.LatheGeometry(
    [
      [0, -0.075],
      [0.075, -0.05],
      [0.122, 0.01],
      [0.137, 0.045],
      [0.143, 0.05],
      [0.146, 0.04],
      [0.13, -0.005],
      [0.08, -0.07],
      [0, -0.095],
    ]
      .map(([r, y]) => new T.Vector2(r, y))
      .reverse(),
    24,
  )
  g.rotateZ(-Math.PI / 2)
  g.name = 'Poiret reflector'
  return g
}
function stairhead(x: number) {
  const face = x + 0.05
  finish('paint', () => {
    for (const side of both)
      for (const [a, b, low, high] of boards)
        box(x + 0.02, low, (side * (a + b)) / 2, 0.06, high - low, b - a, milk)
    relief('poiret-ruled', ruled, face, 0, 0, 1, 1, 1, 0x5c6fa0)
    for (const side of both) {
      box(x + 0.02, 1.95, side * 2.345, 0.1, 0.03, 0.33, milk)
      box(x - 0.01, 1.98, side * 2.36, 0.05, 0.1, 0.05, iron)
    }
  })
  finish('zinc', () => {
    for (const side of both)
      relief('poiret-reflector', reflector, x + 0.02, 2.18, side * 2.36, 1, 1, 1, 0xd9d6cc)
  })
}

function carnationCabin(left: number, right: number, y: number, planters: number[][]) {
  // At the stairhead both A45420S and PC26 show a full-height dark
  // recess under the edge of the landing. Keep the far end closed, since
  // neither view resolves the interior or establishes a through route.
  const gap = 0.76
  const span = right - gap - left
  box(left + span / 2, 0.58, 0, span, y - 0.58 - deckThickness, 4.52, 0x3a4144)
  box(right - gap / 2, 0.58, 0, gap, y - 0.58 - deckThickness, 3.56, 0x262b30)
  box(right - gap, 0.55, 0, 0.06, y - 0.68, 4.4, navy)
  box(left, 0.5, 0, 0.09, y - 0.61, 4.4, navy)
  box(right, 0.5, 0, 0.09, y - 0.61, 2.56, navy)
  // Behind the flowers a plain painted board rises to the edge of the deck.
  finish('paint', () => {
    for (const side of both) {
      box(left + (right - left) / 2, 1.9, side * 2.262, right - left, y - 0.1 - 1.9, 0.03, 0xaeb3b9)
      box(left + (right - left) / 2, y - 0.17, side * 2.285, right - left, 0.035, 0.03, milk)
    }
  })
  stairhead(right)
  carnationSides(right, planters)
}
// A73765X x398–575 y1162–1242. Narrow horizontal rails and two interior stays.
// One repeated part, with the ends of each bar buried in the receiving members.
function chairBack() {
  const vertices: number[] = []
  function bar(y: number, z: number, h: number, w: number) {
    const g = new T.BoxGeometry(h > w ? 0.009 : 0.014, h, w).toNonIndexed()
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      // Skip only the end faces of rails or stays.
      if (h > w ? Math.abs(g.attributes.normal.getY(i)) : Math.abs(g.attributes.normal.getZ(i))) continue
      const v = y + p.getY(i)
      vertices.push(v * 0.1 + 0.143 + p.getX(i), v, z + p.getZ(i))
    }
  }
  for (let i = 0; i < 8; i++) bar(0.521 + i * 0.052, 0, 0.021, 0.38)
  for (const s of both) bar(0.703, s * 0.066, 0.364, 0.012)
  return panel(vertices, 'Poiret slats')
}

type CafeSeat = number | [number, number, number]

function cafe(x: number, y: number, z: number, paint: number, seats: CafeSeat[]) {
  drum(x, y, z, 0.047, 0.7, paint, 6)
  drum(x, y + 0.7, z, 0.37, 0.036, 0xcdbaa1, 24)
  for (const seat of seats) {
    const angle = typeof seat === 'number' ? seat : seat[2]
    const a = (angle * Math.PI) / 180
    const [dx, dz] = typeof seat === 'number' ? [Math.cos(a) * 0.68, Math.sin(a) * 0.68] : seat
    group(x + dx, y, z + dz, angle, () => {
      box(0, 0.42, 0, 0.42, 0.037, 0.42, paint)
      for (const i of both) {
        beam(0.143, 0, 0.19 * i, 0.2326, 0.896, 0.19 * i, 0.027, 0.024, paint)
        beam(-0.195, 0, 0.19 * i, -0.17, 0.431, 0.19 * i, 0.027, 0.024, paint)
      }
      relief('poiret-slats', chairBack, 0, 0, 0, 1, 1, 1, paint)
    })
  }
}

// Rol 751. The shaft and paint sit just inside the 130 mm collar.
// The first and third posts wind in the opposite direction to the
// two against the quay. The third number is the stripe phase in
// radians. The fourth rotates the staggered spots in degrees.
const masts = [
  [13.58, -2.37, 2.1, -10],
  [13.58, 2.37, 2.64, 31],
  [17.68, -2.08, 2.03, -21],
  [17.68, 2.08, 1.3, 16],
]
// 751. The striped shaft is almost flush with the sleeve above.
// Set both core and stripe 10 mm into the hull top. A deeper post
// breaks through the flared hull below the deck.
const shaftRadius = 0.124
const shaftFoot = 0.59
const shaftHeight = 1.75 - shaftFoot

// Rol 751 resolves four staggered ranks of pale spots. PC26 shows the
// slight overhang and slim neck under each oval terminal. In metres above
// the striped shaft, one turned piece and its sixteen pale marks share a draw.
const cuffRadius = 0.13
const cuffHeight = 0.51
function standardHead() {
  const pos: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  // Keep the underside in the cuff by 3 mm. Duplicate the rim at changes
  // of section so the eave catches light separately from the shoulder.
  const circle = (r: number, y: number, slope: number) => {
    const start = pos.length / 3
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i * Math.PI) / 6
      pos.push(r * Math.sin(a), y + cuffHeight, r * Math.cos(a))
      normals.push(Math.sin(a) * Math.cos(slope), Math.sin(slope), Math.cos(a) * Math.cos(slope))
    }
    return start
  }
  const connect = (lo: number, hi: number, bottom = false, top = false) => {
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12
      if (!bottom) indices.push(lo + i, lo + j, top ? hi : hi + i)
      if (!top) indices.push(bottom ? lo : lo + j, hi + j, hi + i)
    }
  }
  connect(circle(0, -0.003, -Math.PI / 2), circle(0.16, -0.003, -Math.PI / 2), true)
  connect(circle(0.16, -0.003, -0.2), circle(0.164, 0.017, -0.2))
  let ring = circle(0.164, 0.017, 1.3)
  for (const [r, y, slope] of [
    [0.06, 0.053, 1.05],
    [0.031, 0.078, 0.45],
    [0.015, 0.154, 0.07],
    [0.019, 0.177, -0.34],
    [0.033, 0.202, -0.32],
    [0.036, 0.247, 0.05],
    [0.025, 0.291, 0.48],
  ]) {
    const next = circle(r, y, slope)
    connect(ring, next)
    ring = next
  }
  connect(ring, circle(0, 0.31, Math.PI / 2), false, true)

  // Each spot straddles exactly two of the sixteen facets, split along
  // their shared edge. Follow the drum with a small separation as on the shaft.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    for (let k = 0; k < 2; k++) {
      const centre = pos.length / 3
      const y = 0.098 + (2 * k + (i % 2)) * 0.102
      for (let j = -1; j < 12; j++) {
        const b = (j * Math.PI) / 6
        const x = j < 0 ? 0 : 0.047 * Math.sin(b)
        const z = cuffRadius + 0.00175 - Math.abs(x) * Math.tan(Math.PI / 16)
        pos.push(c * x + s * z, y + (j < 0 ? 0 : 0.051 * Math.cos(b)), c * z - s * x)
        const n = a + Math.atan2(x, z)
        normals.push(Math.sin(n), 0, Math.cos(n))
        if (j >= 0) indices.push(centre, centre + 1 + ((j + 1) % 12), centre + 1 + j)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret standard head'
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setIndex(indices)
  return g
}

function stripes() {
  const pos: number[] = [],
    normals: number[] = [],
    index: number[] = []
  const face = Math.PI / 6,
    half = 0.325
  // Small depth bias on the matching facets, not a measured thickness.
  const radius = shaftRadius + 0.00175
  for (const [x, z, phase] of masts) {
    // The riverward stripes reappear sooner. The unseen repeat count
    // is provisional. Both hands share measured slope and band width.
    const count = z < 0 ? 4 : 3,
      pitch = (2 * Math.PI) / count
    const span = -Math.sign(z) * 2.25 * shaftHeight
    for (let band = 0; band < count; band++) {
      const top = phase + pitch * band
      const bottom = top + span
      // Unroll one painted stripe. Split at both corners and at the
      // arrises of kit.drum's twelve facets to keep the film seated.
      const cuts = [top - half, top + half, bottom - half, bottom + half].sort((a, b) => a - b)
      const hi = cuts[3]
      for (let t = (Math.round(cuts[0] / face) + 0.5) * face; t < hi; t += face) cuts.push(t)
      cuts.sort((a, b) => a - b)
      for (const [i, t] of cuts.entries()) {
        const a = face * (Math.round(t / face) - 0.5)
        const u = (t - a) / face
        const angle = (f: (t: number) => number) => ((1 - u) * f(a) + u * f(a + face)) * radius
        const m = pos.length / 3
        for (const w of both) {
          const h = T.MathUtils.clamp((t - top) / span + (w * half) / Math.abs(span), 0, 1)
          pos.push(x + angle(Math.cos), 1.75 - h * shaftHeight, z + angle(Math.sin))
          normals.push(Math.cos(t), 0, Math.sin(t))
        }
        if (i > 1) index.push(m - 2, m, m - 1)
        if (i > 0 && i < cuts.length - 1) index.push(m, m + 1, m - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret shaft paint'
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setIndex(index)
  return g
}
// Rol x3450–3725. The two pale members end in dark open circles.
// The same annulus supplies both sizes and their shaded inner bore.
function bowTube() {
  const pos: number[] = [],
    normals: number[] = [],
    index: number[] = []
  const cross = [
    [-0.5, 1],
    [0.5, 1],
    [0.5, 0.75],
    [-0.5, 0.75],
  ]
  const n = 8
  for (const [j, [u, a]] of cross.entries()) {
    const [v, b] = cross[(j + 1) % 4]
    const axial = Math.sign(a - b),
      radial = Math.sign(v - u)
    const start = pos.length / 3
    for (let i = 0; i < n; i++) {
      const c = Math.cos((i * 2 * Math.PI) / n),
        s = Math.sin((i * 2 * Math.PI) / n)
      for (const [at, radius] of [
        [u, a],
        [v, b],
      ]) {
        pos.push(at, s * radius, c * radius)
        normals.push(axial, radial * s, radial * c)
      }
      const p = start + 2 * i,
        q = start + 2 * ((i + 1) % n)
      index.push(p, p + 1, q, q, p + 1, q + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret landing tube'
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g.setIndex(index)
}

function bowFittings(landing: number) {
  function tube(x: number, z: number, X: number, Z: number, radius: number) {
    const angle = (Math.atan2(Z - z, X - x) * 180) / Math.PI
    const length = Math.hypot(X - x, Z - z)
    for (const inner of [false, true]) {
      // Sink the bore 3 mm from both rims and overlap the outer wall.
      const r = inner ? radius * 0.76 : radius
      relief(
        'boat-bow-tube',
        bowTube,
        (x + X) / 2,
        landing + 0.1,
        (z + Z) / 2,
        inner ? length - 0.006 : length,
        r,
        r,
        inner ? 0x282724 : milk,
        angle,
      )
    }
  }
  tube(16.56, -0.79, 16.68, 0.83, 0.046)
  tube(15.74, 0.68, 16.627, 0.53, 0.028)
  // Back-projected centre lines from Rol x3380–3660. Resolve only
  // the loose returns on the deck. No inferred link to the end posts.
  function bight(points: number[][]) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [a, b] = points[i]
      const h = landing + 0.006 + (i % 2) * 0.001
      beam(x, h, z, a, h, b, 0.012, 0.016, 0x81705d)
    }
  }
  bight([
    [16.5, 0.29],
    [16.44, 0.5],
    [16.31, 0.75],
    [16.09, 0.98],
    [15.86, 1.11],
    [15.67, 1.15],
    [15.5, 1.12],
    [15.42, 1.03],
    [15.43, 0.96],
    [15.55, 0.9],
    [15.76, 0.87],
    [15.94, 0.79],
    [16.08, 0.63],
    [16.16, 0.49],
  ])
  bight([
    [16.39, 0.36],
    [16.34, 0.55],
    [16.24, 0.73],
    [16.06, 0.93],
    [15.86, 1.045],
    [15.69, 1.09],
    [15.58, 1.08],
    [15.56, 1.04],
    [15.67, 1],
    [15.88, 0.93],
    [16.04, 0.8],
    [16.17, 0.6],
    [16.24, 0.43],
  ])
  bight([
    [16.54, -0.84],
    [16.37, -0.88],
    [16.24, -0.8],
    [16.2, -0.66],
    [16.23, -0.51],
    [16.35, -0.4],
    [16.55, -0.32],
  ])
  // Small dark feet visible at each end and under the branch.
  for (const [x, z, h] of [
    [16.565, -0.72, 0.064],
    [16.675, 0.76, 0.064],
    [16.055, 0.627, 0.077],
  ])
    box(x, landing - 0.006, z, 0.12, h + 0.006, 0.08, 0x403b36)
}

const stairEdge = 5.293
const lightFace = 1.258

// Unused margins either end of the short blue deck's visibility row.
// Map the two sides independently, at the same scale as the deck.
export function lightMap(side: number) {
  return new T.Matrix4().set(0, side, 0, side * 12.4, -1, 0, 0, -4.1, 0, 0, side, -lightFace, 0, 0, 0, 1)
}

// Fit the landing into the gap between deck rows. Its top and the
// vertical stair lights use the same metric atlas and one opaque batch.
const landing = 0.86
export function bowMap() {
  return new T.Matrix4().set(1, 0, 0, -10, 0, 0, -1, -4, 0, 1, 0, -landing, 0, 0, 0, 1)
}

// The shadow in 751 near (3200,5270) fits a turned oval when projected
// onto the deck. Its depth and purpose are unknown. Close it at the hull.
function bowLanding(start: number, end: number, cap: boolean) {
  const halfWidth = cap ? 1.35 : 1.33
  const bottom = cap ? landing - 0.042 : 0.597
  const thickness = cap ? 0.042 : landing - 0.042 - bottom
  const edge = new T.Shape()
  edge.moveTo(start, -halfWidth)
  edge.lineTo(end, -halfWidth)
  edge.lineTo(end, halfWidth)
  edge.lineTo(start, halfWidth)
  edge.closePath()
  const opening = new T.Path()
  opening.absellipse(14.9, -0.37, 0.385, 0.21, 0, 2 * Math.PI, true, (-27 * Math.PI) / 180)
  edge.holes.push(opening)
  const g = new T.ExtrudeGeometry(edge, { depth: thickness, bevelEnabled: false, curveSegments: 16 })
  g.rotateX(-Math.PI / 2).translate(0, bottom, 0)
  const { position, normal, uv } = g.attributes
  const color = new T.Uint8BufferAttribute(position.count * 3, 3, true)
  const point = new T.Vector3(),
    shade = new T.Color()
  const chart = bowMap()
  uv.array.fill(0)
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    if (cap && normal.getY(i) > 0.99) {
      point.applyMatrix4(chart)
      uv.setXY(i, 0.5 + point.x / deckMap.width, 0.5 + point.y / deckMap.height)
      shade.setHex(0xc6c1b3)
    } else if (Math.abs(point.x - 14.9) < 0.5 && Math.abs(point.z - 0.37) < 0.5) {
      shade.setHex(0x65594f).multiplyScalar(0.06 + (0.94 * (point.y - 0.597)) / (landing - 0.597))
    } else shade.setHex(cap ? 0xc6c1b3 : 0x616d80)
    color.setXYZ(i, shade.r, shade.g, shade.b)
  }
  g.setAttribute('color', color)
  return g
}

function bowSurfaces(panels: readonly (readonly number[])[], start: number, end: number) {
  const g = mergeGeometries(
    panels.map(([a, b, bottom, top]) =>
      new T.BoxGeometry(b - a - 0.048, top - bottom - 0.042, 2 * lightFace).translate(
        (a + b) / 2,
        (bottom + top) / 2,
        0,
      ),
    ),
  )
  const { position, normal, uv } = g.attributes
  uv.array.fill(0) // buried ends
  const point = new T.Vector3()
  for (const side of both) {
    const toMap = lightMap(side)
    for (let j = 0; j < position.count; j++) {
      if (normal.getZ(j) !== side) continue
      point.fromBufferAttribute(position, j).applyMatrix4(toMap)
      uv.setXY(j, 0.5 + point.x / deckMap.width, 0.5 + point.y / deckMap.height)
    }
  }
  const color = new T.Uint8BufferAttribute(position.count * 3, 3, true)
  const dark = new T.Color(0x252a30)
  for (let i = 0; i < color.count; i++) color.setXYZ(i, dark.r, dark.g, dark.b)
  g.setAttribute('color', color)
  const surfaces = mergeGeometries([
    g.toNonIndexed(),
    bowLanding(start, end, false),
    bowLanding(start, end, true),
  ])
  surfaces.name = 'Poiret bow'
  return surfaces
}

// One panel for all 22 pairs of tubs. Every bar terminates inside
// a tub or rail. Keep the four exposed faces and omit the buried ends.
function stairGrille() {
  const parts: T.BufferGeometry[] = []
  function slat(x: number, y: number, z: number, run: number, slope: number, h: number, d: number) {
    const g = new T.BoxGeometry(run * Math.hypot(1, slope), h, d)
    g.setIndex(Array.from(g.index!.array.slice(12)))
    parts.push(g.rotateZ(Math.atan(slope)).translate(x, y, z))
  }
  for (const y of [0.0215, 0.2265]) slat(0, y, 0, 0.39, 0, 0.015, 0.016)
  for (const s of both) {
    for (let k = -2; k <= 2; k++) {
      const mid = k * 0.11
      const lo = Math.max(-0.19, mid - 0.102)
      const hi = Math.min(0.19, mid + 0.102)
      const x = (hi + lo) / 2
      slat(x, 0.124 + s * (x - mid), s * 0.006, hi - lo, s, 0.014, 0.013)
    }
  }
  const g = mergeGeometries(parts)
  g.name = 'Poiret stair grille'
  return g
}

function bow() {
  // Eleven planted treads between twelve risers on postcard PC26.
  // Rol x440–2555 resolves the lower eight nosings. At 2.70 m across
  // those give 0.907 m runs and leave a walk on each side (A45420S).
  const start = stairEdge - 3,
    steps = 11,
    end = 12.27,
    tread = (end - start) / steps,
    lip = 0.048
  const level = (i: number) => 2.57 - ((i + 1) * (2.57 - landing)) / (steps + 1)
  // The uninterrupted edge at Rol x2559–3810 is set slightly inboard
  // of the standards. Nothing beyond the visible platform is assumed.
  const front = 16.82
  box(14.9, 0.599, 0.37, 0.94, 0.005, 0.84, 0x201d1b)
  bowFittings(landing)
  // Rol 751. Back-project the four visible feet to the raised platform.
  // The near opening toward the stair reveals the lip under the arm.
  relief('bow-seat', bowSeat, 13.687, landing, 0.735, 1, 1, 1, 0xffffff, -93.5)
  relief('bow-seat', bowSeat, 13.566, landing, -0.06, 1, 1, 1, 0xffffff, 179)
  // The near rail ends at x2335 on Rol, by the bottom step on PC26.
  // Only the height, last posts and upper line resolve in the Rol view.
  for (const side of both) {
    const z = 2.417 * side
    const length = 11.26 - start
    for (let j = 0; j <= 9; j++) box(start + (j * length) / 9, 0.58, z, 0.041, 0.54, 0.041, iron)
    box(start + length / 2, 1.107, z, length + 0.044, 0.035, 0.052, iron)
    box(start + length / 2, 0.655, z, length + 0.044, 0.03, 0.053, iron)
  }
  // A45420S and PC26 resolve paired openings and a lower
  // single in the stair flanks. Confine each aperture to the first steps.
  const panels = [
    [start + 0.12, start + 1.67, 1.49, 2.08],
    [5.18, 5.82, 0.82, 1.69],
  ] as const
  relief('boat-bow', () => bowSurfaces(panels, end, front), 0, 0, 0, 1, 1, 1, 0xffffff)
  // Cut the openings through the stair supports. Opposite reveals
  // share a solid centre. Neither photo resolves the space behind them.
  const wall = (left: number, right: number, low: number, high: number) =>
    box((left + right) / 2, low, 0, right - left, high - low, 2.58, 0x9b9fa4)
  for (const [index, [a, b, bottom, top]] of panels.entries()) {
    const mid = (a + b) / 2
    const left = start + Math.floor((a - start) / tread) * tread
    const right = start + Math.ceil((b - start) / tread) * tread
    const lo = bottom - 0.023,
      hi = top + 0.023
    wall(left, right, 0.565, lo)
    wall(left, a - 0.024, lo, hi)
    wall(b + 0.024, right, lo, hi)
    for (const h of [bottom, top]) box(mid, h - 0.023, 0, b - a + 0.048, 0.046, 2.703, 0x66739a)
    // PC26 gives about 3–4 px of pale centre post including its
    // exposed edge. End the pale return after 44 mm and set the dark
    // closing face further behind it. Stop width and depth estimated.
    const posts = index === 0 ? [a, mid, b] : [a, b]
    // The inner stop continues along the sill, keeping the length
    // of visible light wood close to the visible edge of the post.
    box(mid, bottom + 0.015, 0, b - a - 0.052, 0.02, 2.61, 0x383a3b)
    for (const x of posts) {
      box(x, bottom + 0.019, 0, 0.048, top - bottom - 0.038, 2.696, 0x66739a)
      const l = x === a ? x - 0.02 : x - 0.036
      const r = x === b ? x + 0.02 : x + 0.036
      box((l + r) / 2, bottom + 0.02, 0, r - l, top - bottom - 0.04, 2.608, 0x383a3b)
    }
  }
  // Rol x825–1620. The leading strip rises one metre per metre.
  const pitch = 0.15
  for (const slope of both) {
    // The cut is measured from the bow floor. Each tread's upper lip
    // masks the ends, so only intersecting diagonals become beams.
    const floor = 0.595
    const extra = Math.ceil((level(0) - floor) / pitch)
    for (let j = -extra; j < (end - start) / pitch + extra; j++) {
      const axis = start + (j + 0.5) * pitch
      const height = (x: number) => floor + slope * (x - axis)
      let left = 0,
        right = 0
      function segment(left: number, right: number) {
        if (right - left < 0.014) return
        // A45420S shows both families alike, blue over a pale board.
        const raised = slope > 0
        const depth = raised ? 0.027 : 0.023
        for (const side of both) {
          const z = side * (1.289 + depth / 2)
          beam(left, height(left), z, right, height(right), z, depth, raised ? 0.02 : 0.018, 0x4a5a86)
        }
      }
      function strip() {
        // Clip the two lattice families to solid wood. Bury the ends
        // slightly inside the raised jambs and rails.
        let x = left
        for (const [a, b, bottom, top] of panels) {
          const y0 = axis + slope * (bottom - floor)
          const y1 = axis + slope * (top - floor)
          const lo = Math.max(a, Math.min(y0, y1))
          const hi = Math.min(b, Math.max(y0, y1))
          if (hi <= x || hi <= lo || lo >= right) continue
          segment(x, lo)
          x = hi
        }
        segment(x, right)
      }
      for (let i = 0; i < steps; i++) {
        const upper = axis + slope * (level(i) - lip - floor)
        const a = Math.max(start + i * tread, Math.min(axis, upper))
        const b = Math.min(start + (i + 1) * tread, Math.max(axis, upper))
        if (b <= a) continue
        if (a > right + 1e-6) {
          strip()
          left = a
        }
        right = b
      }
      strip()
    }
  }
  for (let i = 0; i < steps; i++) {
    const x = start + (i + 0.5) * tread
    const y = level(i)
    // The dark backing stops at the underside. Coplanar top faces flash
    // between blue and pale stone under even a small change in viewpoint.
    const opening = panels.find(([a, b]) => a < x + tread / 2 && b > x - tread / 2)
    wall(x - tread / 2, x + tread / 2, opening ? opening[3] + 0.023 : 0.565, y - lip)
    box(x, y - lip, 0, tread, lip, 2.7, gravel)
    // The risers are painted dark (A45420S).
    box(x + tread / 2 + 0.004, y - 0.142, 0, 0.012, 0.1, 2.6, 0x5a6069)
    for (const side of both) {
      // The two square pots on each side of the tread flank a short
      // crossed panel. Both faces are visible in A45420S and 751.
      const a = 1.21 * side
      relief('boat-grille', stairGrille, x, y, a, 1, 1, 1, 0xb4bbc1)
      for (const row of both) {
        const b = x + row * 0.3
        tub(b, y - 0.018, a, i * 3 + side + 2 * row + 5)
      }
    }
  }
  relief('boat-twist', stripes, 0, 0, 0, 1, 1, 1, 0xbec0be)
  // A73764X, x1565–1579. The spotted cuffs are cool above warmer stems.
  for (const [x, z, , bearing] of masts) {
    drum(x, shaftFoot, z, shaftRadius, shaftHeight, 0x78523f, 12)
    // drum() adds half a facet. Put its edge beneath the spot centres.
    group(x, 1.75, z, 180 / 16 - bearing, () => {
      drum(0, 0, 0, cuffRadius, cuffHeight, 0x727d93, 16)
      relief('boat-head', standardHead, 0, 0, 0, 1, 1, 1, milk, -180 / 16)
    })
  }
}
// A73764X shows overlapping red canopies on the white barge.
function terrace(y: number) {
  const rim = y + 1.68
  const radius = 0.88
  const z = -1.42
  // Keep an aisle free, 0.7 m wide between the backs of the chairs. The turned groups and mixed
  // paints on Amours are based on A45420S, with individual seats unlocated.
  for (const [j, x] of [6, 1.4, -3.2, -7.8, -12.4].entries()) {
    const setting = j % 3
    const outboard = [
      [12, 164, 266],
      [-25, 205],
      [-8, 147, 239],
    ]
    cafe(x, y, z, [0x92977e, iron, 0x9a7249][setting], outboard[setting])
    const inboard = [
      [-15, 200],
      [-28, 195],
      [-18, 187],
    ]
    cafe(x - 0.46, y, 1.24, setting ? iron : navy, inboard[setting])
    drum(x, y, z, 0.017, rim - y + 0.44, 0x513a26, 6)
    relief('boat-parasol', canopy, x, rim, z, radius, 0.81, radius, 0x945a4e, j * 11)
  }
  // A47104S. A close row of pale armchairs with their backs to the rail.
  for (let i = 0; i < 27; i++) {
    const at = (i - 13) * 0.84
    relief(
      'delices-cane-chair',
      caneChair,
      at,
      y,
      1.97,
      1,
      1,
      1,
      i % 4 ? 0xd8d3c4 : 0xc6c0ae,
      90 + 6 * Math.sin(i * 7.3),
    )
  }
  // One yellow parasol at the west end, seen in A73764X and past Délices in A73765X.
  cafe(-15.6, y, -1.5, iron, [8, 171])
  drum(-15.9, y, -1.5, 0.017, 1.93 + 0.459, 0x6b4a30, 8)
  relief('boat-parasol', canopy, -15.9, y + 1.93, -1.5, 0.83, 0.86, 0.83, 0xe0bd73, 5)
}
// The light gangways of A47104S touch the quay coping.
function gangway(x: number, deck: number, end: number) {
  const rise = deck - 2.27
  box(
    x,
    deck - rise / 2 - 0.074,
    (2.34 + end) / 2,
    1.24,
    0.14,
    Math.hypot(end - 2.34, rise),
    milk,
    0,
    Math.atan2(rise, end - 2.34),
  )
  for (const s of both) {
    const side = x + s * 0.57
    box(side, deck - 0.01, 2.34, 0.042, 0.95, 0.042, milk)
    relief(
      'amours-net',
      meshGuard,
      side,
      deck + 0.25,
      2.34,
      end - 2.34,
      0.66 / 0.611,
      1,
      0xe4dcc8,
      90,
      -rise,
    )
    for (const h of [0.25, 0.55, 0.91])
      beam(side, deck + h, 2.34, side, 2.27 + h, end, 0.033, 0.034, milk)
    box(side, 2.25, end, 0.058, 1, 0.058, milk)
  }
}

// A45420S x960–1260 y1190–1300. The inclined landing runs obliquely
// between a break in the lower promenade rail and the inboard deck.
// Work in blue boat coordinates. The offset berth is 2.88° to the quay.
const accessX = -9.6
function blueGangway(deck: number) {
  // It lands on the higher end, beyond the three risers.
  const x = accessX,
    z = 2.305
  // The shore sill is centred in the 1.75 m opening at a −62.325.
  const dx = -8.72 - x,
    dz = 4.57 - z
  const length = Math.hypot(dx, dz)
  const rise = deck - 2.27
  // A sill carries the head over the flowers to the edge of the deck.
  box(x, deck - 0.05, 2.35, 1.52, 0.05, 0.26, milk)
  beam(x, deck - 0.061, z, x + dx, 2.27 - 0.061, z + dz, 1.12, 0.12, milk)
  for (const side of both) {
    const u = x + (side * 0.51 * dz) / length,
      v = z - (side * 0.51 * dx) / length
    for (const h of [0.48, 0.91]) beam(u, deck + h, v, u + dx, 2.27 + h, v + dz, 0.033, 0.034, milk)
    for (const t of [0, 0.5, 1])
      box(u + t * dx, deck - rise * t - 0.035, v + t * dz, 0.054, 0.985, 0.054, milk)
  }
}
// Each row of the shared sky map is 8 m across, with clear gutters
// between the three 5.12 m beams. Only the deck surface receives it.
export const deckMap = { width: 40, height: 24, beam: 5.12 }
function deckSlab(length: number, row: number, beam: number) {
  const g = new T.BoxGeometry()
  g.name = 'Poiret deck'
  g.userData.row = row
  const { position, normal, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    if (normal.getY(i) > 0)
      uv.setXY(
        i,
        0.5 + (position.getX(i) * length) / deckMap.width,
        0.5 + (row - position.getZ(i) * beam) / deckMap.height,
      )
    else uv.setXY(i, 0, 0) // The lower left corner is open sky.
  }
  return g
}

function deckPart(
  middle: number,
  length: number,
  deck: number,
  row: number,
  breadth: number,
  paint: number,
) {
  relief(
    'poiret-deck' + row,
    () => deckSlab(length, row, breadth),
    middle,
    deck - deckThickness / 2,
    0,
    length,
    deckThickness,
    breadth,
    paint,
  )
}

export function quayBoat(p: Place) {
  const { blue, white, red, deck, x, z: offset, angle } = berth(p)
  // Four standard positions in 751 extend the blue boat toward the
  // bridge. Preserve the separation at the other end in A73764X.
  const extra = blue ? 4.8 : 0
  group(x, waterLevel, offset, angle, () => {
    const centre = (p.x - 0.1 * (p.z - 56)) / Math.hypot(1, 0.1) + x
    const inland = (56 - p.z - 0.1 * p.x) / Math.hypot(1, 0.1) - offset
    if (red) {
      // The edge of the quay, seen from the barge.
      const turn = Math.tan((angle * Math.PI) / 180)
      flowerBoat(deck, (x) => inland + westEdge(centre + x) - turn * x)
      deckPart(redDeck.middle, redDeck.length, deck, 8, deckMap.beam, 0xb3aba0)
      return
    }
    // The painted wall of the blue boat hangs just outside its hull.
    relief(
      blue ? 'blue-hull' : 'boat-hull',
      () => (blue ? hull(2.45) : hull(halfBeam, outer - 0.04)),
      extra / 2,
      -0.72,
      0,
      1 + extra / 35,
      1.32,
      1,
      blue ? 0x3d3932 : 0x2d3539,
    )
    if (blue)
      finish('timber', () => {
        relief('boat-strake', strake, extra / 2, 0, 0, 1 + extra / 35, 1, 1, 0x6e6556)
      })
    const right = blue ? stairEdge : outer - 0.04
    const left = blue ? -15 : -right
    if (white) {
      archedCabin(deck)
      riverFrame()
    } else
      carnationCabin(-15, right, deck, [
        [-14.95, accessX - 0.77],
        [accessX + 0.77, right],
      ])
    if (blue) sternGallery(deck)
    // The flowers of the blue boat stand outside its deck, half a metre lower.
    deckPart(
      (right + left) / 2,
      right - left,
      deck,
      blue ? -8 : 0,
      blue ? 4.58 : deckMap.beam,
      blue ? gravel : milk,
    )
    for (const side of both) {
      const z = side * (blue ? 2.2 : 2.34)
      if (blue) {
        const parts = [
          [-14.95, accessX - 0.77],
          [accessX + 0.77, right],
        ]
        for (const [start, end] of side > 0 ? parts : [[-14.95, right]])
          sprayBoxes(start, end, deck - carnationDrop, side * 2.51, thinSpray, 0.17)
        // The river side has wire screens instead, in blueTerrace.
        if (side > 0) {
          rails(-14.95, accessX - 0.77, z, deck + stage)
          rails(risers[0], right, z, deck)
        }
        continue
      }
      const runs = side > 0 ? quayRuns : [[-outer + 0.09, outer - 0.09]]
      relief('amours-trough' + side, () => trough(runs, side), 0, 0, side * 2.583, 1, 1, 1, milk)
      for (const [start, end] of runs) {
        guard(start, end, z, deck)
        // A47104S shows the quay side. The river side is inferred from it.
        quayGeraniums(start, end, 2.107, side * 2.583, side > 0 ? 1 : -1)
      }
    }
    // A45420S shows an open landing at the head of the blue stair.
    for (const x of blue ? [-14.95] : [0.05 - right, right - 0.05])
      group(x, 0, 0, 90, () => rails(-2.34, 2.34, 0, deck + (blue ? stage : 0)))
    if (!blue) {
      terrace(deck)
      for (const x of landings) gangway(x, deck, inland + westEdge(centre + x))
    }
    if (blue) {
      blueGangway(deck + stage)
      group(3, 0, 0, 0, bow)
      // The white launch of A73764X lies outside the bow, on two lines.
      group(14.6, 0, -4.7, -3, launch)
      for (const [x, z, X, Z] of [
        [14.75, -3.75, 16.58, -2.46],
        [20.35, -4.75, 20.68, -2.2],
      ])
        for (let k = 0; k < 6; k++) {
          const at = (t: number) =>
            [x + (X - x) * t, 0.93 + 0.12 * t - 0.5 * t * (1 - t), z + (Z - z) * t] as const
          beam(...at(k / 6), ...at((k + 1) / 6), 0.022, 0.022, 0xb8a888)
        }
      // Mast with a yard and two orange lanterns, where the lines of A45420S and
      // A47104S pass within 2 m of each other. The flag is red and white and never
      // sharp, so its stripes are inferred.
      const oak = 0xaa8356
      mast({ height: 7.1, foot: 0.06, tip: 0.03, colour: oak, end: 'ball', cleat: 1.1 }, -11, deck, 0, {
        kind: 'pennon',
        design: 'poiret',
        drop: 0.12,
      })
      box(-11, deck + 4.9, 0, 0.041, 0.05, 1.84, milk)
      for (const side of both) {
        beam(-11, deck + 5.8, 0, -11, deck + 4.92, side * 0.9, 0.018, 0.018, milk)
        drum(-11, deck + 4.62, side * 0.9, 0.008, 0.28, 0x4c4740, 6)
        oval(-11, deck + 4.46, side * 0.9, 0.2, 0.34, 0.2, 0xc8682e)
      }
      blueTerrace(deck, meshGuard)
    }
  })
}
