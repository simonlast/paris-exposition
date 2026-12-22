// Shoes and boots for baked displays, drawn as a shoemaker cuts them: thin
// leather over a last, a piped top line, a separate sole and heel. Every edge is
// a row of points, so it stays crisp at any distance.
// Metres. The toe points to +z, the ground is y = 0, and x > 0 is the right side.
import { V } from './cloth.mjs'

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const list = (p) => [p.x, p.y, p.z]
// Smooth curve through rows of [t, value], without overshoot.
export const curve = (rows) => (t) => {
  if (t <= rows[0][0]) return rows[0][1]
  if (t >= rows.at(-1)[0]) return rows.at(-1)[1]
  const i = rows.findIndex((r) => r[0] >= t) - 1
  const slope = (k) => {
    if (k <= 0 || k >= rows.length - 1) return 0
    const a = (rows[k][1] - rows[k - 1][1]) / (rows[k][0] - rows[k - 1][0]),
      b = (rows[k + 1][1] - rows[k][1]) / (rows[k + 1][0] - rows[k][0])
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const [a, b] = [rows[i], rows[i + 1]],
    d = b[0] - a[0],
    u = (t - a[0]) / d
  return (
    a[1] * (1 + 2 * u) * (1 - u) ** 2 +
    b[1] * u * u * (3 - 2 * u) +
    d * (slope(i) * u * (1 - u) ** 2 - slope(i + 1) * u * u * (1 - u))
  )
}

const back = -0.112,
  tip = 0.132
const breadth = curve([
  [-0.112, 0.0275],
  [-0.08, 0.0272],
  [-0.045, 0.0245],
  [-0.01, 0.0265],
  [0.035, 0.0365],
  [0.06, 0.036],
  [0.095, 0.0255],
  [0.132, 0.0155],
])
// Half the width of the sole. Heel and toe close in a round.
const width = (z) => {
  const round = (d, r) => Math.sqrt(Math.max(0, 1 - (1 - clamp(d / r)) ** 2))
  return breadth(z) * round(z - back, 0.03) * round(tip - z, 0.021)
}
const middle = (z) => -0.05 * Math.max(0, z - 0.02) ** 1.6
// Height of the upper side of the sole.
const seat = (h, z) => {
  const t = clamp((0.045 - z) / 0.115)
  return 0.0035 + (h - 0.0035) * t * t * (3 - 2 * t) + 0.05 * Math.max(0, z - 0.09)
}
// Points along the foot, closer together where the ends turn.
const along = (u) => back + (tip - back) * (0.5 - 0.5 * Math.cos(Math.PI * u))

export function cobbler({ part, grid: lay, tube, lathe }) {
  // A grid whose outer side is known: `out` points away from the leather at a
  // point. The columns are turned round where they would face inwards.
  function grid(o, nx, ny, at, uv = (u, v) => [u, v], out) {
    if (!out) return lay(o, nx, ny, at, uv)
    let sum = 0
    for (const u of [0.13, 0.31, 0.52, 0.71, 0.9])
      for (const v of [0.12, 0.37, 0.61, 0.86]) {
        const p = V(...at(u, v))
        const du = V(...at(u + 0.004, v)).sub(p),
          dv = V(...at(u, v + 0.004)).sub(p)
        sum +=
          dv
            .cross(du)
            .normalize()
            .dot(V(...out(p)).normalize()) || 0
      }
    if (sum < 0)
      lay(
        o,
        nx,
        ny,
        (u, v) => at(1 - u, v),
        (u, v) => uv(1 - u, v),
      )
    else lay(o, nx, ny, at, uv)
  }
  function sole(frame, h, { region = 'sole', tint = 1, n = 44 } = {}) {
    const edge = (z, k, y) => [middle(z) + k * (width(z) * 1.035 + 0.0006), seat(h, z) + y, z]
    for (const [y, turn] of [
      [0.0007, 1],
      [-0.0029, -1],
    ]) {
      const o = part('wood', region, { frame, tint })
      grid(
        o,
        6,
        n,
        (u, v) => edge(along(1 - v), 0, y).map((q, i) => (i ? q : q + turn * (2 * u - 1) * (width(along(1 - v)) * 1.035 + 0.0006))), // prettier-ignore
        (u, v) => [u * 0.4, 0.05 + v * 0.9],
        () => [0, turn, 0],
      )
      o.done()
    }
    for (const k of [1, -1]) {
      const o = part('wood', region, { frame, tint: tint * 0.8 })
      grid(
        o,
        n,
        2,
        (u, v) =>
          edge(along(k > 0 ? 1 - u : u), k * (1 + 0.012 * Math.sin(Math.PI * v)), 0.0007 - 0.0036 * v),
        (u, v) => [0.05 + u * 0.9, v * 0.05],
        () => [k, 0, 0],
      )
      o.done()
    }
  }
  // Louis heel: hollow on every side, with a flat breast and a dark top piece.
  function heel(frame, h, region, { finish = 'gloss', tint = 1, slim = 0.4 } = {}) {
    const scale = curve([
      [0, 1],
      [0.12, 0.86],
      [0.35, slim * 1.35],
      [0.62, slim],
      [0.85, slim * 1.04],
      [1, slim * 1.16],
    ])
    const at = (a, t) => {
      const s = scale(t),
        x = 0.0268 * s * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8
      // Nearly flat towards the toe, round at the back.
      const z0 = Math.sin(a),
        z = z0 > 0 ? 0.021 * s * z0 ** 0.55 : 0.03 * s * z0
      const zz = -0.0815 - 0.004 * Math.sin(Math.PI * t) + 0.006 * t * t + z
      const topY = seat(h, zz) - 0.0024
      return [x, topY * (1 - t), zz]
    }
    const axis = (p) => [p.x, 0, p.z + 0.08]
    const o = part(finish, region, { frame, tint })
    grid(
      o,
      36,
      18,
      (u, v) => at(-2 * Math.PI * u, v * 0.955),
      (u, v) => [u * 2, v],
      axis,
    )
    o.done()
    const lift = part('wood', 'dark', { frame })
    grid(lift, 36, 1, (u, v) => at(-2 * Math.PI * u, 0.955 + 0.045 * v), undefined, axis)
    lift.done()
  }

  // A low shoe. `top` gives the height of the top line at each z, `crest` how
  // high the vamp stands over the instep.
  function pump(
    frame,
    {
      h,
      top,
      region,
      tint = 1,
      finish = 'wax',
      heel: heelRegion = region,
      lining = 'kid',
      piping = region,
      pipingTint = tint,
      toecap,
      straps = [],
      crest = 0,
      slim,
      size = 1,
    },
  ) {
    const ridge = curve([
      [-0.035, h + 0.17],
      [-0.012, h + 0.085 + crest],
      [0.012, 0.083 + crest],
      [0.04, 0.061 + crest * 0.5],
      [0.07, 0.044],
      [0.1, 0.0305],
      [0.124, 0.0225],
      [0.132, 0.013],
    ])
    const reach = (z) => {
      const y = seat(h, z)
      return Math.asin(clamp((top(z) - y) / (ridge(z) - y)))
    }
    const at = (z, a, k, thin = 0) => {
      const y0 = seat(h, z),
        w = Math.max(0, width(z) - thin)
      const swell = 1 + 0.07 * Math.sin(2 * a)
      const y = y0 + (ridge(z) - y0 - thin) * Math.sin(a)
      // The counter leans out above the heel seat, then follows the ankle in.
      const near = clamp((-0.06 - z) / 0.05)
      const lift = (y - y0) / 0.06
      return V(
        middle(z) + k * w * swell * Math.max(0, Math.cos(a)) ** 0.78,
        y,
        z + near * (0.007 * lift * lift - 0.0065 * Math.sin(Math.min(Math.PI, lift * 2.4))) + (near > 0 ? thin * near : 0), // prettier-ignore
      )
    }
    const climb = (z, a, k) => {
      let sum = 0,
        p = at(z, 0, k)
      for (let i = 1; i <= 8; i++) {
        const q = at(z, (a * i) / 8, k)
        sum += p.distanceTo(q)
        p = q
      }
      return sum
    }
    // The throat is where the top line first meets the crest.
    let throat = back
    for (let z = back; z < tip; z += 0.0002)
      if (reach(z) > Math.PI / 2 - 1e-6) {
        throat = z
        break
      }
    const cut = 0.62
    const zs = (u) => {
      // Crowd the rows round the throat, where the opening turns.
      if (u < cut) return back + (throat - back) * Math.sin((Math.PI / 2) * (u / cut))
      const t = (u - cut) / (1 - cut)
      return throat + (tip - throat) * (0.35 * t + 0.65 * Math.sin((Math.PI / 2) * t))
    }
    const heelRound = (u) => {
      const z = zs(u)
      return z < back + 0.03 ? back + 0.03 * ((z - back) / 0.03) ** 1.6 : z
    }
    const nu = 72,
      nv = 14
    const cap = toecap?.at ?? 1
    for (const k of [1, -1])
      for (const inside of [false, true]) {
        const skin = (from, to, reg, n, tone) => {
          const o = part(inside ? 'goods' : finish, reg, { frame, tint: tone })
          grid(
            o,
            n,
            nv,
            (u, v) => {
              const t = k > 0 !== inside ? 1 - u : u
              const z = heelRound(from + (to - from) * t)
              return list(at(z, reach(z) * (1 - v), k, inside ? 0.0016 : 0))
            },
            (u, v) => {
              const t = k > 0 !== inside ? 1 - u : u
              const z = heelRound(from + (to - from) * t),
                a = reach(z) * (1 - v)
              // Printed at its true size, in metres along and up the leather.
              return [
                ((z - back) * size) / 0.15 + (k < 0 ? 0.37 : 0),
                0.01 + (climb(z, a, k) * size) / 0.15,
              ]
            },
            () => [inside ? -k : k, 0, 0],
          )
          o.done()
        }
        if (inside) skin(0, 0.9, lining, 40, 0.75)
        else if (cap < 1) {
          skin(0, cap, region, Math.round(nu * cap), tint)
          skin(cap, 1, toecap.region, Math.round(nu * (1 - cap)), toecap.tint ?? 1)
        } else skin(0, 1, region, nu, tint)
      }
    // Piping along the top line, right round from throat to throat.
    const rim = []
    for (const k of [1, -1])
      for (let i = 0; i <= 44; i++) {
        if (k < 0 && !i) continue
        const z = heelRound((cut * (k > 0 ? 44 - i : i)) / 44)
        rim.push(at(z, reach(z), k, 0.0006))
      }
    tube(rim, 0.0011, piping, { finish, frame, sides: 6, tint: pipingTint })
    const inner = part('goods', lining, { frame, tint: 0.85 })
    grid(
      inner,
      4,
      26,
      (u, v) => {
        const z = along(0.02 + 0.8 * v)
        return [middle(z) + (2 * u - 1) * width(z) * 0.97, seat(h, z) + 0.0022, z]
      },
      (u, v) => [u * 0.5, v],
      () => [0, 1, 0],
    )
    inner.done()
    sole(frame, h)
    heel(frame, h, heelRegion, { tint, slim, finish: heelRegion === region ? finish : 'gloss' })
    // Straps run from top line to top line over the instep.
    for (const { z, half = 0.0045, rise = 0.03, lean = 0.35, region: r = region, button } of straps) {
      const y = top(z)
      const x = at(z, reach(z), 1).x - middle(z)
      const path = (t, side, out) => {
        const a = Math.PI * t,
          s = Math.sin(a) ** 0.85,
          grow = 0.0012 + out
        const q = V(
          middle(z) + (x + grow) * Math.cos(a),
          y - 0.007 + (rise + 0.007 + out) * s,
          z - 0.004 * s,
        )
        return [q.x, q.y - lean * side * half * s, q.z + side * half]
      }
      const arch = (p) => [p.x, Math.max(0, p.y - y) + 0.005, 0]
      const o = part(finish, r, { frame, tint })
      grid(
        o,
        36,
        3,
        (u, v) => path(1 - u, 2 * v - 1, 0.0012 - 0.0005 * (2 * v - 1) ** 2),
        (u, v) => [u, v * 0.12],
        arch,
      )
      for (const e of [-1, 1])
        grid(
          o,
          36,
          1,
          (u, v) => path(u, e, 0.0007 * (1 - v) - 0.0007 * v),
          undefined,
          () => [0, 0, e],
        )
      grid(
        o,
        36,
        1,
        (u, v) => path(u, 2 * v - 1, -0.0007),
        undefined,
        (p) => arch(p).map((q) => -q),
      )
      o.done()
      if (button) {
        const p = path(0.06, 0, 0.0014)
        const m = frame.clone().multiply(new frame.constructor().makeRotationZ(-Math.PI / 2 + 0.3))
        const q = V(...p).applyMatrix4(new frame.constructor().makeRotationZ(Math.PI / 2 - 0.3))
        m.multiply(new frame.constructor().makeTranslation(q.x, q.y, q.z))
        lathe(m, [[0.0036, 0], [0.0034, 0.0011], [0.002, 0.0019], [0, 0.0021]], button, 12, 'gloss', 1.2) // prettier-ignore
      }
    }
  }
  // A tall boot, wrapped round the foot and leg in one run of rings from the toe
  // up. Each row: front edge [z, y], back edge [z, y], half width.
  function boot(
    frame,
    {
      h,
      rows,
      points = 5,
      drop = 0.13,
      region,
      foxing,
      dark = 'dark',
      tint = 1,
      seam,
      lozenges = [],
      teeth = [],
    },
  ) {
    const key = [0, 1, 2, 3, 4].map((c) =>
      curve(rows.map((r, i) => [i / (rows.length - 1), [r[0][0], r[0][1], r[1][0], r[1][1], r[2]][c]])),
    )
    // a = 0 in front, pi behind. The last value sets how square the sole side is.
    const at = (s, a) => {
      const [fz, fy, bz, by, w] = key.map((k) => k(s))
      const c = Math.cos(a),
        n = Math.sin(a)
      const flat = 1 - clamp((s - 0.42) / 0.16)
      const e = c < 0 ? 0.85 - 0.42 * flat : 0.88
      const u = (1 + Math.sign(c) * Math.abs(c) ** 0.95) / 2
      return V(Math.sign(n) * w * Math.abs(n) ** e, by + (fy - by) * u, bz + (fz - bz) * u)
    }
    const skin = (s, a, out) => {
      const p = at(s, a),
        ds = at(clamp(s + 0.002), a).sub(at(clamp(s - 0.002), a)),
        da = at(s, a + 0.02).sub(at(s, a - 0.02))
      const n = da.cross(ds)
      const l = n.length()
      return l > 1e-12 ? p.addScaledVector(n, out / l) : p
    }
    const leave = (p) => [p.x, 0, 0]
    const nu = points * 12
    const most = (u) => {
      const t = Math.abs(((((u * points) % 1) + 1) % 1) - 0.5) * 2
      return 1 - drop * (1 - t) ** 0.8
    }
    const leg = part('wax', region, { frame, tint })
    grid(
      leg,
      nu,
      64,
      (u, v) => list(at((1 - v) * most(u), 2 * Math.PI * u)),
      (u, v) => [u * 2, v * 2],
      leave,
    )
    leg.done()
    const lining = part('goods', region, { frame, tint: 0.6 })
    grid(
      lining,
      nu,
      16,
      (u, v) => list(skin(most(1 - u) - 0.45 * v, 2 * Math.PI * (1 - u), -0.0016)),
      (u, v) => [u * 2, v],
      (p) => leave(p).map((q) => -q),
    )
    lining.done()
    tube(
      Array.from({ length: nu + 1 }, (_, i) => skin(most(i / nu), (2 * Math.PI * i) / nu, -0.0007)),
      0.0011,
      region,
      { finish: 'wax', frame, sides: 6, tint },
    )
    // The strip round the foot, as far up as the seam.
    const bound = (s) => {
      if (at(s, 0).y <= seam(at(s, 0).z)) return 0
      for (let a = Math.PI; a > 0; a -= 0.01) {
        const p = at(s, a)
        if (p.y > seam(p.z)) return a
      }
      return 0
    }
    let first = 0,
      last = 0
    while (bound(first) === 0) first += 0.001
    last = first
    while (bound(last) < Math.PI - 0.005 && last < 0.8) last += 0.001
    const foot = (k, out) => {
      const o = part('wax', foxing, { frame, tint: tint * 1.05 })
      grid(
        o,
        60,
        12,
        (u, v) => {
          const s = last * (k > 0 ? 1 - u : u),
            b = bound(s)
          return list(skin(s, k * (b + (Math.PI - b) * v), out))
        },
        (u, v) => [u, v * 0.4],
        () => [k, 0, 0],
      )
      o.done()
    }
    for (const k of [1, -1]) {
      foot(k, 0.0012)
      tube(
        Array.from({ length: 61 }, (_, i) => {
          const s = first - 0.004 + (last - first + 0.004) * (i / 60)
          return skin(s, k * bound(s), 0.001)
        }),
        0.0012,
        dark,
        { finish: 'gloss', frame, sides: 6 },
      )
    }
    // Lozenges: dark openings with a turned edge.
    for (const { s, turn, long = 0.04, wide = 0.2 } of lozenges) {
      const put = (u, v, out) => {
        const t = 2 * v - 1
        return skin(
          s - long * t,
          2 * Math.PI * turn + wide * (2 * u - 1) * (1 - Math.abs(t) ** 1.25),
          out,
        )
      }
      const o = part('wood', dark, { frame, tint: 0.7 })
      grid(
        o,
        6,
        12,
        (u, v) => list(put(u, v, 0.0006)),
        undefined,
        () => [Math.sin(2 * Math.PI * turn), 0, Math.cos(2 * Math.PI * turn)],
      )
      o.done()
      const ring = []
      for (let i = 0; i <= 12; i++) ring.push(put(1, i / 12, 0.0005))
      for (let i = 11; i >= 0; i--) ring.push(put(0, i / 12, 0.0005))
      tube(ring, 0.0008, region, { finish: 'wax', frame, sides: 5, tint: tint * 0.9 })
    }
    // Pointed teeth along the seam. Look up the skin from the side.
    const map = []
    for (let i = 0; i <= 260; i++)
      for (let j = 0; j <= 90; j++) {
        const s = 0.08 + (0.62 * i) / 260,
          a = (Math.PI * j) / 90,
          p = at(s, a)
        map.push([p.y, p.z, s, a])
      }
    const from = (y, z) => {
      let best = map[0],
        d = Infinity
      for (const q of map) {
        const e = (q[0] - y) ** 2 + (q[1] - z) ** 2
        if (e < d) [best, d] = [q, e]
      }
      return best
    }
    for (const [z, half, high] of teeth) {
      const n = 5,
        spots = []
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= j; i++) {
          const w = j ? (2 * i) / j - 1 : 0,
            f = j / n
          const zz = z + half * w * f
          spots.push(from(seam(zz) + high * (1 - f), zz))
        }
      for (const k of [1, -1]) {
        const o = part('wood', dark, { frame, tint: 0.8 })
        const ids = spots.map(([, , s, a]) => o.v(...list(skin(s, k * a, 0.0009)), 0.2, 0.2))
        const id = (j, i) => ids[(j * (j + 1)) / 2 + i]
        const f = (a, b, c) => (k > 0 ? o.f(a, b, c) : o.f(a, c, b))
        for (let j = 0; j < n; j++)
          for (let i = 0; i <= j; i++) {
            f(id(j, i), id(j + 1, i + 1), id(j + 1, i))
            if (i < j) f(id(j, i), id(j, i + 1), id(j + 1, i + 1))
          }
        o.done()
      }
    }
    sole(frame, h, { region: dark })
    heel(frame, h, dark, { slim: 0.46 })
  }
  return { pump, boot, sole, heel }
}
