import {
  aloft,
  banks,
  extent,
  clearGround,
  eyeLevel,
  footing,
  flightFloor,
  places,
  pylons,
  rad,
  foothold,
  slide,
  walkable,
  walkingEye,
  walkStep,
  type Spot,
  type View,
} from '../world/model.ts'
import { lowerWay, onQuay, wayOut } from '../world/passage.ts'
import { quayHeight, underHeight, underRoom } from '../world/quayFloor.ts'
import { beyond, edge, inFair, riseBeyond } from '../world/fair.ts'
import { route } from './route.ts'

// The map is the scene itself. A scroll rises straight from the pavement to
// this height, where the whole site is in view. Old map links open here.
export const summit: View = { x: 0, z: 590, y: 620, yaw: 0, pitch: -62 }
// Outside the main gate, looking through it to the bridge and the Dome.
export const entrance: View = { x: 0.4, z: -220, y: walkingEye, yaw: 180, pitch: 6 }
// Above this height a drag moves the ground, and the gaze depends on height alone.
export const mapHeight = 165
const { west, east } = extent
const north = -424,
  south = 631

export type Ground = { x: number; z: number }
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180

// The usual downward look at each height. Level on foot, steepest at the top.
export function tilt(y: number) {
  const up = Math.log(clamp(y, walkingEye, summit.y) / walkingEye) / Math.log(summit.y / walkingEye)
  return summit.pitch * up ** 1.455
}

// Never slide past the ground that is drawn. Whoever is already further out, at
// the camera of a photograph from the air, may only come closer.
export function confine(v: View, from: Ground = { x: 0, z: 0 }) {
  v.x = clamp(v.x, Math.min(west, from.x), Math.max(east, from.x))
  v.z = clamp(v.z, Math.min(north, from.z), Math.max(south, from.z))
}

// Height after a scroll, in pixels. Above the datum each pixel adds the same share
// of the height, below it the same distance. Heights sit on one scale of pixels, so
// one long scroll equals many short ones: Chrome merges the scrolls that arrive
// during a slow frame, and none of them may be lost.
const base = 20 / 3,
  share = 0.0018
const mark = (y: number) => (y < 0 ? y / base : Math.log(y / base + 1))
const heightAt = (mark: number) => base * (mark < 0 ? mark : Math.exp(mark) - 1)
export const rise = (y: number, pixels: number) => heightAt(mark(y) + pixels * share)
// Height `dt` seconds later for whoever is on the way to `goal`. It eases on that same scale, where each
// picture brings the ground nearer by a like share: in metres, a hard scroll from the pavement began with
// 86 in one picture. The whole way up takes at least 0.7 s, however hard somebody scrolls.
const fastest = 6
export function nearer(y: number, goal: number, dt: number) {
  const left = mark(goal) - mark(y),
    most = fastest * dt
  return heightAt(mark(y) + clamp(left * (1 - Math.exp(-dt * 9)), -most, most))
}

// Rise or sink on the spot. The heading never changes, and the gaze dips with
// height alone. What the visitor added by looking up or down fades with the
// climb, so the site is always in view from the top.
export function climb(v: View, y: number) {
  const from = v.y
  let own = v.pitch - tilt(from)
  if (y > from) {
    const top = from < mapHeight ? mapHeight : summit.y
    own *= clamp((top - y) / Math.max(1e-6, top - from), 0, 1)
  }
  v.pitch = clamp(tilt(y) + own, -85, 84)
  v.y = y
}

const solids = [
  ...places.map((place) => ({ ...place, place })),
  ...pylons.map((p) => ({ ...p, h: p.h + 5, place: undefined })),
].map((p) => ({
  ...p,
  c: Math.cos(p.rot * rad),
  s: Math.sin(p.rot * rad),
}))
// Lowest safe height over a point, with room for cornices and statues.
export function clearance(x: number, z: number, margin = 2) {
  let y = walkingEye
  for (const p of solids) {
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx * p.c + dz * p.s) > p.w / 2 + margin) continue
    if (Math.abs(dz * p.c - dx * p.s) > p.d / 2 + margin) continue
    y = Math.max(y, p.h + 5)
  }
  return y
}

