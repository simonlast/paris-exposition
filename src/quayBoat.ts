import { mast } from './flags/mast.ts'
import { bowSeat } from './bowSeat.ts'
import { wireEdges } from './wire.ts'
import { flowerBoxes, sprayBoxes } from './planter.ts'
import { launch } from './river/launch.ts'
import { carnationDrop, carnationSides } from './carnations.ts'
import { blueTerrace, risers, stage, thinSpray, tub } from './blueTerrace.ts'
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, box, beam, drum, oval, relief, finish, both } from './kit.ts'
import { berth, type Place } from './model.ts'
import { waterLevel } from './renderer/riverCamera.ts'

// The three Poiret barges in A73764X. Work in metres above the water,
// +x toward the bridge, +z toward the left bank. Colours are estimates.
const milk = 0xf1e9d8,
  iron = 0x536062,
  navy = 0x3f4960,
  wine = 0x985437 // rust, against the white posts in A73765X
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
export const edgeKnots = [-140, -127, -83.02, -63.2] as const
export function westEdge(a: number) {
  const [west, red, white, blue] = edgeKnots
  const t = Math.min((a - west) / (red - west), (blue - a) / (blue - white))
  return -T.MathUtils.lerp(blueCoping, poiretCoping, T.MathUtils.clamp(t, 0, 1))
}

