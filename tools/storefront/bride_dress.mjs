// Lina Mouton's white dress, read from A47154 with the grain taken out: a bodice that
// falls a little over a low waist, a long skirt in a few broad folds, and full sleeves
// that widen towards the wrist and are caught in a cuff.
//   const { gown, sleeves } = brideDress(stance)
// stance is what body() in mannequin.mjs takes. All is in the frame of the figure.
import { V } from './cloth.mjs'
import { dayDress } from './day_dress.mjs'
import { stuffs } from './drape.mjs'
import { body } from './mannequin.mjs'
import { ease, hung, mix, tau, turned } from './tailor.mjs'
import { thin } from './thin.mjs'
import { fallen } from './worn.mjs'

// The open edges of a garment, each as a closed line of points.
function openings({ P, faces, flat }) {
  const next = new Map(),
    back = new Set()
  for (const f of faces)
    f.forEach((c, i) => {
      const [a, b] = [flat[c].id, flat[f[(i + 1) % f.length]].id]
      back.add(`${b} ${a}`)
    })
  for (const f of faces)
    f.forEach((c, i) => {
      const [a, b] = [flat[c].id, flat[f[(i + 1) % f.length]].id]
      if (!back.has(`${a} ${b}`)) next.set(a, b)
    })
  const lines = []
  while (next.size) {
    const line = []
    for (let a = next.keys().next().value; next.has(a);) {
      line.push(V(...P.slice(3 * a, 3 * a + 3)))
      const b = next.get(a)
      next.delete(a)
      a = b
    }
    lines.push(line)
  }
  return lines
}
// n points evenly along a closed line, from its highest one, the front first.
function even(line, n) {
  const top = line.reduce((k, q, i) => (q.y > line[k].y ? i : k), 0)
  let l = [...line.slice(top), ...line.slice(0, top)]
  if (l[Math.floor(l.length / 4)].z < l[Math.floor((3 * l.length) / 4)].z)
    l = [l[0], ...l.slice(1).reverse()]
  l.push(l[0])
  const run = [0]
  for (let i = 1; i < l.length; i++) run.push(run[i - 1] + l[i].distanceTo(l[i - 1]))
  let k = 1
  return Array.from({ length: n }, (_, i) => {
    const s = (run.at(-1) * i) / n
    while (run[k] < s) k++
    return l[k - 1].clone().lerp(l[k], (s - run[k - 1]) / (run[k] - run[k - 1]))
  })
}

export function brideDress(stance, { log } = {}) {
  const gown = fallen(dayDress, stance, {
    waist: 0.965,
    hem: 0.196,
    hips: 0.98,
    bust: 0.96,
    skirt: 1.75,
    neck: [0.05, 0.02],
    blouse: 0.085,
    stuff: stuffs.crepe,
  })
  const figure = body(stance)
  const holes = openings(gown).filter((l) => l.every((q) => q.y > 1.1) && Math.abs(l.reduce((s, q) => s + q.x, 0) / l.length) > 0.06) // prettier-ignore
  if (holes.length !== 2) throw Error('The dress has ' + holes.length + ' armholes')
  const [nx, ny] = [48, 44]
  const sleeves = stance.arms.map(([elbow, wrist], i) => {
    const side = i ? 1 : -1
    // It is set in a little under the edge of the bodice, so that no gap shows.
    const hole = even(
      holes.find((l) => l[0].x * side > 0),
      nx,
    ).map((q) => q.add(V(side * -0.007, -0.0015, 0)))
    const shoulder = V(side * 0.15, 1.33, -0.015)
    const cuff = elbow.clone().lerp(wrist, 0.97)
    const path = (t) => (t < 0.52 ? shoulder.clone().lerp(elbow, t / 0.52) : elbow.clone().lerp(cuff, (t - 0.52) / 0.48)) // prettier-ignore
    const ring = (t, a, r) => {
      const along = path(Math.min(1, t + 0.05))
        .sub(path(Math.max(0, t - 0.05)))
        .normalize()
      const front = V(0, 0, 1).addScaledVector(along, -along.z).normalize()
      const outer = front.clone().cross(along).multiplyScalar(side)
      if (outer.x * side < 0) outer.negate()
      return path(t)
        .addScaledVector(outer, r * Math.cos(a))
        .addScaledVector(front, r * Math.sin(a))
    }
    // How wide the cloth is cut, down the arm.
    const width = (v) => mix(0.42, 0.37, ease(v * 3)) + 0.12 * ease((v - 0.35) * 2.2)
    const long = 0.5 + 0.045 // spare length that falls over the cuff
    const sim = hung({
      nx,
      ny,
      closed: true,
      cell: 0.02,
      stuff: stuffs.crepe,
      seed: 3 + i,
      log,
      at: (u, v) => {
        const a = tau * u,
          q = ring(0.12 + 0.88 * v, a, mix(0.058, 0.066, v) + 0.004 * v * Math.sin(9 * a)) // prettier-ignore
        return hole[Math.round(u * nx) % nx].clone().lerp(q, ease(v * 4))
      },
      rest: (a, b, w) => {
        const [i0, j0, i1, j1] = [a % w, Math.floor(a / w), b % w, Math.floor(b / w)]
        const d = Math.abs(i0 - i1),
          u = i0 / w
        return j0 === j1
          ? (width(j0 / ny) * Math.min(d, w - d)) / w
          : (long - 0.13 * (0.5 - 0.5 * Math.cos(tau * u))) / ny
      },
      pins: [
        ...Array.from({ length: nx }, (_, k) => [k, 0]),
        ...Array.from({ length: nx + 1 }, (_, k) => [k, ny, ring(1, (tau * k) / nx, 0.029 + 0.002 * Math.sin(9 * tau * k / nx))]), // prettier-ignore
      ],
      body: (x, y, z) => figure(V(x, y, z)) - 0.002,
    })
    return {
      sim: turned(sim),
      cuff: Array.from({ length: 33 }, (_, k) => ring(1, (tau * k) / 32, 0.0335)),
    }
  })
  // Drawn with fewer faces than it fell with. Its threads are read from the fine one.
  return { gown, drawn: thin(gown, 26000, 0.01), sleeves }
}
