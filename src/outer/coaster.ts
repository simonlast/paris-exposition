import { Form, type XYZ } from '../cours/form.ts'
import { rect, wall, type P } from './alsace.ts'
import { deckLevel, farTrack, heightAt, hills, nearTrack, pitch, tracks } from './parkPlan.ts'

// The roller coaster behind the white front, in the frame of parkPlan.ts. A-144_0048 gives the
// line and height of its two tracks, A48037S the plastered hills with their openings and hoops.
// The side towards the street is not in any photograph and is left plain.
const plaster = 0xcfc8ba
const lead = 0x8b867c
const timber = 0x857d6f
const { near, far, half } = tracks
const step = 1.2
const low = -deckLevel - 0.05
// Heights here count from the deck.
const nearAt = (x: number) => heightAt(nearTrack, x) - deckLevel
const farAt = (x: number) => heightAt(farTrack, x) - deckLevel
// Towards the station the far track swings away from the river.
const swing = (x: number) => (x < -60 ? ((x + 60) / 28) ** 2 * 2.7 : 0)

export function coaster() {
  const f = new Form(70)
  track(f, nearAt, -46, 384, () => -near)
  track(f, farAt, -88, 384, (x) => -far - swing(x))
  for (const hill of hills) mass(f, hill)
  portal(f)
  crossing(f)
  posts(f, nearAt, -46, 384, () => -near)
  posts(f, farAt, -60, 384, () => -far)
  return f
}

function track(f: Form, h: (x: number) => number, from: number, to: number, z: (x: number) => number) {
  for (let x = from; x < to; ) {
    // Long straight pieces where it is level.
    const X = Math.min(to, x + (x > 245 ? 9 : step))
    const p = (a: number, o: number, up = 0): XYZ => [a, h(a) + up, z(a) + o]
    f.use('wood', timber, f.vary(0.05))
    f.quad(p(x, half), p(X, half), p(X, -half), p(x, -half))
    f.quad(p(x, -half, -0.16), p(X, -half, -0.16), p(X, half, -0.16), p(x, half, -0.16))
    f.use('plaster', plaster)
    for (const s of [-1, 1]) f.bar(p(x, s * half, 0.02), p(X, s * half, 0.02), 0.2, 0.34)
    f.use('metal', 0x6a6864)
    for (const s of [-1, 1]) f.bar(p(x, s * 0.42, 0.09), p(X, s * 0.42, 0.09), 0.07, 0.09)
    f.use('wood', timber, 0.8)
    for (let a = x + 0.3; a < X; a += 0.6) f.bar(p(a, -0.7, 0.03), p(a, 0.7, 0.03), 0.14, 0.06)
    x = X
  }
}

const inHill = (x: number) => hills.some(({ l, r }) => x > l && x < r)
// Plastered sides from the ground to the tracks, with tall openings that are dark inside.
function mass(f: Form, { l, r, first }: (typeof hills)[number]) {
  const side = (h: (x: number) => number, z: number, turn: number) => {
    const top: P[] = []
    for (let x = r; x > l; x -= step) top.push([x, h(x) - 0.1])
    top.push([l, h(l) - 0.1])
    const holes: P[][] = []
    for (let x = first; !turn && x + 1.5 < r; x += 7.2) {
      const t = Math.min(h(x - 1.5), h(x + 1.5)) - 1.5
      if (x - 1.5 > l + 0.4 && t > 3.6) holes.push(rect(x - 1.5, 3.2, x + 1.5, t))
    }
    const flip = (line: P[]) => (turn ? line.map(([x, y]): P => [-x, y]).reverse() : line)
    f.at(0, 0, z, turn, () => {
      f.use('plaster', plaster)
      wall(f, flip([[l, low], [r, low], ...top]), 0, 0.3, holes.map(flip))
      f.use('plaster', 0x575047)
      for (const hole of holes) f.slab(flip(hole).map(([x, y]) => [x, y]), -0.85, 0)
      f.use('plaster', plaster, 0.62)
      for (const hole of holes) {
        const [[a, b], , [c, d]] = hole
        const [u, v] = turn ? [-c, -a] : [a, c]
        // Deep reveals.
        f.quad([u, b, -0.28], [u, b, -0.85], [u, d, -0.85], [u, d, -0.28])
        f.quad([v, b, -0.85], [v, b, -0.28], [v, d, -0.28], [v, d, -0.85])
        f.quad([u, d, -0.85], [v, d, -0.85], [v, d, -0.28], [u, d, -0.28])
      }
    })
  }
  side(nearAt, -near + half + 0.12, 0)
  side(farAt, -far - half - 0.12, 180)
  // Ends, below the tracks.
  f.use('plaster', plaster)
  for (const [x, s] of [[l, -1], [r, 1]] as const) {
    const [a, b] = [-near + half + 0.12, -far - half - 0.12]
    const [p, q]: XYZ[] = [[x, low, a], [x, low, b]]
    const [u, v]: XYZ[] = [[x, farAt(x) - 0.1, b], [x, nearAt(x) - 0.1, a]]
    if (s > 0) f.quad(p, q, u, v)
    else f.quad(q, p, v, u)
  }
  // Hoops that stand out over the roof between and beside the tracks.
  f.use('zinc', lead)
  for (const z of [-near + half + 0.1, -(near + far) / 2, -far - half - 0.1])
    for (let x = l; x < r - step; x += step) f.bar([x, Math.max(nearAt(x), z < -4 ? farAt(x) : 0) + 0.1, z], [x + step, Math.max(nearAt(x + step), z < -4 ? farAt(x + step) : 0) + 0.1, z], 0.24, 0.3)
}

