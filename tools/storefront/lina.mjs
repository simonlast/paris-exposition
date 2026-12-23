// Lina Mouton, plot 22, "couture, spécialité robes de jeunes filles". Bakes
// src/lina.bin. Metres in the frame of src/lina.ts: x to the right, y up from
// the deck, z towards the passage. Places are read off the autochrome A47154,
// whose camera is solved. It shows four figures: a white dress with a long
// veil by the door, a grey one behind it, a mauve one and a girl in rose.
import { Matrix4 } from 'three'
import { V, drape, ellipsoid } from './cloth.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { cobbler, curve } from './shoes.mjs'
import { mannequins } from './mannequin.mjs'
import { pose, on, stock } from './parts.mjs'

const kit = stock(new URL('./lina.json', import.meta.url))
const { part, grid, tube, lathe, random, emit, bake } = kit
const floor = 0.291
const { solid, head, legs, hand, lay } = mannequins(kit, { floor: floor + 0.001 })
const tau = 2 * Math.PI
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const mix = (a, b, t) => a + (b - a) * t
const ease = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const round = (r, a, h, k = 0.68) => V(r * Math.sin(a), h, k * r * Math.cos(a))
const ring = (sim, j) => Array.from({ length: sim.nx + 1 }, (_, i) => sim.p[sim.id(i, j)].clone())

// A pixel of the 2560-pixel plate, at a depth behind the glass.
const lens = { x: -14.1965, y: 1.3602, z: 12.8, yaw: 29.5758, pitch: -1.6945 }
const plate = (px, py, z) => {
  const rad = Math.PI / 180,
    k = 950 / Math.tan((36.1936 / 2) * rad)
  const X = (px - 1280) / k,
    Y = (950 + 0.2396 * 1900 - py) / k
  const [s, c, t, u] = [Math.sin(lens.yaw * rad), Math.cos(lens.yaw * rad), Math.sin(lens.pitch * rad), Math.cos(lens.pitch * rad)] // prettier-ignore
  // Forward, right and up of the camera, in the frame of the shop.
  const d = V(s * u - s * t * Y + c * X, t + u * Y, -c * u + c * t * Y + s * X)
  const l = (z - lens.z) / d.z
  return V(lens.x + d.x * l, lens.y + d.y * l, z)
}