// Round the ends with a slight flare out of the water. The superstructure
// is independent, so the window reveals can recede behind its outer skin.
function hull(waist = halfBeam) {
  const shape = new T.Shape()
  const r = halfBeam
  // Behind a painted wall the side draws in as far as the foot of the stairs.
  const steps = waist < r ? [2.55] : []
  shape.moveTo(-15, -waist)
  for (const x of steps) shape.lineTo(x, -waist).lineTo(x, -r)
  shape.lineTo(15, -r)
  shape.absarc(15, 0, r, -Math.PI / 2, Math.PI / 2, false)
  for (const x of steps) shape.lineTo(x, r).lineTo(x, waist)
  shape.lineTo(-15, waist)
  shape.absarc(-15, 0, waist, Math.PI / 2, Math.PI * 1.5, false)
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
    stern.absarc(-15, 0, r, Math.PI - swing, Math.PI + swing, false)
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

// A73765X: close-fitting gores with an independent scalloped skirt.
// Render the same membrane from above and below. A second skin would
// double the triangles and put two shadow casters in the same plane.
function canopy() {
  // In A73765X the first yellow cap rises ~60 px in 277. Its hem
  // hangs another 19–39 px, spanning five lobes across the visible half.
  const positions: number[] = [0, 0.52, 0],
    normals: number[] = [0, 1, 0],
    indices: number[] = []
  const add = (a: number, r: number, y: number, tilt: number, twist = 0) => {
    positions.push(r * Math.cos(a), y, r * Math.sin(a))
    const n = new T.Vector3(Math.cos(a + twist), tilt, Math.sin(a + twist)).normalize()
    normals.push(n.x, n.y, n.z)
  }
  // Keep the apex and ribs. Derive the cloth normals from the curved
  // profile y = .52 - .05 r - .39 r² instead of averaging unequal faces.
  const step = Math.PI / 10
  for (let j = 0; j < 10; j++) add(j * 2 * step, 0.54, 0.379, 1 / 0.471)
  for (let j = 0; j < 20; j++) add(j * step, 1 - 0.012 * (j % 2), 0.089 - 0.013 * (j % 2), 1 / 0.83)
  // Independent normals at the crease. Use three short chords per half lobe
  // to carry the slack along the hanging edge.
  // Extra endpoints close the UV seam. X counts fringe intervals,
  // Y measures height above the scalloped bottom in metres.
  const uv: number[] = Array.from({ length: 31 * 2 }, (_, i) => (i % 2 ? 0.35 : 0))
  for (let j = 0; j <= 20; j++) {
    const y = 0.089 - 0.013 * (j % 2)
    add((j % 20) * step, 1 - 0.012 * (j % 2), y, 0.09)
    uv.push(j * 4.5, 0.81 * (y + 0.042 + 0.134 * (j % 2)))
  }
  for (let j = 0; j <= 60; j++) {
    uv.push(j * 1.5, 0)
    const a = ((j % 60) * step) / 3
    const span = Math.sin(((j % 6) * Math.PI) / 6)
    const sag = span * (0.72 + 0.28 * span)
    const drop = 0.134 + 0.007 * Math.cos(3 * a) - 0.005 * Math.cos(7 * a)
    const fold = 15 * a + 0.46 * Math.sin(3 * a)
    const radius = 0.998 - 0.01 * sag + 0.008 * Math.cos(fold)
    add(a, radius, -0.042 - drop * sag, 0.023 * Math.cos(fold), 0.12 * Math.sin(fold))
  }
  for (let j = 0; j < 10; j++) {
    const a = 1 + j,
      b = 1 + ((j + 1) % 10)
    const i = 11 + j * 2,
      n = 11 + ((j * 2 + 2) % 20)
    indices.push(0, b, a, a, i + 1, i, a, b, i + 1, b, n, i + 1)
  }
  for (let j = 0; j < 20; j++) {
    const a = 31 + j,
      b = a + 1
    const i = 52 + j * 3,
      n = i + 3
    indices.push(a, i + 1, i, a, i + 2, i + 1, a, b, i + 2, b, n, i + 2)
  }
  const g = new T.BufferGeometry()
  g.name = 'Poiret canopy'
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

// Use six chords on the long inboard spans. Retain four on the
// shorter spans on the opposite side.
const netChords = 6
function cord(sag: number, pitch = 1) {
  return new T.QuadraticBezierCurve3(
    new T.Vector3(-pitch / 2, 0, 0),
    new T.Vector3(0, -sag * 2, 0),
    new T.Vector3(pitch / 2, 0, 0),
  )
}
function line(sag: number) {
  return new T.TubeGeometry(cord(sag), 4, 0.013, 4, false)
}
function rails(left: number, right: number, z: number, y: number, rope: boolean) {
  if (rope && z > 0) {
    // A73765X. Two port pitches from x606 to 1173, then three from
    // x1200 to 1875. Continue the first spacing beyond the left crop.
    // The short closing span preserves the existing gangway station.
    const posts = [left, -11, -7, -3, 1, 5, 11, right]
    for (const x of posts) box(x, y, z, 0.053, 0.99, 0.053, milk)
    const spans = posts.slice(1).map((end, i) => {
      const pitch = end - posts[i]
      const curve = cord(pitch * 0.04, pitch)
      return { curve, center: posts[i] + pitch / 2 }
    })
    // True 13 mm radius on unequal spans. Both lines share the same part.
    const cords = () => {
      const g = mergeGeometries(
        spans.map(({ curve, center }) =>
          new T.TubeGeometry(curve, netChords, 0.013, 4, false).translate(center, 0, 0),
        ),
      )
      g.name = 'Délices cords'
      return g
    }
    for (const h of [0.48, 0.91]) relief('delices-cords', cords, 0, y + h, z, 1, 1, 1, milk)
    relief('delices-net', () => meshGuard(spans), 0, y + 0.48, z, 1, 1, 1, 0xe4dcc8)
    return
  }
  const n = Math.round((right - left) / 2.7),
    pitch = (right - left) / n
  for (let j = 0; j <= n; j++) {
    const x = left + j * pitch
    box(x, y, z, 0.053, 0.99, 0.053, milk)
    if (j < n) {
      for (const h of [0.48, 0.91]) {
        if (rope) relief('boat-line0.15', () => line(0.15), x + pitch / 2, y + h, z, pitch, 1, 1, milk)
        else {
          // Straight four-sided rails share the box batch. Turn the square
          // section a quarter of a right angle to preserve the 13 mm radius.
          const d = 0.013 * Math.SQRT2
          box(x + pitch / 2, y + h - d / 2, z, pitch, d, d, milk, 0, Math.PI / 4)
        }
      }
    }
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

// The landing cuts one planter short. Reserve a strip on the left of the
// shared map for that end alone. At 100 texels per metre the 1.28 m
// gutter and 3136-texel shift align samples through the first six mips.
const outer = 15.04
export const amoursMap = {
  shift: 31.36,
  start: outer - 35.84,
}
function cabinWalls(deck: number) {
  let landingStart = 0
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
    const inner = 13.2 - width / 2
    board(13.2 - inner / 2, 0.58, inner, deck - 0.68)
    // Start the second island at the landing window, clear of the fan.
    if (side > 0) landingStart = parts.reduce((sum, g) => sum + g.attributes.position.count, 0)
    board(14.56, 0.58, 0.96, deck - 0.68)
    board(13.64, 1.76, 0.88, deck - 1.87)
    board(13.64, 0.58, 0.88, 0.14)
  }
  const front = mergeGeometries(parts)
  const back = front.clone().rotateY(Math.PI)
  for (const wall of [front, back]) {
    const { position, uv } = wall.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      // Keep the shared boundary vertices on their respective islands.
      const short = wall === front && i >= landingStart
      uv.setXY(
        i,
        (x - (short ? amoursMap.shift : 0) - amoursMap.start) / (outer - amoursMap.start),
        (position.getY(i) - 0.58) / (deck - 0.68),
      )
    }
  }
  const wall = mergeGeometries([front, back])
  wall.name = 'Amours arch'
  return wall
}

function panel(vertices: number[], name: string) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  g.name = name
  return g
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

// A47104S x1246–1462 y739–977. A rigid guard for Amours and the
// inclined access paths. A73765X x610–1165 y1210–1315 shows a hanging
// mesh instead on the quay side of Délices. Use the exact chords
// of the rope and interpolate between them to anchor every strand.
function meshGuard(spans?: { curve: T.QuadraticBezierCurve3; center: number }[]) {
  const v: number[] = []
  function wire(x: number, y: number, w: number, h: number, z: number, drop = 0) {
    const a = [x, y, z],
      b = [x + w, y + drop, z],
      c = [x + w, y + drop + h, z],
      d = [x, y + h, z]
    v.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  if (spans) {
    for (const { curve, center } of spans) {
      const path = curve.getSpacedPoints(netChords)
      const cells = Math.round((curve.v2.x - curve.v0.x) / 0.057)
      for (let i = 1; i < cells; i++) {
        const x = T.MathUtils.lerp(curve.v0.x, curve.v2.x, i / cells)
        const k = path.findIndex((p) => p.x >= x)
        const a = path[k - 1],
          b = path[k]
        const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
        wire(center + x - 0.0025, y, 0.005, 0.43, 0)
      }
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j]
        for (let k = 1; k < 7; k++)
          wire(center + a.x, a.y + (k * 0.43) / 7 - 0.0025, b.x - a.x, 0.005, 0.002, b.y - a.y)
      }
    }
    return wireEdges(panel(v, 'Délices net'))
  }
  for (let i = 1; i < 34; i++) wire(i / 34 - 0.001, 0, 0.002, 0.611, 0)
  for (let i = 1; i < 13; i++) wire(0, (i * 0.611) / 13, 1, 0.005, 0.002)
  return wireEdges(panel(v, 'amours-net'))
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
function trough(end: number, side: number) {
  const shape = new T.Shape()
  shape.moveTo(-14.95, 2.357)
  shape.lineTo(-14.95, 2.11)
  const n = 16
  for (let i = 0; i <= bays * n; i++) {
    const phase = i / n
    const rise = 0.093 * (1 - Math.cos(2 * Math.PI * phase))
    shape.lineTo(phase * pitch - width / 2, 2.11 + rise)
  }
  shape.lineTo(end, 2.11)
  shape.lineTo(end, 2.357)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: false })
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
      for (let j = 0; j < bays; j++) {
        const x = (j - (bays - 1) / 2) * pitch
        relief('boat-trellis', trellis, x, sill, 2.48, bayScale, bayScale, 1, 0x8f8776)
        if (j % 2) box(x, sill, 2.23, 1.58 * bayScale, 0.8 * bayScale, 0.052, 0xf2ecde)
      }
      flowerBoxes(-width / 2, width / 2, 0.366, 2.59)
    })
    // The plain end panels have one small recessed window apiece.
    const end = side * 13.64
    const span = 15.04 - width / 2
    const mid = side * (15.04 - span / 2)
    box(mid, 0.58, 0, span, y - 0.7, 4.77, 0x363735)
    box(side * 15.02, 0.58, 0, 0.04, y - 0.58, 5.034, milk)
    relief('poiret-round', roundEnd, side * 15.04, 0, 0, 1, 1, 1, milk, side > 0 ? 0 : 180)
    for (const face of both) {
      relief('amours-apron', apron, mid, 0.58, face * 2.517, span / 2.8, 1, 1, milk, face > 0 ? 0 : 180)
      for (const offset of both) {
        box(end + offset * 0.448, 0.699, face * 2.472, 0.038, 1.082, 0.033, iron)
        box(end, 1.22 + offset * 0.524, face * 2.472, 0.88, 0.038, 0.033, iron)
      }
    }
  }
}

