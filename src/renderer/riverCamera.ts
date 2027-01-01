import * as T from 'three'
import { eastApron, farBank, northApron } from '../world/model.ts'
import {
  landEast,
  landWest,
  southTurn,
  station,
  transverse,
  waterLevel,
  waterPlane,
} from '../archive/surveys/bridgeSurvey.ts'
import { quality } from './quality.ts'
import { lasting, openings, softer, sparser } from './joined.ts'
export { waterLevel }
// Ripples look beyond the visible frustum and need this much of a guard band.
export const mirrorScale = 0.75
export const riverMirrors = new WeakSet<T.Camera>()
const surface = new T.Plane(new T.Vector3(0, 1, 0), -waterLevel)
const plane = new T.Plane(),
  clip = new T.Vector4(),
  corner = new T.Vector4()

// Water gives back all light at a glancing view and a fiftieth from straight above, so from
// high up an error in the mirror is that much harder to see. Schlick's approximation, for
// the most glancing ray of the view that still meets the river.
const ray = new T.Vector3()
function strengthOf(eye: T.PerspectiveCamera) {
  const high = eye.position.y - waterLevel
  view.setFromProjectionMatrix(clipMatrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
  const far = riverUpTo(view, eye.position)
  let down = 1
  for (const x of [-1, 0, 1])
    for (const y of [-1, 1]) {
      ray.set(x, y, 0.5).unproject(eye).sub(eye.position).normalize()
      down = Math.min(down, Math.max(0, -ray.y))
    }
  if (far > 0) down = Math.max(down, Math.min(1, high / far))
  return 0.02 + 0.98 * (1 - down) ** 5
}

/** A part of a mirror's picture: its middle, and how much of the width and the height it takes. */
export type Part = { x: number; y: number; w: number; h: number }
const whole: Part = { x: 0, y: 0, w: 1, h: 1 }
// So much of the width or the height a mirror may take. A target of another size is made anew, so
// there are only a few.
const shares = [0.25, 0.35, 0.5, 0.6, 0.7, 0.85, 1]
// Waves turn what a dot of water gives back aside, by so much of half the view, and mostly up and down.
const aside = 0.2,
  upright = 0.3
const spot = new T.Vector4()
/**
 * The part of the mirror's picture that any water in the view gives back. From up in the air the river
 * is a narrow band in the view, and all the rest of its mirror would be drawn for nobody.
 */
export function waterPart(eye: T.PerspectiveCamera): Part {
  const matrix = clipMatrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  const wide = 1 / mirrorScale
  const low = [wide, wide],
    high = [-wide, -wide]
  for (const { min, max } of waters) {
    let shape = [
      [min.x, min.z],
      [max.x, min.z],
      [max.x, max.z],
      [min.x, max.z],
    ].map(([x, z]) => {
      spot.set(x, waterLevel, z, 1).applyMatrix4(matrix)
      return [spot.x, spot.y, spot.w]
    })
    // Cut off, one after the other, what lies behind the eye and what is out of its wider view.
    const sides = [
      ([, , w]: number[]) => w - eye.near,
      ([x, , w]: number[]) => wide * w - x,
      ([x, , w]: number[]) => wide * w + x,
      ([, y, w]: number[]) => wide * w - y,
      ([, y, w]: number[]) => wide * w + y,
    ]
    for (const side of sides)
      shape = shape.flatMap((a, i) => {
        const b = shape[(i + 1) % shape.length]
        const [p, q] = [side(a), side(b)]
        const cut = p < 0 !== q < 0 ? [a.map((v, k) => v + ((b[k] - v) * p) / (p - q))] : []
        return p < 0 ? cut : [a, ...cut]
      })
    for (const [x, y, w] of shape)
      [x / w, y / w].forEach((v, k) => {
        low[k] = Math.min(low[k], v)
        high[k] = Math.max(high[k], v)
      })
  }
  // Water behind a rounded corner of its boxes, or none at all.
  if (low[0] > high[0] || low[1] > high[1]) return whole
  const [across, along] = [aside, upright].map((more, k) => {
    const from = Math.max(-1, (low[k] - more) * mirrorScale),
      to = Math.min(1, (high[k] + more) * mirrorScale)
    const share = shares.find((share) => 2 * share >= to - from) ?? 1
    const middle = Math.max(share - 1, Math.min(1 - share, (from + to) / 2))
    return { middle, share }
  })
  // What is above the middle of the view is below it in the mirror.
  return { x: across.middle, y: 0 - along.middle, w: across.share, h: along.share }
}

const wider = new T.Matrix4(),
  seen = new T.Frustum()
// Reflection across a horizontal plane negates pitch, roll and the
// vertical principal point, including any plate crop.
export function reflectCamera(eye: T.PerspectiveCamera, mirror: T.PerspectiveCamera, part = whole) {
  riverMirrors.add(mirror)
  softer.set(mirror, Math.min(8, Math.max(1, 1 / strengthOf(eye))))
  sparser.set(mirror, quality.sparse)
  lasting.add(mirror)
  mirror.copy(eye)
  mirror.position.y = 2 * waterLevel - eye.position.y
  mirror.rotation.x *= -1
  mirror.rotation.z *= -1
  mirror.updateMatrixWorld()
  const proj = mirror.projectionMatrix
  const m = proj.elements
  m[0] *= mirrorScale / part.w
  m[5] *= mirrorScale / part.h
  m[8] = (m[8] * mirrorScale + part.x) / part.w
  m[9] = (part.y - m[9] * mirrorScale) / part.h
  const inv = mirror.projectionMatrixInverse.copy(proj).invert()
  // Put the near plane on the Seine, retaining the opposite frustum
  // corner. Otherwise underwater foundations obscure their own reflections.
  plane.copy(surface).applyMatrix4(mirror.matrixWorldInverse)
  const n = plane.normal
  clip.set(n.x, n.y, n.z, plane.constant)
  corner.set(Math.sign(n.x), Math.sign(n.y), 1, 1).applyMatrix4(inv)
  const span = clip.dot(corner)
  if (span <= 0) return false
  clip.multiplyScalar(2 / span)
  m[2] = clip.x
  m[6] = clip.y
  m[10] = clip.z + 1
  m[14] = clip.w
  inv.copy(proj).invert()
  {
    // As wide as the mirror, which holds more than the view.
    wider.copy(eye.projectionMatrix)
    wider.elements[0] *= mirrorScale
    wider.elements[5] *= mirrorScale
    seen.setFromProjectionMatrix(wider.multiply(eye.matrixWorldInverse))
    const sides = betweenBanks(eye.position, seen, openings.get(mirror))
    if (sides) openings.set(mirror, sides)
    else openings.delete(mirror)
  }
  return true
}

// The central slab is higher than the approach. Get conservative x
// limits on the horizontal strip of water by intersecting each side
// plane n·p+c >= 0 with y=-8 and |w|<=57, w=z+0.1x. The least
// restrictive bound for x on a given plane is at one of the two banks.
// Outside this box the original 57 m half-width remains conservative.
// Inside it the southern bank turns back toward Pont de la Concorde.
const southeast = new T.Box3(new T.Vector3(368, waterLevel, -107), new T.Vector3(1616, waterLevel, 103))
// Past the low platform the right bank stands farther back.
// The boxes step with it, so that views up the avenue still skip the river.
const northeast = [
  [140, 200, -95],
  [200, 300, -105],
  [300, 480, -123],
].map(
  ([from, to, z]) => new T.Box3(new T.Vector3(from, waterLevel, z), new T.Vector3(to, waterLevel, -70)),
)
// The river runs askew to the axes, so one box round it holds much of the fair.
// Short boxes follow it between its banks, |z + .1x| <= 57.
const reaches = Array.from({ length: 22 }, (_, i) => {
  const from = -900 + i * 60,
    to = Math.min(415, from + 60)
  return new T.Box3(
    new T.Vector3(from, waterLevel - 1, -58 - 0.1 * to),
    new T.Vector3(to, waterLevel + 1, 58 - 0.1 * from),
  )
})
const waters = [...reaches, southeast, ...northeast]
// Whether any of the river lies within the view, whatever stands before it.
export const riverInView = (view: T.Frustum) => waters.some((box) => view.intersectsBox(box))
/** No water in the view is farther than this. */
function riverUpTo(view: T.Frustum, { x, y, z }: T.Vector3) {
  let far = 0
  for (const { min, max } of waters.filter((box) => view.intersectsBox(box)))
    far = Math.max(
      far,
      Math.hypot(
        Math.max(max.x - x, x - min.x),
        Math.max(max.y - y, y - min.y),
        Math.max(max.z - z, z - min.z),
      ),
    )
  return far
}
// The open water of each of those boxes, as flat shapes of four corners. Long boxes are cut across, as
// what hides one end of them needn't be what hides the other.
const across = (x: number, near: number, far: number) => [near, far].map((z) => [x, z])
const sheets = waters.map((box, i) => {
  const { min, max } = box
  const pieces = Math.ceil((max.x - min.x) / 60)
  const ends = Array.from({ length: pieces + 1 }, (_, k) => {
    const x = min.x + ((max.x - min.x) * k) / pieces
    return reaches[i] ? across(x, -58 - 0.1 * x, 58 - 0.1 * x) : across(x, min.z, max.z)
  })
  return { box, shapes: ends.slice(1).map((end, k) => [...ends[k], ...end]) }
})
// Past its turn the southern bank draws back from the river. There its slab begins so far inland.
const southBend = 112
const bankScale = 1 / Math.hypot(1, waterPlane.gradient)
/** Where the sight of each water in the view goes through the height of the street, by its four corners. */
export function riverThroughStreet({ x, y, z }: T.Vector3, view?: T.Frustum) {
  // Every ray from the eye crosses y=0 at the same fraction of its way to the water.
  const t = y / (y - waterLevel)
  return sheets
    .filter(({ box }) => !view || view.intersectsBox(box))
    .flatMap(({ shapes }) => shapes)
    .map((corners) => corners.map(([u, v]) => [x + (u - x) * t, z + (v - z) * t]))
}
// Ripples look up what water a little farther off mirrors.
const astray = 6
/**
 * What the river can mirror for an eye: whatever it gives back is seen from the mirrored eye through water
 * between the banks. So it lies above the plane through that eye and the farthest water in the view, and under
 * the one through the nearest. From 30 m up that leaves out nearly all that stands behind the houses of a bank.
 */
export function betweenBanks(
  { x, y, z }: T.Vector3,
  view: T.Frustum,
  into: [T.Plane, T.Plane] = [new T.Plane(), new T.Plane()],
) {
  const { gradient } = waterPlane
  let near = Infinity,
    far = -Infinity
  for (const { box, shapes } of sheets) {
    if (!view.intersectsBox(box)) continue
    for (const shape of shapes)
      for (const [u, v] of shape) {
        near = Math.min(near, v + gradient * u - astray)
        far = Math.max(far, v + gradient * u + astray)
      }
  }
  if (far < near) return
  const high = y - waterLevel,
    mirrored = 2 * waterLevel - y,
    at = z + gradient * x
  ;[far, near].forEach((bank, i) => {
    const way = i ? -1 : 1
    const { normal } = into[i]
    normal.set(-high * gradient, bank - at, -high).multiplyScalar(way)
    into[i].constant = way * (high * at - mirrored * (bank - at))
    into[i].normalize()
  })
  return into
}
/**
 * Whether the street hides all water in the view. Only if the sight of each part of the river goes through
 * the solid upper slab of one bank. See landscape.ts. Parts out of view don't count, or from a place inland
 * the far ends of the river would always keep its mirror.
 */
export function riverBehindBank(eye: T.PerspectiveCamera, view?: T.Frustum) {
  const { y } = eye.position
  if (y <= eye.near || y > 30) return false
  const solid = (corners: number[][]) => {
    const bank = corners.map(([x, z]) => (z + waterPlane.gradient * x) * bankScale),
      along = corners.map(([x, z]) => (x - waterPlane.gradient * z) * bankScale)
    const north = bank[0] < 0
    const inland = bank.map((b) => (north ? -b : b) - 56)
    // The ledge of the tram is open to the sky, so on that bank the ground is
    // whole only from the street wall on.
    const turned = !north && Math.max(...along) >= southTurn - 0.05
    const edge = north
      ? Math.max(northApron.back, farBank.inner + 0.35)
      : Math.max(eastApron.back, turned ? southBend : 0)
    // Clearance covers the rounded survey bearing and seams.
    return (
      Math.min(...inland) > edge + 0.05 &&
      Math.max(...inland) < 1201 &&
      Math.min(...along) > 1 - landWest &&
      Math.max(...along) < landEast - 1
    )
  }
  if (!riverThroughStreet(eye.position, view).every(solid)) return false
  // A near plane cutting into the pavement can see through the top face.
  for (let i = 0; i < 4; i++) {
    const near = cornerRay.set((i & 1) * 2 - 1, (i & 2) - 1, -1).unproject(eye)
    if (!(near.y > 0.05)) return false
  }
  return true
}
const clipMatrix = new T.Matrix4(),
  view = new T.Frustum()
export const crownHeight = 0.82
function behindCrown(eye: T.PerspectiveCamera, includeRail: boolean) {
  const { x, y, z } = eye.position
  // A window sees the sky on the second bounce (water.indirect in world).
  // Only the main eye samples this river target, even between the shops.
  if (y > 3.25 || Math.abs(z) >= 15) return false
  view.setFromProjectionMatrix(clipMatrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
  if (view.intersectsBox(southeast) || northeast.some((b) => view.intersectsBox(b))) return false
  let lo = -Infinity,
    hi = Infinity
  for (let i = 0; i < 4; i++) {
    const { normal: n, constant: c } = view.planes[i]
    const a = n.x - 0.1 * n.z
    const b = -c - waterLevel * n.y - 57 * Math.abs(n.z)
    if (a > 1e-6) lo = Math.max(lo, b / a)
    if (a < -1e-6) hi = Math.min(hi, b / a)
  }
  // The 40 m slabs overlap. At y=.82 the central 30 m spans
  // |x|<=19.8 even allowing for drift and local slope.
  const t = (y - crownHeight) / (y - waterLevel)
  if (lo > hi) return false
  if (
    x + (lo - x) * t > -19.8 &&
    x + (hi - x) * t < 19.8 &&
    z + (-57 - 0.1 * hi - z) * t > -15 &&
    z + (57 - 0.1 * lo - z) * t < 15
  )
    return true
  if (!includeRail || lo < -200 || hi > 200) return false

  // |z + .1x| <= 57 and |x| <= 200 imply |b| < 59 and |u - x| < .39.
  // At y=.6, the overlapping slabs contain |u|<=19.92 up to |b|=19.
  // Their outer edges intersect the solid sill, which extends at least
  // to y=1.07 for |b|<=16, or 1.02 for |b|<=19. A ray inside the sill
  // at that height must cross it or strike the deck before y=.6.
  const r = (y - 0.6) / (y - waterLevel)
  const b = Math.abs(station(x, z)) * (1 - r) + 59 * r
  if (b > 19) return false
  const q = (y - (b <= 16 ? 1.07 : 1.02)) / (y - waterLevel)
  const u = transverse(x, z) * (1 - q)
  return u + (lo - 0.39) * q > -19.92 && u + (hi + 0.39) * q < 19.92
}

// On the bridge, many views along the avenue cannot see any of the Seine.
// Bound every eye-to-water ray, including a shifted lens. Only omit the
// mirror when the entire cone intersects the opaque deck before the river.
const cornerRay = new T.Vector3()
export const deckOcclusionHeight = 0.25
export function riverBehindDeck(eye: T.PerspectiveCamera, includeRail = false) {
  const { x, y, z } = eye.position
  // The deck is above 0.25 m for |x| < 19 and |z| < 43. Limit to cameras
  // well above the paving and keep the near clip clear of it.
  if (Math.abs(x) >= 19 || Math.abs(z) >= 43 || y < 2 || eye.near > 0.25) return false
  const sign = Math.sign(eye.matrixWorld.elements[10])
  let slope = 0
  for (let i = 0; i < 4; i++) {
    const ray = cornerRay.set((i & 1) * 2 - 1, (i & 2) - 1, -1).applyMatrix4(eye.projectionMatrixInverse)
    if (ray.lengthSq() > 0.25) return false
    ray.transformDirection(eye.matrixWorld)
    // This cone also stays inside the length of the two bank slabs.
    if (-ray.z * sign * 2 <= Math.abs(ray.x)) {
      if (!includeRail) return false
      // A wide cone still admits an independent bound on the water strip.
      slope = 2
    } else slope = Math.max(slope, Math.abs(ray.x / ray.z))
  }
  // A slope below 1 cannot reach the far bend (|dx| >= 349,
  // |dz| <= 150), so the 57 m bound applies to that cone. The maximum
  // z travel to that strip's far edge is attained along a corner ray.
  const run = (57 + Math.abs(z + 0.1 * x)) / (1 - 0.1 * slope)
  const reach = (run * (y - deckOcclusionHeight)) / (y - waterLevel)
  return (
    (slope < 1 && Math.abs(x) + slope * reach < 19 && Math.abs(z) + reach < 43) ||
    behindCrown(eye, includeRail)
  )
}

// At y=.25 the deck contains a solid 38 × 86 m rectangle. The virtual eye
// looks up from below the river, with its near plane on the water. Both
// depth endpoints of the box must project inside that rectangle. Each
// lateral extremum is monotone in depth so this covers all eight corners.
export function deckHidesBox(eye: T.Vector3, box: T.Box3) {
  const { min, max } = box
  const slab = deckOcclusionHeight
  if (min.y <= slab || eye.y >= waterLevel) return false
  const near = (slab - eye.y) / (min.y - eye.y)
  const far = (slab - eye.y) / (max.y - eye.y)
  return (
    eye.x + (min.x - eye.x) * (min.x < eye.x ? near : far) > -19 &&
    eye.x + (max.x - eye.x) * (max.x > eye.x ? near : far) < 19 &&
    eye.z + (min.z - eye.z) * (min.z < eye.z ? near : far) > -43 &&
    eye.z + (max.z - eye.z) * (max.z > eye.z ? near : far) < 43
  )
}

// From the roadway, every ray that clears the parapet meets the water more
// than 12 m past it. Banks and boats are then too small to read in the
// reflection. Both sides of the view must face the same, farther parapet.
export function riverFarFromDeck(eye: T.PerspectiveCamera) {
  const { x, y, z } = eye.position
  if (Math.abs(x) > 16 || Math.abs(z) > 43 || y < 1 || y > 3.5) return false
  let nearest = Infinity
  for (const u of [-1, 1]) {
    const ray = cornerRay
      .set(u, 0, -1)
      .applyMatrix4(eye.projectionMatrixInverse)
      .transformDirection(eye.matrixWorld)
    nearest = Math.min(nearest, 20 - x * Math.sign(ray.x))
  }
  return nearest > 12
}
