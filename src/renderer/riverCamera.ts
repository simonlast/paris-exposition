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
import { calm } from './calm.ts'
import { lasting, openings, softer, sparser } from './joined.ts'
export { waterLevel }
// Leave a guard band, so wide that a picture lasts for some of the way. Ripples look beyond the visible
// frustum and need this much of it.
export const mirrorScale = 0.75
const ripples = 0.92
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
  softer.set(mirror, Math.min(8, Math.max(calm?.river ?? 1, 1 / strengthOf(eye))))
  if (calm) {
    sparser.set(mirror, calm.sparse)
    if (calm.ready) lasting.add(mirror)
  }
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
  if (calm) {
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

/**
 * Remembers from where the river's mirror was drawn, and tells whether it serves another view.
 * What water mirrors hangs on where the eye is, not on where it looks. The river is never quite
 * still, and nothing in it is nearer than the quay, so a step of a hand's breadth doesn't show.
 * Water farther off allows more: what it mirrors is looked up by how far off that is (river.ts), so
 * only what one thing hides of another can be wrong. On the way through the air that is metres.
 */
export function riverMirrorLasts() {
  const place = new T.Vector3(),
    way = new T.Quaternion(),
    lens = new T.Matrix4()
  let turn = -1
  return {
    drawn(eye: T.PerspectiveCamera) {
      place.copy(eye.position)
      way.copy(eye.quaternion)
      lens.copy(eye.projectionMatrix)
      turn = turnLeft(eye)
    },
    /** `from` is how far off the nearest water in the view is, or less. */
    serves: (eye: T.PerspectiveCamera, from = 0) =>
      way.angleTo(eye.quaternion) + leans(place.distanceTo(eye.position), from) < turn &&
      place.distanceTo(eye.position) < stepLeft(from) &&
      sameLens(lens.elements, eye.projectionMatrix.elements),
  }
}
// The near side of the view changes with the height, and has no part in a mirror, which begins at the
// water. What it does not change still differs by its rounding.
const sameLens = (a: number[], b: number[]) => [0, 5, 8, 9].every((i) => Math.abs(a[i] - b[i]) < 1e-9)
// How far a mirror may be from the eye it serves.
const nearly = 0.12
const stepLeft = (from: number) => Math.max(nearly, 0.08 * from - 0.8)
// A step has the nearest water at another place in the picture, as a turn has. The guard band has
// to do for both.
const leans = (step: number, from: number) => Math.max(0, step - nearly) / Math.max(1, from)
// What the guard band leaves over at the nearer edge of the picture, for a turn.
function turnLeft(eye: T.PerspectiveCamera) {
  const { elements } = eye.projectionMatrix
  const half = 1 / Math.max(elements[0], elements[5])
  return Math.atan(half / mirrorScale) - Math.atan(half / ripples)
}

// Each part takes the page nearly as long as a whole mirror, as it goes through the scene again.
// Two spare the card its longest pictures.
const parts = 2
// How far ahead of its first picture a mirror is drawn, as a share of how far it may be from an eye.
// The rest is for an eye that changes its pace.
const lead = 0.75
/**
 * A mirror drawn whole makes one picture in every few take much longer than its neighbours. Whoever
 * moves evenly is soon in a place that is known now. So the next mirror is drawn for a place on the
 * way ahead, in parts, just before the last one stops to serve. It then serves on the way to that
 * place and on the way from it.
 */
export function riverMirrorAhead() {
  const eye = new T.PerspectiveCamera()
  const last = { place: new T.Vector3(), x: 0, y: 0 },
    step = { place: new T.Vector3(), x: 0, y: 0 },
    now = new T.Vector3()
  let known = 0
  // Where the camera will be some pictures later.
  const later = (camera: T.PerspectiveCamera, on: number) => {
    eye.copy(camera)
    eye.position.addScaledVector(step.place, on)
    eye.rotation.x += on * step.x
    eye.rotation.y += on * step.y
    eye.updateMatrixWorld()
    return eye
  }
  return {
    /** Where the mirror that is being drawn will serve best. */
    eye,
    /** Tells it of every picture. */
    follow(camera: T.PerspectiveCamera) {
      const { x, y } = camera.rotation
      now.subVectors(camera.position, last.place)
      const dx = x - last.x,
        dy = Math.atan2(Math.sin(y - last.y), Math.cos(y - last.y))
      // The way is known once two steps in a row are nearly the same.
      const even =
        now.distanceTo(step.place) <= 0.5 * Math.max(now.length(), step.place.length()) &&
        Math.hypot(dx - step.x, dy - step.y) <= 0.001 + 0.5 * Math.hypot(dx, dy)
      known = even ? known + 1 : 0
      step.place.copy(now)
      Object.assign(step, { x: dx, y: dy })
      last.place.copy(camera.position)
      Object.assign(last, { x, y })
    },
    /** In how many parts the next mirror is drawn from this picture on, and one if none is due. */
    begin(camera: T.PerspectiveCamera, from: number, lasts: ReturnType<typeof riverMirrorLasts>) {
      if (known < 2 || camera.rotation.order !== 'YXZ') return 1
      // The share of its way that a mirror gives up in each picture.
      const far = step.place.length()
      const turns = Math.hypot(step.x, step.y) + (stepLeft(from) > nearly ? far / from : 0)
      const share = Math.max(far / stepLeft(from), turns / turnLeft(camera))
      // It has to serve while the next one is drawn, and the last one until it is there.
      if (share > 1.2 || !lasts.serves(later(camera, parts - 2), from)) return 1
      // It would be there too early. The water comes nearer, too.
      const until = parts - 1
      if (lasts.serves(later(camera, until), from - until * far)) return 1
      later(camera, until + lead / Math.max(share, 1e-6))
      return parts
    },
  }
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
const nearest = new T.Vector3()
/** Turns an eye to the nearest water from so far up that it sees it over whatever stands between. */
export function riseToRiver(eye: T.PerspectiveCamera, high = 30) {
  eye.position.y = Math.max(eye.position.y, high)
  const [box] = [...waters].sort(
    (a, b) => a.distanceToPoint(eye.position) - b.distanceToPoint(eye.position),
  )
  eye.lookAt(box.clampPoint(eye.position, nearest))
  eye.updateMatrixWorld()
}
/** No water in the view is nearer than this. */
export const riverFrom = (view: T.Frustum, eye: T.Vector3) =>
  Math.min(...waters.filter((box) => view.intersectsBox(box)).map((box) => box.distanceToPoint(eye)))
/** And none in the view is farther than this. */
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