// A73765X x1009–1184. Raised moulding and the inset stepped opening
// below it share a shoulder. Only the backs buried in the cabin are omitted.
function delicesSkin(deck: number) {
  // Flat surface selector for the painted field, moulding, metal and glass.
  const points: number[] = [],
    normals: number[] = [],
    surface: number[] = [],
    indices: number[] = []
  function part(g: T.BufferGeometry, kind: number, x: number, y: number, z: number, side: number) {
    const offset = points.length / 3
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      points.push(x + side * p.getX(i), y + p.getY(i), side * (z + p.getZ(i)))
      normals.push(side * n.getX(i), n.getY(i), side * n.getZ(i))
      surface.push(kind)
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) indices.push(offset + (g.index?.getX(i) ?? i))
  }
  // Extrude a continuous section from left to right, then across the head.
  function cut(outline: number[][], depth: number) {
    const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
    const solid = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    const { position, normal } = solid.attributes
    const index: number[] = []
    for (let i = 0; i < position.count; i += 3) {
      if (
        normal.getZ(i) < -0.99 ||
        (Math.abs(normal.getY(i)) > 0.99 && (position.getY(i) < 0.6 || position.getY(i) > 2.4))
      )
        continue
      if (Math.abs(normal.getX(i)) > 0.99 && Math.abs(position.getX(i)) > 0.999) continue
      index.push(i, i + 1, i + 2)
    }
    solid.deleteAttribute('uv')
    return mergeVertices(solid.setIndex(index))
  }
  const back = cut(
    [
      [-1, 0.58],
      [-1, deck - deckThickness],
      [1, deck - deckThickness],
      [1, 0.58],
      [0.56, 0.58],
      [0.56, 1.8],
      [0.45, 1.8],
      [0.45, 1.905],
      [-0.45, 1.905],
      [-0.45, 1.8],
      [-0.56, 1.8],
      [-0.56, 0.58],
    ],
    0.22,
  )
  const rim = cut(
    [
      [-0.65, 0.56],
      [-0.65, 1.88],
      [-0.54, 1.88],
      [-0.54, 1.985],
      [0.54, 1.985],
      [0.54, 1.88],
      [0.65, 1.88],
      [0.65, 0.56],
      [0.56, 0.56],
      [0.56, 1.8],
      [0.45, 1.8],
      [0.45, 1.905],
      [-0.45, 1.905],
      [-0.45, 1.8],
      [-0.56, 1.8],
      [-0.56, 0.56],
    ],
    0.073,
  )
  // Both edges enter the red skin. The dark glass meets the inside return.
  const ring = new T.LatheGeometry(
    [
      new T.Vector2(0.197, -0.006),
      new T.Vector2(0.193, 0.025),
      new T.Vector2(0.158, 0.034),
      new T.Vector2(0.151, -0.006),
    ],
    14,
  ).rotateX(Math.PI / 2)
  const port = new T.CircleGeometry(0.164, 14)
  for (const side of both) {
    for (let x = -14; x < 5; x += 2) {
      part(back, 0, x, 0, 2.26, side)
      part(rim, 1, x, 0, 2.48, side)
    }
    for (let x = 6; x < 15; x += 2) {
      part(ring, 2, x, 1.53, 2.48, side)
      part(port, 3, x, 1.53, 2.493, side)
    }
    const edge = side > 0 ? 13.71 : 15
    part(new T.BoxGeometry(edge + 14.95, 0.296, 0.32), 0, (edge - 14.95) / 2, deck + 0.102, 2.51, side)
    // Round off the exposed edge below the frieze. Leave a clear
    // walkway where the shore side terminates at the sloping bridge.
    const stop = side > 0 ? 13.65 : 14.99
    const bead = new T.CylinderGeometry(0.068, 0.068, stop + 14.95, 10).rotateZ(Math.PI / 2)
    part(bead, 1, (stop - 14.95) / 2, deck - 0.075, 2.55, side)
  }
  // A73765X x1265–1308 y1360–1590. A dark hanging return crosses
  // the first divider on the quay side only. Its purpose is unresolved.
  const hook = new T.CatmullRomCurve3([
    new T.Vector3(5.075, 2.76, 2.6),
    new T.Vector3(5.075, 2.76, 2.68),
    new T.Vector3(5.075, 2.7, 2.745),
    new T.Vector3(5.075, 2.49, 2.745),
    new T.Vector3(5.085, 1.5, 2.7),
    new T.Vector3(5.125, 1.36, 2.7),
    new T.Vector3(5.235, 1.32, 2.7),
    new T.Vector3(5.365, 1.375, 2.7),
    new T.Vector3(5.39, 1.49, 2.7),
  ])
  const section = new T.Shape()
  section.absarc(0, 0, 0.04, 0, 2 * Math.PI, false)
  const pendant = new T.ExtrudeGeometry(section, {
    extrudePath: hook,
    steps: 27,
    curveSegments: 4,
    bevelEnabled: false,
  })
  pendant.deleteAttribute('uv')
  part(mergeVertices(pendant), 2, 0, 0, 0, 1)
  const g = new T.BufferGeometry()
  g.name = 'Délices paint'
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('finish', new T.Uint8BufferAttribute(surface, 1))
  return g.setIndex(indices)
}

