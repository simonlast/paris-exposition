// Which triangles could show in one of the next pictures if nothing stood before them, and a check by brute
// force that whoever answers that never leaves one out. Without a card: numbers alone.
import * as T from 'three'

/**
 * @typedef {{ go: number, turn: number }} Margin
 * @typedef {{ place: T.Vector3, sight: T.Quaternion, tan: [number, number] }} Eye tan: half the picture at 1 m
 * @typedef {[T.Vector3, T.Vector3, T.Vector3]} Triangle
 */

const a = new T.Vector3(),
  b = new T.Vector3(),
  n = new T.Vector3(),
  turned = new T.Quaternion()

/** Whether it can't be told that the triangle stays outside or turned away while the eye keeps to the margin. */
export function couldShow(
  /** @type {Triangle} */ [p, q, r],
  oneSided,
  { place, sight, tan },
  { go, turn },
) {
  if (oneSided) {
    // Seen from behind for as long as the eye is behind its plane. Turning changes nothing.
    n.crossVectors(a.subVectors(q, p), b.subVectors(r, p)).normalize()
    if (n.dot(a.subVectors(place, p)) < -go - 1e-6) return false
  }
  // Each side of the picture is a plane through the eye. It may tilt by `turn` and move by `go`.
  const sides = [
    [-1, 0, -tan[0]],
    [1, 0, -tan[0]],
    [0, -1, -tan[1]],
    [0, 1, -tan[1]],
    [0, 0, -1],
  ]
  const swing = 2 * Math.sin(Math.min(Math.PI, turn) / 2)
  return sides.every(([x, y, z]) => {
    n.set(x, y, z).normalize().applyQuaternion(sight)
    return [p, q, r].some((at) => {
      a.subVectors(at, place)
      return n.dot(a) + swing * a.length() + go >= -1e-6
    })
  })
}

// Where a dot is looked at, as on the card.
const four = [
  [0.375, 0.125],
  [0.875, 0.375],
  [0.125, 0.625],
  [0.625, 0.875],
]
const near = 0.05

/** Whether the triangle covers a place at which this very picture is looked at, each of them tried. */
export function covers(triangle, oneSided, { place, sight, tan }, [wide, high]) {
  const back = turned.copy(sight).invert()
  const [p, q, r] = triangle.map((at) => at.clone().sub(place).applyQuaternion(back))
  // Its plane, and for each side how far a ray goes past it. A ray through the eye meets the triangle where all
  // three have the sign of the whole.
  const sides = [
    [q, r],
    [r, p],
    [p, q],
  ].map(([from, to]) => from.clone().cross(to))
  const whole = p.dot(sides[0])
  // Above nothing for one that is turned away.
  if (oneSided ? whole >= 0 : whole === 0) return false
  // What of it lies before the eye, for the dots that it can reach.
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  const corners = [p, q, r]
  const reach = ({ x, y, z }) => {
    const on = [(1 - x / z / tan[0]) * 0.5 * wide, (1 - y / z / tan[1]) * 0.5 * high]
    for (const k of [0, 1]) {
      box[k] = Math.min(box[k], on[k])
      box[k + 2] = Math.max(box[k + 2], on[k])
    }
  }
  corners.forEach((one, i) => {
    const next = corners[(i + 1) % 3]
    if (one.z <= -near) reach(one)
    if (one.z <= -near !== next.z <= -near)
      reach(a.lerpVectors(one, next, (-near - one.z) / (next.z - one.z)))
  })
  const [left, top] = box.map((v) => Math.max(0, Math.floor(v))),
    right = Math.min(wide - 1, Math.floor(box[2])),
    bottom = Math.min(high - 1, Math.floor(box[3]))
  const sign = Math.sign(whole)
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++)
      for (const [u, v] of four) {
        const dx = ((2 * (x + u)) / wide - 1) * tan[0],
          dy = ((2 * (y + v)) / high - 1) * tan[1]
        let sum = 0
        const inside = sides.every((n) => {
          const past = sign * (n.x * dx + n.y * dy - n.z)
          sum += past
          return past >= 0
        })
        if (inside && Math.abs(whole) > near * sum) return true
      }
  return false
}

/**
 * Walks, turns, flies and looks closer, and asks `rule` once in `pictures` pictures, as the card would.
 * Tells how many triangles showed in a picture though the rule had left them out, and how many it left out.
 * With `first` it stops at the first one.
 */
export function neverMissing(rule, things, ways, { pictures = 8, size = [96, 64], first = false } = {}) {
  const told = { missing: 0, leftOut: 0, asked: 0, pictures: 0, first: undefined }
  for (const [name, way, margin] of ways)
    for (let from = 0; from < 5 * pictures; from += pictures) {
      const then = way(from)
      const gone = things.filter(({ at, oneSided }) => !rule(at, oneSided, then, margin, size))
      told.asked += things.length
      told.leftOut += gone.length
      for (let k = 0; k < pictures; k++) {
        const eye = way(from + k)
        // Whoever goes further than was said has everything drawn.
        if (eye.place.distanceTo(then.place) > margin.go || eye.sight.angleTo(then.sight) > margin.turn)
          break
        told.pictures++
        for (const { at, oneSided, kind } of gone)
          if (covers(at, oneSided, eye, size)) {
            told.missing++
            told.first ??= `${name}, ${kind}, ${k} pictures later`
            if (first) return told
          }
      }
    }
  return told
}