// Rising under the bridge leads out from under it first.
export function ascend(v: View, y: number) {
  if (!v.low) return climb(v, y)
  const way = wayOut(v) ?? []
  let left = Math.min(0.35, (y - v.y) * 2)
  for (const p of way.slice(1)) {
    const d = Math.hypot(p.x - v.x, p.z - v.z)
    if (d > left) {
      v.x += ((p.x - v.x) * left) / d
      v.z += ((p.z - v.z) * left) / d
      return
    }
    v.x = p.x
    v.z = p.z
    left -= d
  }
  delete v.low
}

// Where the way down from a spot ends. In a court with no way out the search takes up to half a second, which
// would hold up the picture, so it goes on a little with each one and begins while somebody still rises.
// One descent keeps its goal, or two spots equally near could take turns.
let way: Ground & { search?: Generator<void, Ground | undefined>; to?: Ground } = { x: NaN, z: NaN }
function wayDown(v: Ground, enough: () => boolean) {
  if (way.x !== v.x || way.z !== v.z) way = { x: v.x, z: v.z, search: searching(v.x, v.z, walkable) }
  while (way.search) {
    const { done, value } = way.search.next()
    if (done) way = { x: v.x, z: v.z, to: value as Ground | undefined }
    else if (enough()) break
  }
  return way
}
/** Search on for the way down from here, until `enough` says so. */
export function foresee(v: View, enough: () => boolean) {
  if (!v.low && !overWater(v.x, v.z)) wayDown(v, enough)
}

// Sink towards the nearest open ground. Above a roof the way down slides aside,
// a little with every metre, and is over open ground before it reaches the roof.
export function sink(v: View, y: number, enough = () => false) {
  if (y >= v.y || overWater(v.x, v.z)) return climb(v, y)
  const { search, to } = wayDown(v, enough)
  // Until it is known where to, straight down is right as long as no roof is near.
  if (search) return climb(v, Math.min(v.y, Math.max(y, clearance(v.x, v.z, 12) + 8)))
  if (!to) return
  if (Math.hypot(to.x - v.x, to.z - v.z) < 1e-6) return climb(v, y)
  settleOver(v, y, to)
  way = { x: v.x, z: v.z, to }
}
function settleOver(v: View, y: number, to: Ground) {
  const dx = to.x - v.x,
    dz = to.z - v.z,
    distance = Math.hypot(dx, dz)
  const free = roofBetween(v, to) + 4
  const start = Math.min(v.y, free + Math.max(20, distance))
  if (v.y > free) {
    y = Math.max(y, free)
    if (y >= start) return climb(v, y)
    // Just above a cornice there is little left to sink. Move aside first.
    const t = Math.min((start - y) / (start - free), Math.max(0.3, (v.y - y) * 0.5) / distance)
    if (t < (start - y) / (start - free)) y = v.y
    v.x += dx * t
    v.z += dz * t
    climb(v, y)
    return
  }
  // Already between the roofs. Move out from over the hedge before sinking.
  const t = Math.min(1, ((v.y - y) * 0.7) / distance)
  v.x += dx * t
  v.z += dz * t
}
function roofBetween(a: Ground, b: Ground) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3)
  let roof = clearance(b.x, b.z)
  for (let i = 0; i < steps; i++)
    roof = Math.max(roof, clearance(mix(a.x, b.x, i / steps), mix(a.z, b.z, i / steps)))
  return roof
}