// ---- Shared cuts ----------------------------------------------------------------
const trunk = [
  ellipsoid(V(0, 1.3, 0), V(0.172, 0.17, 0.11)),
  ellipsoid(V(0, 1.03, -0.002), V(0.138, 0.2, 0.104)),
  ellipsoid(V(0, 0.8, -0.005), V(0.162, 0.19, 0.12)),
]
// A dress as a closed ring that settles on the body. The girth is given by height.
function dress({
  neck,
  hem,
  girth,
  nx = 128,
  ny = 64,
  folds = 13,
  fold = 0.05,
  k = 0.68,
  from = 1.4,
  solids = trunk,
  flare = 0.03,
  steps = 220,
}) {
  // prettier-ignore
  return drape({
    nx,
    ny,
    closed: true,
    steps,
    bend: 0.1,
    at: (u, v) => {
      const a = tau * u - Math.PI
      const r = Math.max(0.09 + 0.08 * Math.min(1, v * 6) ** 0.6, (girth(v) / tau) * 1.1) + flare * v
      return round(r * (1 + fold * v * Math.sin(folds * a + Math.sin(3 * a))), a, mix(neck(a), hem, v), mix(0.62, k, v)) // prettier-ignore
    },
    rest: (a, b, w) => {
      const d = Math.abs((a % w) - (b % w)),
        i = Math.min(d, w - d),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      return Math.hypot((girth(v) * i) / w, ((Math.floor(a / w) - Math.floor(b / w)) * (from - hem)) / ny)
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    solids,
  })
}
// Folds laid on after the cloth has settled, deeper towards the hem.
function pleat(sim, depth, folds, from = 0, power = 1) {
  sim.p.forEach((q, i) => {
    const v = Math.floor(i / sim.w) / sim.ny,
      a = tau * ((i % sim.w) / sim.nx),
      l = Math.hypot(q.x, q.z)
    const d = depth * clamp((v - from) / (1 - from)) ** power * (Math.sin(folds * a + 1.4 * Math.sin(3 * a + 1)) + 0.5 * Math.sin((folds * 0.62) * a + 2 * v)) // prettier-ignore
    q.x *= 1 + d / l
    q.z *= 1 + d / l
  })
}
function place(sim, f) {
  for (const q of sim.p) q.applyMatrix4(f)
  return sim
}
function limb(f, shoulder, elbow, wrist, tip, finish, { stub = 0.03, spread = 0.9 } = {}) {
  const arm = blend(0.014, capsule(shoulder, elbow, 0.039, 0.031), capsule(elbow, wrist, 0.031, 0.019))
  const pts = [shoulder, elbow, wrist]
  const [low, high] = [Math.min, Math.max].map((m, i) => V(...['x', 'y', 'z'].map((k) => m(...pts.map((q) => q[k])) + (i ? 0.06 : -0.06)))) // prettier-ignore
  solid(arm, low, high, 'wax', { frame: f, cell: 0.0094, tint: 1.05, finish })
  hand(f, wrist, tip, { cell: 0.0054, spread, stub, root: 0.0195 })
}
function bust(f, nape, finish = 'wax') {
  const d = blend(
    0.04,
    egg(V(0, 1.31, 0), V(0.155, 0.13, 0.094)),
    capsule(V(-0.1, 1.365, -0.012), V(0.1, 1.365, -0.012), 0.038),
    // The neck first follows the head, then bends to the chest.
    capsule(nape[0], nape[1], 0.0395, 0.041),
    capsule(V(0, 1.36, -0.01), nape[1], 0.054, 0.042),
  )
  solid(d, V(-0.2, 1.24, -0.15), V(0.2, 1.62, 0.15), 'wax', {
    frame: f,
    cell: 0.0105,
    tint: 1.04,
    finish,
  })
}
// Head and neck, in the frame of the figure.
function face(f, [x, y, z, yaw, tilt], size, hair, o = {}) {
  const look = on(f, x, y, z, tilt, yaw, 0).multiply(new Matrix4().makeScale(size, size, size))
  head(look, { hair, crop: -0.128, ...o })
  const inward = (y, z) => V(0, y, z).applyMatrix4(look).applyMatrix4(f.clone().invert())
  return [look, [inward(-0.112, -0.079), inward(-0.132, -0.076)]]
}
const frame = (p, yaw, size) => pose(p.x, floor, p.z, 0, yaw).multiply(new Matrix4().makeScale(size, size, size)) // prettier-ignore

// A sheet through a row of sections: a centre, a width along a direction, a fold depth.
function fall(sections, { nx = 56, ny = 70, folds = 7, seed = 0 }) {
  const sim = lay([], nx, ny)
  const n = sections.length - 1
  const at = (k, t) => {
    const x = t * n,
      i = Math.min(n - 1, Math.floor(x)),
      s = x - i
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((q) => sections[clamp(q, 0, n)][k])
    const cubic = (a, b, c, d) => b + 0.5 * s * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a))) // prettier-ignore
    return typeof a === 'number' ? cubic(a, b, c, d) : V(cubic(a.x, b.x, c.x, d.x), cubic(a.y, b.y, c.y, d.y), cubic(a.z, b.z, c.z, d.z)) // prettier-ignore
  }
  for (let j = 0; j <= ny; j++) {
    const t = j / ny,
      c = at(0, t),
      side = at(1, t),
      deep = at(2, t),
      across = side.clone().normalize(),
      down = at(0, Math.min(1, t + 0.01)).sub(at(0, Math.max(0, t - 0.01))).normalize(), // prettier-ignore
      out = across.clone().cross(down).normalize()
    for (let i = 0; i <= nx; i++) {
      const u = i / nx - 0.5
      const w = u * folds * tau + 1.3 * Math.sin(3.1 * u * 2 + seed) + 0.9 * Math.sin(2.4 * t + seed)
      const q = c.clone().addScaledVector(side, u + (0.12 / folds) * Math.sin(w + 1.1)).addScaledVector(out, deep * (Math.sin(w) + 0.35 * Math.sin(2.3 * w + seed))) // prettier-ignore
      q.y = Math.max(q.y, floor + 0.004 + 0.012 * (0.5 + 0.5 * Math.sin(w)) * ease((0.06 + floor - q.y) / 0.06)) // prettier-ignore
      sim.p.push(q)
    }
  }
  return sim
}

