// Manuel Frères, portrait photographers, plot 32. The shopfront is a camera
// seen from in front: a black body and grey bellows that lead in to the window.
import { V, bay, boutique, finish, lerp, on, pose, rect, spaced, tau } from '../shopkit.mjs'

const s = boutique(new URL('avenue.json', import.meta.url))
const { part, box, tube, plate, lip, room, picture, vessel, lettering, curtain } = s
const { half, ground, head } = bay

const y0 = 0.62,
  y1 = 3.2,
  wide = 1.6
const front = pose(0, 0, 0.04)
plate(rect(-half, half, ground, head), [rect(-wide, wide, y0, y1)], 'black', { frame: front, depth: 0.1, tile: 0.9, bevel: 0.012 }) // prettier-ignore
lip(rect(-wide - 0.03, wide + 0.03, y0 - 0.03, y1 + 0.03), 0.026, 0.014, 'silver', { frame: front })
lip(rect(-half + 0.03, half - 0.03, ground + 0.03, head - 0.03), 0.008, 0.004, 'silver', {
  frame: front,
})
// Pleats fold to sharp arrises and close in by a third.
{
  const folds = 9,
    z0 = -0.03,
    z1 = -0.62
  const ring = (k) => {
    const t = k / (2 * folds),
      out = k === 0 ? 0.09 : k % 2 ? 0.075 : 0
    const w = lerp(wide - 0.075, 1.2, t) + out,
      a = lerp(y0 + 0.075, 0.86, t) - out,
      b = lerp(y1 - 0.075, 2.98, t) + out,
      c = 0.05
    const z = lerp(z0, z1, t)
    // Clipped corners, where the cloth is folded over.
    return [[-w + c, a], [w - c, a], [w, a + c], [w, b - c], [w - c, b], [-w + c, b], [-w, b - c], [-w, a + c]].map(([x, y]) => V(x, y, z)) // prettier-ignore
  }
  for (let k = 0; k < 2 * folds; k++) {
    const a = ring(k),
      b = ring(k + 1)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8,
        long = a[i].distanceTo(a[j])
      const o = part('stone', 'bellows', { tint: k % 2 ? 0.72 : 1.06 })
      const n = Math.max(1, Math.round(long / 0.2))
      s.grid(o, n, 1, (u, v) => {
        const p = a[j].clone().lerp(a[i], u).lerp(b[j].clone().lerp(b[i], u), v)
        return [p.x, p.y, p.z]
      }, (u, v) => [(u * long) / 0.16, v * 0.5]) // prettier-ignore
      o.done()
    }
  }
  plate(rect(-1.34, 1.34, 0.72, 3.12), [rect(-1.2, 1.2, 0.86, 2.98)], 'black', { frame: pose(0, 0, -0.62), depth: 0.05, tile: 0.9 }) // prettier-ignore
  lip(rect(-1.215, 1.215, 0.845, 2.995), 0.02, 0.01, 'silver', { frame: pose(0, 0, -0.62) })
}
{
  const o = part('bronze', 'silver', { frame: pose(0, 0, 0.056), tint: 1.15 })
  const write = lettering(o, { waist: 0.62, thick: 0.009 })
  const set = (word, y, high, w, gap, wide) => {
    const r = spaced(word, high, { gap, wide })
    write(word, -r.total / 2, y, high, r.slots, w)
  }
  set('MANUEL FRÈRES', 3.35, 0.19, 0.024, 0.42, 1)
  set('PHOTOGRAPHES', 0.345, 0.12, 0.014, 0.75, 1)
  o.done()
}
// Milled screws at the corners, as on a camera back.
for (const x of [-1.69, 1.69])
  for (const y of [0.42, 3.4])
    vessel(pose(x, y, 0.04, Math.PI / 2), [[0.032, 0], [0.032, 0.012], [0.024, 0.017], [0.0004, 0.017]], 'silver', { hard: true, finish: 'bronze', sides: 24 }) // prettier-ignore

