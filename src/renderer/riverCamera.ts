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
import { softer } from './joined.ts'
export { waterLevel }
// Leave a guard band for ripples sampling beyond the visible frustum.
export const mirrorScale = 0.92
// And a wider one while one moves, so that a picture lasts for some of the way.
export const mirrorScaleMoving = 0.75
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
export function waterPart(eye: T.PerspectiveCamera, scale = mirrorScale): Part {
  const matrix = clipMatrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  const wide = 1 / scale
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
    const from = Math.max(-1, (low[k] - more) * scale),
      to = Math.min(1, (high[k] + more) * scale)
    const share = shares.find((share) => 2 * share >= to - from) ?? 1
    const middle = Math.max(share - 1, Math.min(1 - share, (from + to) / 2))
    return { middle, share }
  })
  // What is above the middle of the view is below it in the mirror.
  return { x: across.middle, y: 0 - along.middle, w: across.share, h: along.share }
}

// Reflection across a horizontal plane negates pitch, roll and the
// vertical principal point, including any plate crop.
export function reflectCamera(
  eye: T.PerspectiveCamera,
  mirror: T.PerspectiveCamera,
  scale = mirrorScale,
  part = whole,
) {
  riverMirrors.add(mirror)
  softer.set(mirror, Math.min(8, 1 / strengthOf(eye)))
  mirror.copy(eye)
  mirror.position.y = 2 * waterLevel - eye.position.y
  mirror.rotation.x *= -1
  mirror.rotation.z *= -1
  mirror.updateMatrixWorld()
  const proj = mirror.projectionMatrix
  const m = proj.elements
  m[0] *= scale / part.w
  m[5] *= scale / part.h
  m[8] = (m[8] * scale + part.x) / part.w
  m[9] = (part.y - m[9] * scale) / part.h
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
    drawn(eye: T.PerspectiveCamera, scale: number) {
      place.copy(eye.position)
      way.copy(eye.quaternion)
      lens.copy(eye.projectionMatrix)
      turn = turnLeft(eye, scale)
    },
    /** `from` is how far off the nearest water in the view is, or less. `late` allows so many times as much. */
    serves: (eye: T.PerspectiveCamera, from = 0, late = 1) =>
      way.angleTo(eye.quaternion) + leans(place.distanceTo(eye.position), from) <
        Math.min(late, guard) * turn &&
      place.distanceTo(eye.position) < late * stepLeft(from) &&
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
function turnLeft(eye: T.PerspectiveCamera, scale: number) {
  const { elements } = eye.projectionMatrix
  const half = 1 / Math.max(elements[0], elements[5])
  return Math.atan(half / scale) - Math.atan(half / mirrorScale)
}

// At most in so many strips. The card chooses what stands in each, so a strip costs little more than its
// share, and no picture takes much longer than its neighbours.
const strips = 8
// So far from their mean, as a share of the larger one, steps of an even hand may be.
const uneven = 0.75
// So many pictures ahead at most, for an eye that hardly moves.
const farthest = 20
/**
 * While one moves the next mirror may come late, up to this many times as far on. A hand that hurries a
 * little would otherwise pay for most of the strips and then for a whole mirror as well.
 */
export const lateMirror = 2
// A turn that goes farther would show the edge of the mirror's picture, even without a ripple.
const guard = 1.35
// How far ahead of its first picture a mirror is drawn, as a share of how far it may be from an eye.
// The rest is for an eye that changes its pace.
const lead = 0.75
/**
 * A mirror drawn whole makes one picture in every few take much longer than its neighbours. Whoever
 * moves evenly is soon in a place that is known now. So the next mirror is drawn for a place on the
 * way ahead, in strips, just before the last one stops to serve. It then serves on the way to that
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
      // The way is known once some steps in a row are much the same. A hand is never quite even, so what
      // counts is their mean.
      const [turn, mean] = [Math.hypot(dx, dy), Math.hypot(step.x, step.y)]
      const even =
        now.distanceTo(step.place) <= uneven * Math.max(now.length(), step.place.length()) &&
        Math.hypot(dx - step.x, dy - step.y) <= 0.001 + uneven * Math.max(turn, mean)
      known = even ? known + 1 : 0
      const share = Math.max(0.2, 1 / (known + 1))
      step.place.lerp(now, share)
      step.x += share * (dx - step.x)
      step.y += share * (dy - step.y)
      last.place.copy(camera.position)
      Object.assign(last, { x, y })
    },
    /**
     * In how many strips the next mirror is drawn from this picture on, and one if none is due. `old`
     * says that the last one is, although it still serves.
     */
    begin(
      camera: T.PerspectiveCamera,
      from: number,
      lasts: ReturnType<typeof riverMirrorLasts>,
      old = false,
    ) {
      if (camera.rotation.order !== 'YXZ') return 1
      if (known < 2) {
        // Nobody knows the way. One for here serves for a while.
        if (old) later(camera, 0)
        return old ? strips : 1
      }
      // The share of its way that a mirror gives up in each picture.
      const far = step.place.length()
      const turns = Math.hypot(step.x, step.y) + (stepLeft(from) > nearly ? far / from : 0)
      const share = Math.max(far / stepLeft(from), turns / turnLeft(camera, mirrorScaleMoving))
      if (share > 1.2 * lateMirror) return 1
      for (let of = strips; of > 1; of--) {
        // The last one has to serve until the next one is there. The water comes nearer, too.
        const until = of - 1
        if (!lasts.serves(later(camera, until - 1), from - (until - 1) * far, lateMirror)) continue
        // It would be there too early. One picture is to spare.
        if (!old && of === strips && lasts.serves(later(camera, until + 1), from - (until + 1) * far))
          return 1
        later(camera, until + Math.min(farthest, lead / Math.max(share, 1e-6)))
        return of
      }
      return 1
    },
  }
}

// Project the entire flat water mesh onto the top of the nearer bank.
// Every ray from the eye crosses y=0 at the same fraction t. Its footprint
// there is a scaled rectangle in bank coordinates, even for a cropped lens.
// Reject only if that whole rectangle lies on a single solid upper slab.
// See landscape.ts. Clearance covers the rounded survey bearing and seams.
const bankScale = 1 / Math.hypot(1, waterPlane.gradient)
export function riverBehindBank(eye: T.PerspectiveCamera) {
  const { x, y, z } = eye.position
  if (y <= eye.near || y > 30) return false
  const { halfLength, halfWidth, gradient } = waterPlane
  const bank = (z + gradient * x) * bankScale
  const side = Math.sign(bank)
  const t = y / (y - waterLevel)
  const end = (x - gradient * z) * bankScale * (1 - t) + side * 56 * gradient * bankScale
  const inland = Math.abs(bank) * (1 - t) - 56 * bankScale
  const reach = halfLength * t
  // The ledge of the tram is open to the sky, so on that bank the ground is
  // whole only from the street wall on.
  const edge = side < 0 ? Math.max(northApron.back, farBank.inner + 0.35) : eastApron.back
  if (
    inland - halfWidth * t <= edge + 0.05 ||
    inland + halfWidth * t >= 1201 ||
    end - reach <= 1 - landWest ||
    end + reach >= landEast - 1 ||
    (side > 0 && end + reach >= southTurn - 0.05)
  )
    return false
  // A near plane cutting into the pavement can see through the top face.
  for (let i = 0; i < 4; i++) {
    const near = cornerRay.set((i & 1) * 2 - 1, (i & 2) - 1, -1).unproject(eye)
    if (!(near.y > 0.05)) return false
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