// White kid shoes with one strap. The girl's have a lower heel.
const { pump } = cobbler(kit)
const shod = (h) => (f) =>
  pump(f.clone().multiply(new Matrix4().makeTranslation(0, 0, 0.061)).multiply(new Matrix4().makeScale(0.96, 0.96, 0.94)), {
    h,
    top: curve([[-0.112, 0.118], [-0.085, 0.11], [-0.045, 0.086], [-0.01, 0.066], [0.02, 0.056], [0.042, 0.058], [0.052, 0.09]].map(([z, y]) => [z, y + h - 0.056])), // prettier-ignore
    region: 'shoe',
    lining: 'satin',
    tint: 1.05,
    finish: 'gloss',
    straps: [{ z: 0.004, rise: 0.021, half: 0.0045, button: 'pearl' }],
  }) // prettier-ignore

// ---- The white dress ----------------------------------------------------------------
// A young woman by the door, about 1.63 m tall. The veil runs level from her
// head to the left, falls in two broad bands to her breast and sweeps from her
// left shoulder to the floor in front of the next figure.
const white = plate(2141, 1400, -0.4)
{
  const f = frame(white, -0.5, 0.93)
  const inside = f.clone().invert()
  legs(f, [[-0.07, 0.03, -0.12], [0.062, -0.02, 0.16]], { top: 0.24, region: 'hose', cell: 0.0105, shod: shod(0.056) }) // prettier-ignore
  const [look, nape] = face(f, [0, 1.625, 0.045, 0.12, 0.1], 0.98, 'fair', { small: true, hat: true })
  bust(f, nape)
  limb(f, V(-0.15, 1.355, -0.01), V(-0.24, 1.1, 0.02), V(-0.31, 0.885, 0.075), V(-0.345, 0.73, 0.1), 'wax') // prettier-ignore
  limb(f, V(0.15, 1.355, -0.01), V(0.215, 1.105, 0.0), V(0.225, 0.895, 0.075), V(0.215, 0.735, 0.11), 'wax') // prettier-ignore
  const neck = (a) => 1.415 - 0.05 * Math.max(0, Math.cos(a)) + 0.015 * Math.abs(Math.sin(a))
  const gown = dress({ neck, hem: 0.17, ny: 76, girth: (v) => 0.66 + 0.33 * Math.min(1, v * 6) ** 0.7 + 0.24 * ease((v - 0.36) * 1.8), folds: 11, fold: 0.06, solids: [...trunk, ellipsoid(V(0, 0.5, 0), V(0.15, 0.3, 0.105))] }) // prettier-ignore
  pleat(gown, 0.011, 12, 0.42, 0.6)
  place(gown, f)
  emit(gown, 'white', (u, v) => [u * 4, v], { tint: 1.18, fill: 0.4, finish: 'silk' })
  tube(ring(gown, 0), 0.0042, 'satin', { finish: 'silk', sides: 6, tint: 1.6 })
  tube(ring(gown, gown.ny), 0.0024, 'satin', { finish: 'silk', sides: 5 })
  // Full sleeves to the wrist, caught in a cuff.
  for (const [s, e, w] of [
    [V(-0.118, 1.385, -0.008), V(-0.24, 1.1, 0.02), V(-0.306, 0.9, 0.07)],
    [V(0.118, 1.385, -0.008), V(0.215, 1.105, 0), V(0.226, 0.91, 0.07)],
  ]) {
    const sleeve = lay([], 40, 34, true)
    for (let j = 0; j <= 34; j++) {
      const t = j / 34,
        c = t < 0.52 ? s.clone().lerp(e, t / 0.52) : e.clone().lerp(w, (t - 0.52) / 0.48)
      c.y -= 0.012 * Math.sin(Math.PI * t)
      const r = mix(0.05, 0.05, t) + 0.012 * Math.sin(Math.PI * clamp(t * 3)) + 0.022 * Math.sin(Math.PI * clamp((t - 0.25) / 0.72)) - 0.022 * ease((t - 0.9) / 0.1) // prettier-ignore
      for (let i = 0; i < 40; i++) {
        const a = (tau * i) / 40
        const q = r + 0.005 * t * Math.sin(7 * a + 3 * t) + 0.004 * Math.sin(26 * t + 1.5 * Math.sin(a)) * Math.sin(Math.PI * t) // prettier-ignore
        sleeve.p.push(V(c.x + q * Math.cos(a), c.y + 0.35 * q * Math.cos(a) * Math.sign(s.x) * -1, c.z + q * Math.sin(a))) // prettier-ignore
      }
    }
    place(sleeve, f)
    emit(sleeve, 'white', (u, v) => [u * 2, v * 0.7], { tint: 1.18, fill: 0.42, finish: 'silk' })
    tube(ring(sleeve, 33), 0.0045, 'satin', { finish: 'silk', sides: 6, tint: 1.6 })
  }
  // A satin sash low on the hips, drawn to a flower at the side, with two ends.
  const sash = lay([], 72, 10, true)
  for (let j = 0; j <= 10; j++)
    for (let i = 0; i < 72; i++) {
      const a = (tau * i) / 72,
        v = j / 10 - 0.5
      const row = gown.p[gown.id(Math.round(((a + Math.PI) % tau) / tau * 128) % 128, 28)].clone().applyMatrix4(inside) // prettier-ignore
      const r =
        Math.max(0.182, Math.hypot(row.x, row.z / 0.7)) +
        0.012 +
        0.004 * Math.sin(v * 17 + Math.sin(2 * a))
      sash.p.push(round(r, a, 0.9 - 0.02 * Math.cos(a - 0.5) - v * 0.075, 0.72))
    }
  place(sash, f)
  emit(sash, 'satin', (u, v) => [v, u * 3], { tint: 1.08, fill: 0.16, finish: 'silk' })
  flower(on(f, -0.045, 0.885, 0.165, 0.2, -0.1), 0.045, 'satin', 'silk')
  for (const [x, l, s] of [
    [-0.06, 0.5, 1],
    [-0.02, 0.42, 4],
  ]) {
    const end = fall(
      [
        [V(x, 0.875, 0.155), V(0.035, 0, 0), 0.002],
        [V(x - 0.008, 0.875 - l * 0.4, 0.178), V(0.05, 0, 0.012), 0.006],
        [V(x - 0.02, 0.875 - l, 0.182), V(0.062, 0.02, 0.02), 0.009],
      ],
      { nx: 14, ny: 26, folds: 1.4, seed: s },
    )
    emit(place(end, f), 'satin', (u, v) => [u, v * 1.5], { tint: 1.05, fill: 0.15, finish: 'silk' })
  }

  // The veil. A cap of tulle bound by a wreath of wax orange blossom.
  const crown = (a, y, r = 1) => V(0.087 * r * Math.sin(a), y, -0.078 + 0.106 * r * Math.cos(a)).applyMatrix4(look) // prettier-ignore
  const cap = lay([], 96, 16, true)
  for (let j = 0; j <= 16; j++)
    for (let i = 0; i < 96; i++) {
      const a = (tau * i) / 96,
        h = (j / 16) * 1.62
      const gather =
        0.03 * Math.sin(h) ** 3 * (Math.sin(21 * a + 1.7 * Math.sin(4 * a)) + 0.4 * Math.sin(37 * a))
      cap.p.push(crown(a, 0.034 + 0.106 * Math.cos(h), Math.max(0.02, Math.sin(h)) * (0.965 + gather)))
    }
  emit(cap, 'tulle', (u, v) => [u * 3, v], { tint: 1.1, fill: 0.3, finish: 'tulle' })
  for (let i = 0; i < 74; i++) {
    const a = tau * (i * 0.61803 + 0.04 * random()),
      low = 0.2 * (0.5 + 0.5 * Math.cos(a))
    const q = crown(a, 0.047 - 0.06 * low + 0.021 * (random() - 0.5), 0.985)
    const o = V(Math.sin(a) + 0.7 * (random() - 0.5), 0.7 * random(), Math.cos(a) + 0.7 * (random() - 0.5)).transformDirection(look) // prettier-ignore
    const m = new Matrix4().lookAt(o, V(0, 0, 0), V(0, 1, 0)).setPosition(q)
    if (i % 3 === 0) flower(m, 0.0115, 'satin', 'silk', 5)
    else lathe(m.multiply(pose(0, 0, 0, Math.PI / 2)), [[0.001, 0], [0.004, 0.003], [0.0046, 0.007], [0.0022, 0.012], [0, 0.0125]], 'pearl', 7, 'gloss', 1.05) // prettier-ignore
  }
  // Left: level along the top from her head to a cord, then one broad fall inwards.
  const top = V(0, 0.115, -0.09).applyMatrix4(look),
    far = plate(2081, 1230, -0.62),
    breast = plate(2131, 1302, -0.27)
  const mid = (t) =>
    top
      .clone()
      .lerp(far, t)
      .add(V(0, -0.02 * Math.sin(Math.PI * t), 0))
  const wide = far.clone().sub(top)
  for (const [t, w, to, s, n] of [[0.5, 1.02, 0.02, 1.2, 9]]) {
    const a = mid(t),
      b = breast.clone().add(V(to, 0, 0.004))
    const drop = V(-0.03 + to, 0.92, 0.125).applyMatrix4(f)
    const band = fall(
      [
        [a, wide.clone().multiplyScalar(w), 0.006],
        [a.clone().lerp(b, 0.45).add(V(0, -0.03, 0.02)), wide.clone().multiplyScalar(w * 0.8).add(V(0, 0.02, 0)), 0.014], // prettier-ignore
        [b, V(-0.3, 0.03, -0.01), 0.018],
        [
          b
            .clone()
            .lerp(drop, 0.55)
            .add(V(0, 0, 0.035)),
          V(-0.2, 0, -0.01),
          0.016,
        ],
        [drop, V(-0.15, 0, 0.01), 0.008],
      ],
      { nx: 96, ny: 60, folds: n, seed: s },
    )
    emit(band, 'tulle', (u, v) => [u * 2, v * 3], { tint: 1.12, fill: 0.4, finish: 'tulle' })
  }
  tube([mid(-0.06), mid(0.5), mid(1.03)], 0.0035, 'satin', { finish: 'silk', sides: 6 })
  tube([mid(1.0), far.clone().setY(3.3)], 0.0012, 'hatfelt', { sides: 4 })
  // Right: over the shoulder, past the hand and out along the floor.
  const over = plate(2163, 1290, -0.36),
    hem = plate(2212, 1490, -0.2)
  for (const [k, lift, s] of [
    [1, 0, 0.4],
    [0.72, 0.018, 2.6],
  ]) {
    const veil = fall(
      [
        [top.clone().add(V(0.06, -0.03, -0.03)), V(0.1, -0.06, 0.02).multiplyScalar(k), 0.004],
        [over.clone().add(V(0.03, 0.02, -0.07 + lift)), V(0.15, -0.03, 0.03).multiplyScalar(k), 0.012],
        [plate(2183, 1380, -0.36 + lift).add(V(0.02, 0, 0)), V(0.24, 0, 0.05).multiplyScalar(k), 0.02],
        [plate(2200, 1455, -0.28 + lift), V(0.42, 0, 0.1).multiplyScalar(k), 0.026],
        [V(hem.x, floor + 0.03, hem.z + 0.01), V(0.56, 0, 0.12).multiplyScalar(k), 0.02],
        [V(hem.x + 0.1, floor + 0.01, hem.z + 0.06), V(0.6, 0, 0.09).multiplyScalar(k), 0.012],
      ],
      { nx: 84, ny: 84, folds: 8, seed: s },
    )
    emit(veil, 'tulle', (u, v) => [u * 2, v * 6], { tint: 1.12, fill: 0.4, finish: 'tulle' })
  }
}

