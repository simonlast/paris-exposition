// Coats and wide sleeves of heavy stuff, cut flat and let down over a figure.
// Everything is in the frame of the figure: floor between the feet, facing +z.
import { V } from './cloth.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { clamp, ease, hung, mix, tau, turned } from './tailor.mjs'

// Fur on its hide, and heavy woollen cloth.
export const wool = { weight: 0.42, bend: 4e-5, shear: 30, thick: 0.002, grip: 0.5 }
export const hide = { weight: 0.7, bend: 6e-5, shear: 60, thick: 0.002, grip: 0.6 }

const trunk = blend(
  0.05,
  egg(V(0, 1.34, 0), V(0.19, 0.13, 0.115)),
  egg(V(0, 1.12, -0.004), V(0.158, 0.2, 0.118)),
  egg(V(0, 0.86, -0.008), V(0.17, 0.2, 0.128)),
  capsule(V(0, 0.75, 0), V(0, 0.45, 0), 0.115, 0.085),
)

// The body of a coat, closed in front. girth is the width of the cloth down its length.
export function coatBody({
  hem,
  girth,
  neck = 1.5,
  nx = 96,
  ny = 40,
  stuff = hide,
  feet = [],
  folds = 7,
  fold = 0.05,
  seed = 1,
  log,
}) {
  // Legs in a stride hold the front and the back of the coat apart.
  const legs = feet.map(([x, z]) => capsule(V(x * 0.8, 0.85, 0), V(x, 0.12, z - 0.03), 0.085, 0.055))
  const figure = legs.length ? blend(0.04, trunk, ...legs) : trunk
  return turned(
    hung({
      nx,
      ny,
      closed: true,
      stuff,
      seed,
      log,
      cell: 0.032,
      at: (u, v) => {
        const a = tau * u - Math.PI,
          r = mix(0.078, 0.245, ease(v * 5) ** 0.8) * (1 + fold * v * Math.sin(folds * a + seed))
        return V(r * Math.sin(a), mix(neck, hem, v), -0.004 + mix(0.72, 0.8, v) * r * Math.cos(a))
      },
      rest: (a, b, w) => {
        const [i0, j0, i1, j1] = [a % w, Math.floor(a / w), b % w, Math.floor(b / w)]
        const d = Math.abs(i0 - i1)
        return j0 === j1 ? (girth(j0 / ny) * Math.min(d, w - d)) / w : ((neck - hem) * 1.035) / ny
      },
      pins: Array.from({ length: nx }, (_, i) => [i, 0]),
      body: (x, y, z) => figure(V(x, y, z)),
    }),
  )
}

// A sleeve round an arm. arm is a line of points from the shoulder to the wrist, width the
// girth of the cloth along it, and slack how much longer the cloth is than the arm, which
// makes it ride up in folds. The arm ends inside the sleeve. Its opening hangs free, or is
// drawn in to a radius of `close`.
export function coatSleeve({
  arm,
  width,
  slack = 1.06,
  limb = [0.05, 0.03],
  close,
  nx = 40,
  ny = 30,
  stuff = hide,
  seed = 1,
  log,
}) {
  const run = [0]
  for (let i = 1; i < arm.length; i++) run.push(run[i - 1] + arm[i].distanceTo(arm[i - 1]))
  const path = (t) => {
    const s = clamp(t) * run.at(-1)
    let k = 1
    while (k < arm.length - 1 && s > run[k]) k++
    return arm[k - 1].clone().lerp(arm[k], (s - run[k - 1]) / (run[k] - run[k - 1]))
  }
  // Directions round the arm, carried along it without a twist.
  let u = V(0, 0, 1)
  const rows = Array.from({ length: ny + 1 }, (_, j) => {
    const t = j / ny
    const along = path(t + 0.09)
      .sub(path(t - 0.09))
      .normalize()
    u = u.clone().addScaledVector(along, -along.dot(u)).normalize()
    return { c: path(t), u, w: along.clone().cross(u), r: width(t) / tau }
  })
  const start = (i, j) => {
    const a = (tau * i) / nx,
      { c, u, w, r } = rows[j],
      q = Math.max(r * 0.97, 0.05) * (1 + 0.03 * Math.sin(5 * a + seed) * (j / ny))
    return c
      .clone()
      .addScaledVector(u, q * Math.cos(a))
      .addScaledVector(w, q * Math.sin(a))
  }
  const long = Array.from({ length: nx }, (_, i) => {
    let l = 0
    for (let j = 1; j <= ny; j++) l += start(i, j).distanceTo(start(i, j - 1))
    return l * slack
  })
  // An opening drawn in to a radius of `close` stays round the wrist, in small gathers.
  const edge = (i) => {
    const { c, u, w } = rows[ny],
      a = (tau * i) / nx,
      r = close * (1 + 0.07 * Math.sin(8 * a))
    return c
      .clone()
      .addScaledVector(u, r * Math.cos(a))
      .addScaledVector(w, r * Math.sin(a))
  }
  const bones = arm
    .slice(1)
    .map((q, k) => capsule(arm[k], q, ...[run[k], run[k + 1]].map((s) => mix(...limb, s / run.at(-1)))))
  const flesh = blend(0.012, ...bones)
  return turned(
    hung({
      nx,
      ny,
      closed: true,
      stuff,
      seed,
      log,
      cell: 0.026,
      at: (_u, _v, i, j) => start(i % nx, j),
      rest: (a, b, w) => {
        const [i0, j0, i1, j1] = [a % w, Math.floor(a / w), b % w, Math.floor(b / w)]
        const d = Math.abs(i0 - i1)
        return j0 === j1 ? (width(j0 / ny) * Math.min(d, w - d)) / w : long[i0] / ny
      },
      pins: [
        ...Array.from({ length: nx }, (_, i) => [i, 0]),
        ...(close ? Array.from({ length: nx + 1 }, (_, i) => [i, ny, edge(i)]) : []),
      ],
      body: (x, y, z) => flesh(V(x, y, z)),
    }),
  )
}

// A collar that stands round the neck: how high it is behind and in front, how far from
// the neck, how thick. `drop` is how much lower its foot lies in front. Rows go round the roll, columns round the neck.
export function standing({
  foot = 1.43,
  drop = 0.07,
  back = 1.585,
  front = 1.44,
  r = 0.088,
  lean = 0.012,
  thick = 0.024,
  gap = 0.12,
  nx = 60,
  ny = 18,
}) {
  const p = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const a = Math.PI + mix(-Math.PI + gap, Math.PI - gap, i / nx),
        b = -(tau * j) / ny,
        rise = 0.5 - 0.5 * Math.cos(a) // 1 behind, 0 in front
      const high = mix(front, back, ease(rise * 1.25)),
        low = foot - drop * (1 - rise) ** 2
      const end = Math.sqrt(clamp(Math.min(i, nx - i) / 4, 0.02, 1))
      const h = (high - low) / 2,
        out = r + lean * Math.sin(b) + thick * Math.cos(b) * end * (1 + 0.08 * Math.sin(7 * a) * Math.max(0, Math.sin(b))) // prettier-ignore
      p.push(V(out * Math.sin(a), low + h + h * Math.sin(b) * end, -0.012 + (0.92 + 0.25 * (1 - rise)) * out * Math.cos(a))) // prettier-ignore
    }
  return { p, nx, ny }
}
