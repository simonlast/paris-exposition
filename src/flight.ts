import { comparisonViews, walkingAxis } from './matches.ts'
import {
  approach,
  banks,
  extent,
  eyeLevel,
  flightFloor,
  places,
  pylons,
  rad,
  walkable,
  walkingEye,
  type Place,
  type View,
} from './model.ts'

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

// Never slide past the ground that is drawn.
export function confine(v: View) {
  v.x = clamp(v.x, west, east)
  v.z = clamp(v.z, north, south)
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

const solids = [...places, ...pylons.map((p) => ({ ...p, h: p.h + 5 }))].map((p) => ({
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
// What lies under a screen point: the ground, and any building in front of it.
export function look(v: View, sx: number, sy: number, fov: number, aspect: number) {
  const d = ray(v, sx, sy, fov, aspect)
  const eye = eyeLevel(v)
  let reach = d.y < -0.02 ? eye / -d.y : Infinity
  if (reach > 6000) return
  const point = { x: v.x + d.x * reach, z: v.z + d.z * reach }
  let place: Place | undefined
  for (const p of places) {
    const c = Math.cos(p.rot * rad),
      s = Math.sin(p.rot * rad)
    const dx = v.x - p.x,
      dz = v.z - p.z
    // Slabs in the building's own frame.
    let enter = 0,
      leave = reach
    for (const [o, r, lo, hi] of [
      [dx * c + dz * s, d.x * c + d.z * s, -p.w / 2, p.w / 2],
      [dz * c - dx * s, d.z * c - d.x * s, -p.d / 2, p.d / 2],
      [eye, d.y, 0, p.h],
    ]) {
      if (Math.abs(r) < 1e-9) {
        if (o < lo || o > hi) leave = -1
        continue
      }
      const a = (lo - o) / r,
        b = (hi - o) / r
      enter = Math.max(enter, Math.min(a, b))
      leave = Math.min(leave, Math.max(a, b))
    }
    if (enter <= leave && enter < reach) {
      reach = enter
      place = p
      point.x = v.x + d.x * enter
      point.z = v.z + d.z * enter
    }
  }
  return { ...point, place }
}

// Nearest open ground, searching outwards.
export function openGround(x: number, z: number): Ground | undefined {
  // A spot one stride from a wall would open on a close-up of that wall.
  const clear = (x: number, z: number) =>
    walkable(x, z) && [-1, 1].every((s) => walkable(x + s, z) && walkable(x, z + s))
  if (clear(x, z)) return { x, z }
  for (let r = 1; r < 420; r += Math.max(1, r * 0.05))
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16
      const p = { x: x + r * Math.sin(a), z: z + r * Math.cos(a) }
      if (clear(p.x, p.z)) return p
    }
}

// Where a click puts the visitor: at eye level, facing something worth seeing.
export function landing({ x, z, place }: Ground & { place?: Place }): View | undefined {
  if (place) {
    // Where a period photographer stood is the best place to see it from.
    const [plate] = comparisonViews
      .filter((m) => m.ref === place.ref && !m.flight && walkable(m.x, m.z))
      .map((m) => ({ m, gap: Math.hypot(m.x - x, m.z - z) }))
      .filter(({ gap }) => gap < 60)
      .sort((a, b) => a.gap - b.gap)
    if (plate) return { x: plate.m.x, z: plate.m.z, y: walkingEye, ...walkingAxis(plate.m) }
    const front = approach(place)
    // Long runs such as the bridge shops are better met where they were clicked.
    if (Math.max(place.w, place.d) < 45 || Math.hypot(front.x - x, front.z - z) < 40)
      return { ...front, y: walkingEye, pitch: Math.min(front.pitch, 12) }
  }
  const spot = openGround(x, z)
  if (!spot) return
  let best = place,
    score = Infinity
  if (!best)
    for (const p of places) {
      const gap = Math.hypot(p.x - spot.x, p.z - spot.z) - Math.max(p.w, p.d) / 2
      // Prefer a photographed building about twenty metres off.
      const s = Math.abs(gap - 18) + (p.photo ? 0 : 14) + (gap < 4 ? 30 : 0)
      if (s < score) {
        score = s
        best = p
      }
    }
  const yaw = best ? Math.atan2(best.x - spot.x, spot.z - best.z) / rad : 0
  return { ...spot, y: walkingEye, yaw, pitch: 5 }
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

// Over the river the lowest flight skims the water, with no ground to reach.
export function overWater(x: number, z: number) {
  return !walkable(x, z) && Math.abs(z - banks(x)) < 54 && flightFloor(x, z) < 0
}