// A silk flower: petals round a small heart, in the frame's xy plane.
function flower(at, r, region, finish = 'cloth', petals = 9) {
  for (const [n, size, lift] of [
    [petals, 1, 0],
    [petals - 3, 0.66, 0.35],
    [4, 0.36, 0.7],
  ])
    for (let i = 0; i < n; i++) {
      const o = part(finish, region, { frame: at.clone().multiply(new Matrix4().makeRotationZ((tau * (i + lift)) / n + 0.2 * random())), tint: 1.16 - 0.1 * lift, fill: 0.6 }) // prettier-ignore
      grid(o, 5, 5, (u, v) => {
        const w = Math.sin(Math.PI * (0.12 + 0.8 * v)) * 0.62 * r * size
        return [(u - 0.5) * 2 * w, v * r * size, r * (0.12 + lift * 0.4 + 0.5 * v * (0.35 + lift) + 0.5 * (u - 0.5) ** 2 - 0.35 * v ** 3)] // prettier-ignore
      }, (u, v) => [u, v]) // prettier-ignore
      o.done()
    }
}

// ---- The girl in rose --------------------------------------------------------------
// About 1.36 m tall, close to the glass. Her head is raised to her right, her
// hands meet in front of a short skirt of petals.
{
  const p = plate(2342, 1400, -0.3)
  const f = frame(p, -0.42, 0.785)
  legs(f, [[-0.068, 0.02, -0.18], [0.066, 0.0, 0.14]], { top: 0.52, region: 'hose', cell: 0.0108, shod: shod(0.036) }) // prettier-ignore
  const [, nape] = face(f, [-0.025, 1.6, 0.045, -0.85, -0.24], 1.13, 'auburn', { small: 'hair' })
  bust(f, nape)
  limb(f, V(-0.152, 1.35, -0.01), V(-0.215, 1.09, 0.035), V(-0.15, 0.875, 0.225), V(-0.06, 0.785, 0.305), 'wax') // prettier-ignore
  limb(f, V(0.152, 1.35, -0.01), V(0.235, 1.09, 0.025), V(0.05, 0.87, 0.25), V(-0.055, 0.768, 0.318), 'wax') // prettier-ignore
  const neck = (a) => 1.445 - 0.075 * Math.max(0, Math.cos(a))
  const bodice = dress({ neck, hem: 0.84, ny: 40, girth: (v) => 0.62 + 0.4 * Math.min(1, v * 5) ** 0.7 + 0.02 * v, folds: 9, fold: 0.03 }) // prettier-ignore
  pleat(bodice, 0.0035, 15, 0.1)
  place(bodice, f)
  emit(bodice, 'rose', (u, v) => [u * 4, v], { tint: 1.06, fill: 0.16, finish: 'silk' })
  tube(ring(bodice, 0), 0.005, 'cord', { finish: 'silk', sides: 6 })
  // Cap sleeves stand out in a small frill.
  for (const s of [-1, 1]) {
    const frill = lay([], 40, 7)
    for (let j = 0; j <= 7; j++)
      for (let i = 0; i <= 40; i++) {
        const t = i / 40,
          v = j / 7,
          a = mix(-1.9, 1.9, t)
        const wave = 0.009 * v * Math.sin(t * 34 + s)
        frill.p.push(V(s * (0.158 + 0.07 * v * Math.cos(a * 0.8) + wave), 1.395 - 0.035 * (1 - Math.cos(a)) - 0.075 * (1 - Math.cos(a)) * 0.6 - 0.05 * v * v, 0.062 * Math.sin(a) * (1 + 0.28 * v))) // prettier-ignore
      }
    emit(place(frill, f), 'petal', (u, v) => [u * 3, 0.5 + v * 0.5], {
      tint: 1.08,
      fill: 0.2,
      finish: 'silk',
    })
    tube(ring(frill, 7), 0.002, 'cord', { finish: 'silk', sides: 4 })
  }
  // The skirt flares from the low waist in two layers. Both edges are cut in petals.
  for (const [hem, r, n, dy, tint, y0] of [
    [0.44, 0.315, 11, 0.4, 0.98, 0.88],
    [0.505, 0.328, 11, 0, 1.08, 0.9],
  ]) {
    const nx = 176,
      ny = 26
    const skirt = lay([], nx, ny, true)
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i < nx; i++) {
        const v = j / ny,
          a = (tau * i) / nx
        const lobe = Math.abs(Math.sin((n * a) / 2 + dy)) ** 0.7
        const w = mix(0.182, r, v ** 0.82) + v * (0.02 * Math.sin(n * a + 2 * dy - Math.PI / 2) + 0.008 * Math.sin(2.3 * n * a + 4 * v)) // prettier-ignore
        skirt.p.push(round(w, a, y0 - (y0 - hem) * v * (1 - 0.13 * (1 - lobe) * v ** 6) - 0.012 * Math.sin(2 * a + 1) * v, mix(0.74, 0.9, v))) // prettier-ignore
      }
    place(skirt, f)
    emit(skirt, 'petal', (u, v) => [u * n, v], { tint, fill: 0.18, finish: 'silk' })
    tube(ring(skirt, ny), 0.0026, 'cord', { finish: 'silk', sides: 5, tint: 1.3 })
  }
  // A cord marks the waist, with a small rosette at the hip.
  tube(Array.from({ length: 49 }, (_, i) => round(0.189, (tau * i) / 48, 0.9 + 0.004 * Math.sin(i), 0.74).applyMatrix4(f)), 0.007, 'cord', { finish: 'silk', sides: 7, tint: 1.6 }) // prettier-ignore
  flower(on(f, 0.13, 0.9, 0.12, 0, 0.8), 0.036, 'cord', 'silk', 8)
}