// Direction of a screen point, given from -1 to 1 with y up.
function ray(v: View, sx: number, sy: number, fov: number, aspect: number) {
  const half = Math.tan((fov * rad) / 2)
  const px = sx * half * aspect,
    py = sy * half
  const a = v.yaw * rad,
    b = v.pitch * rad
  const forward = Math.cos(b) - py * Math.sin(b)
  return {
    x: Math.sin(a) * forward + Math.cos(a) * px,
    y: Math.sin(b) + py * Math.cos(b),
    z: -Math.cos(a) * forward + Math.sin(a) * px,
  }
}
// Where the line through a screen point meets level ground.
export function level(v: View, sx: number, sy: number, fov: number, aspect: number) {
  const d = ray(v, sx, sy, fov, aspect)
  const reach = d.y < -0.02 ? eyeLevel(v) / -d.y : Infinity
  return reach > 6000 ? undefined : { x: v.x + d.x * reach, z: v.z + d.z * reach }
}
// What a screen point shows: the ground, or the building in front of it. Gates
// and courts are open to look through. The sky shows nothing.
export function look(v: View, sx: number, sy: number, fov: number, aspect: number) {
  const d = ray(v, sx, sy, fov, aspect)
  const eye = eyeLevel(v)
  const ground = d.y < -0.0015 ? eye / -d.y : Infinity
  const end = Math.min(ground, 1500)
  const flat = Math.hypot(d.x, d.z)
  const tallest = 120
  let at = eye > tallest ? (eye - tallest) / -d.y : 0.4
  for (; at < end; at += Math.max(0.4, at * 0.004)) {
    const x = v.x + d.x * at,
      z = v.z + d.z * at,
      y = eye + d.y * at
    const place = within(x, z, y)
    if (place && !walkable(x, z)) return { x, z, away: at * flat, place }
  }
  if (ground > 6000) return
  // Past the edge of the street the line goes on down to the quay.
  for (let at = ground; at < ground + 7 / -d.y; at += 0.25) {
    const x = v.x + d.x * at,
      z = v.z + d.z * at
    // Seen from the quay, the floor goes on under the bridge.
    if (eye < -1 && underRoom(x, z) && eye + d.y * at <= underHeight(x, z)!)
      return { x, z, away: at * flat, place: undefined, low: !onQuay(x, z) }
    if (eye >= -1 && clearGround(x, z)) break
    const floor = quayHeight(x, z)
    if (floor !== undefined && eye + d.y * at <= floor)
      return { x, z, away: at * flat, place: undefined }
  }
  return { x: v.x + d.x * ground, z: v.z + d.z * ground, away: ground * flat, place: undefined }
}
function within(x: number, z: number, y: number) {
  for (const p of solids) {
    if (y > p.h || !p.place) continue
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx * p.c + dz * p.s) < p.w / 2 && Math.abs(dz * p.c - dx * p.s) < p.d / 2)
      return p.place
  }
}

// Whether a visitor put down here could walk away. A spot shut in between walls
// or tables is open ground too, but a trap. Outward ways are tried first, so in
// the open this takes a few dozen looks.
// Strides of 25 cm can miss a slot between two houses, so a no is asked again in short
// ones. That takes a third of a second in a large court, so it is asked once for each.
const courts = new Set<number>()
const square = (x: number, z: number) => Math.round(x * 10) * 16384 + Math.round(z * 10)
export const leads = (x: number, z: number, far = 25) => whole(leading(x, z, far))
// Searches pause now and then, so that a picture can come in between.
function whole<T>(search: Generator<void, T>) {
  for (;;) {
    const { done, value } = search.next()
    if (done) return value as T
  }
}
function* leading(x: number, z: number, far = 25): Generator<void, boolean> {
  if (courts.has(square(x, z))) return false
  if (!(yield* shutIn(x, z, far, 0.25))) return true
  const court = yield* shutIn(x, z, far, 0.1)
  court?.forEach((at) => courts.add(square(at.x, at.z)))
  return !court
}
// The ground that can be reached from here, if none of it lies further off.
function* shutIn(x: number, z: number, far: number, cell: number): Generator<void, Spot[] | undefined> {
  const start: Spot = { x, z }
  const seen = new Set([0])
  const court = [start]
  const next = [{ i: 0, j: 0, at: start }]
  for (let spot = next.pop(); spot; spot = next.pop()) {
    const { i, j, at } = spot
    yield
    if (Math.hypot(i, j) * cell > far) return
    const ways = [
      { i: i + 1, j },
      { i: i - 1, j },
      { i, j: j + 1 },
      { i, j: j - 1 },
    ].sort((a, b) => Math.hypot(a.i, a.j) - Math.hypot(b.i, b.j))
    for (const way of ways) {
      const key = way.i * 1024 + way.j
      if (seen.has(key)) continue
      seen.add(key)
      const step = foothold(at, x + way.i * cell, z + way.j * cell)
      if (!step) continue
      court.push(step)
      next.push({ ...way, at: step })
    }
  }
  return court
}
// A spot one stride from a wall would open on a close-up of that wall.
const clear = (x: number, z: number) =>
  walkable(x, z) && [-1, 1].every((s) => walkable(x + s, z) && walkable(x, z + s))