const deckThickness = 0.15
// Fine grit on the deck and the treads of the blue boat, grey beside the white
// hull of its neighbour in A45420S.
const gravel = 0xb9b4aa
// Délices. The blue barge has its own windows and paint in carnations.ts.
function framedCabin(left: number, right: number, y: number) {
  const n = 10
  const width = 1.12
  const span = right - left
  const pitch = span / n
  const top = 1.905
  box(left + span / 2, 0.58, 0, span, y - 0.58 - deckThickness, 4.52, 0x3a4144)
  box(left - 0.045, 0.5, 0, 0.09, y - 0.65, 4.96, wine)
  for (const s of both)
    for (let j = 0; j < n; j++) {
      const x = left + (j + 0.5) * pitch
      box(x, 0.52, s * 2.493, width + 0.18, 0.085, 0.13, milk)
      if (j % 3 !== 0) box(x, 0.6, s * 2.285, width, top - 0.6, 0.035, 0xbcb5ab)
      else
        for (const side of both)
          box(x + side * width * 0.367, 0.6, s * 2.285, 0.265 * width, top - 0.6, 0.035, 0xbcb5ab)
    }
}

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
// A73764X shows overlapping red canopies followed by a looser yellow group.
// In A73765X three nearest yellow crowns are spaced about 1.8 diameters,
// the next two near three diameters. Deck bearings remain estimates.
function terrace(y: number, white: boolean) {
  const row = white ? [6, 1.4, -3.2, -7.8, -12.4] : [13.9, 8.6, 3.3, 0.04, -3.22, -6.48]
  const rim = y + (white ? 1.68 : 1.99)
  const radius = white ? 0.88 : 0.79
  const z = white ? -1.42 : -1.61
  // Keep an aisle free, 0.7 m wide between the backs of the chairs. The turned groups and mixed
  // paints on Amours are based on A45420S, with individual seats unlocated.
  for (const [j, x] of row.entries()) {
    const setting = (white ? j : 5 - j) % 3
    const paint = white ? [0x92977e, iron, 0x9a7249][setting] : iron
    // A73765X x397–570. Two broad slatted backs sit to the right of
    // the x355 pole. Reuse a chair from its off-frame neighbour.
    const outboard: CafeSeat[][] = white
      ? [
          [12, 164, 266],
          [-25, 205],
          [-8, 147, 239],
        ]
      : [
          [-9, 84, 199],
          [18, 169],
          [-16, 92, 189],
          [-9, 84, 199],
          [
            [0.91, 0.57, 89],
            [0.26, 0.63, 83],
            [-0.79, 0.06, 128],
          ],
          [-16, 189],
        ]
    cafe(x, y, z, paint, outboard[white ? setting : j])
    // The chairs above the near trough in A73765X are lighter than
    // the outboard row. Their warm grey paint is an estimate.
    const nearPaint = white ? (j % 3 ? iron : navy) : 0x908f83
    const inside = white ? x - 0.46 : 12.29 - j * 5.08
    cafe(
      inside,
      y,
      white ? 1.24 : 1.03,
      nearPaint,
      [
        [15, 107, 185],
        [37, 159],
        [-12, 69, 174],
      ][setting],
    )
    drum(x, y, z, 0.017, rim - y + 0.44, 0x513a26, 6)
    relief('boat-parasol', canopy, x, rim, z, radius, 0.81, radius, white ? 0x945a4e : 0xd6bd8c, j * 11)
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
export const deckMap = { width: 32, height: 24, beam: 5.12 }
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

export function quayBoat(p: Place) {
  const { blue, white, red, deck, x, z: offset, angle } = berth(p)
  const paint = blue ? 0x3d3932 : red ? wine : 0x2d3539
  // Four standard positions in 751 extend the blue boat toward the
  // bridge. Preserve the separation at the other end in A73764X.
  const extra = blue ? 4.8 : 0
  group(x, waterLevel, offset, angle, () => {
    // The painted wall of the blue boat hangs just outside its hull.
    relief(
      blue ? 'blue-hull' : 'boat-hull',
      () => hull(blue ? 2.45 : undefined),
      extra / 2,
      -0.72,
      0,
      1 + extra / 35,
      1.32,
      1,
      paint,
    )
    if (blue)
      finish('timber', () => {
        relief('boat-strake', strake, extra / 2, 0, 0, 1 + extra / 35, 1, 1, 0x6e6556)
      })
    const right = blue ? stairEdge : 15
    if (white) {
      archedCabin(deck)
      riverFrame()
    } else if (red) {
      // A73765X x1359–2210 and A73764X x2148–2250 resolve five
      // round lights between broad pale uprights. Continue the measured
      // pitch for the rectangular windows, whose far count is uncertain.
      const step = 30 / 15
      const start = 15 - 5 * step
      framedCabin(-15, start, deck)
      // A73764X. Four clear bands continue straight nearly to water.
      // The flare narrows behind the bottom of this facing. Keep the
      // foot of each strip seated in the red backing on both sides.
      const foot = 0.11
      box((start + 15) / 2, foot - 0.01, 0, 15 - start, deck - deckThickness - foot + 0.01, 4.96, wine)
      for (const side of both) {
        for (let j = 0; j <= 5; j++) {
          const post = start + j * step
          const last = j === 5
          box(
            last ? post - 0.101 : post,
            foot,
            side * 2.49,
            last ? 0.19 : 0.38,
            deck - deckThickness - foot,
            0.055,
            milk,
          )
        }
      }
      relief('delices-skin', () => delicesSkin(deck), 0, 0, 0, 1, 1, 1, 0xffffff)
    } else
      carnationCabin(-15, right, deck, [
        [-14.95, accessX - 0.77],
        [accessX + 0.77, right],
      ])
    const row = blue ? -8 : white ? 0 : 8
    // The flowers of the blue boat stand outside its deck, half a metre lower.
    const breadth = blue ? 4.58 : deckMap.beam
    relief(
      'poiret-deck' + row,
      () => deckSlab(right + 15, row, breadth),
      (right - 15) / 2,
      deck - deckThickness / 2,
      0,
      right + 15,
      deckThickness,
      breadth,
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
          rails(-14.95, accessX - 0.77, z, deck + stage, false)
          rails(risers[0], right, z, deck, false)
        }
        continue
      }
      const edge = !blue && side > 0 ? 13.71 : right
      if (white) {
        guard(-14.95, edge, z, deck)
        relief('amours-trough' + side, () => trough(edge, side), 0, 0, side * 2.583, 1, 1, 1, milk)
        flowerBoxes(-14.95, edge, 2.107, side * 2.583, { trough: false })
      } else {
        rails(-14.95, edge, z, deck, red)
        if (red) {
          flowerBoxes(-14.95, edge, deck, side * 2.51, { trough: false })
        }
      }
    }
    // A45420S shows an open landing at the head of the blue stair.
    for (const x of blue ? [-14.95] : [-14.95, right])
      group(x, 0, 0, 90, () => rails(-2.34, 2.34, 0, deck + (blue ? stage : 0), false))
    const centre = (p.x - 0.1 * (p.z - 56)) / Math.hypot(1, 0.1) + x
    const end = (56 - p.z - 0.1 * p.x) / Math.hypot(1, 0.1) - offset + westEdge(centre + 14.28)
    if (!blue) {
      terrace(deck, white)
      // The light gangways in A47104S and A73765X touch the quay coping.
      const x = 14.28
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
        // The last side post at x13.71 carries one end. The other
        // at x14.85 falls 15 cm short of the transverse guard.
        if (s > 0) box(side, deck - 0.01, 2.34, 0.042, 0.95, 0.042, milk)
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
    if (red) {
      // A73765X, x1354–1365. Two fine strands right of the bent return
      // drop to different heights above the first circular light.
      beam(5.888, 2.495, 2.598, 5.932, 2.425, 2.651, 0.021, 0.021, 0xb49a69)
      for (const [x, h] of [
        [5.916, 2.1],
        [5.956, 1.87],
      ]) {
        const bend = x - 0.007
        beam(5.932, 2.431, 2.651, bend, 2.385, 2.656, 0.017, 0.017, 0xb49a69)
        beam(bend, 2.392, 2.656, x, h, 2.65, 0.017, 0.017, 0xb49a69)
      }
      // Other lines disappear behind the quay. Keep the assumed stations
      // but seat the bollards on the 2.27 m coping and pass over its lip.
      for (const x of [8.7, 10.7]) {
        const point = (t: number) =>
          [x + 2.6 * t, deck - 0.1 - 0.105 * t - 0.26 * t * (1 - t), 2.59 + (end - 2.59) * t] as const
        for (let k = 0; k < 6; k++) beam(...point(k / 6), ...point((k + 1) / 6), 0.032, 0.032, 0xd0b997)
        drum(x + 2.6, 2.26, end, 0.09, 0.21, iron, 12)
      }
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