// ---- The mauve dress, and the grey one behind the door ---------------------------------
function second({ at, yaw, size, region, arms, hem, skirt, waist, hair, look, edge, feet, bare }) {
  const f = frame(at, yaw, size)
  legs(f, feet, { top: 0.4, region: 'hose', shoe: 'dark', cell: 0.0155 })
  const [, nape] = face(f, look, 1.02, hair, { small: true })
  bust(f, nape, 'goods')
  for (const a of arms) limb(f, ...a.map((q) => V(...q)), 'goods')
  const neck = (a) => 1.42 - 0.075 * Math.max(0, Math.cos(a)) + 0.01 * Math.abs(Math.sin(a))
  const bodice = dress({ neck, hem: waist, nx: 112, ny: 36, girth: (v) => 0.62 + 0.34 * Math.min(1, v * 5) ** 0.7 - 0.05 * v, folds: 9, fold: 0.03 }) // prettier-ignore
  pleat(bodice, 0.005, 17, 0.05)
  place(bodice, f)
  emit(bodice, region, (u, v) => [u * 4, v * 0.8], { tint: 1.08, fill: 0.16 })
  tube(ring(bodice, 0), 0.004, edge, { finish: 'silk', sides: 6 })
  const nx = 168,
    ny = 34,
    cloth = lay([], nx, ny, true)
  const y0 = waist + 0.035
  const at3 = (a, v, out = 0) => {
    const g = Math.sin(19 * a + 1.6 * Math.sin(4 * a)) + 0.6 * Math.sin(31 * a + 2 * v)
    const r =
      mix(0.166, skirt, ease(v * 0.9 + 0.1) ** 0.8) + out + (0.004 + 0.016 * v) * g * (1 - 0.3 * v)
    return round(r, a, mix(y0, hem, v) + 0.01 * v * Math.sin(3 * a), mix(0.72, 0.86, v))
  }
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) cloth.p.push(at3((tau * i) / nx, j / ny))
  emit(place(cloth, f), region, (u, v) => [u * 6, v], { tint: 1.05, fill: 0.16 })
  // The ribbon round the waist covers the join.
  tube(Array.from({ length: 41 }, (_, i) => round(0.178, (tau * i) / 40, waist + 0.035, 0.73).applyMatrix4(f)), 0.012, edge, { finish: 'silk', sides: 8 }) // prettier-ignore
  return { f, at3, bare }
}
{
  // Mauve: bare arms held off a gathered skirt, whose flounce is paler.
  const { f, at3 } = second({
    at: plate(2231, 1400, -0.68),
    yaw: -0.5,
    size: 0.905,
    region: 'mauve',
    edge: 'ribbon',
    hair: 'brown',
    look: [0, 1.625, 0.045, 0.1, 0.06],
    waist: 0.965,
    hem: 0.42,
    skirt: 0.285,
    feet: [[-0.07, 0.02, -0.16], [0.07, 0, 0.18]], // prettier-ignore
    arms: [
      [[-0.15, 1.355, -0.01], [-0.232, 1.1, 0.0], [-0.27, 0.88, 0.05], [-0.29, 0.72, 0.07]],
      [[0.15, 1.355, -0.01], [0.25, 1.1, 0.0], [0.33, 0.87, 0.045], [0.385, 0.71, 0.06]],
    ], // prettier-ignore
  })
  for (const [v0, drop, out] of [
    [0.8, 0.115, 0.008],
    [0.97, 0.09, 0.004],
  ]) {
    const nx = 200,
      flounce = lay([], nx, 9, true)
    for (let j = 0; j <= 9; j++)
      for (let i = 0; i < nx; i++) {
        const v = j / 9,
          a = (tau * i) / nx
        const q = at3(a, v0, out + 0.026 * v + 0.012 * v * Math.sin(44 * a + 2 * Math.sin(5 * a)))
        q.y -= drop * v * (1 + 0.05 * Math.sin(44 * a))
        flounce.p.push(q)
      }
    emit(place(flounce, f), 'flounce', (u, v) => [u * 5, v], { tint: 1.12, fill: 0.2 })
    tube(ring(flounce, 0), 0.003, 'flounce', { sides: 5 })
  }
  // Ends of the ribbon at the left hip, under a bow.
  for (const [x, l, s] of [
    [0.1, 0.3, 1],
    [0.135, 0.24, 3],
  ]) {
    const end = fall([[V(x, 1.0, 0.115), V(0.03, 0, -0.01), 0.002], [V(x + 0.012, 1 - l * 0.5, 0.165), V(0.042, 0, -0.01), 0.004], [V(x + 0.02, 1 - l, 0.205), V(0.05, 0.015, -0.01), 0.005]], { nx: 10, ny: 20, folds: 1.2, seed: s }) // prettier-ignore
    emit(place(end, f), 'ribbon', (u, v) => [u, v * 2], { tint: 1.1, fill: 0.15, finish: 'silk' })
  }
  flower(on(f, 0.115, 1.0, 0.115, 0, 0.7), 0.045, 'ribbon', 'silk', 8)
}
{
  // Grey: only its left side shows, dark hair and a dark band at the hem.
  const { f, at3 } = second({
    at: plate(2083, 1400, -0.92),
    yaw: -0.15,
    size: 0.9,
    region: 'grey',
    edge: 'band',
    hair: 'brown',
    look: [0, 1.625, 0.045, 0.5, 0.08],
    waist: 0.9,
    hem: 0.37,
    skirt: 0.25,
    feet: [[-0.07, 0, -0.16], [0.07, 0.02, 0.16]], // prettier-ignore
    arms: [
      [[-0.15, 1.355, -0.01], [-0.22, 1.1, 0.0], [-0.235, 0.88, 0.06], [-0.23, 0.72, 0.085]],
      [[0.15, 1.355, -0.01], [0.225, 1.1, 0.0], [0.25, 0.88, 0.055], [0.255, 0.72, 0.08]],
    ], // prettier-ignore
  })
  const band = lay([], 168, 5, true)
  for (let j = 0; j <= 5; j++) for (let i = 0; i < 168; i++) band.p.push(at3((tau * i) / 168, 0.86 + 0.028 * j, 0.004)) // prettier-ignore
  emit(place(band, f), 'band', (u, v) => [u * 6, v], { tint: 1, fill: 0.12 })
}