// Nearest open ground, searching outwards.
export const openGround = (x: number, z: number) => whole(searching(x, z))
// `here` tells whether the spot itself will do. Who comes straight down may land beside a wall.
function* searching(x: number, z: number, here = clear): Generator<void, Ground | undefined> {
  if (here(x, z) && (yield* leading(x, z))) return { x, z }
  // From outside the fair, search from the nearest part of its edge.
  if (!inFair(x, z)) {
    const near = edge(x, z)
    x = near.x
    z = near.z
  }
  for (let r = 1; r < 420; r += Math.max(1, r * 0.05))
    for (let i = 0; i < 32; i++) {
      yield
      const a = (i * Math.PI) / 16
      const p = { x: x + r * Math.sin(a), z: z + r * Math.cos(a) }
      if (clear(p.x, p.z) && (yield* leading(p.x, p.z))) return p
    }
}

// Where a click leads: the spot itself, at eye level and facing as before. In
// front of something nobody can stand on, a few steps back and facing it.
export const landing = (v: View, hit: Spot & { away: number }) => whole(seekLanding(v, hit))
export function* seekLanding(v: View, hit: Spot & { away: number }): Generator<void, View | undefined> {
  const { x, z, away } = hit
  const pitch = clamp(v.y > 4 ? 0 : v.pitch, -8, 14)
  if (hit.low) return { x, z, y: walkingEye, yaw: v.yaw, pitch, low: true }
  if (walkable(x, z) && (yield* leading(x, z))) return { x, z, y: walkingEye, yaw: v.yaw, pitch }
  const back = Math.min(5, away * 0.5) / Math.max(1e-6, away)
  const spot = yield* searching(mix(x, v.x, back), mix(z, v.z, back))
  if (!spot) return
  // Whoever is brought back from beyond the fence keeps the heading, or every
  // such landing would look out at the scenery.
  const aside = inFair(x, z) ? Math.hypot(x - spot.x, z - spot.z) : 0
  const yaw = aside > 0.5 ? v.yaw + turn(v.yaw, Math.atan2(x - spot.x, spot.z - z) / rad) : v.yaw
  return { ...spot, y: walkingEye, yaw, pitch }
}

const below = (v: View) => v.low === true || onQuay(v.x, v.z)