room({ wall: 'greyvelvet', floor: 'greyvelvet', ceiling: 'black', side: 'greyvelvet', front: -0.66 })
curtain(-1.74, 1.74, 0.6, 3.6, -1.42, 'greyvelvet', { folds: 5.5, deep: 0.045 })
box(pose(0, 0.24, -1.05), 3.4, 0.62, 0.8, 'greyvelvet', 'greyvelvet', 0.02, 'goods', 0.9)
box(pose(-0.5, 0.86, -1.26), 1.3, 0.2, 0.3, 'greyvelvet', 'greyvelvet', 0.02, 'goods', 0.95)
const print = (x, y, z, turn, i, w, o = {}) =>
  picture(pose(x, y, z, 0, turn).multiply(pose(0, 0, 0, -(o.tilt ?? 0.16))), w, w * 1.34, 'portrait' + i, { tint: 0.86, mount: 0.16 * w, ...o }) // prettier-ignore
// One large print holds the middle, the others overlap round it.
print(-0.42, 1.06, -1.24, 0.06, 2, 0.5, { rail: 'black', thick: 0.026, mount: 0.07 })
print(0.52, 1.72, -1.34, -0.04, 5, 0.34, { tilt: 0.03, rail: 'silver', thick: 0.014 })
print(-0.88, 1.98, -1.34, 0.04, 7, 0.24, { tilt: 0.03, rail: 'black', thick: 0.014 })
print(0.98, 1.3, -1.32, -0.12, 1, 0.24, { tilt: 0.03 })
print(0.14, 0.86, -0.96, -0.1, 3, 0.27)
print(-0.98, 0.86, -1.0, 0.24, 8, 0.27, { rail: 'silver', thick: 0.01 })
print(0.52, 0.86, -0.92, -0.22, 6, 0.2, { rail: 'black', thick: 0.012 })
print(-0.66, 0.86, -0.82, 0.16, 9, 0.17)
print(-0.22, 0.86, -0.8, 0.04, 4, 0.15, { rail: 'gilt', thick: 0.01 })
print(-1.08, 0.86, -0.78, 0.34, 0, 0.16)
// Loose proofs lie on the velvet.
for (const [x, z, a, i] of [[0.12, -0.74, 0.3, 7], [0.24, -0.76, -0.2, 0], [0.4, -0.72, 0.6, 1]]) // prettier-ignore
  picture(pose(x, 0.862 + 0.003 * Math.abs(x) * 4, z, 0, a).multiply(pose(0, 0, 0, -1.54)), 0.1, 0.134, 'portrait' + i, { mount: 0.012, tint: 0.85 }) // prettier-ignore