// ---- Beside them ------------------------------------------------------------------------
// A spray of silk blossom hangs on a thread above the girl, tip upwards.
{
  const a = plate(2311, 1203, -0.42),
    b = plate(2347, 1262, -0.36)
  const c = a
    .clone()
    .lerp(b, 0.5)
    .add(V(0.02, 0.02, 0))
  const stem = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    return a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t) // prettier-ignore
  })
  tube(stem, 0.0022, 'leaf', { sides: 5, tint: 0.8 })
  tube([a.clone(), V(a.x, 3.3, a.z)], 0.0008, 'hatfelt', { sides: 4 })
  for (let i = 1; i < 16; i++) {
    const q = stem[i],
      turn = i * 2.4
    if (i % 3 === 0 || i > 11) flower(pose(q.x + 0.012 * Math.cos(turn), q.y + 0.004, q.z + 0.012 * Math.sin(turn), -0.2, turn), 0.011 + 0.0011 * i, 'blossom', 'cloth', 7) // prettier-ignore
    const o = part('cloth', 'leaf', { frame: pose(q.x, q.y, q.z, 0.3, turn + 1.5, 0.5), tint: 1, fill: 0.2 }) // prettier-ignore
    grid(o, 3, 6, (u, v) => [(u - 0.5) * 0.016 * Math.sin(Math.PI * (0.06 + 0.94 * v)), v * 0.045, 0.012 * Math.sin(2 * v) + 0.4 * (u - 0.5) ** 2 * 0.016], (u, v) => [u, v]) // prettier-ignore
    o.done()
  }
}