export type Flight = { duration: number; at: (seconds: number) => View; to: View }
// Close on the target sideways only while above every roof on the way. The
// last part is straight down over open ground, and a climb is the reverse.
function descend(from: View, to: View, roof: number) {
  const top = Math.log(from.y + 10),
    foot = Math.log(to.y + 10)
  return (e: number): View => {
    const y = Math.exp(mix(top, foot, e)) - 10
    const u = from.y > roof ? 1 - clamp((y - roof) / (from.y - roof), 0, 1) ** 1.5 : 1
    const level = 1 - smooth((y - to.y) / Math.min(60, from.y - to.y))
    return {
      x: mix(from.x, to.x, u),
      z: mix(from.z, to.z, u),
      y,
      // Spread a half turn over the whole descent, or it spins.
      yaw: from.yaw + turn(from.yaw, to.yaw) * e,
      pitch: mix(from.pitch, to.pitch, level),
    }
  }
}
export const flight = (from: View, to: View) => whole(seekFlight(from, to))
export function* seekFlight(from: View, to: View): Generator<void, Flight> {
  const lower = from.y < 4 && below(from) && below(to) && lowerWay(from, to)
  if (lower) return walk(from, to, lower)
  if (from.low) {
    // Out from under the bridge first, then as from anywhere else.
    const way = wayOut(from)
    const mouth = way?.at(-1) ?? from
    const gate = { x: mouth.x, z: mouth.z, y: walkingEye, yaw: from.yaw, pitch: from.pitch }
    const first = walk(from, gate, way ?? [from, gate]),
      then = yield* seekFlight(gate, to)
    return {
      duration: first.duration + then.duration,
      to,
      at: (s) => (s < first.duration ? first.at(s) : then.at(s - first.duration)),
    }
  }
  const low = from.y < 4 && walkable(from.x, from.z)
  return (low && standing(to) && (yield* stroll(from, to))) || soar(from, to)
}
// Between two spots on the ground, a fast walk around whatever is in the way.
function* stroll(from: View, to: View): Generator<void, Flight | undefined> {
  const way = yield* route(from, to)
  return way && walk(from, to, way)
}
function walk(from: View, to: View, way: Ground[]): Flight {
  const lower = below(from) && below(to)
  const lengths = [0]
  for (let i = 1; i < way.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z))
  const total = lengths.at(-1)!
  const duration = clamp(0.5 + 0.28 * Math.sqrt(total), 0.6, 7)
  return {
    duration,
    to,
    at: (s) => {
      const t = clamp(s / duration, 0, 1)
      if (t === 1) return { ...to }
      const e = smooth(t),
        gone = e * total
      let i = 1
      while (i < way.length - 1 && lengths[i] < gone) i++
      const u = (gone - lengths[i - 1]) / Math.max(1e-6, lengths[i] - lengths[i - 1])
      const x = mix(way[i - 1].x, way[i].x, u),
        z = mix(way[i - 1].z, way[i].z, u)
      return {
        x,
        z,
        ...((from.low || to.low || lower) && !onQuay(x, z) && { low: true }),
        y: mix(from.y, to.y, e),
        yaw: from.yaw + turn(from.yaw, to.yaw) * e,
        pitch: mix(from.pitch, to.pitch, e),
      }
    },
  }
}
function soar(from: View, to: View): Flight {
  const distance = Math.hypot(to.x - from.x, to.z - from.z)
  const roof = distance > 0.5 ? roofBetween(from, to) : walkingEye
  const [low, high] = from.y < to.y ? [from, to] : [to, from]
  const span = Math.abs(Math.log((high.y + 10) / (low.y + 10)))
  const duration = clamp(1.1 + span * 0.55 + distance / 900, 1.2, 4)
  if (high.y > roof + 12 || distance <= 0.5) {
    const path = descend(high, low, roof)
    return {
      duration,
      to,
      at: (s) => {
        const t = clamp(s / duration, 0, 1)
        if (t === 1) return { ...to }
        return path(high === from ? ease(t) : 1 - ease(t))
      },
    }
  }
  // Two low points. Rise straight up, cross over the roofs, come straight down.
  const peak = clamp(Math.max(roof + 6, distance * 0.3), 8, 260)
  const total = clamp(2 + distance / 260, 2.4, 4)
  return {
    duration: total,
    to,
    at: (s) => {
      const t = clamp(s / total, 0, 1)
      if (t === 1) return { ...to }
      const u = ease(clamp((t - 0.27) / 0.46, 0, 1))
      const up = smooth(t / 0.3),
        down = smooth((t - 0.7) / 0.3)
      const y = t < 0.5 ? mix(from.y, peak, up) : mix(peak, to.y, down)
      return {
        x: mix(from.x, to.x, u),
        z: mix(from.z, to.z, u),
        y,
        yaw: from.yaw + turn(from.yaw, to.yaw) * smooth(t),
        pitch: t < 0.5 ? mix(from.pitch, tilt(peak), up) : mix(tilt(peak), to.pitch, down),
      }
    },
  }
}

