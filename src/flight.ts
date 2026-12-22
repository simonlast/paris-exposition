import {
  banks,
  extent,
  clearGround,
  eyeLevel,
  flightFloor,
  places,
  pylons,
  rad,
  inStride,
  slide,
  walkable,
  walkingEye,
  walkStep,
  type Place,
  type View,
} from './model.ts'
import { quayHeight } from './quayFloor.ts'
import { beyond, edge, inFair } from './fair.ts'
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
export function rise(y: number, pixels: number) {
  const base = 20 / 3,
    share = 0.0018
  const at = (y < 0 ? y / base : Math.log(y / base + 1)) + pixels * share
  return base * (at < 0 ? at : Math.exp(at) - 1)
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

// Sink towards the nearest open ground. Above a roof the way down slides aside,
// a little with every metre, and is over open ground before it reaches the roof.
export function sink(v: View, y: number) {
  if (y >= v.y || walkable(v.x, v.z) || overWater(v.x, v.z)) return climb(v, y)
  const to = openGround(v.x, v.z)
  if (!to) return
  const dx = to.x - v.x,
    dz = to.z - v.z,
    distance = Math.hypot(dx, dz)
  const free = roofBetween(v, to) + 4
  const start = Math.min(v.y, free + Math.max(20, distance))
  if (v.y > free) {
    y = Math.max(y, free)
    if (y >= start) return climb(v, y)
    const t = (start - y) / (start - free)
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
    if (clearGround(x, z)) break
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
export function leads(x: number, z: number, far = 25) {
  const cell = 0.25
  const seen = new Set([0])
  const next = [{ i: 0, j: 0 }]
  for (let spot = next.pop(); spot; spot = next.pop()) {
    const { i, j } = spot
    if (Math.hypot(i, j) * cell > far) return true
    const at = { x: x + i * cell, z: z + j * cell }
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
      const px = x + way.i * cell,
        pz = z + way.j * cell
      if (walkable(px, pz) && inStride(at, px, pz)) next.push(way)
    }
  }
  return false
}
// Nearest open ground, searching outwards.
export function openGround(x: number, z: number): Ground | undefined {
  // A spot one stride from a wall would open on a close-up of that wall.
  const clear = (x: number, z: number) =>
    walkable(x, z) && [-1, 1].every((s) => walkable(x + s, z) && walkable(x, z + s))
  if (clear(x, z) && leads(x, z)) return { x, z }
  // From outside the fair, search from the nearest part of its edge.
  if (!inFair(x, z)) {
    const near = edge(x, z)
    x = near.x
    z = near.z
  }
  for (let r = 1; r < 420; r += Math.max(1, r * 0.05))
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16
      const p = { x: x + r * Math.sin(a), z: z + r * Math.cos(a) }
      if (clear(p.x, p.z) && leads(p.x, p.z)) return p
    }
}

// Where a click leads: the spot itself, at eye level and facing as before. In
// front of something nobody can stand on, a few steps back and facing it.
export function landing(v: View, hit: { x: number; z: number; away: number }): View | undefined {
  const { x, z, away } = hit
  const pitch = clamp(v.y > 4 ? 0 : v.pitch, -8, 14)
  if (walkable(x, z) && leads(x, z)) return { x, z, y: walkingEye, yaw: v.yaw, pitch }
  const back = Math.min(5, away * 0.5) / Math.max(1e-6, away)
  const spot = openGround(mix(x, v.x, back), mix(z, v.z, back))
  if (!spot) return
  // Whoever is brought back from beyond the fence keeps the heading, or every
  // such landing would look out at the scenery.
  const aside = inFair(x, z) ? Math.hypot(x - spot.x, z - spot.z) : 0
  const yaw = aside > 0.5 ? v.yaw + turn(v.yaw, Math.atan2(x - spot.x, spot.z - z) / rad) : v.yaw
  return { ...spot, y: walkingEye, yaw, pitch }
}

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
export function flight(from: View, to: View): Flight {
  const low = from.y < 4 && walkable(from.x, from.z)
  return (low && standing(to) && stroll(from, to)) || soar(from, to)
}
// Between two spots on the ground, a fast walk around whatever is in the way.
function stroll(from: View, to: View): Flight | undefined {
  const way = route(from, to)
  if (!way) return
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
      return {
        x: mix(way[i - 1].x, way[i].x, u),
        z: mix(way[i - 1].z, way[i].z, u),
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
  if (out) return Math.max(clearance(x, z, 0.5), 5 + out * 0.8)
  const low = flightFloor(x, z)
  return low < walkingEye ? low : Math.max(4, clearance(x, z, 0.5))
}
export const standing = (v: View) => v.y < walkingEye + 0.05 && walkable(v.x, v.z)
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
function glide(v: View, dx: number, dz: number) {
  // Whoever is already below a roof line may always leave.
  const from = { x: v.x, z: v.z }
  const floor = Math.max(v.y, lowest(v.x, v.z)) + 1e-6
  slide(v, dx, dz, (x, z) => lowest(x, z) <= floor)
  confine(v, from)
}
// Over the river there is no ground to reach.
export function overWater(x: number, z: number) {
  return inFair(x, z) && !walkable(x, z) && Math.abs(z - banks(x)) < 52 && flightFloor(x, z) < 0
}