// A tall timber frame over the tracks where the great hill ends, with bars between its two rails.
// A45420S shows it behind the hoods of the gateway. In May it did not stand yet.
function portal(f: Form) {
  const x = hills[0].l + 0.3
  const [r, l] = [-0.95, -5.6]
  const [foot, top] = [12.6, 19.4]
  f.use('wood', timber)
  for (const z of [r, l]) f.box(x, foot, z, 0.18, top - foot, 0.18)
  f.box(x, top, (l + r) / 2, 0.16, 0.13, r - l + 0.18)
  f.box(x, top - 1.28, (l + r) / 2, 0.16, 0.14, r - l + 1.8)
  for (const [z, s] of [[r, 1], [l, -1]]) f.bar([x, top - 2.3, z], [x, top - 1.25, z + s * 0.8], 0.1)
  for (let i = 1; i < 18; i++) f.box(x, top - 1.15, l + (i * (r - l)) / 18, 0.03, 1.16, 0.03)
}

// Timber trestles between the hills, one in every half bay.
function posts(f: Form, h: (x: number) => number, from: number, to: number, z: (x: number) => number) {
  const every = pitch / 2
  for (let x = Math.ceil(from / every) * every; x < to; x += every) {
    if (inHill(x) || (x > -76 && x < -46)) continue
    const [top, m] = [h(x) - 0.2, z(x)]
    f.use('wood', timber, f.vary(0.08))
    for (const s of [-1, 1]) f.box(x, low, m + s * 0.8, 0.16, top - low, 0.16)
    f.bar([x, low + 0.4, m - 0.8], [x, top * 0.55, m + 0.8], 0.1, 0.05)
    f.bar([x, top * 0.55, m - 0.8], [x, top - 0.2, m + 0.8], 0.1, 0.05)
    f.box(x, top - 0.16, m, 0.14, 0.18, 2.1)
    const next = x + every
    if (inHill(next) || next > to) continue
    for (const s of [-1, 1]) {
      f.bar([x, top * 0.5, m + s * 0.8], [next, top * 0.5, z(next) + s * 0.8], 0.1, 0.05)
      if (Math.round(x / every) % 2) f.bar([x, low + 0.3, m + s * 0.86], [next, top * 0.5, z(next) + s * 0.86], 0.09, 0.04)
    }
  }
}

// White lattice girders carry the far track over the road from the bridge.
function crossing(f: Form) {
  const [l, r] = [-75, -47]
  const n = 14
  f.use('wood', 0xd9d2c3)
  for (const s of [-1, 1]) {
    const p = (i: number, up: number): XYZ => {
      const x = l + ((r - l) * i) / n
      return [x, farAt(x) + up, -far - swing(x) + s * (half + 0.12)]
    }
    for (let i = 0; i < n; i++) {
      for (const up of [-0.25, 1.05]) f.bar(p(i, up), p(i + 1, up), 0.1, 0.12)
      f.bar(p(i, -0.2), p(i + 1, 1), 0.06, 0.05)
      f.bar(p(i, 1), p(i + 1, -0.2), 0.06, 0.05)
      f.bar(p(i, -0.2), p(i, 1), 0.08, 0.08)
    }
    for (const x of [l, r]) f.box(x, low, -far - swing(x) + s * (half + 0.12), 0.3, farAt(x) - low, 0.3, 0.01)
  }
}