// The surface under the eye is the only floor: paving, steps, the river, or the
// top of whatever stands there.
export function lowest(x: number, z: number) {
  if (walkable(x, z)) return walkingEye
  // Beyond the fence the lowest way rises with the distance. The higher the
  // eye, the further out it may go, and coming down leads back to the fair.
  const out = beyond(x, z)
  if (out) return Math.max(clearance(x, z, 0.5), riseBeyond(out))
  const low = flightFloor(x, z)
  return low < walkingEye ? low : Math.max(4, clearance(x, z, 0.5))
}
export const standing = (v: View) => v.y < walkingEye + 0.05 && (v.low === true || walkable(v.x, v.z))
// Move across. Near the ground walls and edges stop the way, higher up they pass
// below. Speed grows with height, from a brisk walk to the whole site, and picks
// up quickly on leaving the ground. `held` is how long the key has been down, in
// seconds: low flight builds up to 1.5 times over the first two. At eye level it
// changes nothing, so rising and landing never jump.
export function pace(y: number, held = 0) {
  const h = Math.max(0, y - walkingEye)
  const u = Math.min(1, held / 2)
  const surge = (0.7 * u * u * (3 - 2 * u) * h * 30) / ((h + 1.5) * (h + 30))
  return (1.65 + 0.52 * h + (10 * h) / (h + 8)) * (1 + surge)
}
export function move(v: View, dx: number, dz: number) {
  // A link from before the quays were open names a height over the river.
  if (v.y < 1 && walkable(v.x, v.z)) v.y = walkingEye
  // Low down a slow frame could step across a wall or a rail, so take it in parts.
  const step = standing(v) ? walkStep : glide
  const reach = step === walkStep ? 0.2 : 0.6
  const parts = v.y < 40 ? Math.ceil(Math.hypot(dx, dz) / reach) : 1
  for (let i = 0; i < parts; i++) step(v, dx / parts, dz / parts)
}
// The nearest height that puts the eye at a level. Beside a wall the eye does not
// always rise with the height, so look outwards a little at a time.
function heightFor(v: View, level: number) {
  const off = (y: number) => eyeLevel({ ...v, y }) - level
  const start = off(v.y)
  let best: number | undefined
  for (const way of [1, -1]) {
    let last = start
    for (let k = 1; k <= 160; k++) {
      const y = v.y + way * k * 0.05
      if (y < walkingEye || (best !== undefined && Math.abs(y - v.y) > Math.abs(best - v.y))) break
      const now = off(y)
      if (now * start <= 0) {
        best = y - way * 0.05 * (now / (now - last))
        break
      }
      last = now
    }
  }
  return best
}
function glide(v: View, dx: number, dz: number) {
  // Whoever is already below a roof line may always leave.
  const from = { x: v.x, z: v.z }
  const was = { ...v }
  const floor = Math.max(v.y, lowest(v.x, v.z)) + 1e-6
  const near = v.y < walkingEye + 3.1 && v.y > 1 && !overWater(v.x, v.z)
  const foot = near ? footing(v.x, v.z) : 0
  slide(v, dx, dz, (x, z) => lowest(x, z) <= floor)
  // Low over the edge of a quay the ground drops away or rises like a wall. The
  // eye goes on as if the wall were not there, and stops at it if it is too low.
  if (near && v.y > 1) {
    const wall = footing(v.x, v.z) - foot
    if (Math.abs(wall) > 0.5) {
      const jump = wall * (1 - aloft(v.y))
      const y = heightFor(v, eyeLevel(v) - jump)
      if (y !== undefined) v.y = y
      else if (Math.abs(jump) > 0.5) Object.assign(v, was)
    }
  }
  confine(v, from)
}
// Over the river there is no ground to reach.
export function overWater(x: number, z: number) {
  return inFair(x, z) && !walkable(x, z) && Math.abs(z - banks(x)) < 52 && flightFloor(x, z) < 0
}