// ---- Room ---------------------------------------------------------------------------------
{
  const [l, back, near] = [1.47, -1.55, -0.085]
  const o = part('cloth', 'carpet', { tint: 1.3, fill: 0.3 })
  grid(
    o,
    64,
    34,
    (u, v) => [mix(-l, l, u), floor, mix(back, near, v)],
    (u, v) => [u * 4, v * 2],
  )
  o.done()
  // Hangings of brown velvet, gathered on a rail, on three sides.
  const hang = (at, length, folds, seed) => {
    const n = folds * 6,
      sim = lay([], n, 8)
    for (let j = 0; j <= 8; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / 8
        const w = u * folds * tau + 0.8 * Math.sin(u * 23 + seed)
        const q = V(u * length, mix(3.35, floor + 0.002, v), 0.03 * (Math.sin(w) + 0.3 * Math.sin(2 * w + 3 * u)) * (0.8 + 0.3 * v)) // prettier-ignore
        sim.p.push(q.applyMatrix4(at))
      }
    emit(sim, 'hanging', (u, v) => [(u * folds) / 3, v * 4], { tint: 1.15, fill: 0.14 })
  }
  hang(pose(-l, 0, back + 0.05), 2 * l, 21, 0)
  hang(pose(-l + 0.03, 0, near, 0, Math.PI / 2), near - back, 11, 2)
  hang(pose(l - 0.03, 0, back, 0, -Math.PI / 2), 0.9, 7, 5) // drawn back beside the girl
}

export { plate }
bake(new URL('../../src/lina.bin', import.meta.url), {
  finishes: ['gloss', 'goods', 'wax', 'cloth', 'silk', 'tulle'],
  cell: 0.022,
  low: V(-1.6, 0.2, -1.75),
  dims: [146, 150, 84],
  below: (q, p) => q.y < floor && p.y >= floor - 0.001,
})