// A field camera on its tripod, mahogany, brass and leather.
{
  const f = pose(0.9, 1.56, -1.0, 0.02, -0.42)
  const wood = 'calf'
  const body = (z, w, d) => {
    for (const e of [-1, 1]) {
      box(on(f, (e * (w - 0.022)) / 2, 0, z), 0.022, w, d, wood, wood, 0.002, 'gloss')
      box(on(f, 0, e > 0 ? w - 0.022 : 0, z), w, 0.022, d, wood, wood, 0.002, 'gloss')
      for (const g of [0.02, w - 0.05]) box(on(f, e * (w / 2 - 0.012), g, z + d / 2), 0.022, 0.03, 0.002, 'brass', 'brass', 0.0005, 'plate') // prettier-ignore
    }
  }
  body(-0.13, 0.27, 0.035)
  body(0.12, 0.22, 0.03)
  box(on(f, 0, 0.02, 0.12), 0.18, 0.18, 0.016, wood, wood, 0.002, 'gloss')
  // Leather bellows between them.
  for (let k = 0; k < 14; k++) {
    const t = (k + 0.5) / 14,
      w = lerp(0.22, 0.16, t)
    box(on(f, 0, 0.13 - w / 2 + 0.005 * (1 - t), lerp(-0.11, 0.1, t)), w, w, 0.009, 'redcalf', 'redcalf', 0.003, 'goods') // prettier-ignore
    box(on(f, 0, 0.13 - w / 2 + 0.012, lerp(-0.11, 0.1, t)), w - 0.014, w - 0.014, 0.017, 'redcalf', 'redcalf', 0.002, 'goods', 0.5) // prettier-ignore
  }
  const lens = on(f, 0, 0.11, 0.128).multiply(pose(0, 0, 0, Math.PI / 2))
  vessel(lens, [[0.058, 0], [0.058, 0.008], [0.042, 0.012], [0.042, 0.075], [0.05, 0.08], [0.05, 0.105], [0.043, 0.105], [0.04, 0.09], [0.0004, 0.088]], 'brass', { hard: true, finish: 'plate', sides: 36 }) // prettier-ignore
  vessel(
    lens,
    [
      [0.039, 0.0915],
      [0.02, 0.099],
      [0.0004, 0.102],
    ],
    'navy',
    { finish: 'gloss', sides: 28 },
  )
  box(on(f, 0, -0.03, 0), 0.24, 0.026, 0.36, wood, wood, 0.003, 'gloss')
  for (const e of [-1, 1]) box(on(f, e * 0.1, -0.003, 0), 0.008, 0.005, 0.35, 'brass', 'brass', 0.001, 'plate') // prettier-ignore
  const top = V(0, -0.035, 0).applyMatrix4(f)
  for (const [dx, dz] of [
    [-0.24, 0.17],
    [0.26, 0.15],
    [0.02, -0.24],
  ])
    // prettier-ignore
    for (const e of [-0.018, 0.018]) {
      const a = top.clone().add(V(e, 0, 0)),
        b = V(top.x + dx + 0.2 * e, 0.87, top.z + dz)
      tube([a, a.clone().lerp(b, 0.5), b], 0.0085, wood, { finish: 'gloss' })
    }
  vessel(pose(top.x, top.y - 0.03, top.z), [[0.05, 0], [0.06, 0.01], [0.06, 0.028], [0.0004, 0.03]], 'brass', { hard: true, finish: 'plate' }) // prettier-ignore
  // The focusing cloth is thrown back over the body.
  const c = part('cloth', 'black', { frame: f })
  s.grid(c, 26, 26, (u, v) => {
    const x = (u - 0.5) * 0.62,
      z = lerp(-0.42, -0.02, v)
    const ox = Math.max(0, Math.abs(x) - 0.14),
      oz = Math.max(0, -0.155 - z)
    const fall = Math.min(0.36, 1.35 * ox + 1.2 * oz)
    const fold = 0.014 * Math.sin(x * 46 + 3 * z) * Math.min(1, fall / 0.08)
    return [Math.sign(x) * (Math.min(Math.abs(x), 0.14) + 0.16 * ox) + fold, 0.28 - fall + 0.004 * Math.sin(x * 30 + z * 20), Math.max(z, -0.155 - 0.12 * oz) - 0.12 * oz + fold] // prettier-ignore
  }, (u, v) => [u * 1.5, v]) // prettier-ignore
  c.done()
}
// A studio lamp with a deep reflector looks down from the left.
{
  const x = -1.1,
    z = -1.16
  tube([V(x, 0.86, z), V(x, 1.9, z), V(x, 2.62, z)], 0.011, 'silver', { finish: 'plate' })
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + 0.4
    tube([V(x, 1.02, z), V(x + 0.09 * Math.cos(a), 0.93, z + 0.09 * Math.sin(a)), V(x + 0.17 * Math.cos(a), 0.865, z + 0.17 * Math.sin(a))], 0.008, 'silver', { finish: 'plate' }) // prettier-ignore
  }
  const f = pose(x + 0.05, 2.62, z + 0.03, 1.15, 0.75)
  vessel(f, [[0.03, -0.12], [0.05, -0.1], [0.07, -0.05], [0.15, 0.02], [0.205, 0.12], [0.21, 0.125], [0.2, 0.122], [0.145, 0.03], [0.0004, 0.0]], 'black', { finish: 'gloss', sides: 40 }) // prettier-ignore
  vessel(
    f,
    [
      [0.0004, 0.01],
      [0.13, 0.034],
      [0.194, 0.12],
    ],
    'paper',
    { finish: 'glow', sides: 40, tint: 0.6 },
  )
  vessel(f, [[0.012, 0.01], [0.034, 0.05], [0.036, 0.08], [0.02, 0.11], [0.0004, 0.118]], 'paper', { finish: 'glow', sides: 18, tint: 1.3 }) // prettier-ignore
}
finish(s, 'manuel', ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth', 'glow'])
